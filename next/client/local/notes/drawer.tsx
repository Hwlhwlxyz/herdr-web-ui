// local extensions (custom-docs/scratch-notes.md): the drawer of the scratch notes, one note at a time in a plain textarea.
// Every keystroke is stored in this browser; nothing goes to a pane, the copy button only copies.
//
// It has a React root of its own on the body, made at the first press: upstream gets no line for where it stands. #root is a
// stacking context of its own (style.css), so the drawer lies over all of the page, and having no z-index it lies under each
// menu, sheet or dialog that opens after it (Base UI puts those on the body when they open). As a dialog that is not modal,
// keys typed in it are not taken for shortcuts (keys.ts) and no terminal takes the keyboard from it (terminal/face.tsx).
import { Check, Copy, Plus, Trash2, X } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { copy } from "../../copy.ts";
import { TOOL, useNarrow } from "../../parts.tsx";
import { titleOf } from "./notes.ts";
import { addNote, isOpen, removeNote, select, setOpen, setText, setWidth, useNotes, useOpen } from "./store.ts";
import { words as t } from "./words.ts";

let host: HTMLElement | undefined;

/** Opens the drawer, made at its first use; where it is open already the keyboard goes to it. */
export function show(): void {
  if (!host) {
    host = Object.assign(document.createElement("div"), { id: "ovis-local-notes" });
    document.body.append(host);
    createRoot(host).render(<Notes />);
  }
  if (isOpen()) host.querySelector("textarea")?.focus();
  else setOpen(true);
}

function Notes() {
  return useOpen() ? <Drawer /> : null;
}

const BUTTON = `${TOOL} text-dim hover:text-strong`;

function Drawer() {
  const { notes, active, saved, width } = useNotes();
  const note = notes.find((entry) => entry.id === active) ?? notes[0]!;
  const narrow = useNarrow();
  const surface = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [copied, setCopied] = useState<"idle" | "copied" | "refused">("idle");
  const [armed, setArmed] = useState(false);

  useEffect(() => { editor.current?.focus(); }, [note.id]);
  useEffect(() => { setRange([0, 0]); setArmed(false); setCopied("idle"); }, [note.id]);
  useEffect(() => {
    if (copied === "idle") return;
    const timer = window.setTimeout(() => setCopied("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  const close = useCallback(() => setOpen(false), []);
  // Escape from inside closes it, unless a modal above it has the key
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || !surface.current?.contains(document.activeElement)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const [start, end] = range;
  const picked = end > start && end <= note.text.length;
  const doCopy = async (): Promise<void> => {
    const [from, to] = picked ? [start, end] : [0, note.text.length];
    if (await copy(note.text.slice(from, to))) { setCopied("copied"); return; }
    // refused: leave the text selected for Ctrl+C
    const box = editor.current;
    box?.focus();
    box?.setSelectionRange(from, to);
    setCopied("refused");
  };

  const remove = (): void => {
    if (note.text.trim() !== "" && !armed) { setArmed(true); return; }
    removeNote(note.id);
  };

  // drag the left edge to resize (a computer)
  const drag = (event: ReactPointerEvent<HTMLDivElement>): void => {
    event.preventDefault();
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const from = surface.current?.getBoundingClientRect().width ?? width;
    const move = (next: PointerEvent): void => {
      setWidth(Math.round(Math.max(300, Math.min(window.innerWidth - 120, from + startX - next.clientX))));
    };
    const up = (): void => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  };

  const copyLabel = copied === "copied" ? t.copied : copied === "refused" ? t.refused : picked ? t.copySelection : t.copyAll;
  const deleteLabel = armed ? t.deleteAgain : t.deleteNote;
  return (
    <aside ref={surface} role="dialog" aria-modal="false" aria-label={t.notes}
      className={`fixed flex flex-col bg-panel text-text ${narrow ? "inset-0 pt-safe" : "top-12 right-2 bottom-2 overflow-hidden rounded-lg border border-hair-strong shadow-menu"}`}
      style={narrow ? undefined : { width: `min(${width}px, calc(100vw - 120px))` }}>
      {!narrow && <div className="absolute inset-y-0 left-0 w-1.5 cursor-col-resize hover:bg-line-strong" role="separator" aria-orientation="vertical" aria-label={t.resize} onPointerDown={drag} />}
      <header className="flex flex-none items-center gap-1 border-b border-hair py-1.5 pr-1.5 pl-3">
        <h2 className="mr-1 flex-none text-sm font-semibold text-strong">{t.notes}</h2>
        <select className="h-8 min-w-0 flex-1 truncate rounded-md border border-hair-strong bg-input px-2 text-sm text-text touch:h-11" value={note.id} aria-label={t.list} onChange={(event) => select(event.target.value)}>
          {notes.map((entry) => <option key={entry.id} value={entry.id}>{titleOf(entry.text) || t.untitled}</option>)}
        </select>
        <button type="button" className={BUTTON} aria-label={t.newNote} title={t.newNote} onClick={addNote}><Plus size={16} aria-hidden /></button>
        <button type="button" className={`${BUTTON} ${armed ? "text-blocked hover:text-blocked" : ""}`} aria-label={deleteLabel} title={deleteLabel} onClick={remove}><Trash2 size={16} aria-hidden /></button>
        <button type="button" className={BUTTON} aria-label={t.close} title={t.close} onClick={close}><X size={16} aria-hidden /></button>
      </header>
      <textarea ref={editor} className="min-h-0 flex-1 resize-none bg-input p-3 font-mono text-sm leading-normal text-text outline-none placeholder:text-faint" value={note.text} spellCheck={false} placeholder={t.placeholder} aria-label={t.notes}
        onChange={(event) => setText(note.id, event.target.value)}
        onSelect={(event) => setRange([event.currentTarget.selectionStart, event.currentTarget.selectionEnd])} />
      <footer className={`flex flex-none items-center gap-2 border-t border-hair px-3 py-2 ${narrow ? "pb-safe" : ""}`}>
        <span className={`min-w-0 flex-1 truncate text-xs ${saved ? "text-dim" : "text-blocked"}`}>
          {saved ? t.saved : t.unsaved} · {t.chars(note.text.length)}
        </span>
        <button type="button" className="flex h-8 flex-none items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 touch:h-11" disabled={note.text === ""}
          onMouseDown={(event) => event.preventDefault()} onClick={() => void doCopy()}>
          {copied === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          <span>{copyLabel}</span>
        </button>
        <span className="sr-only" role="status">{copied === "idle" ? "" : copyLabel}</span>
      </footer>
    </aside>
  );
}
