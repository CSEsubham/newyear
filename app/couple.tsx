"use client";
import { createContext, useContext } from "react";
export const Couple = createContext({ reverse: false });
export function useCouple() {
  const { reverse } = useContext(Couple);
  const sender = reverse ? "Smriti" : "Subham";
  const recipient = reverse ? "Subham" : "Smriti";
  const replyHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (reverse) {
    replyHeaders["x-gift-from"] = "smriti";
  }
  return { reverse, sender, recipient, replyHeaders };
}
