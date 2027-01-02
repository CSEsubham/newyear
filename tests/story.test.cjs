const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { act } = require("react");
const createRoot = (container) =>
  require("react-dom/client").createRoot(container);
const readGift = require("../app/api/gift/route.ts").GET;
const Page = require("../app/page.tsx").default;
const { POST } = require("../app/api/booth/route.ts");
const { GET } = require("../app/api/time/route.ts");

test("IST midnight gate and full story", async (t) => {
  const midnight = Date.parse("2026-12-31T18:30:00Z");
  let time = midnight - 1;
  t.mock.method(Date, "now", () => time);
  delete process.env.SUPABASE_URL;
  process.env.NODE_ENV = "test";
  const original = process.cwd();
  const fs = require("node:fs");
  const tmp = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "ny-tests-"),
  );
  process.chdir(tmp);
  t.after(() => {
    process.chdir(original);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
  const voice = require("../app/api/voice/route.ts").POST;
  const sendNote = (url) =>
    voice(
      new Request("http://localhost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(url),
      }),
    );
  const audio = "data:audio/webm;base64,YWJj";
  assert.equal((await sendNote(audio)).status, 423);
  const editor = require("../app/api/editor/route.ts").POST;
  const answers = require("../app/api/answers/route.ts").POST;
  const request = (password, story) =>
    editor(
      new Request("http://localhost", {
        method: "POST",
        headers: { "x-editor-password": password },
        body: JSON.stringify({ story }),
      }),
    );
  process.env.SUBHAM_PASSWORD = "test-password";
  process.env.GIFT_DB_TOKEN = "test-db-token";
  const session = require("../app/api/session/route.ts").POST;
  const login = (body = {}, headers = {}) =>
    session(
      new Request("http://localhost", {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify({ role: "smriti", ...body }),
      }),
    );
  const admin = await login(
    { role: "subham" },
    { "x-editor-password": "test-password" },
  );
  assert.equal(admin.status, 200);
  const invite = (await admin.json()).invite;
  const adminCookie = admin.headers.get("set-cookie").split(";")[0];
  assert.equal((await login({ role: "subham", auto: true })).status, 401);
  assert.equal(
    (await login({ role: "subham", auto: true }, { cookie: adminCookie }))
      .status,
    200,
  );
  assert.equal(
    (await login({ setup: true, password: "her-password", invite })).status,
    423,
  );
  const calendarSession = require("../app/api/calendar-session/route.ts").POST;
  const calendarLogin = (code) =>
    calendarSession(
      new Request("http://localhost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite: code }),
      }),
    );
  assert.equal((await (await calendarLogin("wrong")).json()).role, null);
  const access = await calendarLogin(invite);
  const photoOnly = access.headers.get("set-cookie").split(";")[0];
  assert.equal((await access.json()).role, "smriti");
  const probe = new Request("http://localhost", {
    headers: { cookie: photoOnly },
  });
  const { photoSession, authorized } = require("../app/access.ts");
  assert.ok(photoSession(probe));
  assert.equal(authorized(probe, true), false);
  assert.equal(authorized(probe), false);
  let herCookie = "";

  const herEditor = (payload = {}, password = "her-password") =>
    editor(
      new Request("http://localhost", {
        method: "POST",
        headers: {
          "x-editor": "smriti",
          cookie: password === "her-password" ? herCookie : adminCookie,
        },
        body: JSON.stringify(payload),
      }),
    );
  assert.equal((await herEditor()).status, 423);

  assert.equal((await request("wrong")).status, 401);
  const draft = (await (await request("test-password")).json()).story;
  assert.equal(
    (
      await request("test-password", {
        ...draft,
        song: "https://fake.example/",
      })
    ).status,
    400,
  );
  draft.song = "https://youtu.be/abcdefghijk";
  draft.title = "Our song";
  draft.wishes[0] = "Keep a spare hoodie for you";
  assert.equal((await request("test-password", draft)).status, 200);
  assert.equal((await answers(new Request("http://localhost"))).status, 423);
  let submissions = 0;
  t.mock.method(global, "fetch", async (url, options) => {
    if (url === "/api/gift") return Response.json(draft);
    assert.equal(url, "/api/answers");
    submissions++;
    return answers(new Request("http://localhost", options));
  });
  assert.equal((await GET().json()).remaining, 1);
  assert.equal((await Page()).props.story, undefined);
  assert.equal((await POST(new Request("http://localhost"))).status, 423);
  assert.equal((await readGift()).status, 423);
  time++;
  assert.equal((await Page()).props.story, undefined);
  assert.equal((await (await readGift()).json()).letter, draft.letter);
  assert.equal((await (await login()).json()).status, "create");
  assert.equal(
    (await login({ setup: true, password: "her-password", invite: "invalid" }))
      .status,
    401,
  );
  const registered = await login({
    setup: true,
    password: "her-password",
    invite,
  });
  assert.equal(registered.status, 200);
  assert.equal((await (await calendarLogin(invite)).json()).role, null);
  assert.equal((await editor(probe)).status, 401);

  herCookie = registered.headers.get("set-cookie").split(";")[0];
  assert.ok(registered.headers.get("set-cookie").includes("HttpOnly"));
  assert.equal(
    (await login({ setup: true, password: "new-password", invite })).status,
    401,
  );
  assert.equal((await login({ password: "wrong" })).status, 401);
  assert.equal((await login({ password: "her-password" })).status, 200);
  assert.equal(
    (await login({ role: "subham" }, { cookie: herCookie })).status,
    401,
  );
  assert.equal(
    (await login({ logout: true })).headers
      .get("set-cookie")
      .includes("Max-Age=0"),
    true,
  );

  assert.equal((await herEditor({}, "test-password")).status, 401);
  assert.equal((await request("her-password")).status, 401);
  const herGift = (await (await herEditor()).json()).story;
  herGift.dates = { "2027-12-31": "Midnight picnic" };
  herGift.poseCues = ["Wave", "Wink", "Pout"];
  assert.equal(
    (
      await herEditor({
        story: { ...herGift, dates: { "2027-02-29": "oops" } },
      })
    ).status,
    400,
  );
  assert.equal((await herEditor({ story: herGift })).status, 200);
  const openGift = await editor(
    new Request("http://localhost", {
      method: "POST",
      headers: { "x-editor-password": "test-password" },
      body: JSON.stringify({ openGift: true }),
    }),
  );
  assert.deepEqual((await openGift.json()).gift, herGift);
  assert.equal((await (await readGift()).json()).letter, draft.letter);
  const respond = (password) =>
    answers(
      new Request("http://localhost", {
        method: "POST",
        headers: {
          "x-gift-from": "smriti",
          "x-editor-password": password,
          "content-type": "application/json",
        },
        body: "[1,0,2]",
      }),
    );
  assert.equal((await respond("wrong")).status, 401);
  assert.equal((await respond("test-password")).status, 201);
  assert.ok(
    (await (await herEditor()).json()).answers.answers.every((a) => a.match),
  );
  assert.equal((await (await request("test-password")).json()).answers, null);

  assert.equal((await sendNote("data:text/html;base64,YWJj")).status, 400);
  assert.equal((await sendNote(audio)).status, 201);
  assert.equal(
    (await (await request("test-password")).json()).voice.url,
    audio,
  );
  assert.ok(!JSON.stringify(await (await readGift()).json()).includes(audio));
  assert.equal((await GET().json()).remaining, 0);
  assert.equal((await POST(new Request("http://localhost"))).status, 400);
  const { window } = new JSDOM('<div id="app"></div>');
  Object.assign(global, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  window.scrollTo = () => {};
  const root = createRoot(document.querySelector("#app"));
  const view = await Page();
  window.location.hash = "invite=" + invite;
  await act(async () => root.render(view));
  assert.equal(
    document
      .querySelector('.editor-link[href^="/smriti"]')
      .getAttribute("href"),
    "/smriti#invite=" + invite,
  );
  assert.equal(
    document.querySelector('.editor-link[href="/subham"]').textContent,
    "Subham’s side",
  );
  const click = (selector = ".primary") =>
    act(async () => document.querySelector(selector).click());
  const check = (text) =>
    assert.ok(document.body.textContent.includes(text), text);
  check("Happy New Year");
  check("Our song");
  assert.equal(
    document.querySelector(".song").href,
    "https://www.youtube.com/watch?v=abcdefghijk",
  );
  await click();
  check("20 Dec");
  await click('[aria-label="Next photo"]');
  check("21 Dec");
  await click();
  check("Dear Smriti,");
  await click();
  check("spare hoodie");
  await click();
  assert.equal(document.querySelector(".primary"), null);
  await click(".choice:nth-of-type(2)");
  check("Sad Subham");
  await click();
  await click(".choice:nth-of-type(2)");
  check("Correct!");
  await click();
  await click(".choice");
  await act(async () => {
    document.querySelector(".primary").click();
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  assert.equal(submissions, 1);
  const result = await (await request("test-password")).json();
  assert.deepEqual(
    result.answers.answers.map((a) => a.match),
    [false, true, false],
  );
  async function waitForSlide(text) {
    for (let i = 0; i < 100 && !document.body.textContent.includes(text); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    }
    check(text);
  }
  await waitForSlide("my wife?");
  await click(".no");
  check("Why no");
  assert.ok(document.querySelector(".reason .primary").disabled);
  const textarea = document.querySelector(".reason textarea");
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value",
    ).set.call(textarea, "Let’s talk first");
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await act(async () => {
    document.querySelector(".reason .primary").click();
    await new Promise((r) => setTimeout(r, 40));
  });
  check("Message sent");
  check("HMPH!");
  check("You’re mineeeee!");
  assert.ok(document.querySelector(".no").disabled);
  const afterReason = await (await request("test-password")).json();
  assert.equal(afterReason.answers.reason, "Let’s talk first");
  assert.deepEqual(afterReason.answers.answers, result.answers.answers);
  await click();
  await waitForSlide("photo booth");
  assert.equal(document.querySelectorAll("input").length, 3);
  assert.ok(document.querySelector(".primary").disabled);
  const Gift = require("../app/gift.tsx").default;
  await act(() =>
    root.render(
      require("react").createElement(Gift, {
        key: "preview",
        story: draft,
        remaining: 0,
        preview: true,
      }),
    ),
  );
  for (let i = 0; i < 4; i++) await click();
  for (let i = 0; i < 3; i++) {
    await click(".choice");
    await click();
  }
  check("my wife?");
  assert.equal(submissions, 2);
  await click();
  check("YESSS!");
  check("When should we get married?");
  for (let i = 0; i < 3; i++) await click(".wedding .choice");
  check("unofficial wedding plan");
  await click(".wedding .no");
  check("first mission");
  await click(".wedding .choice:nth-of-type(2)");
  check("300 selfies");
  await click();
  check("photo booth");
  assert.equal(submissions, 2);
  let draws = 0;
  global.createImageBitmap = async () => ({
    width: 720,
    height: 540,
    close() {},
  });
  global.Image = class {
    async decode() {}
  };
  window.HTMLCanvasElement.prototype.getContext = () => ({
    drawImage() {
      draws++;
    },
    translate() {},
    scale() {},
    fillText() {},
    fillRect() {},
  });
  window.HTMLCanvasElement.prototype.toDataURL = () =>
    "data:image/jpeg;base64,YQ==";
  let stopped = 0;
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  Object.defineProperty(global.navigator, "mediaDevices", {
    configurable: true,
    value: {
      async getUserMedia(opts) {
        assert.equal(opts.audio, false);
        assert.equal(opts.video.facingMode.ideal, "user");
        return {
          getTracks: () => [
            {
              stop() {
                stopped++;
              },
            },
          ],
        };
      },
    },
  });
  window.HTMLVideoElement.prototype.play = async function () {
    Object.defineProperties(this, {
      videoWidth: { value: 1080 },
      videoHeight: { value: 1920 },
      readyState: { value: 4 },
    });
    this.dispatchEvent(new window.Event("playing"));
  };
  await click(".snap");
  check("Match my pose");
  await click(".viewfinder .primary");
  check("Use photo");
  assert.equal(stopped, 1);
  await click(".viewfinder .camera-bar:last-child button");
  check("Take photo");
  await click(".viewfinder .primary");
  await click(".viewfinder .primary");
  assert.equal(stopped, 2);
  assert.equal(document.querySelector("dialog.viewfinder"), null);
  check("Retake 1");
  for (const input of [...document.querySelectorAll("input")].slice(1)) {
    Object.defineProperty(input, "files", {
      value: [new window.File(["x"], "test.jpg")],
    });
    await act(async () =>
      input.dispatchEvent(new window.Event("change", { bubbles: true })),
    );
  }
  await act(async () => document.querySelector(".primary").click());
  assert.equal(draws, 10);
  check("Download strip");
  check("Preview only");
  assert.equal(submissions, 2);
  global.FileReader = window.FileReader;
  global.Blob = window.Blob;
  let released = false;
  navigator.mediaDevices.getUserMedia = async (opts) => {
    assert.equal(opts.audio, true);
    return {
      getTracks: () => [
        {
          stop() {
            released = true;
          },
        },
      ],
    };
  };
  global.MediaRecorder = class {
    constructor(stream) {
      this.stream = stream;
      this.mimeType = "audio/webm";
    }
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable({ data: new Blob(["abc"]) });
      this.onstop();
    }
  };
  await click(".voice .primary");
  check("Stop");
  await act(async () => {
    document.querySelector(".voice .primary").click();
    await new Promise((r) => setTimeout(r, 30));
  });
  assert.equal(released, true);
  assert.equal(document.querySelector(".voice audio").src, audio);
  assert.ok(!document.body.textContent.includes("Send to Subham"));
  const plan = ["December 22", "Auto", "Selfies"];
  const saved = await answers(
    new Request("http://localhost", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wedding: plan }),
    }),
  );
  assert.equal(saved.status, 201);
  const response = await (await request("test-password")).json();
  assert.deepEqual(response.answers.wedding, plan);
  assert.equal(response.answers.reason, undefined);
  assert.deepEqual(response.answers.answers, result.answers.answers);
  check("Record again");
  check("Mic off");
  const strip = document.querySelector("a[download]").href;
  await click("section > div > button.primary");
  check("Smriti, you’re my life.");
  check("I hope you’ll be with me forever");
  check("from the site to Insta");
  check("your own Laduu ♡");
  await click('[aria-label="Previous slide"]');
  assert.equal(document.querySelector("a[download]").href, strip);
  assert.equal(document.querySelector(".voice audio").src, audio);
  await act(() =>
    root.render(
      require("react").createElement(Gift, {
        key: "reverse",
        story: herGift,
        remaining: 0,
        reverse: true,
        preview: true,
      }),
    ),
  );
  check("For Subham");
  await click(".open-calendar");
  await waitForSlide("Our 2027");
  let total = 0;
  for (let month = 0; month < 12; month++) {
    total += document.querySelectorAll(".days button").length;
    if (month < 11) await click('[aria-label="Next month"]');
  }
  assert.equal(total, 365);
  await click('[aria-label^="2027-12-31"]');
  check("Midnight picnic");
  assert.ok(document.querySelector('[aria-label="Next month"]').disabled);
  await act(() => root.unmount());
  window.close();
});

