"use client";
import dynamic from "next/dynamic";
import { useLayoutEffect, useRef, useState } from "react";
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
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!opened || !dialog) return;
    // Native close events stay on the dialog that closed, including nested viewers.
    const handleClose = () => {
      if (!dialog.open) open(false);
    };
    dialog.addEventListener("close", handleClose);
    dialog.showModal();
    return () => dialog.removeEventListener("close", handleClose);
  }, [opened]);

  return (
    <>
      <button
        className="open-calendar"
        aria-haspopup="dialog"
        onClick={() => open(true)}
      >
        <CalendarHeart size={18} />
        Calendar
      </button>
      {opened && (
        <dialog className="calendar-popup" ref={ref} aria-label="Our calendar">
          <button
            className="circle"
            aria-label="Close calendar"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          {preview ? (
            <Calendar dates={dates} />
          ) : (
            <SharedCalendar dates={dates} />
          )}
        </dialog>
      )}
    </>
  );
}
