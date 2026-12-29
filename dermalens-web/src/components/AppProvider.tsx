"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CATEGORIES, INGREDIENTS_BY_ID } from "@/lib/catalogue";
import { generateRoutine } from "@/lib/routine";
import { summaryLines } from "@/lib/analysis/engine";
import { AnalysisCancelled, analyse } from "@/lib/analysis/pipeline";
import type { Backup } from "@/lib/backup";
import { EMPTY_DETAILS, parseDetails, type FaceDetails } from "@/lib/details";
import {
  DEFAULT_PREFERENCES,
  DEFAULT_SETTINGS,
  INDICATOR_TEXT,
  type AnalysisResult,
  type AnalysisStage,
  type HistoryEntry,
  type Preferences,
  type QualityIssue,
  type Routine,
  type Settings,
} from "@/lib/types";
import { MAX_QUANTITY, bagTotal, parseBag, type Bag, type DemoOrder } from "@/lib/store";

// Everything here lives in this browser. Settings, answers and opt-in text summaries go to
// localStorage; the photo only ever exists in memory and is dropped on clear().
// AccountProvider copies answers, details and summaries to an account when someone signs in.

const KEYS = {
  settings: "dermalens.settings.v1",
  preferences: "dermalens.preferences.v1",
  history: "dermalens.history.v1",
  today: "dermalens.today.v1",
  details: "dermalens.details.v1",
  bag: "dermalens.bag.v1",
  orders: "dermalens.orders.v1",
} as const;

export type AnalysisState =
  | { status: "idle" }
  | { status: "processing"; stage: AnalysisStage; image?: HTMLCanvasElement }
  | { status: "rejected"; issues: QualityIssue[] }
  | { status: "completed"; result: AnalysisResult; image: HTMLCanvasElement; saved: boolean }
  | { status: "failed"; message: string };

