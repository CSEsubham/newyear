"use client";
import { useState, useEffect, useRef } from "react";
import {
  LockKeyhole,
  Heart,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MailOpen,
  Stars,
} from "lucide-react";
import { Couple, useCouple } from "./couple";
import { CalendarButton } from "./calendar-button";
import Player from "./player";
import dynamic from "next/dynamic";

import { Story, youtubeId } from "./story";
const loading = () => <p role="status">Opening…</p>;
const Booth = dynamic(() => import("./booth"), { loading });
const Proposal = dynamic(() => import("./proposal"), { loading });

function Welcome({ recipient }: { recipient: string }) {
  return (
    <>
      <img
        className="hero"
        width={400}
        height={250}
        fetchPriority="high"
        src="/buns.svg"
        alt=""
      />
      <h1>
        Happy New Year, <em>{recipient}!</em>
      </h1>
      <p>Our first New Year together. Here’s to a whole year of us.</p>
    </>
  );
}
function Quiz({
  story,
  next,
  preview,
}: {
  story: Story;
  next: () => void;
  preview: boolean;
}) {
  const { sender, reverse, replyHeaders } = useCouple();
  const [answers, set] = useState<number[]>([]);
  const [index, move] = useState(0);
  const [state, note] = useState("");
  const q = story.quiz[index];
  const selected = answers[index];
  async function advance() {
    if (index < story.quiz.length - 1) {
      move(index + 1);
      return;
    }
    if (preview || state === "failed") {
      next();
      return;
    }
    note("sending");
    try {
      const res = await fetch("/api/answers", {
        method: "POST",
        headers: replyHeaders,
        body: JSON.stringify(answers),
      });
      if (!res.ok) throw Error();
      next();
    } catch {
      note("failed");
    }
  }
  return (
    <div className="quiz">
      <strong>
        Question {index + 1} of {story.quiz.length}
      </strong>
      <h2>
        How well do <em>you know us?</em>
      </h2>
      <p>{q.prompt}</p>
      {q.options.map((o, i) => (
        <button
          className="choice"
          key={i}
          aria-pressed={selected === i}
          disabled={selected !== undefined}
          onClick={() => set([...answers, i])}
        >
          {o}
        </button>
      ))}
      {selected !== undefined && (
        <>
          <article aria-live="polite">
            {selected === q.correct ? (
              "Correct! " + sender + " is doing a tiny victory dance."
            ) : (
              <>
                Sad {sender} 🥲{" "}
                {
                  [
                    "There goes the mysterious dating profile.",
                    "Someone’s filing a complaint with the bunny department.",
                    "Someone needs three business days and a hug to recover.",
                  ][index]
                }
                <strong>My answer was “{q.options[q.correct]}”</strong>
              </>
            )}
          </article>
          {state === "failed" && (
            <p>Couldn’t send the answers. You can still open the surprise.</p>
          )}
          <button
            className="primary"
            disabled={state === "sending"}
            onClick={advance}
          >
            {index < 2
              ? "Next question"
              : state === "failed" || preview
                ? "Continue"
                : state === "sending"
                  ? "Sending…"
                  : "Send answers to " + sender}{" "}
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
function Clock({ remaining }: { remaining: number }) {
  const [seconds, set] = useState(Math.ceil(remaining / 1000));
  useEffect(() => {
    let end = performance.now() + remaining,
      gone = false;
    async function sync() {
      try {
        const { remaining } = await (
          await fetch("/api/time", { cache: "no-store" })
        ).json();
        if (gone) return;
        if (!remaining) location.reload();
        else end = performance.now() + remaining;
      } catch {}
    }
    sync();
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      set(left);
      if (!left) sync();
    }, 1000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [remaining]);
  return (
    <>
      <img
        className="hero"
        width={400}
        height={250}
        fetchPriority="high"
        src="/buns.svg"
        alt="Two bunnies holding a love letter"
      />
      <h1>
        Meet me at <em>midnight</em>
      </h1>
      <p>Smriti, our first New Year together starts here.</p>
      <div className="clock" role="timer">
        {[
          Math.floor(seconds / 3600),
          Math.floor(seconds / 60) % 60,
          seconds % 60,
        ].map((n, i) => (
          <div key={i}>
            <b>{String(n).padStart(2, "0")}</b>
            {["Hours", "Minutes", "Seconds"][i]}
          </div>
        ))}
      </div>
      <button className="primary lock" disabled>
        <LockKeyhole size={18} />
        Unlocks at midnight
      </button>
      <small>1 January 2027 · 12:00 AM IST</small>
    </>
  );
}

export default function Gift({
  remaining,
  story: providedStory,
  preview = false,
  reverse = false,

  editMusic,
}: {
  remaining: number;
  story?: Story;
  preview?: boolean;
  reverse?: boolean;

  editMusic?: () => void;
}) {
  const [loaded, setLoaded] = useState<Story>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const story = providedStory ?? loaded;
  useEffect(() => {
    if (providedStory || remaining > 0 || preview || reverse) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/gift", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Gift unavailable");
        const data = await response.json();
        if (!controller.signal.aborted) setLoaded(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [providedStory, remaining, preview, reverse, attempt]);
  const sender = reverse ? "Smriti" : "Subham",
    recipient = reverse ? "Subham" : "Smriti";
  const [step, go] = useState(0),
    [photo, show] = useState(0);
  const [editorLink, setLink] = useState("/smriti");
  useEffect(() => {
    if (preview || reverse) return;
    const invite = new URLSearchParams(window.location.hash.slice(1)).get(
      "invite",
    );
    if (invite && /^[a-zA-Z0-9_-]{43}$/.test(invite))
      setLink("/smriti#invite=" + invite);
  }, [preview, reverse]);
  const [recording, record] = useState(false);
  const song = useRef<HTMLAudioElement>(null);
  function playClip() {
    if (!recording && song.current?.paused) song.current.play().catch(() => {});
  }
  const voice = useRef<HTMLAudioElement>(null);
  const memory = story?.memories[photo];
  function next() {
    if (step === 0) {
      if (voice.current) {
        song.current?.pause();
        voice.current.play().catch(playClip);
      } else playClip();
    }
    go(step + 1);
    window.scrollTo(0, 0);
  }
  const touch = useRef(0);
  return (
    <Couple.Provider value={{ reverse }}>
      <div
        className={
          story && (story.clip || youtubeId(story.song) || editMusic)
            ? "shell with-player"
            : "shell"
        }
      >
        <header>
          <span>
            <svg
              width="34"
              height="32"
              viewBox="0 0 36 32"
              fill="#ffe0e7"
              stroke="#34654d"
              strokeWidth="1.8"
            >
              <g transform="rotate(-10 18 16)">
                <rect x="2" y="6" width="32" height="22" rx="4" />
                <path d="M3 8l15 12L33 8M4 26l10 -9m18 9 -10 -9" />
                <path
                  fill="#fa84a2"
                  stroke="#d76682"
                  d="M18 22Q7 14 13 12Q16 11 18 14Q22 9 25 14Q26 17 18 22Z"
                />
              </g>
            </svg>
            For {recipient}
          </span>
          <CalendarButton dates={story?.dates} preview={preview} />
          {!preview && !reverse && (
            <div className="editor-links">
              {remaining === 0 && (
                <a className="editor-link" href={editorLink}>
                  Smriti’s side
                </a>
              )}
              <a className="editor-link" href="/subham">
                Subham’s side
              </a>
            </div>
          )}
        </header>
        <div className="garland" />
        <div className="garland right" />
        <main>
          {remaining > 0 ? (
            <Clock remaining={remaining} />
          ) : !story ? (
            <>
              <nav aria-hidden="true" />
              <section>
                <Welcome recipient={recipient} />
                <button
                  className="primary"
                  disabled={!failed}
                  onClick={() => {
                    setFailed(false);
                    retry((n) => n + 1);
                  }}
                >
                  {failed
                    ? "Couldn’t open your surprise. Try again"
                    : "Opening your surprise…"}
                </button>
              </section>
            </>
          ) : (
            <>
              <nav>
                {step > 0 && (
                  <button
                    className="circle"
                    aria-label="Previous slide"
                    disabled={recording}
                    onClick={() => go(step - 1)}
                  >
                    <ChevronLeft />
                  </button>
                )}
                {Array.from({ length: reverse ? 7 : 8 }, (_, i) => (
                  <i key={i} className={step === i ? "active" : ""} />
                ))}
              </nav>
              {story.voice && (
                <div hidden={step === 0 || recording} className="note">
                  <span>{sender}’s voice note</span>
                  <audio
                    ref={voice}
                    controls
                    preload="auto"
                    src={story.voice}
                    onPlay={() => song.current?.pause()}
                    onEnded={playClip}
                  />
                </div>
              )}
              <section key={Math.min(step, 6)}>
                {step === 0 && <Welcome recipient={recipient} />}
                {step === 1 && memory && (
                  <>
                    <h2>
                      Our December <em>in photos</em>
                    </h2>
                    <div
                      className="album"
                      onTouchStart={(e) =>
                        (touch.current = e.touches[0].clientX)
                      }
                      onTouchEnd={(e) => {
                        const d = touch.current - e.changedTouches[0].clientX;
                        if (Math.abs(d) > 45)
                          show(
                            (photo + Math.sign(d) + story.memories.length) %
                              story.memories.length,
                          );
                      }}
                    >
                      <button
                        className="circle"
                        aria-label="Previous photo"
                        onClick={() =>
                          show(
                            (photo + story.memories.length - 1) %
                              story.memories.length,
                          )
                        }
                      >
                        <ChevronLeft />
                      </button>
                      <figure>
                        <img
                          src={memory.url || "/memory" + (photo % 3) + ".svg"}
                          alt={memory.caption}
                          onError={(e) => {
                            e.currentTarget.src =
                              "/memory" + (photo % 3) + ".svg";
                          }}
                        />
                        <figcaption>{memory.caption}</figcaption>
                      </figure>
                      <button
                        className="circle"
                        aria-label="Next photo"
                        onClick={() =>
                          show((photo + 1) % story.memories.length)
                        }
                      >
                        <ChevronRight />
                      </button>
                    </div>
                    <small>
                      {photo + 1} / {story.memories.length}
                    </small>
                  </>
                )}
                {step === 2 && (
                  <>
                    <MailOpen />
                    <h2>
                      For the <em>first minutes</em>
                    </h2>
                    <article>
                      {story.letter}
                      <strong>
                        Yours, {reverse ? "Smriti Chauhan" : "Subham Kumar"} ♡
                      </strong>
                    </article>
                  </>
                )}
                {step === 3 && (
                  <>
                    <Stars />
                    <h2>
                      My promises <em>to you</em>
                    </h2>
                    {story.wishes.map((w) => (
                      <aside key={w}>
                        <Heart size={20} fill="#ffaac0" />
                        {w}
                      </aside>
                    ))}
                  </>
                )}
                {step === 4 && (
                  <Quiz story={story} next={next} preview={preview} />
                )}
                {step === 5 && (
                  <Proposal
                    question={story.question}
                    next={next}
                    preview={preview}
                  />
                )}
                {step >= 6 && (
                  <div hidden={step === 7}>
                    <Booth
                      onFinish={reverse ? undefined : next}
                      poses={story.poses}
                      cues={story.poseCues}
                      preview={preview}
                      onRecording={(active) => {
                        if (active) {
                          song.current?.pause();
                          voice.current?.pause();
                        }
                        record(active);
                      }}
                    />
                  </div>
                )}
                {step === 7 && !reverse && (
                  <section aria-live="polite">
                    <Heart fill="#ffb9cb" aria-hidden="true" />
                    <h2>
                      Smriti, you’re <em>my life.</em>
                    </h2>
                    <article>
                      On December 20, I met a girl online. Two days later, she
                      said yes to me. And now I get to start a whole new year
                      with you. When we moved from the site to Insta, I never
                      thought we’d end up dating.{"\n\n"}
                      I hope you’ll be with me forever, Smriti. I want every
                      midnight kiss, every cute smile jo tum deti ho, and every
                      silly photo in between. Aur hot photos bhi, ofc 👀{"\n\n"}
                      Calls toh important hain yrr… aur messages bhi 👀{"\n\n"}
                      Happy New Year, my love. I love you.
                      <strong>Forever yours, Subham, your own Laduu ♡</strong>
                    </article>
                    <button className="no" onClick={() => go(6)}>
                      Back to our photo strip
                    </button>
                  </section>
                )}
                {step >= 6 && !reverse && !preview && (
                  <a className="make-gift" href={editorLink}>
                    💌 Make one for Subham
                  </a>
                )}
                {step < 4 && (
                  <button className="primary" onClick={next}>
                    {
                      [
                        "Open my surprise",
                        "Read my letter",
                        "My promises",
                        "Take the love quiz",
                      ][step]
                    }
                    <ArrowRight size={18} />
                  </button>
                )}
              </section>
            </>
          )}
        </main>
        {story?.clip && (
          <Player
            disabled={recording}
            track={song}
            clip={story.clip}
            title={story.title}
            onPlay={() => voice.current?.pause()}
          />
        )}
        {story && !story.clip && (youtubeId(story.song) || editMusic) && (
          <div className="player link-player" role="region" aria-label="Music">
            <img src="/buns.svg" alt="" />
            <div className="track">
              <b>{story.title || "Our song"}</b>
              {youtubeId(story.song) ? (
                <a
                  className="song"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={
                    "https://www.youtube.com/watch?v=" + youtubeId(story.song)
                  }
                >
                  ♫ Listen on YouTube ↗
                </a>
              ) : (
                <span>No audio clip yet</span>
              )}
            </div>
            {editMusic && <button onClick={editMusic}>Add audio</button>}
          </div>
        )}
        <footer>
          <Heart /> Subham & Smriti · Our first New Year <Heart />
        </footer>
        <div className="garden" />
        <div className="garden right" />
      </div>
    </Couple.Provider>
  );
}
