export type Story = {
  dates?: Record<string, string>;
  poseCues?: string[];
  memories: { id: number; caption: string; url: string }[];
  letter: string;
  wishes: string[];
  question: string;
  poses: string[];
  voice: string;
  song: string;
  clip?: string;
  title: string;
  quiz: { prompt: string; options: string[]; correct: number }[];
};
export function youtubeId(input: string) {
  try {
    const url = new URL(input.trim());
    const host = url.hostname.replace(/^(www|m|music)\./, "");
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : host === "youtube.com"
          ? url.searchParams.get("v") ||
            url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
          : "";
    return id && /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}
export function valid(s: Story) {
  const text = (v: unknown) =>
    typeof v === "string" && v.trim().length > 0 && v.length < 8000;
  const photo = (v: string) =>
    typeof v === "string" &&
    (!v || /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v));
  const three = (v: unknown) => Array.isArray(v) && v.length === 3;
  return (
    !!s &&
    (s.dates === undefined ||
      (s.dates !== null &&
        typeof s.dates === "object" &&
        !Array.isArray(s.dates) &&
        Object.entries(s.dates).every(
          ([key, v]) =>
            /^2027-\d{2}-\d{2}$/.test(key) &&
            !Number.isNaN(Date.parse(key)) &&
            new Date(key).toISOString().slice(0, 10) === key &&
            typeof v === "string" &&
            v.length <= 300,
        ))) &&
    (s.poseCues === undefined ||
      (three(s.poseCues) &&
        s.poseCues.every((c) => typeof c === "string" && c.length <= 300))) &&
    text(s.letter) &&
    text(s.question) &&
    three(s.wishes) &&
    s.wishes.every(text) &&
    three(s.poses) &&
    s.poses.every(photo) &&
    three(s.memories) &&
    s.memories.every((m) => m && text(m.caption) && photo(m.url)) &&
    typeof s.voice === "string" &&
    (!s.voice || validVoice(s.voice)) &&
    (!s.clip ||
      (validVoice(s.clip) && s.clip.startsWith("data:audio/wav;base64,"))) &&
    typeof s.title === "string" &&
    typeof s.song === "string" &&
    (!s.song || !!youtubeId(s.song)) &&
    three(s.quiz) &&
    s.quiz.every(
      (q) =>
        q &&
        text(q.prompt) &&
        three(q.options) &&
        q.options.every(text) &&
        new Set(q.options.map((o) => o.trim())).size === 3 &&
        [0, 1, 2].includes(q.correct),
    )
  );
}

export function validVoice(url: unknown): url is string {
  return (
    typeof url === "string" &&
    url.length <= 2400040 &&
    /^data:audio\/(webm|mp4|mpeg|ogg|wav|x-wav|aac|x-m4a);base64,[a-zA-Z0-9+/]+={0,2}$/.test(
      url,
    )
  );
}
