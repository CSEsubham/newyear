import { database } from "./server";
import type { Story } from "./story";
import { mkdir, writeFile, readFile, rename } from "node:fs/promises";

export const initial: Story = {
  memories: [
    "20 Dec · We met online and forgot to stop talking",
    "21 Dec · I proposed. Patience lasted one day.",
    "22 Dec · You said yes. Best notification ever.",
  ].map((caption, i) => ({ id: i + 1, caption, url: "" })),
  letter:
    "Dear Smriti,\n\nI missed your birthday on December 18 by two days. Then on the 20th, we met online and talked so much that by the 21st I had a question for you. On the 22nd, you said yes.\n\nMost people get twelve months for a year in review. I got the last few days of December with you, and they’re the part I want to keep.\n\nTonight, for the very first time, I get to say this to my girlfriend. Happy New Year, Smriti Chauhan. I can’t wait to have a whole calendar with you.",
  wishes: [
    "I promise to celebrate your next December 18 properly. No more arriving two days late.",
    "I promise to listen, even when the conversation gets hard.",
    "I promise to keep flirting with you, even when we’re 82 and 86.",
  ],
  question:
    "Smriti, will you be my lover, my best friend, and one day, my wife?",
  poses: ["", "", ""],
  voice: "",
  song: "",
  title: "",
  quiz: [
    {
      prompt: "How long did I manage to play it cool before proposing?",
      options: [
        "One whole day",
        "A respectable month",
        "Still playing it cool",
      ],
      correct: 0,
    },
    {
      prompt: "Which date should my phone declare a national holiday?",
      options: ["December 20", "December 22", "Every payday"],
      correct: 1,
    },
    {
      prompt:
        "When does your 22-year-old boyfriend require cake and excessive attention?",
      options: [
        "December 18, when I turned 26",
        "Every time he says “I’m fine”",
        "October 27",
      ],
      correct: 2,
    },
  ],
};
export type Answers = {
  reason?: string;
  wedding?: string[];
  time: string;
  answers: { prompt: string; choice: string; match: boolean }[];
};
export type VoiceMessage = { url: string; time: string };
type Slots = {
  smriti_story: Story;
  smriti_answers: Answers;
  smriti_voice: VoiceMessage;
  voice: VoiceMessage;
  story: Story;
  answers: Answers;
};
export async function store<K extends keyof Slots>(
  item: K,
  payload?: Slots[K],
): Promise<{ value: Slots[K] | null; local: boolean }> {
  const file = ".gift-local/" + item + ".json";
  const local = async () => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {
      return null;
    }
  };
  if (process.env.GIFT_DB_TOKEN && process.env.SUPABASE_URL) {
    try {
      const { data, error } = await database().rpc("newyear_gift", {
        access_token: process.env.GIFT_DB_TOKEN,
        item,
        payload: payload ?? null,
      });
      if (error) throw error;
      const fallback =
        !payload && !data && process.env.NODE_ENV === "development"
          ? await local()
          : null;
      return { value: payload ?? data ?? fallback, local: !!fallback };
    } catch {
      if (process.env.NODE_ENV === "production")
        throw Error("Database unavailable");
    }
  }
  if (process.env.NODE_ENV === "production")
    throw Error("Missing database settings");
  if (payload) {
    await mkdir(".gift-local", { recursive: true });
    const tmp = file + "." + crypto.randomUUID();
    await writeFile(tmp, JSON.stringify(payload), { mode: 0o600 });
    await rename(tmp, file);
  }
  return { value: payload ?? (await local()), local: true };
}

export const smritiTemplate: Story = {
  ...initial,
  letter:
    "Dear Subham,\n\nWe only had a few days of December together, and now we get a whole year. Here’s what I want you to know…",
  wishes: [
    "I promise to keep making you laugh.",
    "I promise to make time for our long talks.",
    "I promise to save you the first bite of cake.",
  ],
  question:
    "Subham, will you be my favourite person, my best friend and one day my husband?",
  quiz: [
    {
      prompt: "What did you do the day after we met?",
      options: ["Played it cool", "Proposed to me", "Lost your Wi-Fi"],
      correct: 1,
    },
    {
      prompt: "When do I expect birthday cake?",
      options: ["December 18", "October 27", "Every Monday"],
      correct: 0,
    },
    {
      prompt: "How many pictures do we need for one good selfie?",
      options: ["One", "Two", "At least 300"],
      correct: 2,
    },
  ],
};