test("song clip contains only the requested interval", () => {
  const { clipWav } = require("../app/song-clip.tsx");
  const samples = new Float32Array(4000);
  samples.fill(0.5, 1000, 3000);
  const source = {
    length: 4000,
    sampleRate: 1000,
    numberOfChannels: 1,
    getChannelData: () => samples,
  };
  const result = new DataView(clipWav(source, 1, 2));
  assert.equal(result.byteLength, 4044);
  assert.equal(result.getUint32(40, true), 4000);
  assert.equal(result.getInt16(44, true), 0);
  assert.equal(result.getInt16(444, true), 16383);
  assert.equal(result.getInt16(4042, true), 0);
  assert.throws(() => clipWav(source, 0, 31));
});

test("the audio clip plays after the voice note without opening YouTube", async () => {
  const { window } = new JSDOM('<div id="app"></div>');
  Object.assign(global, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  window.scrollTo = () => {};
  const plays = [];
  window.HTMLMediaElement.prototype.play = async function () {
    plays.push(this.src);
  };
  window.HTMLMediaElement.prototype.pause = function () {};
  const Gift = require("../app/gift.tsx").default;
  const root = createRoot(document.querySelector("#app"));
  const story = {
    ...require("../app/store.ts").initial,
    song: "https://youtu.be/abcdefghijk",
    voice: "data:audio/webm;base64,YQ==",
    clip: "data:audio/wav;base64,Yg==",
  };
  await act(() =>
    root.render(require("react").createElement(Gift, { story, remaining: 0 })),
  );
  assert.equal(document.querySelector(".song"), null);
  assert.ok(document.querySelector(".player audio").loop);
  assert.ok(document.querySelector('[aria-label="Play song"]'));
  await act(() => document.querySelector(".primary").click());
  assert.deepEqual(plays, [story.voice]);
  await act(() =>
    document.querySelector("audio").dispatchEvent(new window.Event("ended")),
  );
  assert.deepEqual(plays, [story.voice, story.clip]);
  await act(() => root.unmount());
  window.close();
});

test("share metadata uses only the public origin and generic artwork", (t) => {
  const { homepageMetadata } = require("../app/metadata.ts");
  const original = process.env.SITE_URL;
  t.after(() => {
    if (original === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = original;
  });
  process.env.SITE_URL =
    "https://surprise.example/path?invite=private#invite=private";
  const meta = homepageMetadata("localhost:3000");
  assert.equal(meta.alternates.canonical.href, "https://surprise.example/");
  assert.equal(
    meta.openGraph.images[0].url.href,
    "https://surprise.example/share-card",
  );
  assert.equal(meta.twitter.card, "summary_large_image");
  assert.doesNotMatch(JSON.stringify(meta), /Smriti|Subham|invite|private/i);
});
