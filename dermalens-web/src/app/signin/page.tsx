"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "@/components/AccountProvider";
import { Button, ButtonLink, Field, Note, Page, PageTitle, Panel, inputClass } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { UPLOADS } from "@/lib/realistic";

const RESEND_SECONDS = 60;

function explain(error: { message: string; status?: number; code?: string }): string {
  if (error.code === "otp_disabled" || /signups? not allowed/i.test(error.message)) {
    return "There's no account for this email yet. Choose Sign up to make one.";
  }
  if (error.status === 429) return "Too many codes were requested. Wait a minute, then try again.";
  if (error.code === "otp_expired" || error.status === 403) return "That code is wrong or has expired. Check it, or send a new one.";
  if (error.code === "email_address_not_authorized" || (error.status ?? 0) >= 500) {
    return "The code couldn't be emailed. Please try again later.";
  }
  return "That didn't work. Check your connection and try again.";
}

/** Sign in or sign up with a one-time code sent by email. There are no passwords. */
export default function SignInPage() {
  const { status } = useAccount();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "signedIn") router.replace("/profile");
  }, [status, router]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  if (status === "off") {
    return (
      <Page>
        <PageTitle lead="You can still scan, get a routine and save summaries on this device.">Accounts aren&rsquo;t available yet</PageTitle>
        <ButtonLink href="/">Back to home</ButtonLink>
      </Page>
    );
  }

  const send = async () => {
    const supabase = getSupabase();
    if (!supabase || busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter your full email address, like name@example.com.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: e } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: mode === "up",
        data: mode === "up" ? { full_name: name.trim() } : undefined,
        emailRedirectTo: `${window.location.origin}/signin`,
      },
    });
    setBusy(false);
    if (e) {
      setError(explain(e));
      return;
    }
    setCode("");
    setStep("code");
    setWait(RESEND_SECONDS);
  };

  const verify = async () => {
    const supabase = getSupabase();
    if (!supabase || busy) return;
    if (code.length < 6) {
      setError("Enter the whole code from the email.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
    setBusy(false);
    if (e) setError(explain(e));
  };

  return (
    <Page>
      <div className="mx-auto max-w-[30rem]">
        <Panel className="sm:p-9">
          {step === "email" ? (
            <>
              <div className="mb-7 grid grid-cols-2 gap-1 rounded-full bg-sunk p-1" role="group" aria-label="Sign in or sign up">
                {(["in", "up"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => {
                      setMode(m);
                      setError("");
                    }}
                    className={`min-h-12 rounded-full font-bold ${mode === m ? "bg-primary text-on-primary" : ""}`}
                  >
                    {m === "in" ? "Sign in" : "Sign up"}
                  </button>
                ))}
              </div>
              <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em]">
                {mode === "in" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-1.5 mb-6 text-muted">We&rsquo;ll email you a code. No password needed.</p>
              <form
                noValidate
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                {mode === "up" ? (
                  <Field id="name" label="Name" hint="Optional">
                    <input id="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                  </Field>
                ) : null}
                <Field id="email" label="Email address" error={error}>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby="email-note"
                    className={inputClass}
                  />
                </Field>
                <Button type="submit" className="min-h-14 w-full" disabled={busy}>
                  {busy ? "Sending…" : "Email me a code"}
                </Button>
              </form>
              <Note className="mt-6">
                Signing in copies your answers, face details and saved summaries from this device to your account, stored
                online with Supabase. Face scan photos are {UPLOADS}. You can delete your account at any time.
              </Note>
            </>
          ) : (
            <>
              <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em]">Check your email</h1>
              <p className="mt-1.5 mb-6 text-muted">
                Sent to <span className="font-semibold break-words text-ink">{email.trim()}</span>. Enter the code, or open the link if the
                email has one. Check your spam folder if it isn&rsquo;t there.
              </p>
              <form
                noValidate
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verify();
                }}
              >
                <Field id="code" label="Code from the email" error={error}>
                  <input
                    id="code"
                    ref={codeRef}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={10}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    aria-invalid={Boolean(error)}
                    aria-describedby="code-note"
                    className={`${inputClass} tabular text-[1.5rem] font-bold tracking-[0.2em]`}
                  />
                </Field>
                <Button type="submit" className="min-h-14 w-full" disabled={busy || status === "loading"}>
                  {busy || status === "loading" ? "Checking…" : mode === "in" ? "Sign in" : "Create account"}
                </Button>
              </form>
              <div className="mt-4 flex flex-wrap justify-between gap-2">
                <Button
                  variant="quiet"
                  onClick={() => {
                    setStep("email");
                    setError("");
                  }}
                >
                  Change email
                </Button>
                <Button variant="quiet" disabled={wait > 0 || busy} onClick={() => void send()}>
                  <span className="tabular">{wait > 0 ? `New code in ${wait}s` : "Send a new code"}</span>
                </Button>
              </div>
            </>
          )}
        </Panel>
      </div>
    </Page>
  );
}
