"use client";
import { useState } from "react";

// Encode only the selected interval, with short fades at the cut points.
export function clipWav(source: AudioBuffer, start: number, seconds: number) {
  const rate = source.sampleRate;
  const offset = Math.round(start * rate);
  const frames = Math.min(source.length - offset, Math.round(seconds * rate));
  if (
    !Number.isFinite(offset) ||
    offset < 0 ||
    !Number.isFinite(frames) ||
    frames <= 0 ||
    seconds > 30
  )
    throw Error("Invalid interval");
  const bytes = new ArrayBuffer(44 + frames * 2);
  const view = new DataView(bytes);
  function tag(at: number, str: string) {
    for (let i = 0; i < str.length; i++)
      view.setUint8(at + i, str.charCodeAt(i));
  }
  tag(0, "RIFF");
  view.setUint32(4, 36 + frames * 2, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, frames * 2, true);
  const channels = Array.from({ length: source.numberOfChannels }, (_, i) =>
    source.getChannelData(i),
  );
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (const channel of channels) sum += channel[i + offset];
    const fade = Math.min(
      1,
      i / (rate * 0.08),
      (frames - 1 - i) / (rate * 0.35),
    );
    view.setInt16(
      44 + i * 2,
      Math.max(-1, Math.min(1, sum / channels.length)) * fade * 32767,
      true,
    );
  }
  return bytes;
}

export default function SongClip({
  value,
  change,
  onBusy,
}: {
  value?: string;
  change: (s: string) => void;
  onBusy: (b: boolean) => void;
}) {
  const [source, set] = useState<AudioBuffer | null>(null);
  const [start, seek] = useState(0),
    [seconds, length] = useState(15);
  const [message, say] = useState("");
  async function load(file: File) {
    set(null);
    if (file.size > 25000000) return say("Choose a file under 25 MB.");
    onBusy(true);
    say("Opening audio…");
    try {
      const context = new OfflineAudioContext(1, 1, 22050);
      const data = await context.decodeAudioData(await file.arrayBuffer());
      if (data.duration < 1) throw Error();
      set(data);
      seek(0);
      length(Math.min(15, Math.floor(data.duration)));
      await encode(data, 0, Math.min(15, Math.floor(data.duration)));
    } catch {
      say("Couldn’t open that file. Try MP3 or WAV.");
    } finally {
      onBusy(false);
    }
  }
  function encode(source: AudioBuffer, start: number, seconds: number) {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        change(String(reader.result));
        say("Clip ready. Save the gift to keep this version.");
      };
      reader.onerror = () => reject();
      reader.onloadend = () => resolve();
      reader.readAsDataURL(
        new Blob([clipWav(source, start, seconds)], { type: "audio/wav" }),
      );
    });
  }
  async function apply() {
    if (!source) return;
    onBusy(true);
    try {
      await encode(source, start, seconds);
    } catch {
      say("Couldn’t make the clip. Try another file.");
    } finally {
      onBusy(false);
    }
  }
  return (
    <div className="clip">
      <h3>Audio-only song clip</h3>
      <p>
        Choose an MP3 or WAV. The first 15 seconds are selected automatically.
        To adjust the excerpt, move the sliders and tap Update clip.
      </p>
      <input
        type="file"
        aria-label="Choose song audio"
        accept="audio/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) load(file);
          e.target.value = "";
        }}
      />
      {source && (
        <>
          <span>
            Start · {Math.floor(start / 60)}:
            {String(start % 60).padStart(2, "0")}
          </span>
          <input
            type="range"
            aria-label="Start time in seconds"
            min={0}
            max={Math.floor(source.duration) - 1}
            value={start}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <span>
            Length · {Math.min(seconds, Math.floor(source.duration) - start)}{" "}
            seconds
          </span>
          <input
            type="range"
            aria-label="Clip duration in seconds"
            min={1}
            max={Math.min(30, Math.floor(source.duration) - start)}
            value={Math.min(seconds, Math.floor(source.duration) - start)}
            onChange={(e) => length(Number(e.target.value))}
          />
          <button className="primary" onClick={apply}>
            Update clip
          </button>
        </>
      )}
      <p role="status">{message}</p>
      {value && (
        <>
          <audio controls aria-label="Selected song preview" src={value} />
          <button
            onClick={() => {
              set(null);
              change("");
              say("");
            }}
          >
            Remove clip
          </button>
        </>
      )}
    </div>
  );
}
