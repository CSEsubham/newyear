import { useCouple } from "./couple";
import { VoiceReply } from "./voice";
import Selfie, { poseIdeas } from "./selfie";
import { useState } from "react";
import { Camera, Download, ImagePlus } from "lucide-react";

export async function crop(file: File, height = 540) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = height;
  const scale = Math.max(720 / img.width, height / img.height);
  const w = img.width * scale,
    h = img.height * scale;
  canvas
    .getContext("2d")!
    .drawImage(img, (720 - w) / 2, (height - h) / 2, w, h);
  img.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}

export default function Booth({
  poses,
  cues,
  preview,
  onRecording,
  onFinish,
}: {
  onFinish?: () => void;
  poses: string[];
  cues?: string[];
  preview: boolean;
  onRecording: (active: boolean) => void;
}) {
  const { sender, recipient, reverse, replyHeaders } = useCouple();
  const [recording, record] = useState(false);
  const [photos, set] = useState(["", "", ""]),
    [busy, wait] = useState(false);
  const [message, say] = useState(""),
    [strip, display] = useState("");
  async function add(file: File, index: number) {
    wait(true);
    say("");
    try {
      const copy = [...photos];
      copy[index] = await crop(file);
      set(copy);
    } catch {
      say("I couldn’t open that picture. Try a JPEG or PNG.");
    } finally {
      wait(false);
    }
  }
  async function print() {
    wait(true);
    let printed = false;
    say("Printing our memories…");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1520;
      canvas.height = 1950;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff4ed";
      ctx.fillRect(0, 0, 1520, 1950);
      ctx.textAlign = "center";
      ctx.fillStyle = "#235639";
      ctx.font = "600 52px Caveat, cursive";
      ctx.fillText(sender, 390, 65);
      ctx.fillText(recipient, 1130, 65);
      for (const [i, url] of photos.entries()) {
        for (const [j, source] of [
          poses[i] || "/memory" + i + ".svg",
          url,
        ].entries()) {
          const img = new Image();
          img.src = source;
          await img.decode();
          ctx.drawImage(img, 30 + j * 740, 95 + i * 565, 720, 540);
        }
      }
      ctx.font = "600 80px Caveat, cursive";
      ctx.fillText("Our first New Year  ♡  2027", 760, 1880);
      display(canvas.toDataURL("image/jpeg", 0.9));
      if (preview) {
        say("Preview only · Your strip is ready.");
        return;
      }
      printed = true;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!blob) throw Error();
      const res = await fetch("/api/booth", { method: "POST", body: blob });
      if (!res.ok) throw Error();
      say("Saved! Here’s a copy for you, too.");
    } catch {
      say(
        printed
          ? "Couldn’t save online. Download your strip here."
          : "Printing failed. Try another picture.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Camera />
      <h2>
        Our little <em>photo booth</em>
      </h2>
      {strip ? (
        <>
          <img className="strip" src={strip} alt="Your finished photo strip" />
          <p>{message}</p>
          <a className="primary" href={strip} download="you-and-me-2027.jpg">
            <Download size={18} />
            Download strip
          </a>
          <button
            className="no"
            disabled={busy || recording}
            onClick={() => {
              display("");
              say("");
            }}
          >
            Edit photos
          </button>
          <VoiceReply
            preview={preview}
            onRecording={(active) => {
              record(active);
              onRecording(active);
            }}
          />
          {onFinish && (
            <button
              className="primary"
              disabled={busy || recording}
              onClick={onFinish}
            >
              One last thing, Smriti 💌
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            {recipient}, copy my poses! Open the camera for each selfie or tap
            the pink frame to choose a photo.
          </p>
          <div className="photos pairs">
            {photos.map((src, i) => (
              <div className="pair" key={i}>
                <img
                  src={poses[i] || "/memory" + i + ".svg"}
                  alt={sender + "’s pose " + (i + 1)}
                />
                <div className="frame">
                  <label>
                    {src ? (
                      <img src={src} alt="" />
                    ) : (
                      <>
                        <ImagePlus />
                        {poses[i] || cues?.[i]
                          ? "Match " + (i + 1)
                          : poseIdeas[i].name}
                      </>
                    )}
                    <input
                      aria-label={"Choose photo " + (i + 1)}
                      type="file"
                      accept="image/*"
                      disabled={busy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) add(file, i);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <Selfie
                    disabled={busy}
                    name={(src ? "Retake " : "Selfie ") + (i + 1)}
                    cue={cues?.[i] || poseIdeas[i].cue}
                    reference={poses[i] || "/memory" + i + ".svg"}
                    onSave={(url) => {
                      set((old) => old.map((p, j) => (i === j ? url : p)));
                      say("");
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p role="status">
            {message ||
              (preview
                ? "Preview only · Nothing will be sent."
                : "Only the finished strip will be sent to me.")}
          </p>
          <button
            className="primary"
            disabled={busy || photos.includes("")}
            onClick={print}
          >
            {preview ? "Print preview" : "Print & send ♡"}
          </button>
        </>
      )}
    </>
  );
}
