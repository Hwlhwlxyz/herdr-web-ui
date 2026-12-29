/**
 * local extensions (custom-docs/eink-theme.md): under the eink_custom theme no animation that a script starts is seen.
 *
 * The theme's rule in palettes.css stops every CSS animation and transition, but the animations that scripts start with
 * `element.animate()` (cards that change places, a new tab or row fading in, a lifted tab, the built-in browser's hand)
 * only ask the device's "reduce motion". Here each of them is finished before the browser draws a frame of it: the
 * element stands where the animation would end, and whatever waits for its end goes on at once.
 * Under any other theme nothing changes. This file is imported once, from main.tsx.
 *
 * It is finished in a microtask, not inside `animate()`: a caller sets `onfinish` only once `animate()` has returned
 * (moving.ts cleans a card up there), and Chrome sends `finish` only to the handlers an animation has when it finishes.
 * Finished at once, a card that made room for a new one kept the room it took and covered the new one (the files of a
 * pane), until a change of the window's size cleaned it up. A microtask still runs before the next frame is drawn.
 */

type Animates = (this: Element, keyframes: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) => Animation;

/** Wraps `animate` of `target`, so that while `eink()` holds an animation is at its end before anything of it is drawn. */
export function stillUnder(target: { animate: Animates }, eink: () => boolean): void {
  const own = target.animate;
  target.animate = function (this: Element, keyframes, options) {
    const animation = own.call(this, keyframes, options);
    if (eink()) queueMicrotask(() => {
      // one its caller cancelled or finished meanwhile is left alone: finishing it again would start it anew
      if (animation.playState === "idle" || animation.playState === "finished") return;
      // one without an end (endless, or at a speed of 0) cannot be finished: it stands still on its first frame instead
      try { animation.finish(); } catch { animation.pause(); }
    });
    return animation;
  };
}

if (typeof Element !== "undefined") stillUnder(Element.prototype, () => document.documentElement.dataset["palette"] === "eink_custom");
