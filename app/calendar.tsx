"use client";
import { useState } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";
const events: Record<string, string> = {
  "2027-01-01": "✨ Our first New Year",
  "2027-02-14": "💌 Our first Valentine’s Day",
  "2027-10-27": "🎂 Subham’s birthday",
  "2027-12-18": "🎂 Smriti’s birthday",
  "2027-12-20": "💬 One year since we met online",
  "2027-12-21": "💍 One year since Subham proposed",
  "2027-12-22": "💕 One year since Smriti said yes",
  "2027-12-31": "🥂 Our last sunset of 2027",
};
type Props = {
  dates?: Record<string, string>;
  change?: (key: string, text: string) => void;
};
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2027, i, 1).toLocaleString("en-GB", { month: "long" }),
);
function key(m: number, d: number) {
  return (
    "2027-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0")
  );
}
export default function Calendar({ dates = {}, change }: Props) {
  const [month, move] = useState(0),
    [day, select] = useState(1);
  function jump(m: number) {
    move(m);
    select(1);
  }
  const days = new Date(2027, month + 1, 0).getDate();
  const start = new Date(2027, month, 1).getDay();
  const chosen = key(month, day);
  return (
    <div className="calendar">
      <strong>Our 2027 ♡</strong>
      <div className="month">
        <button
          aria-label="Previous month"
          disabled={!month}
          onClick={() => jump(month - 1)}
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Choose month"
          value={month}
          onChange={(e) => jump(Number(e.target.value))}
        >
          {months.map((m, i) => (
            <option key={m} value={i}>
              {m}
            </option>
          ))}
        </select>
        <button
          aria-label="Next month"
          disabled={month === 11}
          onClick={() => jump(month + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="days">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = key(month, i + 1);
          const marked = events[date] || dates[date];
          return (
            <button
              key={date}
              style={!i ? { gridColumnStart: start + 1 } : undefined}
              className={marked ? "marked" : ""}
              aria-label={
                date + (marked ? " · " + (events[date] || "Personal note") : "")
              }
              aria-pressed={day === i + 1}
              onClick={() => select(i + 1)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="day-note" aria-live="polite">
        <b>
          {day} {months[month]} 2027
        </b>
        {events[chosen] && <p>{events[chosen]}</p>}
        {change ? (
          <textarea
            value={dates[chosen] || ""}
            maxLength={300}
            aria-label="Date note"
            placeholder="Write a little note or plan a date…"
            onChange={(e) => change(chosen, e.target.value)}
          />
        ) : (
          <p>
            {dates[chosen] || (!events[chosen] ? "A free day for us ♡" : "")}
          </p>
        )}
      </div>
      <small>Pink marks a special day or a note.</small>
      <div className="dates-list">
        {Object.keys({ ...events, ...dates })
          .filter((k) => events[k] || dates[k])
          .sort()
          .map((k) => (
            <button
              key={k}
              onClick={() => {
                move(Number(k.slice(5, 7)) - 1);
                select(Number(k.slice(8)));
              }}
            >
              {Number(k.slice(8))}{" "}
              {months[Number(k.slice(5, 7)) - 1].slice(0, 3)} ·{" "}
              {events[k] || dates[k]}
            </button>
          ))}
      </div>
    </div>
  );
}
