"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import {
  requestAdminSignIn,
  verifyAdminSignIn,
  type AdminLoginState,
} from "@/app/shop/admin/login/actions";

const initialAdminLoginState: AdminLoginState = {
  message: "",
  submitted: false,
};

export function AdminLoginForm() {
  const [requestState, setRequestState] = useState<AdminLoginState>(initialAdminLoginState);
  const [verifyState, verifyAction, isVerifyPending] = useActionState(
    verifyAdminSignIn,
    initialAdminLoginState,
  );
  const [isRequestPending, startRequest] = useTransition();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startRequest(async () => {
      const nextState = await requestAdminSignIn(requestState, formData);
      setRequestState(nextState);
      if (nextState.submitted && nextState.email) {
        setEmail(nextState.email);
        setCode("");
        setStep("code");
      }
    });
  }

  const isPending = isRequestPending || isVerifyPending;

  return (
    <div className="admin-login-flow">
      {step === "email" ? (
        <form onSubmit={handleRequest} className="admin-login-form">
          <label htmlFor="admin-email">Owner email address</label>
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your pre-provisioned owner email"
          />
          <button className="button button-primary" type="submit" disabled={isPending}>
            {isRequestPending ? "Sending email…" : "Send sign-in email"}
          </button>
          {requestState.message ? (
            <p role="status" aria-live="polite" className={requestState.submitted ? "admin-login-success" : "admin-login-error"}>
              {requestState.message}
            </p>
          ) : null}
        </form>
      ) : (
        <div className="admin-login-code-step">
          <div className="admin-login-code-heading">
            <span className="admin-login-step">STEP 2 OF 2</span>
            <h2>Check your inbox</h2>
            <p>We sent a sign-in email to <strong>{email}</strong>. Enter the eight-digit code from the latest email. When a sign-in link is included instead, you can click that link to finish signing in.</p>
          </div>
          <form action={verifyAction} className="admin-login-form admin-login-verify-form">
            <input type="hidden" name="email" value={email} />
            <label htmlFor="admin-code">Eight-digit sign-in code</label>
            <input
              id="admin-code"
              name="token"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              minLength={8}
              maxLength={8}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="00000000"
              aria-describedby="admin-code-help"
            />
            <small id="admin-code-help">Use the newest code only. Each code works once and expires.</small>
            <button className="button button-primary" type="submit" disabled={isPending || code.length !== 8}>
              {isVerifyPending ? "Verifying code…" : "Verify code and sign in"}
            </button>
            {verifyState.message ? (
              <p role="alert" aria-live="polite" className="admin-login-error">
                {verifyState.message}
              </p>
            ) : null}
          </form>
          <div className="admin-login-code-actions">
            <form onSubmit={handleRequest}>
              <input type="hidden" name="email" value={email} />
              <button className="admin-login-text-button" type="submit" disabled={isPending}>
                {isRequestPending ? "Resending…" : "Resend sign-in email"}
              </button>
            </form>
            <button
              className="admin-login-text-button"
              type="button"
              disabled={isPending}
              onClick={() => {
                setCode("");
                setStep("email");
              }}
            >
              Use a different email
            </button>
          </div>
          {requestState.message ? <p role="status" className="admin-login-success">{requestState.message}</p> : null}
        </div>
      )}
    </div>
  );
}
