"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { CalendarHeart, X } from "lucide-react";
const loading = () => <p role="status">Opening calendar…</p>;
const Calendar = dynamic(() => import("./calendar"), { loading });
const SharedCalendar = dynamic(() => import("./shared-calendar"), { loading });
export function CalendarButton({
  dates,
  preview,
}: {
  dates?: Record<string, string>;
  preview: boolean;
}) {
  const [opened, open] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="open-calendar"
        onClick={() => {
          open(true);
          ref.current?.showModal();
        }}
      >
        <CalendarHeart size={18} />
        Calendar
      </button>
      <dialog
        className="calendar-popup"
        ref={ref}
        aria-label="Our calendar"
        onClose={() => open(false)}
      >
        <button
          className="circle"
          aria-label="Close calendar"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        {opened &&
          (preview ? (
            <Calendar dates={dates} />
          ) : (
            <SharedCalendar dates={dates} />
          ))}
      </dialog>
    </>
  );
}
