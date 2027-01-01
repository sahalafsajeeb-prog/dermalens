"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isEntry } from "@/lib/backup";
import { parseDetails, parsePreferences, type FaceDetails } from "@/lib/details";
import { daysBetween, latestDue, localDate, type CheckIn } from "@/lib/followups";
import { getSupabase } from "@/lib/supabase";
import { mergeHistory } from "@/lib/sync";
import type { HistoryEntry } from "@/lib/types";
import { useApp } from "./AppProvider";

// Optional accounts. Guests keep everything on the device; once signed in, answers, details and
// saved summaries are copied to the person's own rows in Supabase. Scan photos never are.

const LINK_KEY = "dermalens.account.v1";

/** What this device last knew about the account, so changes made elsewhere can be told apart. */
interface Link {
  uid: string;
  ids: string[];
  dirty: boolean;
}

export interface Profile {
  fullName: string;
  avatarUpdatedAt: string | null;
  routineStartedAt: string | null;
  emailUpdates: boolean;
}

type Status = "off" | "loading" | "guest" | "signedIn" | "error";

interface AccountValue {
  status: Status;
  email: string | null;
  profile: Profile | null;
  avatarUrl: string | null;
  checkIns: CheckIn[];
  /** The check-in waiting for an answer, if any. */
  dueDay: number | null;
  syncError: boolean;
  reload: () => void;
  updateProfile: (patch: Partial<Pick<Profile, "fullName" | "emailUpdates" | "routineStartedAt">>) => Promise<boolean>;
  setAvatar: (photo: Blob | null) => Promise<boolean>;
  saveCheckIn: (c: CheckIn) => Promise<boolean>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
  /** Emails one reminder now. Resolves to an error message, or null when it was sent. */
  sendTestReminder: (slot: "am" | "pm") => Promise<string | null>;
}

const AccountContext = createContext<AccountValue | null>(null);

function readLink(): Link | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(LINK_KEY) ?? "null") as Link | null;
    return v && typeof v.uid === "string" && Array.isArray(v.ids) ? v : null;
  } catch {
    return null;
  }
}

function writeLink(link: Link | null) {
  try {
    if (link) window.localStorage.setItem(LINK_KEY, JSON.stringify(link));
    else window.localStorage.removeItem(LINK_KEY);
  } catch {
    // Storage blocked: the account still works for this session.
  }
}

/** On first sign-in here, a newer guest scan or a guest routine joins what the account already has. */
function bringAlong(cloud: FaceDetails, guest: FaceDetails | null): FaceDetails {
  if (!guest) return cloud;
  const newer = guest.scan && (!cloud.scan || guest.scan.timestamp > cloud.scan.timestamp);
  return { ...cloud, scan: newer ? guest.scan : cloud.scan, plan: cloud.plan ?? guest.plan, focus: cloud.focus ?? guest.focus, shelf: cloud.shelf.length ? cloud.shelf : guest.shelf };
}

const NOTHING = { preferences: null, details: null, history: [] };

