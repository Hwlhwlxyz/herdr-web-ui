/**
 * local extensions (custom-docs/eink-theme.md): under the eink_custom theme no animation that a script starts is seen.
 *
 * The theme's rule in palettes.css stops every CSS animation and transition, but the animations that scripts start with
 * `element.animate()` (cards that change places, a new tab or row fading in, a lifted tab, the built-in browser's hand)
 * only ask the device's "reduce motion". Here each of them is finished as soon as it is made, before the browser draws
 * a frame of it: the element stands where the animation would end, and whatever waits for its end goes on at once.
 * Under any other theme nothing changes. This file is imported once, from main.tsx.
 */

type Animates = (this: Element, keyframes: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) => Animation;

/** Wraps `animate` of `target`, so that while `eink()` holds an animation stands at its end from the start. */
export function stillUnder(target: { animate: Animates }, eink: () => boolean): void {
  const own = target.animate;
  target.animate = function (this: Element, keyframes, options) {
    const animation = own.call(this, keyframes, options);
    if (eink()) {
      // one without an end (endless, or at a speed of 0) cannot be finished: it stands still on its first frame instead
      try { animation.finish(); } catch { animation.pause(); }
    }
    return animation;
  };
}

if (typeof Element !== "undefined") stillUnder(Element.prototype, () => document.documentElement.dataset["palette"] === "eink_custom");
