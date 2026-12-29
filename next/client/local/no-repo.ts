/**
 * local extensions (custom-docs/no-repo.md): a folder that is in no Git repository is asked about once a page.
 *
 * use-changes.ts asks for a pane's changes when the pane is shown, again with each change of its agent's status, and every
 * 15 seconds while the agent works. In a folder outside a repository each answer is the same 404 `no_repository`, one red
 * line more in the browser's network log each time. Here that answer is kept, by PC and folder, until the page is loaded
 * anew or somebody asks again on purpose: with the button that reads the changes box or the folder box again.
 */
import { useState } from "react";
import type { Changes } from "../../protocol/v1.ts";

/** What use-changes.ts gives for such a folder instead of asking, the same as the PC said. */
export const OUTSIDE: { why: string } = { why: "no_repository" };

const outside = new Set<string>();
/** A pane whose folder is not known yet has no key: it is asked about as before. */
const keyOf = (pc: string, folder: string): string | undefined => folder === "" ? undefined : `${pc}|${folder}`;

/** Whether the PC said that this folder is in no repository, since the page was loaded. */
export function isOutside(pc: string, folder: string): boolean {
  const key = keyOf(pc, folder);
  return key !== undefined && outside.has(key);
}

/**
 * Learns from an answer: `no_repository` is kept; changes mean it is one now (somebody ran `git init`). Anything else, a
 * lost connection too, tells nothing. Says whether the folder is in no repository after it: then use-changes.ts asks no
 * more, neither at once nor every 15 seconds while the agent works.
 */
export function heard(pc: string, folder: string, answer: Changes | { why: string } | null): boolean {
  const key = keyOf(pc, folder);
  if (key === undefined) return false;
  if (answer !== null && "files" in answer) outside.delete(key);
  else if (answer?.why === OUTSIDE.why) outside.add(key);
  return outside.has(key);
}

/** Says each time whether `reads` is another number than the last time: somebody pressed to read again since. */
export function askedAgain(first: number): (reads: number) => boolean {
  let last = first;
  return (reads) => {
    const again = reads !== last;
    last = reads;
    return again;
  };
}

/** One `askedAgain` for each use of use-changes.ts: its `reads` count only for itself. */
export const useAskedAgain = (reads: number): ((reads: number) => boolean) => useState(() => askedAgain(reads))[0];
