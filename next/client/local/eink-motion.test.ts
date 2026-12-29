import { expect, it } from "bun:test";
import { stillUnder } from "./eink-motion.ts";

type Told = Animation & { done: string[]; playState: AnimationPlayState };

/**
 * An animation that tells what was done to it. Like Chrome's, it calls only the `onfinish` it has when it finishes;
 * `endless` ones refuse to finish, as the browser's do.
 */
function made(endless = false): Told {
  const done: string[] = [];
  const animation = {
    done, playState: "running" as AnimationPlayState, onfinish: null as (() => void) | null,
    finish() {
      if (endless) throw new DOMException("an endless animation cannot finish", "InvalidStateError");
      done.push("finish");
      animation.playState = "finished";
      animation.onfinish?.();
    },
    pause() { done.push("pause"); animation.playState = "paused"; },
    cancel() { done.push("cancel"); animation.playState = "idle"; },
  };
  return animation as unknown as Told;
}

function wrapped(eink: boolean, endless = false) {
  const calls: unknown[][] = [], animation = made(endless);
  const target = { animate(this: Element, ...args: unknown[]) { calls.push(args); return animation; } };
  stillUnder(target, () => eink);
  return { target, calls, animation };
}

/** What was queued as a microtask has run. */
const settled = (): Promise<void> => Promise.resolve();

it("finishes an animation under eink_custom once animate() has returned, and hands it back with what it was asked", async () => {
  const { target, calls, animation } = wrapped(true);
  const frames = [{ opacity: 0 }, {}], options = { duration: 120 };
  expect(target.animate.call({} as Element, frames, options)).toBe(animation);
  expect(calls).toEqual([[frames, options]]);
  expect(animation.done).toEqual([]);
  await settled();
  expect(animation.done).toEqual(["finish"]);
});

it("calls the onfinish its caller set right after animate(), as moving.ts cleans a card up there", async () => {
  const { target } = wrapped(true);
  let cleaned = false;
  const shown = target.animate.call({} as Element, [{ transform: "translate(40px, 0)" }, { transform: "none" }], 180);
  shown.onfinish = () => { cleaned = true; };
  await settled();
  expect(cleaned).toBe(true);
});

it("leaves an animation that its caller cancelled or finished meanwhile as it is", async () => {
  const { target, animation } = wrapped(true);
  target.animate.call({} as Element, null).cancel();
  await settled();
  expect(animation.done).toEqual(["cancel"]);
});

it("leaves an animation as it is under any other theme", async () => {
  const { target, animation } = wrapped(false);
  target.animate.call({} as Element, [{ opacity: 0 }, {}], 120);
  await settled();
  expect(animation.done).toEqual([]);
});

it("holds an endless animation still on its first frame instead of throwing", async () => {
  const { target, animation } = wrapped(true, true);
  target.animate.call({} as Element, [{ opacity: 0 }, {}], { duration: 500, iterations: Infinity });
  await settled();
  expect(animation.done).toEqual(["pause"]);
});

it("asks for the theme each time, so a change of theme counts from the next animation on", async () => {
  let eink = false;
  const animation = made(), target: Parameters<typeof stillUnder>[0] = { animate: () => animation };
  stillUnder(target, () => eink);
  target.animate.call({} as Element, null);
  eink = true;
  target.animate.call({} as Element, null);
  await settled();
  expect(animation.done).toEqual(["finish"]);
});
