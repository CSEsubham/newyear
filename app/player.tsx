import { useState, type RefObject } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

function stamp(n: number) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}
export default function Player({
  clip,
  title,
  track,
  onPlay,
  disabled,
}: {
  disabled: boolean;
  clip: string;
  title: string;
  track: RefObject<HTMLAudioElement | null>;
  onPlay: () => void;
}) {
  const [playing, set] = useState(false);
  const [duration, length] = useState(0);
  const [position, seek] = useState(0);
  const [error, fail] = useState(false);
  function toggle() {
    const audio = track.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => fail(true));
    else audio.pause();
  }
  return (
    <div className="player" role="region" aria-label="Music player">
      <audio
        ref={track}
        preload="auto"
        loop
        src={clip}
        aria-label="Our song clip"
        onLoadedMetadata={(e) => length(e.currentTarget.duration)}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onPlay={() => {
          onPlay();
          set(true);
          fail(false);
        }}
        onPause={() => set(false)}
        onError={() => fail(true)}
      />
      <img src="/buns.svg" alt="" />
      <div className="track">
        <b>{title || "Our song"}</b>
        <div>
          {disabled
            ? "Paused for recording"
            : error
              ? "Unable to play · Tap to retry"
              : "Subham ♡ Smriti"}
        </div>
        <div className="progress">
          <span>{stamp(position)}</span>
          <input
            type="range"
            aria-label="Song position"
            min={0}
            max={duration || 1}
            step={0.1}
            value={position}
            onChange={(e) => {
              if (track.current && duration) {
                track.current.currentTime = Number(e.target.value);
                seek(track.current.currentTime);
              }
            }}
          />
          <span>{stamp(duration)}</span>
        </div>
      </div>
      <button
        aria-label="Restart song"
        onClick={() => {
          if (track.current) track.current.currentTime = 0;
        }}
      >
        <RotateCcw size={18} />
      </button>
      <button
        disabled={disabled}
        className="listen"
        aria-label={playing ? "Pause song" : "Play song"}
        onClick={toggle}
      >
        {playing ? (
          <Pause fill="currentColor" size={19} />
        ) : (
          <Play fill="currentColor" size={19} />
        )}
      </button>
    </div>
  );
}
