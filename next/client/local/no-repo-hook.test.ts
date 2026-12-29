// local extensions (custom-docs/no-repo.md): use-changes.ts with no-repo.ts, rendered. What only the hook can show:
// that a folder in no repository is asked about once, and is not polled every 15 seconds while its agent works.
import { afterEach, beforeAll, beforeEach, expect, it } from "bun:test";
import { createElement } from "react";
import type { Changes, Pane } from "../../protocol/v1.ts";
import type { PcView } from "../pc.ts";
import type { Page } from "../../bridge/lib/page.fixture.ts";

type Fixture = typeof import("../../bridge/lib/page.fixture.ts");

/**
 * The page fixture, with react-dom behind it. react-dom decides as it loads whether it is in a browser (scripts/test-dom.ts
 * gives it a document then), and settings.test.ts leaves a window and a document of its own on globalThis for the files
 * after it (its document even makes elements, of its own): whatever stands there is taken away while it loads, and put back.
 */
async function fixture(): Promise<Fixture> {
  const left = (["window", "document"] as const).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  for (const [name] of left) Reflect.deleteProperty(globalThis, name);
  try {
    return await import("../../bridge/lib/page.fixture.ts");
  } finally {
    for (const [name, was] of left) if (was) Object.defineProperty(globalThis, name, was);
  }
}

const POLL_MS = 15_000;
let openPage: Fixture["openPage"], actUntil: Fixture["actUntil"];
let page: Page, asked: string[], polls: number, realFetch: typeof fetch, realSetTimeout: typeof setTimeout;
/** What the modules behind use-changes.ts read as they load (settings.ts) and the page fixture leaves out. */
const LOADED_WITH = ["matchMedia", "localStorage", "location", "CSS"] as const;
let before: Partial<Record<(typeof LOADED_WITH)[number], PropertyDescriptor | undefined>>;

beforeAll(async () => {
  ({ openPage, actUntil } = await fixture());
});

beforeEach(() => {
  page = openPage();
  const window = page.window as unknown as Record<string, unknown>;
  before = Object.fromEntries(LOADED_WITH.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const name of LOADED_WITH) if (!(name in globalThis)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: typeof window[name] === "function" ? (window[name] as (...args: unknown[]) => unknown).bind(window) : window[name] });
  asked = [];
  polls = 0;
  realFetch = globalThis.fetch;
  realSetTimeout = globalThis.setTimeout;
  // the 15 seconds between two looks are counted and never waited for; any other timer runs as before
  globalThis.setTimeout = ((callback: () => void, delay?: number) => {
    if (delay === POLL_MS) { polls += 1; return realSetTimeout(() => {}, 0); }
    return realSetTimeout(callback, delay);
  }) as typeof setTimeout;
});

afterEach(async () => {
  globalThis.fetch = realFetch;
  globalThis.setTimeout = realSetTimeout;
  for (const name of LOADED_WITH) { const was = before[name]; if (was) Object.defineProperty(globalThis, name, was); else Reflect.deleteProperty(globalThis, name); }
  await page.close();
});

/** A PC that answers each request for changes with `answer`: a folder in no repository, or one with changes. */
function answering(answer: "no_repository" | "changes"): void {
  const changes: Changes = { root: "C:/repo", branch: "main", main: null, from: "abc", files: [], cut: false };
  globalThis.fetch = (async (url: string) => {
    asked.push(String(url));
    return answer === "changes"
      ? Response.json(changes)
      : Response.json({ error: { code: "no_repository", message: "This folder is in no Git repository" } }, { status: 404 });
  }) as typeof fetch;
}

async function shown(folder: string) {
  const { useChanges } = await import("../box/use-changes.ts");
  const pc = { address: "", connection: "live" } as unknown as PcView;
  let found: ReturnType<typeof useChanges> = null;
  function Probe({ status, reads }: { status: Pane["status"]; reads: number }) {
    found = useChanges(pc, { id: "w1:p1", folder, status } as unknown as Pane, "", reads);
    return null;
  }
  return {
    show: (status: Pane["status"], reads = 0) => page.render(createElement(Probe, { status, reads })),
    found: () => found,
  };
}

it("asks about a folder in no repository once, and does not poll it while its agent works", async () => {
  answering("no_repository");
  const probe = await shown("C:/plain");
  await probe.show("working");
  await actUntil(() => probe.found() !== null);
  expect(probe.found()).toEqual({ why: "no_repository" });
  expect(asked).toHaveLength(1);
  expect(polls).toBe(0);
  // the agent stops and starts again: nothing more is asked
  await probe.show("idle");
  await probe.show("working");
  expect(asked).toHaveLength(1);
  expect(probe.found()).toEqual({ why: "no_repository" });
});

it("asks again when somebody presses to read again, once, and still does not poll", async () => {
  answering("no_repository");
  const probe = await shown("C:/pressed");
  await probe.show("working");
  await actUntil(() => asked.length === 1 && probe.found() !== null);
  await probe.show("working", 1);
  await actUntil(() => asked.length === 2);
  await probe.show("idle", 1);
  expect(asked).toHaveLength(2);
  expect(polls).toBe(0);
});

it("still polls a folder in a repository while its agent works, as upstream does", async () => {
  answering("changes");
  const probe = await shown("C:/repo");
  await probe.show("working");
  await actUntil(() => polls === 1);
  expect(probe.found()).toMatchObject({ root: "C:/repo" });
  expect(asked).toHaveLength(1);
});
