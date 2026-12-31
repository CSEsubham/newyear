import { useCouple } from "./couple";
import { useState } from "react";
import Wedding from "./wedding";
import { Heart } from "lucide-react";

export default function Proposal({
  question,
  next,
  preview,
}: {
  question: string;
  next: () => void;
  preview: boolean;
}) {
  const { sender, recipient, reverse, replyHeaders } = useCouple();
  const [asking, ask] = useState(false);
  const [reason, write] = useState("");
  const [state, note] = useState("");
  async function send() {
    if (!reason.trim() || preview || state === "sending") return;
    note("sending");
    try {
      const res = await fetch("/api/answers", {
        method: "POST",
        headers: replyHeaders,
        body: JSON.stringify({ reason: reason.trim() }),
      });
      if (!res.ok) throw Error();
      note("sent");
    } catch {
      note("failed");
    }
  }
  if (state === "yes") return <Wedding next={next} preview={preview} />;
  if (!asking)
    return (
      <>
        <img className="hero" src="/buns.svg" alt="" />
        <h2>{question}</h2>
        <p>One tiny question…</p>
        <button
          className="primary"
          onClick={() => {
            note("yes");
            window.scrollTo(0, 0);
          }}
        >
          Yes, forever! <Heart size={19} />
        </button>
        <button className="no" onClick={() => ask(true)}>
          No
        </button>
      </>
    );
  if (state === "sent" || state === "skipped")
    return (
      <>
        <img className="hero" src="/buns.svg" alt="" />
        <h2>
          HMPH! 😤 <em>You’re mineeeee!</em>
        </h2>
        <p>Nice try, {recipient}. You can’t click “No” twice!</p>
        <strong>Love, {sender} ♡</strong>
        {state === "sent" && (
          <small role="status">Message sent to {sender} ♡</small>
        )}
        <button
          className="no"
          disabled
          style={{ textDecoration: "line-through", opacity: 0.6 }}
        >
          No
        </button>
        <button className="primary" onClick={next}>
          Go to the photo booth
        </button>
      </>
    );
  return (
    <div className="reason">
      <h2>
        Why no, <em>{recipient}?</em>
      </h2>
      <p>The bunnies are all ears. You can tell me, or keep it to yourself.</p>
      <textarea
        autoFocus
        aria-label="Your reason"
        placeholder={"Dear " + sender + "…"}
        maxLength={500}
        rows={4}
        value={reason}
        onChange={(e) => write(e.target.value)}
      />
      {preview ? (
        <p>Preview only · Nothing will be sent.</p>
      ) : (
        <button
          className="primary"
          disabled={!reason.trim() || state === "sending"}
          onClick={send}
        >
          {state === "sending" ? "Sending…" : "Send to " + sender}
        </button>
      )}
      {state === "failed" && (
        <p role="alert">
          Couldn’t send. Try again or continue without sending.
        </p>
      )}
      <button
        className={preview ? "primary" : "no"}
        disabled={state === "sending"}
        onClick={() => note("skipped")}
      >
        {preview
          ? "Preview " + sender + "’s reply"
          : "Continue without sending"}
      </button>
      <button
        className="no"
        disabled={state === "sending"}
        onClick={() => ask(false)}
      >
        Back to the question
      </button>
    </div>
  );
}
