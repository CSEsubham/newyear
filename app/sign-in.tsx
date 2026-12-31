"use client";
import { useState, useEffect, useRef } from "react";
import { Heart } from "lucide-react";

export default function SignIn({
  her = false,
  enter,
}: {
  her?: boolean;
  enter: (invite: string) => Promise<void>;
}) {
  const [password, pass] = useState(""),
    [confirm, repeat] = useState("");
  const [create, setup] = useState(false),
    [busy, wait] = useState(true),
    [message, say] = useState("");
  const booted = useRef(false);
  async function login(auto = false) {
    if (create && !auto && password !== confirm)
      return say("Those passwords don’t match yet.");
    wait(true);
    say("");
    try {
      const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
      const res = await fetch("/api/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(!her && !auto ? { "x-editor-password": password } : {}),
        },
        body: JSON.stringify({
          role: her ? "smriti" : "subham",
          auto,
          password: her ? password : undefined,
          invite,
          setup: create && !auto,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (her && invite) history.replaceState(null, "", location.pathname);
        await enter(data.invite || "");
        return;
      }
      if (data.status === "create") {
        setup(true);
        if (!invite)
          say("Open the private link Subham sent you to create your password.");
        return;
      }
      if (data.status === "exists") {
        setup(false);
        say("You already have a password. Sign in to continue.");
        return;
      }
      if (data.status === "invite")
        return say(
          "Open the invitation link from Subham to finish setting up.",
        );
      if (data.status === "locked") return say("Come back at midnight IST.");
      if (data.status === "wrong") {
        if (!auto) say("That password didn’t match. Try again.");
        return;
      }
      if (data.status === "short") return say("Use at least 8 characters.");
      throw Error();
    } catch {
      say("Couldn’t connect. Check the latest Supabase setup and try again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!booted.current) {
      booted.current = true;
      login(true);
    }
  }, []);
  return (
    <div className="shell">
      <main className="studio">
        <img className="hero" src="/buns.svg" alt="" />
        <h2>
          {her ? "Smriti" : "Subham"}’s <em>side</em>
        </h2>
        {busy ? (
          <p role="status">Opening your side…</p>
        ) : (
          <>
            <p>
              {create
                ? "Create a password for your editor. Your surprise stays open."
                : "Welcome back. Enter your password to continue."}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                login();
              }}
            >
              <input
                aria-label={create ? "Create password" : "Password"}
                placeholder={
                  create
                    ? "New password · 8 or more characters"
                    : "Your password"
                }
                type="password"
                autoComplete={create ? "new-password" : "current-password"}
                minLength={create ? 8 : 1}
                maxLength={128}
                required
                value={password}
                onChange={(e) => pass(e.target.value)}
              />
              {create && (
                <input
                  aria-label="Confirm password"
                  placeholder="Type it again"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => repeat(e.target.value)}
                />
              )}
              <button className="primary">
                <Heart />
                {create ? "Create password & open" : "Sign in"}
              </button>
            </form>
            <p role="status">{message}</p>
            <a href="/">Back to the surprise</a>
          </>
        )}
      </main>
    </div>
  );
}

export async function logout(her: boolean) {
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: her ? "smriti" : "subham", logout: true }),
  });
  if (res.ok) location.replace("/");
}
