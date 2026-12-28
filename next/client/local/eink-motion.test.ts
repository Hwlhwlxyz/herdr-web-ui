import { expect, it } from "bun:test";
import { stillUnder } from "./eink-motion.ts";

/** An animation that tells what was done to it; `endless` ones refuse to finish, as the browser's do. */
function made(endless = false): Animation & { done: string[] } {
  const done: string[] = [];
  return {
    done,
    finish() { if (endless) throw new DOMException("an endless animation cannot finish", "InvalidStateError"); done.push("finish"); },
    pause() { done.push("pause"); },
  } as unknown as Animation & { done: string[] };
}

function wrapped(eink: boolean, endless = false) {
  const calls: unknown[][] = [], animation = made(endless);
  const target = { animate(this: Element, ...args: unknown[]) { calls.push(args); return animation; } };
  stillUnder(target, () => eink);
  return { target, calls, animation };
}

it("finishes an animation at once under eink_custom, and still hands it back with what it was asked", () => {
  const { target, calls, animation } = wrapped(true);
  const frames = [{ opacity: 0 }, {}], options = { duration: 120 };
  expect(target.animate.call({} as Element, frames, options)).toBe(animation);
  expect(calls).toEqual([[frames, options]]);
  expect(animation.done).toEqual(["finish"]);
});

it("leaves an animation as it is under any other theme", () => {
  const { target, animation } = wrapped(false);
  target.animate.call({} as Element, [{ opacity: 0 }, {}], 120);
  expect(animation.done).toEqual([]);
});

it("holds an endless animation still on its first frame instead of throwing", () => {
  const { target, animation } = wrapped(true, true);
  expect(() => target.animate.call({} as Element, [{ opacity: 0 }, {}], { duration: 500, iterations: Infinity })).not.toThrow();
  expect(animation.done).toEqual(["pause"]);
});

it("asks for the theme each time, so a change of theme counts from the next animation on", () => {
  let eink = false;
  const animation = made(), target: Parameters<typeof stillUnder>[0] = { animate: () => animation };
  stillUnder(target, () => eink);
  target.animate.call({} as Element, null);
  eink = true;
  target.animate.call({} as Element, null);
  expect(animation.done).toEqual(["finish"]);
});
