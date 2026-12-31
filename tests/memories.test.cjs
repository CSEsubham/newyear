const test = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { GET, POST, DELETE } = require("../app/api/memories/route.ts");
const { sessionCookie } = require("../app/access.ts");
const { midnight } = require("../app/server.ts");

test("a shared photo keeps its date and framing and only the uploader can remove it", async (t) => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "test";
  process.env.GIFT_DB_TOKEN = "test";
  let time = midnight - 1;
  t.mock.method(Date, "now", () => time);
  const base = "http://localhost/api/memories";
  const id = crypto.randomUUID();
  const owner = {
    "x-editor": "subham",
    cookie: sessionCookie(false).split(";")[0],
  };
  const other = {
    "x-editor": "smriti",
    cookie: sessionCookie(true).split(";")[0],
  };
  let saved;
  t.mock.method(global, "fetch", async (url, options) => {
    const { action, payload } = JSON.parse(options.body);
    const { photo, thumb, ...info } = saved || {};
    if (action === "add") {
      saved = { ...payload, id };
      const { photo, thumb, ...result } = saved;
      return Response.json(result);
    }
    if (action === "list") return Response.json(saved ? [info] : []);
    if (action === "remove") {
      if (payload.author !== saved.author) return Response.json(false);
      saved = null;
      return Response.json(true);
    }
    return Response.json(saved?.[action] ?? null);
  });
  assert.equal((await GET(new Request(base))).status, 401);
  assert.equal((await GET(new Request(base, { headers: other }))).status, 200);
  const upload = (bytes, day = "2026-12-20") => {
    const form = new FormData();
    form.set("day", day);
    form.set("caption", " Our first hello ");
    form.set("photo", new Blob([bytes], { type: "image/jpeg" }), "test.jpg");
    return POST(
      new Request(base, { headers: owner, method: "POST", body: form }),
    );
  };
  assert.equal((await upload("bad")).status, 400);
  const portrait = await sharp({
    create: { width: 400, height: 600, channels: 3, background: "pink" },
  })
    .jpeg()
    .toBuffer();
  assert.equal((await upload(portrait, "2027-02-29")).status, 400);
  const r = await upload(portrait);
  assert.equal(r.status, 201);
  time++;
  const list = await (await GET(new Request(base, { headers: other }))).json();
  assert.deepEqual(list, [
    { id, caption: "Our first hello", day: "2026-12-20", author: "subham" },
  ]);
  const url = base + "?id=" + id;
  assert.equal((await GET(new Request(url))).status, 401);
  for (const thumb of [false, true]) {
    const pic = await GET(
      new Request(url + (thumb ? "&thumb=1" : ""), { headers: other }),
    );
    assert.equal(pic.status, 200);
    const { width, height } = await sharp(
      Buffer.from(await pic.arrayBuffer()),
    ).metadata();
    assert.deepEqual([width, height], thumb ? [320, 320] : [400, 600]);
  }
  assert.equal(
    (await DELETE(new Request(url, { headers: other }))).status,
    404,
  );
  assert.equal(
    (await DELETE(new Request(url, { headers: owner }))).status,
    204,
  );
  assert.equal((await GET(new Request(url, { headers: other }))).status, 404);
});

