import { useCouple } from "./couple";
import { useState } from "react";
import { weddingQuestions } from "./wedding-questions";

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 52 }, (_, i) => (
        <span
          key={i}
          style={{
            left: ((i * 37) % 99) + "%",
            animationDelay: ((i * 13) % 22) / 15 + "s",
            animationDuration: 2.2 + ((i * 19) % 15) / 10 + "s",
            color: ["#ee7099", "#78bc91", "#ffc347", "#bd96ee"][i % 4],
          }}
        >
          {i % 7 === 0 ? "💗" : i % 5 === 0 ? "✨" : "▰"}
        </span>
      ))}
    </div>
  );
}

export default function Wedding({
  next,
  preview,
}: {
  next: () => void;
  preview: boolean;
}) {
  const { sender, recipient, reverse, replyHeaders } = useCouple();
  const [choices, set] = useState<string[]>([]);
  const [date, pick] = useState("");
  const [custom, show] = useState(false);
  const [status, note] = useState("");
  const index = choices.length;
  const question = weddingQuestions[index];
  function answer(value: string) {
    set([...choices, value]);
    show(false);
    window.scrollTo(0, 0);
  }
  async function send() {
    if (preview) {
      next();
      return;
    }
    note("sending");
    try {
      const res = await fetch("/api/answers", {
        method: "POST",
        headers: replyHeaders,
        body: JSON.stringify({ wedding: choices }),
      });
      if (!res.ok) throw Error();
      note("sent");
    } catch {
      note("failed");
    }
  }
  return (
    <div className="wedding">
      <Confetti />
      {question ? (
        <div key={index} aria-live="polite">
          {index === 0 ? (
            <>
              <div className="ring" aria-hidden="true">
                💍
              </div>
              <h2>
                {reverse ? "HE" : "SHE"} SAID <em>YESSS!</em> 🥹
              </h2>
              <p>
                {recipient}, I’m trying to act normal but I’ve already practised
                signing “your {reverse ? "wife" : "husband"}” six times. 😭
              </p>
            </>
          ) : (
            <strong>
              {index === 1
                ? "📅 Okay, I’ll tell the bunnies to save the date!"
                : "🕺 Excellent. One last very serious decision…"}
            </strong>
          )}
          <h3>
            {reverse ? question.prompt.replace("🤵", "👰") : question.prompt}
          </h3>
          {question.options.map((o) => (
            <button key={o} className="choice" onClick={() => answer(o)}>
              {reverse
                ? o.replace("Smriti", "Subham").replace("kurta", "lehenga")
                : o}
            </button>
          ))}
          {index === 0 &&
            (custom ? (
              <div className="date-pick">
                <input
                  aria-label="Pick our wedding date"
                  type="date"
                  min="2027-01-01"
                  value={date}
                  onChange={(e) => pick(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!date || date < "2027-01-01"}
                  onClick={() =>
                    answer(
                      "📅 " +
                        new Date(date + "T00:00:00").toLocaleDateString(
                          "en-GB",
                          { day: "numeric", month: "long", year: "numeric" },
                        ),
                    )
                  }
                >
                  Save the date 💕
                </button>
              </div>
            ) : (
              <button className="choice" onClick={() => show(true)}>
                📅 I have a date in mind
              </button>
            ))}
        </div>
      ) : (
        <>
          <Confetti />
          <div className="ring" aria-hidden="true">
            🥂
          </div>
          <h2>
            Smriti &amp; <em>Subham</em>
          </h2>
          <article className="invitation">
            <strong>💌 Our very unofficial wedding plan</strong>
            {choices.map((a, i) => (
              <div key={i}>
                <small>{weddingQuestions[i].label}</small>
                {a}
              </div>
            ))}
          </article>
          {status === "sent" ? (
            <>
              <p>Sent to {sender}! Still blushing. 🤭</p>
              <button className="primary" onClick={next}>
                Our first engagement photos 📸
              </button>
            </>
          ) : (
            <>
              <p>
                Two days from hello to yes. Somehow we planned a wedding even
                faster. 😂
              </p>
              {status === "failed" && (
                <p role="alert">
                  Couldn’t send our plan. Try again or continue to the booth.
                </p>
              )}
              <button
                className="primary"
                disabled={status === "sending"}
                onClick={send}
              >
                {preview
                  ? "Preview photo booth 📸"
                  : status === "sending"
                    ? "Sending…"
                    : "Send our plan to " + sender + " 💌"}
              </button>
              {!preview && (
                <button
                  disabled={status === "sending"}
                  className="no"
                  onClick={next}
                >
                  Continue without sending
                </button>
              )}
            </>
          )}
        </>
      )}
      {index > 0 && status !== "sent" && (
        <button
          className="no"
          disabled={status === "sending"}
          onClick={() => {
            set(choices.slice(0, -1));
            note("");
          }}
        >
          ← Change my last answer
        </button>
      )}
    </div>
  );
}
