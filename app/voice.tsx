"use client";
import { useCouple } from "./couple";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Send } from "lucide-react";
import { validVoice } from "./story";

export function VoiceRecorder({
  value,
  onChange,
  onBusy,
}: {
  value: string;
  onChange: (url: string) => void;
  onBusy: (active: boolean) => void;
}) {
  const [phase, setPhase] = useState<
    "idle" | "waiting" | "recording" | "processing"
  >("idle");
  const [message, say] = useState("");
  const [seconds, tick] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(true);
  const active = phase !== "idle";
  function stop() {
    const rec = recorder.current;
    if (rec?.state === "recording") {
      if (mounted.current) setPhase("processing");
      rec.stop();
      return;
    }
    rec?.stream.getTracks().forEach((t) => t.stop());
  }
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop();
    };
  }, []);
  useEffect(() => {
    if (phase !== "recording") return;
    const clock = setInterval(() => tick((s) => s + 1), 1000);
    const timeout = setTimeout(stop, 90000);
    return () => {
      clearInterval(clock);
      clearTimeout(timeout);
    };
  }, [phase]);
  function finish(error = "") {
    if (!mounted.current) return;
    say(error);
    setPhase("idle");
    onBusy(false);
  }
  function load(blob: Blob) {
    if (!mounted.current) return;
    if (!blob.size || blob.size > 1800000)
      return finish("Please choose a nonempty recording under 1.8 MB.");
    setPhase("processing");
    onBusy(true);
    const reader = new FileReader();
    reader.onerror = () =>
      finish("Couldn’t read that recording. Try another file.");
    reader.onload = () => {
      if (!mounted.current) return;
      const url = String(reader.result);
      if (!validVoice(url)) return finish("Try an MP3, M4A or WebM recording.");
      onChange(url);
      finish();
    };
    reader.readAsDataURL(blob.slice(0, blob.size, blob.type.split(";")[0]));
  }
  async function start() {
    setPhase("waiting");
    onBusy(true);
    say("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = (recorder.current = new MediaRecorder(stream, {
        audioBitsPerSecond: 64000,
      }));
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop());
        const type = (rec.mimeType || parts[0]?.type || "audio/webm")
          .split(";")[0]
          .trim()
          .toLowerCase();
        load(
          new Blob(parts, { type: type === "video/mp4" ? "audio/mp4" : type }),
        );
      };
      rec.start();
      tick(0);
      setPhase("recording");
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      finish(
        "Allow microphone access on HTTPS or localhost, or upload a recording.",
      );
    }
  }
  return (
    <div className="voice">
      <button
        type="button"
        className="primary"
        disabled={active && phase !== "recording"}
        onClick={phase === "recording" ? stop : start}
      >
        {phase === "recording" ? (
          <>
            <Square size={18} /> Stop · {seconds}s / 90s
          </>
        ) : (
          <>
            <Mic size={19} />
            {active
              ? "Please wait…"
              : value
                ? "Record again"
                : "Record up to 90s"}
          </>
        )}
      </button>
      {!active && (
        <>
          <label className="voice-upload">
            Upload audio · Max 1.8 MB
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) load(f);
                e.target.value = "";
              }}
            />
          </label>
          {value && (
            <>
              <p>Mic off · Your recording is ready.</p>
              <audio aria-label="Listen to your message" controls src={value} />
              <a
                download={
                  "voice-note." +
                  value.split(";")[0].split("/")[1].replace("mp4", "m4a")
                }
                href={value}
              >
                Download recording
              </a>
              <button onClick={() => onChange("")}>Remove recording</button>
            </>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </div>
  );
}

export function VoiceReply({
  preview,
  onRecording,
}: {
  preview: boolean;
  onRecording: (active: boolean) => void;
}) {
  const { sender, recipient, reverse, replyHeaders } = useCouple();
  const [url, change] = useState(""),
    [busy, wait] = useState(false),
    [status, set] = useState("");
  async function send() {
    if (preview || !url || busy) return;
    wait(true);
    set("Sending…");
    try {
      const r = await fetch("/api/voice", {
        method: "POST",
        headers: replyHeaders,
        body: JSON.stringify(url),
      });
      if (!r.ok) throw Error();
      set(
        (await r.json()).local
          ? "Saved locally for " + sender + " ♡"
          : "Sent to " + sender + " ♡",
      );
      change("");
    } catch {
      set("Couldn’t send your message. Your recording is still here to retry.");
    } finally {
      wait(false);
    }
  }
  const [recording, record] = useState(false);
  return (
    <div className="reply">
      <strong>One more thing, {recipient}…</strong>
      <p>Want to leave me a voice message? I’ll keep your latest one.</p>
      <fieldset disabled={busy}>
        <VoiceRecorder
          value={url}
          onBusy={(active) => {
            record(active);
            onRecording(active);
          }}
          onChange={(v) => {
            change(v);
            set("");
          }}
        />
        {url && !recording && !preview && (
          <button className="primary" onClick={send}>
            <Send size={18} />
            Send to {sender}
          </button>
        )}
      </fieldset>
      <p role="status">
        {preview ? "Preview only · No message will be sent." : status}
      </p>
    </div>
  );
}
