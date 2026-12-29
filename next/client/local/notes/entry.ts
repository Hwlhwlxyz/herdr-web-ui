// local extensions (custom-docs/scratch-notes.md): the scratch notes' entry in the More menu at the top right of a pane
// (screens/pane.tsx). The drawer itself is fetched at the first press, as upstream fetches what only a later part needs.
import { NotebookPen } from "lucide-react";
import type { Choice } from "../../more.tsx";
import { words } from "./words.ts";

/** Opens the drawer, or brings the keyboard to it where it is open already. */
export function openNotes(): void {
  void import("./drawer.tsx").then(({ show }) => show(), () => { /* the connection is gone: a press later fetches it again */ });
}

export const notesChoice = (): Choice => ({ icon: NotebookPen, label: words.notes, act: openNotes });