test("the calendar and all-photos viewer show the same shared collection", async (t) => {
  const { JSDOM } = require("jsdom");
  const { window } = new JSDOM("<main></main>");
  Object.assign(global, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { act, createElement } = require("react");
  const root = require("react-dom/client").createRoot(
    document.querySelector("main"),
  );
  const Memories = require("../app/memories.tsx").default;
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  t.mock.method(Date, "now", () => Date.parse("2027-01-01T00:00:01+05:30"));
  const list = [
    { id: "a", author: "smriti", caption: "Midnight", day: "2027-01-01" },
    { id: "b", author: "subham", caption: "Hello", day: "2026-12-20" },
  ];
  t.mock.method(global, "fetch", async (url) =>
    Response.json(url === "/api/calendar-session" ? { role: "subham" } : list),
  );
  await act(async () =>
    root.render(createElement(Memories, { reverse: false, onBusy() {} })),
  );
  const click = async (s) => act(async () => document.querySelector(s).click());
  assert.equal(document.querySelectorAll(".contact-sheet button").length, 1);
  await click('[aria-label="Previous photo month"]');
  await click('[aria-label^="2026-12-20"]');
  await click(".contact-sheet button");
  assert.match(document.querySelector("dialog").textContent, /Hello/);
  assert.match(document.querySelector("dialog").textContent, /Remove/);
  await click('[aria-label="Close photo"]');
  await click(".journal-modes button:nth-child(2)");
  assert.equal(document.querySelectorAll(".contact-sheet button").length, 2);
  await click(".contact-sheet button");
  assert.doesNotMatch(document.querySelector("dialog").textContent, /Remove/);
  await click('[aria-label="Next picture"]');
  assert.match(document.querySelector("dialog").textContent, /Hello/);
  const { CalendarButton } = require("../app/calendar-button.tsx");
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new window.Event("close"));
  };
  await act(async () =>
    root.render(createElement(CalendarButton, { preview: false })),
  );
  await click(".open-calendar");
  for (
    let i = 0;
    i < 100 && !document.querySelector(".contact-sheet button");
    i++
  ) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  const modes = ".shared-calendar > .journal-modes";
  const allPics = modes + " button:nth-child(2)";
  assert.equal(document.querySelector(allPics).textContent, "All pics");
  await click('[aria-label="Previous photo month"]');
  await click('[aria-label^="2026-12-20"]');
  await click(allPics);
  assert.equal(document.querySelectorAll(".contact-sheet button").length, 2);
  assert.equal(
    document.querySelector(allPics).getAttribute("aria-pressed"),
    "true",
  );
  await click(".contact-sheet button");
  await click('[aria-label="Close photo"]');
  assert.ok(
    document.querySelector(".calendar-popup[open] .shared-calendar"),
    "closing the photo should leave the calendar intact",
  );
  assert.equal(document.querySelectorAll(".contact-sheet button").length, 2);
  await click(".contact-sheet button");
  await act(async () => document.querySelector(".photo-view").close());
  assert.equal(
    document.querySelector(allPics).getAttribute("aria-pressed"),
    "true",
  );
  await click(modes + " button:first-child");
  assert.equal(document.querySelectorAll(".contact-sheet button").length, 1);
  assert.match(document.querySelector(".contact-sheet").textContent, /Hello/);
  await click(allPics);
  await click('[aria-label="Close calendar"]');
  assert.equal(document.querySelector(".calendar-popup"), null);
  await click(".open-calendar");
  assert.ok(document.querySelector(".calendar-popup[open] .shared-calendar"));
  await act(() => root.unmount());
  window.close();
});

test("photo selection waits for consent and sends the final caption for each file", async (t) => {
  const { JSDOM } = require("jsdom");
  const { window } = new JSDOM("<main></main>");
  Object.assign(global, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { act, createElement } = require("react");
  const root = require("react-dom/client").createRoot(
    document.querySelector("main"),
  );
  const Memories = require("../app/memories.tsx").default;
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} });
  window.HTMLCanvasElement.prototype.toBlob = (cb) =>
    cb(new Blob(["image"], { type: "image/jpeg" }));
  global.createImageBitmap = async () => ({
    width: 480,
    height: 640,
    close() {},
  });
  const uploads = [];
  const saved = [];
  t.mock.method(global, "fetch", async (url, opts) => {
    if (opts.method !== "POST") return Response.json(saved);
    const caption = opts.body.get("caption");
    uploads.push(caption);
    if (uploads.length === 2) return new Response(null, { status: 503 });
    const pic = {
      id: String(uploads.length),
      author: "subham",
      caption,
      day: opts.body.get("day"),
    };
    saved.push(pic);
    return Response.json(pic, { status: 201 });
  });
  await act(async () =>
    root.render(createElement(Memories, { reverse: false, onBusy() {} })),
  );
  const pick = async () =>
    act(async () => {
      const input = document.querySelector('[aria-label="Add photos"]');
      Object.defineProperty(input, "files", {
        configurable: true,
        value: [new File(["abc"], "a.jpg"), new File(["def"], "b.jpg")],
      });
      input.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
  const click = (s) => act(async () => document.querySelector(s).click());
  await pick();
  assert.ok(document.querySelector("dialog.upload-review").open);
  assert.equal(uploads.length, 0);
  await click(".review-buttons button");
  assert.equal(uploads.length, 0);
  assert.equal(document.querySelectorAll(".upload-review").length, 0);
  await pick();
  for (const [i, value] of ["Our first hello 💗", "Midnight walk"].entries()) {
    await act(async () => {
      const input = document.querySelectorAll(".draft-row textarea")[i];
      Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value",
      ).set.call(input, value);
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
  }
  assert.equal(uploads.length, 0);
  await click(".review-buttons .primary");
  assert.deepEqual(uploads, ["Our first hello 💗", "Midnight walk"]);
  assert.equal(document.querySelectorAll(".draft-row").length, 1);
  assert.equal(
    document.querySelector(".draft-row textarea").value,
    "Midnight walk",
  );
  await click(".review-buttons .primary");
  assert.deepEqual(uploads, [
    "Our first hello 💗",
    "Midnight walk",
    "Midnight walk",
  ]);
  assert.equal(document.querySelectorAll(".upload-review").length, 0);
  await click('[aria-label="Refresh album"]');
  assert.deepEqual(
    [...document.querySelectorAll(".photo-caption")].map((e) => e.textContent),
    ["Our first hello 💗", "Midnight walk"],
  );
  await act(() => root.unmount());
  window.close();
});
