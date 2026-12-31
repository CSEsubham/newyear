"use client";
import { useEffect, useState } from "react";
import SharedCalendar from "../shared-calendar";
export default function Page() {
  const [back, link] = useState("/");
  useEffect(() => {
    const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
    if (invite && /^[a-zA-Z0-9_-]{43}$/.test(invite))
      link("/#invite=" + invite);
  }, []);
  return (
    <div className="shell">
      <main className="standalone-calendar">
        <a href={back}>← Back to the surprise</a>
        <h2>
          Our <em>calendar</em>
        </h2>
        <SharedCalendar />
      </main>
    </div>
  );
}
