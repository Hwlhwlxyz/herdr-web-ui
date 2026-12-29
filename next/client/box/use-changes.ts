import { useEffect, useState } from "react";
import type { Changes, Pane } from "../../protocol/v1.ts";
import type { PcView } from "../pc.ts";
import { changesOf, lostBy } from "./first.ts";
import { heard, isOutside, OUTSIDE, useAskedAgain } from "../local/no-repo.ts"; // local extensions (custom-docs/no-repo.md)

/** What changed in the pane's repository, compared as `of` says and read with each number in `reads`, looked at anew when a turn ends and now and then during one. Null until it is known. Panes in one folder have the same, so that what is known stays in sight on the way from one to the other. */
export function useChanges(pc: PcView | undefined, pane: Pane | undefined, how: string, reads = 0): Changes | { why: string } | null {
  const of = `${pc?.address}|${pane?.folder}|${how}`, [found, setFound] = useState<{ of: string; changes: Changes | { why: string } } | null>(null);
  const again = useAskedAgain(reads); // local extensions
  useEffect(() => {
    const pressed = again(reads); // local extensions
    if (!pc || !pane) return;
    // local extensions: a folder in no repository is asked about once a page, and again only when somebody presses to read again
    if (!pressed && isOutside(pc.address, pane.folder)) { setFound({ of, changes: OUTSIDE }); return; }
    let closed = false, asked: AbortController, timer: ReturnType<typeof setTimeout>;
    // the next one waits for this one, as a large repository may take longer than the time between them
    const look = async (): Promise<void> => {
      asked = new AbortController();
      timer = setTimeout(() => asked.abort(), 90_000);
      const changes = await changesOf(pc.address, pane.id, how, asked.signal).catch(() => null);
      if (closed) return;
      // local extensions: a folder in no repository is asked about no more, neither now nor every 15 seconds (no later())
      if (heard(pc.address, pane.folder, changes)) { clearTimeout(timer); setFound({ of, changes: OUTSIDE }); return; }
      setFound((before) => changes ? { of, changes } : before?.of === of && "files" in before.changes ? before : { of, changes: { why: lostBy(pc) } });
      later();
    };
    const later = (): void => { clearTimeout(timer); if (pane.status === "working") timer = setTimeout(() => { if (document.hidden) later(); else void look(); }, 15_000); };
    void look();
    return () => { closed = true; asked.abort(); clearTimeout(timer); };
  }, [of, reads, pane?.id, pane?.status, pc?.connection === "live"]);
  return found?.of === of ? found.changes : null;
}