export function AccountProvider({ children }: { children: ReactNode }) {
  const { ready, history, preferences, details, replaceData } = useApp();
  const [supabase] = useState(getSupabase);
  const [user, setUser] = useState<{ id: string; email: string; name: string } | null>(null);
  const [checked, setChecked] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [syncError, setSyncError] = useState(false);

  const uid = user?.id ?? null;
  const name = user?.name ?? "";
  const activeUid = useRef<string | null>(null);
  const synced = useRef<Set<string>>(new Set());
  const savedAnswers = useRef("");
  const queue = useRef<Promise<void>>(Promise.resolve());
  const local = useRef({ history, preferences, details });
  useEffect(() => {
    local.current = { history, preferences, details };
  }, [history, preferences, details]);

  // Who is signed in. Supabase must not be called inside this callback, so it only records the user.
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setChecked(true);
      setUser((prev) => {
        if (!u) return null;
        if (prev?.id === u.id && prev.email === (u.email ?? "")) return prev;
        const given = u.user_metadata?.full_name;
        return { id: u.id, email: u.email ?? "", name: typeof given === "string" ? given.slice(0, 80) : "" };
      });
      if (!u) {
        activeUid.current = null;
        setLoadedFor(null);
        setProfile(null);
        setAvatarUrl(null);
        setCheckIns([]);
        setSyncError(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // Load the account and merge it with what is on this device.
  useEffect(() => {
    if (!supabase || !uid || !ready) return;
    let active = true;
    (async () => {
      const found = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      if (found.error) throw found.error;
      let row = found.data;
      if (!row) {
        const made = await supabase.from("profiles").upsert({ id: uid, full_name: name }).select("*").single();
        if (made.error) throw made.error;
        row = made.data;
      }
      const [records, answers] = await Promise.all([
        supabase.from("records").select("id, data").eq("user_id", uid),
        supabase.from("checkins").select("*").eq("user_id", uid),
      ]);
      if (records.error) throw records.error;
      if (answers.error) throw answers.error;
      if (!active) return;

      const link = readLink();
      const mine = link?.uid === uid;
      // Data left behind by a different account must never be copied into this one.
      const here = link && !mine ? { ...NOTHING, details: null } : local.current;
      const cloud = records.data.map((r) => r.data as unknown).filter(isEntry) as HistoryEntry[];
      const keepLocal = mine && link.dirty;
      const cloudPrefs = parsePreferences(row.preferences);
      const cloudDetails = row.details ? parseDetails(row.details) : null;

      synced.current = new Set(records.data.map((r) => r.id as string));
      savedAnswers.current = JSON.stringify([cloudPrefs, cloudDetails]);
      activeUid.current = uid;
      replaceData({
        preferences: keepLocal ? here.preferences : (cloudPrefs ?? here.preferences),
        details: keepLocal ? here.details : cloudDetails && !mine ? bringAlong(cloudDetails, here.details) : (cloudDetails ?? here.details),
        history: mergeHistory(here.history, cloud, mine ? link.ids : []),
      });
      setProfile({
        fullName: row.full_name,
        avatarUpdatedAt: row.avatar_updated_at,
        routineStartedAt: row.routine_started_at,
        emailUpdates: row.email_updates,
      });
      setCheckIns(
        answers.data.map((c) => ({
          routineStartedAt: c.routine_started_at,
          day: c.day,
          followed: c.followed,
          feel: c.feel,
          note: c.note,
        })),
      );
      setLoadError(false);
      setLoadedFor(uid);
    })().catch(() => {
      if (active) setLoadError(true);
    });
    return () => {
      active = false;
    };
  }, [supabase, uid, name, ready, attempt, replaceData]);

  // Copy every later change up, one at a time and in order.
  useEffect(() => {
    if (!supabase || !uid || loadedFor !== uid) return;
    const answers = JSON.stringify([preferences, details]);
    const isDirty = answers !== savedAnswers.current;
    writeLink({ uid, ids: [...synced.current], dirty: isDirty });
    queue.current = queue.current.then(async () => {
      if (activeUid.current !== uid) return;
      try {
        const added = history.filter((e) => !synced.current.has(e.id));
        const kept = new Set(history.map((e) => e.id));
        const removed = [...synced.current].filter((id) => !kept.has(id));
        if (added.length) {
          const r = await supabase.from("records").upsert(added.map((e) => ({ user_id: uid, id: e.id, data: e })));
          if (r.error) throw r.error;
          added.forEach((e) => synced.current.add(e.id));
        }
        if (removed.length) {
          const r = await supabase.from("records").delete().eq("user_id", uid).in("id", removed);
          if (r.error) throw r.error;
          removed.forEach((id) => synced.current.delete(id));
        }
        if (answers !== savedAnswers.current) {
          const r = await supabase.from("profiles").update({ preferences, details }).eq("id", uid);
          if (r.error) throw r.error;
          savedAnswers.current = answers;
        }
        if (activeUid.current === uid) writeLink({ uid, ids: [...synced.current], dirty: false });
        setSyncError(false);
      } catch {
        setSyncError(true);
      }
    });
  }, [supabase, uid, loadedFor, history, preferences, details, attempt]);

  // Coming back online retries whatever didn't get through.
  useEffect(() => {
    if (!syncError && !loadError) return;
    const retry = () => setAttempt((n) => n + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [syncError, loadError]);

  // The profile photo is in a private bucket, so it is fetched with the person's own session.
  const avatarVersion = profile?.avatarUpdatedAt ?? null;
  useEffect(() => {
    if (!supabase || !uid || !avatarVersion) return;
    let url: string | null = null;
    let active = true;
    void supabase.storage
      .from("avatars")
      .download(`${uid}/avatar.jpg`, { cacheNonce: avatarVersion })
      .then(({ data }) => {
        if (!data || !active) return;
        url = URL.createObjectURL(data);
        setAvatarUrl(url);
      });
    return () => {
      active = false;
      setAvatarUrl(null);
      if (url) URL.revokeObjectURL(url);
    };
  }, [supabase, uid, avatarVersion]);

  const updateProfile = useCallback<AccountValue["updateProfile"]>(
    async (patch) => {
      if (!supabase || !uid) return false;
      const row: Record<string, unknown> = {};
      if (patch.fullName !== undefined) row.full_name = patch.fullName;
      if (patch.emailUpdates !== undefined) row.email_updates = patch.emailUpdates;
      if (patch.routineStartedAt !== undefined) {
        row.routine_started_at = patch.routineStartedAt;
        row.emailed_day = null;
      }
      const { error } = await supabase.from("profiles").update(row).eq("id", uid);
      if (error) return false;
      setProfile((p) => (p ? { ...p, ...patch } : p));
      return true;
    },
    [supabase, uid],
  );

  const setAvatar = useCallback<AccountValue["setAvatar"]>(
    async (photo) => {
      if (!supabase || !uid) return false;
      const path = `${uid}/avatar.jpg`;
      const bucket = supabase.storage.from("avatars");
      const stored = photo
        ? await bucket.upload(path, photo, { upsert: true, contentType: "image/jpeg" })
        : await bucket.remove([path]);
      if (stored.error) return false;
      const avatarUpdatedAt = photo ? new Date().toISOString() : null;
      const { error } = await supabase.from("profiles").update({ avatar_updated_at: avatarUpdatedAt }).eq("id", uid);
      if (error) return false;
      setProfile((p) => (p ? { ...p, avatarUpdatedAt } : p));
      return true;
    },
    [supabase, uid],
  );

  const saveCheckIn = useCallback<AccountValue["saveCheckIn"]>(
    async (c) => {
      if (!supabase || !uid) return false;
      const { error } = await supabase.from("checkins").upsert({
        user_id: uid,
        routine_started_at: c.routineStartedAt,
        day: c.day,
        followed: c.followed,
        feel: c.feel,
        note: c.note,
      });
      if (error) return false;
      setCheckIns((list) => [...list.filter((x) => x.day !== c.day || x.routineStartedAt !== c.routineStartedAt), c]);
      return true;
    },
    [supabase, uid],
  );

  /** Signing out also clears this device, so the next person here can't read the account's data. */
  const leave = useCallback(async () => {
    activeUid.current = null;
    synced.current = new Set();
    setLoadedFor(null);
    replaceData(NOTHING);
    writeLink(null);
    await supabase?.auth.signOut({ scope: "local" });
  }, [supabase, replaceData]);

  const signOut = useCallback(async () => {
    await queue.current;
    await leave();
  }, [leave]);

  const deleteAccount = useCallback(async () => {
    if (!supabase) return "Accounts aren't set up.";
    const { data } = await supabase.auth.getSession();
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` },
      });
      if (!res.ok) return ((await res.json()) as { error?: string }).error ?? "Your account couldn't be deleted. Try again.";
    } catch {
      return "Couldn't reach the server. Check your connection and try again.";
    }
    await leave();
    return null;
  }, [supabase, leave]);

  const sendTestReminder = useCallback<AccountValue["sendTestReminder"]>(
    async (slot) => {
      if (!supabase) return "Accounts aren't set up.";
      await queue.current; // so the email uses what was just saved
      const { data } = await supabase.auth.getSession();
      try {
        const res = await fetch(`/api/reminders/test?slot=${slot}`, {
          method: "POST",
          headers: { authorization: `Bearer ${data.session?.access_token ?? ""}` },
        });
        return res.ok ? null : (((await res.json()) as { error?: string }).error ?? "The email couldn't be sent.");
      } catch {
        return "Couldn't reach the server. Check your connection and try again.";
      }
    },
    [supabase],
  );

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const status: Status = !supabase
    ? "off"
    : !ready || !checked
      ? "loading"
      : !uid
        ? "guest"
        : loadedFor === uid
          ? "signedIn"
          : loadError
            ? "error"
            : "loading";

  const start = profile?.routineStartedAt ?? null;
  const latest = start && status === "signedIn" ? latestDue(daysBetween(start, localDate())) : null;
  const dueDay =
    latest !== null && !checkIns.some((c) => c.routineStartedAt === start && c.day === latest) ? latest : null;

  const value = useMemo<AccountValue>(
    () => ({
      status,
      email: user?.email ?? null,
      profile,
      avatarUrl,
      checkIns,
      dueDay,
      syncError,
      reload,
      updateProfile,
      setAvatar,
      saveCheckIn,
      signOut,
      deleteAccount,
      sendTestReminder,
    }),
    [status, user, profile, avatarUrl, checkIns, dueDay, syncError, reload, updateProfile, setAvatar, saveCheckIn, signOut, deleteAccount, sendTestReminder],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside AccountProvider");
  return ctx;
}
