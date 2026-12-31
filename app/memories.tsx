"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Images,
  RefreshCw,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import Selfie from "./selfie";

type Pic = { id: string; author: string; caption: string; day: string };
const api = "/api/memories";
const url = (id: string, thumb = false) =>
  api + "?id=" + id + (thumb ? "&thumb=1" : "");
const pad = (n: number) => String(n).padStart(2, "0");
const dateName = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const by = (p: Pic) => (p.author === "smriti" ? "Smriti" : "Subham");
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2027, i, 1).toLocaleString("en-GB", { month: "long" }),
);

async function resize(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error())),
        "image/jpeg",
        0.92,
      ),
    );
  } finally {
    bitmap.close();
  }
}
type Draft = { source: File | string; caption: string; id: number };
function LocalPreview({ source }: { source: File | string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (typeof source === "string") {
      setSrc(source);
      return;
    }
    const local = URL.createObjectURL(source);
    setSrc(local);
    return () => URL.revokeObjectURL(local);
  }, [source]);
  return src ? <img alt="Selected photo" src={src} /> : null;
}
export default function Memories({
  reverse,
  onBusy,
  gallery,
}: {
  gallery?: { all: boolean; showAll: (all: boolean) => void };
  reverse: boolean;
  onBusy: (v: boolean) => void;
}) {
  const author = reverse ? "smriti" : "subham";
  const headers = { "x-editor": author };
  const [day, choose] = useState(() =>
    new Date(Date.now() + 19800000).toISOString().slice(0, 10),
  );
  const [year, month] = day.split("-").map(Number);
  const [photos, set] = useState<Pic[]>([]);
  const [editorAll, setEditorAll] = useState(false);
  const all = gallery?.all ?? editorAll;
  const showAll = gallery?.showAll ?? setEditorAll;
  const [status, say] = useState("Opening our album…");
  const [drafts, edit] = useState<Draft[]>([]);
  const review = useRef<HTMLDialogElement>(null);
  const [progress, report] = useState("");
  const uploading = useRef(false);
  const [caption, write] = useState("");
  const [current, view] = useState<Pic | null>(null);
  const [busy, wait] = useState(false);
  const [unavailable, blocked] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const mounted = useRef(true);
  const daily = photos.filter((p) => p.day === day);
  const shown = all ? photos : daily;
  const index = current ? shown.findIndex((p) => p.id === current.id) : -1;
  function move(n: number) {
    view(shown[(index + n + shown.length) % shown.length]);
  }
  function select(key: string) {
    choose(key);
    showAll(false);
    if (!unavailable) say("");
  }
  function jump(offset: number) {
    const next = new Date(Date.UTC(year, month - 1 + offset, 1));
    select(next.toISOString().slice(0, 10));
  }
  async function refresh() {
    wait(true);
    try {
      const res = await fetch(api, { headers, cache: "no-store" });
      if (res.status === 503) {
        blocked(true);
        say(
          reverse
            ? "Our album isn’t connected yet. Ask Subham to check the setup."
            : "Album unavailable. Run the Shared photo calendar section of supabase/seed.sql in Supabase, then tap Refresh.",
        );
        return;
      }
      if (!res.ok) throw Error();
      const list = await res.json();
      if (!Array.isArray(list)) throw Error();
      set(list);
      blocked(false);
      say("");
    } catch {
      blocked(true);
      say(
        "Couldn’t open the shared album. Sign in again or check the Supabase photo calendar setup.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (current && !dialog.current?.open) dialog.current?.showModal();
    if (!current && dialog.current?.open) dialog.current.close();
  }, [current]);
  function stage(files: File[] | string) {
    if (busy || !files.length) return;
    const selected = typeof files === "string" ? [files] : files;
    edit(selected.map((source, id) => ({ source, id, caption })));
    report("");
  }
  const reviewing = drafts.length > 0;
  useEffect(() => {
    const modal = review.current;
    if (reviewing && !modal?.open) modal?.showModal();
    if (!reviewing && modal?.open) modal.close();
  }, [reviewing]);
  async function upload() {
    if (uploading.current || busy || !drafts.length) return;
    uploading.current = true;
    wait(true);
    onBusy(true);
    let saved = 0;
    try {
      for (const draft of drafts) {
        if (!mounted.current) break;
        report("Uploading " + (saved + 1) + " of " + drafts.length + "…");
        const data = new FormData();
        const blob =
          typeof draft.source === "string"
            ? await (await fetch(draft.source)).blob()
            : await resize(draft.source);
        data.set("photo", blob, "memory.jpg");
        data.set("day", day);
        data.set("caption", draft.caption.trim());
        const r = await fetch(api, { method: "POST", headers, body: data });
        if (!r.ok)
          throw Error(
            r.status === 401
              ? "Sign in again to upload."
              : "Upload failed. Check your connection or try a smaller photo.",
          );
        const pic: Pic = await r.json();
        if (!pic?.id)
          throw Error(
            "Couldn’t confirm the upload. Refresh the album before retrying.",
          );
        set((old) => [pic, ...old].sort((a, b) => b.day.localeCompare(a.day)));
        saved++;
        edit((old) => old.filter((p) => p.id !== draft.id));
        if (pic.caption !== draft.caption.trim()) {
          const warning =
            "The photo was uploaded but the caption didn’t match. Check the album before continuing.";
          say(warning);
          report(warning);
          return;
        }
      }
      write("");
      say(saved === 1 ? "Saved to our album ♡" : saved + " photos saved ♡");
    } catch (err) {
      report(
        (saved ? saved + " saved. " : "") +
          (err instanceof Error ? err.message : "Try a JPEG or PNG.") +
          " Only unsaved photos are shown.",
      );
    } finally {
      uploading.current = false;
      wait(false);
      if (mounted.current) onBusy(false);
    }
  }
  async function remove() {
    if (
      !current ||
      current.author !== author ||
      !window.confirm("Remove this photo from our shared album?")
    )
      return;
    wait(true);
    onBusy(true);
    try {
      const r = await fetch(url(current.id), { method: "DELETE", headers });
      if (!r.ok) throw Error();
      set((old) => old.filter((p) => p.id !== current.id));
      view(null);
      say("Photo removed.");
    } catch {
      window.alert("Couldn’t remove the picture. Try again.");
    } finally {
      wait(false);
      onBusy(false);
    }
  }
  return (
    <div className="journal">
      <div className="journal-head">
        <Heart fill="#ffb9cb" />
        <strong>Our little album</strong>
        <button aria-label="Refresh album" disabled={busy} onClick={refresh}>
          <RefreshCw size={18} />
        </button>
      </div>
      <p>
        Just the two of us · {photos.length}{" "}
        {photos.length === 1 ? "photo" : "photos"}
      </p>
      {(!gallery || photos.length > 0) && (
        <div className="journal-modes">
          {!gallery && (
            <>
              <button aria-pressed={!all} onClick={() => showAll(false)}>
                Calendar
              </button>
              <button aria-pressed={all} onClick={() => showAll(true)}>
                All pics
              </button>
            </>
          )}
          {photos.length > 0 && (
            <button
              onClick={() => {
                showAll(true);
                view(photos[Math.floor(Math.random() * photos.length)]);
              }}
            >
              <Shuffle size={17} />
              Surprise me
            </button>
          )}
        </div>
      )}
      {!all && (
        <>
          <div className="month">
            <button aria-label="Previous photo month" onClick={() => jump(-1)}>
              <ChevronLeft />
            </button>
            <select
              aria-label="Album month"
              value={month}
              onChange={(e) => jump(Number(e.target.value) - month)}
            >
              {months.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Album year"
              value={year}
              onChange={(e) => jump((Number(e.target.value) - year) * 12)}
            >
              {Array.from(
                new Set([
                  2026,
                  2027,
                  year - 1,
                  year,
                  year + 1,
                  ...photos.map((p) => Number(p.day.slice(0, 4))),
                ]),
              )
                .sort((a, b) => a - b)
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
            <button aria-label="Next photo month" onClick={() => jump(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="days">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from(
              { length: new Date(year, month, 0).getDate() },
              (_, i) => {
                const key = day.slice(0, 8) + pad(i + 1);
                const pic = photos.find((p) => p.day === key);
                return (
                  <button
                    key={key}
                    aria-label={key + (pic ? " · Photos" : "")}
                    aria-pressed={key === day}
                    onClick={() => select(key)}
                    style={
                      i === 0
                        ? {
                            gridColumnStart:
                              1 + new Date(year, month - 1, 1).getDay(),
                          }
                        : undefined
                    }
                  >
                    {pic && <img alt="" src={url(pic.id, true)} />}
                    <b>{i + 1}</b>
                  </button>
                );
              },
            )}
          </div>
          <h3>{dateName(day)}</h3>
        </>
      )}
      <p role="status">{status}</p>
      {unavailable && (
        <button className="primary" onClick={refresh} disabled={busy}>
          Refresh
        </button>
      )}
      {shown.length === 0 && !busy && !unavailable && (
        <p>
          {all
            ? "Choose a calendar day to start your album."
            : "Our first photo for this day could go here. 💕"}
        </p>
      )}
      <div className="contact-sheet">
        {shown.map((p) => (
          <button
            key={p.id}
            aria-label={
              "Open " + dateName(p.day) + " · " + (p.caption || by(p))
            }
            onClick={() => view(p)}
          >
            <img loading="lazy" src={url(p.id, true)} alt={p.caption} />
            <span>{all ? dateName(p.day) : by(p)}</span>
            {p.caption && <span className="photo-caption">{p.caption}</span>}
          </button>
        ))}
      </div>
      {!all && !unavailable && (
        <div className="add-photo">
          <input
            aria-label="Photo caption"
            placeholder="Optional caption for this batch"
            maxLength={240}
            value={caption}
            disabled={busy}
            onChange={(e) => write(e.target.value)}
          />
          <div className="photo-actions">
            <label>
              <Images size={18} />
              Add photos
              <input
                type="file"
                aria-label="Add photos"
                accept="image/*"
                multiple
                disabled={busy}
                onChange={(e) => {
                  const list = Array.from(e.target.files || []);
                  e.target.value = "";
                  stage(list);
                }}
              />
            </label>
            <Selfie
              disabled={busy}
              name="Selfie"
              onSave={(src) => stage(src)}
            />
          </div>
          <small>
            Review each photo and caption before sharing. Nothing uploads until
            you confirm.
          </small>
        </div>
      )}
      {reviewing && (
        <dialog
          ref={review}
          className="upload-review"
          aria-labelledby="review-title"
          onCancel={(e) => {
            e.preventDefault();
            if (!uploading.current) edit([]);
          }}
        >
          <h3 id="review-title">
            {drafts.length === 1
              ? "Upload this photo?"
              : "Upload these photos?"}
          </h3>
          <p>
            {dateName(day)} · Shared with {reverse ? "Subham" : "Smriti"}
          </p>
          <div className="draft-list">
            {drafts.map((draft, i) => (
              <div className="draft-row" key={draft.id}>
                <LocalPreview source={draft.source} />
                <div>
                  <div className="line">
                    <b>Photo {i + 1}</b>
                    <button
                      disabled={busy}
                      aria-label={"Remove photo " + (i + 1) + " from selection"}
                      onClick={() =>
                        edit((old) => old.filter((p) => p.id !== draft.id))
                      }
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <textarea
                    aria-label={"Caption for photo " + (i + 1)}
                    disabled={busy}
                    rows={3}
                    placeholder="Add a caption…"
                    maxLength={240}
                    value={draft.caption}
                    onChange={(e) => {
                      const text = e.target.value;
                      edit((old) =>
                        old.map((p) =>
                          p.id === draft.id ? { ...p, caption: text } : p,
                        ),
                      );
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p role="status">{progress}</p>
          <div className="review-buttons">
            <button disabled={busy} onClick={() => edit([])}>
              Cancel
            </button>
            <button disabled={busy} className="primary" onClick={upload}>
              {busy ? "Uploading…" : "Yes, upload"}
            </button>
          </div>
        </dialog>
      )}
      <dialog
        ref={dialog}
        className="photo-view"
        aria-label="Photo viewer"
        onClose={() => view(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        {current && (
          <>
            <div className="line">
              <span>
                {index + 1} / {shown.length}
              </span>
              <button aria-label="Close photo" onClick={() => view(null)}>
                <X />
              </button>
            </div>
            <img
              key={current.id}
              src={url(current.id)}
              alt={current.caption || "Our photo"}
              onTouchStart={(e) => (start.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const d = start.current - e.changedTouches[0].clientX;
                if (Math.abs(d) > 45) move(Math.sign(d));
              }}
            />
            <div className="line">
              <button
                disabled={shown.length < 2}
                aria-label="Previous picture"
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </button>
              <b>
                {dateName(current.day)} · {by(current)}
              </b>
              <button
                aria-label="Next picture"
                disabled={shown.length < 2}
                onClick={() => move(1)}
              >
                <ChevronRight />
              </button>
            </div>
            <p>{current.caption}</p>
            <div className="line">
              <a href={url(current.id)} download={"us-" + current.day + ".jpg"}>
                <Download size={17} /> Download
              </a>
              {current.author === author && (
                <button disabled={busy} onClick={remove}>
                  <Trash2 size={16} />
                  Remove
                </button>
              )}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
