// Pure rules for the portrait card: which clip plays, and its box.

export { PORTRAIT } from "./face.mjs";

// "talk" while her voice plays, "idle" otherwise; nothing when the tab is hidden (saves battery) or reduced motion is asked for.
export function clipToPlay({ state, hidden = false, reducedMotion = false } = {}) {
  if (hidden || reducedMotion) return null;
  return state === "talking" ? "talk" : "idle";
}

// Keeping the clip that should be playing going. The browser is asked to loop both clips, and a phone does not always do it:
// Bill's iPhone (2026-11-28) played her talking clip to its end and left it there on its last frame, saying it was still playing
// (not paused, not ended), so her mouth stood still for the rest of the line. So the clip's own clock is read every CLIP_CHECK_MS,
// and what the browser says about it is not taken on trust.
export const CLIP_CHECK_MS = 150;
export const CLIP_STUCK_CHECKS = 3;    // readings in a row without its clock moving, once it has been moving: stuck
export const CLIP_START_CHECKS = 10;   // the same for a clip that was only just started, or restarted: it gets longer to get going
export const CLIP_READY = 3;           // readyState from which it has the frames to go on; below that it is loading, not stuck
export const CLIP_MAX_TRIES = 3;       // restarts and reloads in a row that got no movement, after which it is left as the still

// What is remembered about the clip between readings: its clock at the last one (`at`), how many readings it has stood still
// (`stuck`), whether it has moved since it was last started (`moved`), and the restarts tried since it last moved (`tried`).
export const CLIP_SEEN = Object.freeze({ at: null, stuck: 0, moved: false, tried: 0 });

// One reading of the clip's clock folded in. Any change is movement, starting over at the top included (a loop that works).
export function clipWatch(seen = CLIP_SEEN, at = 0) {
  if (seen.at == null) return { ...seen, at, stuck: 0 };
  if (at !== seen.at) return { at, stuck: 0, moved: true, tried: 0 };
  return { ...seen, stuck: seen.stuck + 1 };
}

// After a restart or a reload: one more try used, and the clip has to show movement again.
export function clipTried(seen = CLIP_SEEN) {
  return { at: null, stuck: 0, moved: false, tried: seen.tried + 1 };
}

// What the clip that should be playing needs:
//   "none"     it is going (or still loading, or CLIP_MAX_TRIES were spent on it)
//   "play"     the browser paused it: started again from where it stopped
//   "restart"  it ran out, or says it is playing while its clock stands still: paused, put back to the top and played, which is
//              what starts it at the beginning of every line
//   "reload"   a restart did not get it moving: loaded again and played
export function clipCare({ paused = false, ended = false, ready = 0, stuck = 0, moved = false, tried = 0 } = {}) {
  const still = !paused && ready >= CLIP_READY && stuck >= (moved ? CLIP_STUCK_CHECKS : CLIP_START_CHECKS);
  if (ended || still) return tried >= CLIP_MAX_TRIES ? "none" : tried > 0 ? "reload" : "restart";
  return paused ? "play" : "none";
}

// The card's box. A `height` (CSS length) keeps her whole 4:5 frame, head and shoulders, and the width follows from it (the dock);
// a pixel `width` sets the height; a CSS `width` keeps the shape through aspect-ratio.
export function portraitBox({ shape = "portrait", width = 168, height } = {}) {
  const aspectRatio = shape === "square" ? "1 / 1" : "4 / 5";
  if (typeof height === "string") return { width: "auto", height, aspectRatio };
  if (typeof width === "number") return { width, height: shape === "square" ? width : Math.round((width * 5) / 4) };
  return { width, height: "auto", aspectRatio };
}
