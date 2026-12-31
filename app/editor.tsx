"use client";
import { weddingQuestions } from "./wedding-questions";
import Memories from "./memories";
import Calendar from "./calendar";
import SongClip from "./song-clip";
import Selfie, { poseIdeas } from "./selfie";
import { useState } from "react";
import SignIn, { logout } from "./sign-in";
import { Eye, Save } from "lucide-react";
import Gift from "./gift";
import { crop } from "./booth";
import { Story, valid, youtubeId } from "./story";
import { VoiceRecorder } from "./voice";
import type { Answers, VoiceMessage } from "./store";

export default function Editor({ reverse = false }: { reverse?: boolean }) {
  const partner = reverse ? "Subham" : "Smriti";
  const [received, open] = useState<Story | null>(null);

  const [story, setStory] = useState<Story | null>(null);
  const [invite, setInvite] = useState(""),
    [tab, select] = useState(0),
    [preview, show] = useState(false);
  const [status, say] = useState(""),
    [busy, wait] = useState(false),
    [recording, record] = useState(false);
  const [replies, reply] = useState<Answers | null>(null);
  const [message, setMessage] = useState<VoiceMessage | null>(null);
  async function submit(openGift = false) {
    if (!openGift && story && !valid(story))
      return say(
        "Check the YouTube link, voice format and text fields. Each question needs three distinct choices.",
      );
    const body = JSON.stringify(
      openGift ? { openGift: true } : { story: story ?? undefined },
    );
    if (new Blob([body]).size > 3950000)
      return say(
        "Please shorten the song clip or voice note. The gift needs to fit in 3.95 MB.",
      );
    wait(true);
    try {
      const res = await fetch("/api/editor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",

          "x-editor": reverse ? "smriti" : "subham",
        },
        body,
      });
      if (res.status === 423 || res.status === 403)
        return say("Smriti’s side opens at midnight IST.");
      if (res.status === 401) return say("Check your editor password.");
      if (!res.ok) throw Error();
      const data = await res.json();
      if (openGift) {
        if (!data.gift)
          return say("No gift from Smriti yet. Check back after she saves it.");
        open(data.gift);
        window.scrollTo(0, 0);
        return;
      }
      if (!story) {
        setStory(data.story);
        if (location.hash === "#music") select(7);
        if (location.hash === "#memories") select(9);
        reply(data.answers);
        setMessage(data.voice);
      }
      say(
        data.local
          ? story
            ? "Saved on this development server only. Run seed.sql, then save again to sync."
            : "Local mode · Supabase setup pending."
          : story
            ? "Saved for " + partner + " in Supabase ♡"
            : "Connected to Supabase",
      );
    } catch {
      say("Couldn’t reach the editor database. Check the setup and try again.");
    } finally {
      wait(false);
    }
  }
  if (!story) {
    if (status)
      return (
        <main className="studio">
          <p>{status}</p>
          <button className="primary" onClick={() => location.reload()}>
            Try again
          </button>
        </main>
      );
    return (
      <SignIn
        her={reverse}
        enter={(token) => {
          setInvite(token);
          return submit();
        }}
      />
    );
  }
  async function copyInvitation() {
    const url = location.origin + "/#invite=" + invite;
    try {
      await navigator.clipboard.writeText(url);
      say(
        ["127.0.0.1", "localhost"].includes(location.hostname)
          ? "Local test link copied. For her phone, copy the invitation from your deployed site."
          : "Invitation copied. Share it privately with Smriti.",
      );
    } catch {
      window.prompt("Copy Smriti’s private invitation", url);
    }
  }
  if (received)
    return (
      <>
        <button className="return" onClick={() => open(null)}>
          ← Back to Replies
        </button>
        <Gift story={received} reverse remaining={0} />
      </>
    );
  if (preview)
    return (
      <>
        <button className="return" onClick={() => show(false)}>
          ← Back to editor
        </button>
        <Gift
          remaining={0}
          story={story}
          reverse={reverse}
          preview
          editMusic={() => {
            select(7);
            show(false);
            window.scrollTo(0, 0);
          }}
        />
      </>
    );
  function edit(fn: (s: Story) => void) {
    setStory((old) => {
      const copy = structuredClone(old!);
      fn(copy);
      return copy;
    });
    say("Unsaved changes");
  }
  function field(
    label: string,
    value: string,
    change: (v: string) => void,
    long = false,
  ) {
    return (
      <div className="field">
        <span>{label}</span>
        {long ? (
          <textarea
            aria-label={label}
            rows={10}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        ) : (
          <input
            aria-label={label}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        )}
      </div>
    );
  }
  function picture(i: number, pose: boolean) {
    const src = pose ? story!.poses[i] : story!.memories[i].url;
    const cue = story!.poseCues?.[i] || poseIdeas[i].cue;
    const name = (pose ? "Pose " : "Photo ") + (i + 1);
    const apply = (url: string) =>
      edit((s) => {
        if (pose) s.poses[i] = url;
        else s.memories[i].url = url;
      });
    return (
      <div className="picker">
        {src && <img src={src} alt={name} />}
        <span>
          {name}
          {pose && " · Choose your own pose"}
        </span>
        {pose &&
          field(
            "Pose instructions " + (i + 1),
            story!.poseCues?.[i] ?? poseIdeas[i].cue,
            (v) =>
              edit((s) => {
                s.poseCues ??= poseIdeas.map((p) => p.cue);
                s.poseCues[i] = v;
              }),
          )}
        <Selfie
          name={"Take " + name.toLowerCase()}
          cue={pose ? cue : undefined}
          square={!pose}
          onSave={apply}
        />
        <input
          aria-label={name}
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            wait(true);
            try {
              apply(await crop(f, pose ? 540 : 720));
            } catch {
              say("Try a JPEG or PNG photo.");
            } finally {
              wait(false);
            }
          }}
        />
        {src && <button onClick={() => apply("")}>Remove</button>}
      </div>
    );
  }
  return (
    <div className="shell">
      <main className="studio">
        <div className="line">
          <a href="/">← Smriti’s side</a>
          {!reverse && invite && (
            <button onClick={copyInvitation}>Copy invitation</button>
          )}
          <button disabled={recording} onClick={() => logout(reverse)}>
            Sign out
          </button>
        </div>
        <strong>Subham Kumar × Smriti Chauhan</strong>
        <h2>
          A gift for <em>{partner}</em>
        </h2>
        <div className="tabs">
          {[
            "Photos",
            "Letter",
            "Promises",
            "Voice",
            "Quiz",
            "Poses",
            "Replies",
            "♫ Music",
            "Calendar",
            "Memories",
          ].map((name, i) => (
            <button
              disabled={recording || busy}
              key={i}
              aria-pressed={tab === i}
              onClick={() => select(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <fieldset disabled={busy}>
          {tab === 9 && <Memories reverse={reverse} onBusy={wait} />}
          {tab === 8 && (
            <>
              <p>
                Choose a day and leave a note for {partner}. Tap Save gift to
                share your dates.
              </p>
              <Calendar
                dates={story.dates}
                change={(key, v) =>
                  edit((s) => {
                    s.dates ??= {};
                    if (v) s.dates[key] = v;
                    else delete s.dates[key];
                  })
                }
              />
            </>
          )}
          {tab === 0 &&
            story.memories.map((m, i) => (
              <div key={i}>
                {picture(i, false)}
                {field("Caption " + (i + 1), m.caption, (v) =>
                  edit((s) => (s.memories[i].caption = v)),
                )}
              </div>
            ))}
          {tab === 1 && (
            <>
              {field(
                "Your letter",
                story.letter,
                (v) => edit((s) => (s.letter = v)),
                true,
              )}
              {field("The big question", story.question, (v) =>
                edit((s) => (s.question = v)),
              )}
            </>
          )}
          {tab === 2 &&
            story.wishes.map((w, i) => (
              <div key={i}>
                {field("Promise " + (i + 1), w, (v) =>
                  edit((s) => (s.wishes[i] = v)),
                )}
              </div>
            ))}
          {tab === 3 && (
            <>
              <h3>A voice note for {partner}</h3>
              <VoiceRecorder
                value={story.voice}
                onChange={(url) => edit((s) => (s.voice = url))}
                onBusy={record}
              />
            </>
          )}
          {tab === 7 && (
            <>
              <div className="music-status">
                <b>♫ {story.title || "Our song"}</b>
                <p>
                  {story.clip
                    ? "Background audio ready. Preview to hear it across slides."
                    : story.song
                      ? "YouTube link saved in this draft. Add audio below for background playback."
                      : "Choose a song file for background playback."}
                </p>
              </div>
              {field("Song name", story.title, (v) =>
                edit((s) => (s.title = v)),
              )}
              <SongClip
                value={story.clip}
                change={(url) => edit((s) => (s.clip = url))}
                onBusy={wait}
              />
              {field("YouTube link (optional)", story.song, (v) =>
                edit((s) => (s.song = v)),
              )}
              {story.song && !youtubeId(story.song) && (
                <p>Paste a YouTube video or youtu.be link.</p>
              )}
            </>
          )}
          {tab === 4 && (
            <>
              <p>Tap a circle to mark your answer.</p>
              {story.quiz.map((q, i) => (
                <div key={i}>
                  {field("Question " + (i + 1), q.prompt, (v) =>
                    edit((s) => (s.quiz[i].prompt = v)),
                  )}
                  {q.options.map((o, j) => (
                    <div className="line" key={j}>
                      <input
                        aria-label={
                          "Correct option " +
                          (j + 1) +
                          " for question " +
                          (i + 1)
                        }
                        type="radio"
                        name={"q" + i}
                        checked={q.correct === j}
                        onChange={() => edit((s) => (s.quiz[i].correct = j))}
                      />
                      <input
                        aria-label={
                          "Option " + (j + 1) + " for question " + (i + 1)
                        }
                        value={o}
                        onChange={(e) => {
                          const v = e.target.value;
                          edit((s) => (s.quiz[i].options[j] = v));
                        }}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}
          {tab === 5 && (
            <>
              <p>
                Take three selfies for {partner} to copy. Use one hand so the
                other can hold your phone.
              </p>
              {story.poses.map((_, i) => (
                <div key={i}>{picture(i, true)}</div>
              ))}
            </>
          )}
          {tab === 6 && (
            <>
              {!reverse && (
                <button className="primary" onClick={() => submit(true)}>
                  Open Smriti’s gift ♡
                </button>
              )}
              <h3>{partner}’s voice message</h3>
              {message ? (
                <>
                  <p>{new Date(message.time).toLocaleString()}</p>
                  <audio controls src={message.url} />
                </>
              ) : (
                <p>No voice message yet.</p>
              )}
            </>
          )}
          {tab === 6 &&
            (replies ? (
              <>
                {replies.wedding && (
                  <article>
                    <strong>💍 {partner} said YES!</strong>
                    {replies.wedding.map((a, i) => (
                      <div key={i}>
                        <small>{weddingQuestions[i].label}</small>
                        {a}
                      </div>
                    ))}
                  </article>
                )}
                {replies.reason && (
                  <article>
                    <strong>{partner}’s answer to “Why no?”</strong>
                    {replies.reason}
                  </article>
                )}
                {replies.answers.length > 0 && (
                  <p>Latest quiz · {new Date(replies.time).toLocaleString()}</p>
                )}
                {replies.answers.map((a, i) => (
                  <article key={i}>
                    {a.prompt}
                    <strong>
                      {a.choice} {a.match ? "♡" : "· Sad Subham"}
                    </strong>
                  </article>
                ))}
              </>
            ) : (
              <p>
                {partner}’s latest submitted answers will appear here when you
                sign in again.
              </p>
            ))}
        </fieldset>
        {tab !== 9 && (
          <div className="actions">
            <p role="status">{busy ? "Working…" : status}</p>
            <div className="line">
              <button
                disabled={busy || recording}
                onClick={() => {
                  show(true);
                  window.scrollTo(0, 0);
                }}
              >
                <Eye />
                Preview
              </button>
              <button
                className="primary"
                disabled={busy || recording}
                onClick={() => submit()}
              >
                <Save />
                {reverse ? "Save for Subham" : "Save gift"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