/** Which routine steps were ticked, and on which local day. */
interface TodayLog {
  date: string;
  steps: string[];
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

interface AppContextValue {
  ready: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  preferences: Preferences | null;
  savePreferences: (p: Preferences) => void;
  details: FaceDetails;
  saveDetails: (d: FaceDetails) => void;
  /** Swaps in an account's data on sign-in, or clears it on sign-out. */
  replaceData: (data: Backup) => void;
  routine: Routine;
  history: HistoryEntry[];
  deleteHistoryEntry: (id: string) => void;
  deleteAllHistory: () => void;
  deleteAllData: () => void;
  doneToday: string[];
  toggleStep: (id: string) => void;
  restore: (backup: Backup) => void;
  /** Demo store: product id to quantity. */
  bag: Bag;
  setQuantity: (id: string, quantity: number) => void;
  orders: DemoOrder[];
  placeDemoOrder: () => void;
  analysis: AnalysisState;
  startAnalysis: (load: () => Promise<HTMLCanvasElement | null>) => void;
  cancelAnalysis: () => void;
  clearAnalysis: () => void;
  saveSummary: () => void;
  reduceMotion: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app keeps working for this session.
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [details, setDetails] = useState<FaceDetails>(EMPTY_DETAILS);
  const [today, setToday] = useState<TodayLog>({ date: "", steps: [] });
  const [bag, setBag] = useState<Bag>({});
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: "idle" });
  const [systemReduce, setSystemReduce] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    // Hydrate from storage once, on the client.
    /* eslint-disable react-hooks/set-state-in-effect */
    setSettings({ ...DEFAULT_SETTINGS, ...(read<Settings>(KEYS.settings) ?? {}) });
    setPreferences(read<Preferences>(KEYS.preferences));
    setHistory(read<HistoryEntry[]>(KEYS.history) ?? []);
    setDetails(parseDetails(read(KEYS.details)) ?? EMPTY_DETAILS);
    setBag(parseBag(read(KEYS.bag)));
    setOrders(read<DemoOrder[]>(KEYS.orders) ?? []);
    const log = read<TodayLog>(KEYS.today);
    if (log?.date === todayKey() && Array.isArray(log.steps)) setToday(log);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.text = settings.textSize;
  }, [ready, settings.theme, settings.textSize]);

  const toggleStep = useCallback((id: string) => {
    setToday((prev) => {
      const date = todayKey();
      const steps = prev.date === date ? prev.steps : []; // a new day starts empty
      const next = { date, steps: steps.includes(id) ? steps.filter((s) => s !== id) : [...steps, id] };
      write(KEYS.today, next);
      return next;
    });
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setBag((prev) => {
      const next = parseBag({ ...prev, [id]: Math.min(MAX_QUANTITY, quantity) });
      write(KEYS.bag, next);
      return next;
    });
  }, []);

  /** No payment, address or request: the order is only a note in this browser. */
  const placeDemoOrder = useCallback(() => {
    const lines = Object.entries(bag).map(([id, quantity]) => ({ id, quantity }));
    if (!lines.length) return;
    const next = [{ id: `DEMO-${Date.now().toString(36).toUpperCase()}`, timestamp: Date.now(), lines, total: bagTotal(bag) }, ...orders];
    setOrders(next);
    write(KEYS.orders, next);
    setBag({});
    write(KEYS.bag, null);
  }, [bag, orders]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (next.photoAnalysisAllowed && !next.adultConfirmed) next.photoAnalysisAllowed = false;
      write(KEYS.settings, next);
      return next;
    });
  }, []);

  const savePreferences = useCallback((p: Preferences) => {
    setPreferences(p);
    write(KEYS.preferences, p);
  }, []);

  const saveDetails = useCallback((d: FaceDetails) => {
    setDetails(d);
    write(KEYS.details, d);
  }, []);

  const replaceData = useCallback((data: Backup) => {
    setPreferences(data.preferences);
    write(KEYS.preferences, data.preferences);
    setDetails(data.details ?? EMPTY_DETAILS);
    write(KEYS.details, data.details);
    setHistory(data.history);
    write(KEYS.history, data.history);
  }, []);

  const routine = useMemo(() => {
    const suitable = CATEGORIES.filter((c) => !c.ingredientIds.some((i) => details.avoid.includes(i)));
    const made = generateRoutine(preferences ?? DEFAULT_PREFERENCES, suitable);
    if (!details.avoid.length) return made;
    const names = details.avoid.map((i) => INGREDIENTS_BY_ID[i]?.name ?? i).join(", ");
    const note = `You asked to avoid ${names}, so product types that typically contain them are left out. Formulas vary, so always check the label.`;
    const extra = [note];
    if (!made.morning.some((s) => s.role === "SUNSCREEN" && s.category)) {
      extra.push("Every sunscreen type in our list contains something you avoid. Sunscreen still matters, so ask a pharmacist which one could suit you.");
    }
    return { ...made, cautions: [...extra, ...made.cautions] };
  }, [preferences, details.avoid]);

  const persistHistory = (next: HistoryEntry[]) => {
    write(KEYS.history, next);
    return next;
  };

  const deleteHistoryEntry = useCallback((id: string) => {
    setHistory((h) => persistHistory(h.filter((e) => e.id !== id)));
  }, []);

  const deleteAllHistory = useCallback(() => setHistory(() => persistHistory([])), []);

  // Restoring brings back answers and summaries only; consent is always given afresh.
  const restore = useCallback((backup: Backup) => {
    if (backup.preferences) {
      setPreferences(backup.preferences);
      write(KEYS.preferences, backup.preferences);
    }
    if (backup.details) {
      setDetails(backup.details);
      write(KEYS.details, backup.details);
    }
    setHistory((h) => {
      const known = new Set(h.map((e) => e.id));
      const merged = [...h, ...backup.history.filter((e) => !known.has(e.id))];
      return persistHistory(merged.sort((a, b) => b.timestamp - a.timestamp));
    });
  }, []);

  const cancelAnalysis = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setAnalysis({ status: "idle" });
  }, []);

  const clearAnalysis = cancelAnalysis;

  const startAnalysis = useCallback((load: () => Promise<HTMLCanvasElement | null>) => {
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    setAnalysis({ status: "processing", stage: "PREPARING" });
    (async () => {
      try {
        const canvas = await load();
        if (ac.signal.aborted) return;
        if (!canvas) {
          setAnalysis({ status: "rejected", issues: ["UNSUPPORTED_IMAGE"] });
          return;
        }
        const outcome = await analyse(
          canvas,
          (stage) => {
            if (!ac.signal.aborted) setAnalysis({ status: "processing", stage, image: canvas });
          },
          ac.signal,
        );
        if (ac.signal.aborted) return;
        if (outcome.kind === "rejected") {
          canvas.width = 0; // release pixels
          setAnalysis({ status: "rejected", issues: outcome.issues });
        } else {
          setAnalysis({ status: "completed", result: outcome.result, image: canvas, saved: false });
        }
      } catch (e) {
        if (e instanceof AnalysisCancelled || ac.signal.aborted) return;
        // No fabricated result on error, and nothing sensitive logged.
        setAnalysis({
          status: "failed",
          message:
            "The analysis couldn't run on this photo, so no result was produced. You can try another photo or use your questionnaire routine.",
        });
      }
    })();
  }, []);

  const saveSummary = useCallback(() => {
    if (analysis.status !== "completed" || analysis.saved) return;
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      qualityStatus: analysis.result.quality.fair ? "Usable photo, light or sharpness not ideal" : "Passed quality checks",
      indicators: summaryLines(analysis.result, INDICATOR_TEXT),
      limitations: analysis.result.limitations,
      algorithmVersion: analysis.result.algorithmVersion,
    };
    setHistory((h) => persistHistory([entry, ...h.filter((e) => e.id !== entry.id)]));
    setAnalysis({ ...analysis, saved: true });
  }, [analysis]);

  const deleteAllData = useCallback(() => {
    controller.current?.abort();
    Object.values(KEYS).forEach((k) => write(k, null));
    setAnalysis({ status: "idle" });
    setHistory([]);
    setBag({});
    setOrders([]);
    setPreferences(null);
    setDetails(EMPTY_DETAILS);
    setToday({ date: "", steps: [] });
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value: AppContextValue = {
    ready,
    settings,
    updateSettings,
    preferences,
    savePreferences,
    details,
    saveDetails,
    replaceData,
    routine,
    history,
    deleteHistoryEntry,
    deleteAllHistory,
    deleteAllData,
    doneToday: today.steps,
    toggleStep,
    restore,
    bag,
    setQuantity,
    orders,
    placeDemoOrder,
    analysis,
    startAnalysis,
    cancelAnalysis,
    clearAnalysis,
    saveSummary,
    reduceMotion: systemReduce || settings.reduceMotion,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function canScan(s: Settings): boolean {
  return s.photoAnalysisAllowed && s.adultConfirmed && !s.rulesOnlyMode;
}
