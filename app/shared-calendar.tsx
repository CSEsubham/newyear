"use client";
import { useEffect, useState } from "react";
import Calendar from "./calendar";
import Memories from "./memories";

export default function SharedCalendar({
  dates,
}: {
  dates?: Record<string, string>;
}) {
  const [role, identify] = useState<
    "smriti" | "subham" | "pending" | "guest" | "offline"
  >("pending");
  const [mode, show] = useState<"calendar" | "all" | "dates">("calendar");
  const [busy, wait] = useState(false);
  const [hash, save] = useState("");
  useEffect(() => {
    let active = true;
    const invite = new URLSearchParams(window.location.hash.slice(1)).get(
      "invite",
    );
    if (invite && /^[a-zA-Z0-9_-]{43}$/.test(invite)) save("#invite=" + invite);
    fetch("/api/calendar-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite }),
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const { role } = await res.json();
        if (active) {
          identify(role || "guest");
          if (!role)
            show((current) => (current === "calendar" ? "dates" : current));
        }
      })
      .catch(() => {
        if (active) {
          identify("offline");
          show((current) => (current === "calendar" ? "dates" : current));
        }
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="shared-calendar studio">
      <div className="journal-modes">
        <button
          aria-pressed={mode === "calendar"}
          onClick={() => show("calendar")}
        >
          Calendar
        </button>
        <button aria-pressed={mode === "all"} onClick={() => show("all")}>
          All pics
        </button>
        <button
          disabled={busy}
          aria-pressed={mode === "dates"}
          onClick={() => show("dates")}
        >
          Our 2027
        </button>
      </div>
      {mode === "dates" ? (
        <Calendar dates={dates} />
      ) : role === "pending" ? (
        <p role="status">Opening our photos…</p>
      ) : role === "guest" || role === "offline" ? (
        <>
          <strong>Our private photos ♡</strong>
          <p>
            {role === "offline"
              ? "Couldn’t connect to the album. Please try again."
              : "Open your private invitation or sign in to see your pictures."}
          </p>
          <a className="primary" href={"/smriti" + (hash || "#memories")}>
            Smriti’s side
          </a>
          <a className="no" href="/subham#memories">
            Subham’s side
          </a>
        </>
      ) : (
        <Memories
          reverse={role === "smriti"}
          onBusy={wait}
          gallery={{
            all: mode === "all",
            showAll: (all) => show(all ? "all" : "calendar"),
          }}
        />
      )}
    </div>
  );
}
