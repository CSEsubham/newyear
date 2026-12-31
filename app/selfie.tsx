"use client";
import { useCouple } from "./couple";
import { useEffect, useRef, useState } from "react";
import { Camera, Timer, X } from "lucide-react";

export const poseIdeas = [
  {
    name: "Peace & smile",
    cue: "Hold a peace sign beside your cheek and smile.",
  },
  {
    name: "Tiny heart",
    cue: "Cross your thumb and index finger into a tiny heart under your chin.",
  },
  { name: "Flying kiss", cue: "Tilt your head and blow a kiss at the camera." },
];
type Props = {
  cue?: string;
  name: string;
  reference?: string;
  square?: boolean;
  onSave: (url: string) => void;
  disabled?: boolean;
};

export default function Selfie(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="snap"
        disabled={props.disabled}
        onClick={() => setOpen(true)}
      >
        <Camera size={19} />
        {props.name}
      </button>
      {open && <Viewfinder {...props} close={() => setOpen(false)} />}
    </>
  );
}

function Viewfinder({
  name,
  cue,
  reference,
  square,
  onSave,
  close,
}: Props & { close: () => void }) {
  const { sender, recipient, reverse, replyHeaders } = useCouple();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [shot, review] = useState("");
  const [ready, setReady] = useState(false);
  const [error, fail] = useState("");
  const [seconds, count] = useState(0);
  const [timer, toggle] = useState(false);
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const hide = () => {
      if (document.hidden) modal.close();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (shot) return;
    const element = video.current!;
    let stream: MediaStream | undefined;
    let disposed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "user" },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (disposed) {
          stop();
          return;
        }
        element.srcObject = stream;
        await element.play();
      } catch {
        stop();
        if (!disposed)
          fail(
            "Allow camera access on HTTPS or localhost, or close this window and choose a photo.",
          );
      }
    }
    start();
    return () => {
      disposed = true;
      stop();
      element.srcObject = null;
    };
  }, [shot]);
  function capture() {
    const source = video.current!;
    const width = source.videoWidth,
      height = source.videoHeight;
    if (!width || !height || source.readyState < 2) {
      fail("The camera paused. Close and reopen it to try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = square ? 720 : 540;
    const ctx = canvas.getContext("2d")!;
    const scale = Math.max(canvas.width / width, canvas.height / height);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(
      source,
      (canvas.width - width * scale) / 2,
      (canvas.height - height * scale) / 2,
      width * scale,
      height * scale,
    );
    setReady(false);
    review(canvas.toDataURL("image/jpeg", 0.88));
  }
  useEffect(() => {
    if (!seconds) return;
    const timeout = setTimeout(() => {
      count(seconds - 1);
      if (seconds === 1) capture();
    }, 1000);
    return () => clearTimeout(timeout);
  }, [seconds]);
  return (
    <dialog
      className="viewfinder"
      ref={dialog}
      onClose={close}
      aria-label="Live camera"
    >
      <div className="camera-bar">
        <strong>{name}</strong>
        <button
          type="button"
          className="circle"
          onClick={close}
          aria-label="Close camera"
        >
          <X />
        </button>
      </div>
      {cue && <p>{cue}</p>}
      {reference && (
        <div className="reference">
          <img src={reference} alt={sender + "’s pose"} />
          Match my pose, {recipient}!
        </div>
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div className="lens" style={{ aspectRatio: square ? "1" : "4/3" }}>
            {shot ? (
              <img src={shot} alt="Your selfie" />
            ) : (
              <video
                autoPlay
                muted
                playsInline
                ref={video}
                onPlaying={() => setReady(true)}
              />
            )}
            {seconds > 0 && <b aria-live="polite">{seconds}</b>}
          </div>
          {shot ? (
            <div className="camera-bar">
              <button onClick={() => review("")}>Retake</button>
              <button
                className="primary"
                onClick={() => {
                  onSave(shot);
                  close();
                }}
              >
                Use photo
              </button>
            </div>
          ) : (
            <div className="camera-bar">
              <button
                disabled={!!seconds}
                onClick={() => toggle(!timer)}
                aria-pressed={timer}
              >
                <Timer size={18} />
                {timer ? "3s" : "Off"}
              </button>
              <button
                className="primary"
                disabled={!ready || !!seconds}
                onClick={() => (timer ? count(3) : capture())}
              >
                {ready ? "Take photo" : "Starting…"}
              </button>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
