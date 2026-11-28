import test from "node:test";
import assert from "node:assert/strict";
import { clipToPlay, clipCare, clipWatch, clipTried, CLIP_SEEN, CLIP_CHECK_MS, CLIP_STUCK_CHECKS, CLIP_START_CHECKS, CLIP_MAX_TRIES, portraitBox } from "./portrait.mjs";

test("clipToPlay: talk while she talks, idle otherwise, nothing when hidden or reduced motion", () => {
  assert.equal(clipToPlay({ state: "talking", hidden: false, reducedMotion: false }), "talk");
  assert.equal(clipToPlay({ state: "listening", hidden: false, reducedMotion: false }), "idle");
  assert.equal(clipToPlay({ state: "thinking", hidden: false, reducedMotion: false }), "idle");
  assert.equal(clipToPlay({ state: "talking", hidden: true, reducedMotion: false }), null);
  assert.equal(clipToPlay({ state: "talking", hidden: false, reducedMotion: true }), null);
});

const going = { paused: false, ended: false, ready: 4, moved: true, tried: 0 };

test("clipCare: a clip that is going, with its clock moving, is left alone", () => {
  assert.equal(clipCare({ ...going, stuck: 0 }), "none");
  assert.equal(clipCare({ ...going, stuck: CLIP_STUCK_CHECKS - 1 }), "none", "one slow reading is not a stuck clip");
  assert.equal(clipCare(), "none");
});

test("clipCare: a clip the browser paused is started again from where it stopped", () => {
  assert.equal(clipCare({ ...going, paused: true }), "play", "a phone can pause it mid-line");
  assert.equal(clipCare({ ...going, paused: true, stuck: 50 }), "play", "a paused clip's clock stands still: that is not the stuck case");
});

test("clipCare: a clip that says it is playing while its clock stands still is restarted from the top (Bill's iPhone, 2026-11-28)", () => {
  // The readout while her mouth was still: "talk 7.6s going r4 . restarts 0". Not paused, not ended, at the end of a 7.6 s clip.
  assert.equal(clipCare({ ...going, stuck: CLIP_STUCK_CHECKS }), "restart");
  assert.equal(clipCare({ ...going, stuck: CLIP_STUCK_CHECKS + 7 }), "restart");
  assert.ok(CLIP_CHECK_MS * CLIP_STUCK_CHECKS <= 600, "a still moment of about half a second, not a freeze to the end of the line");
  assert.ok(CLIP_CHECK_MS * CLIP_STUCK_CHECKS >= 400, "long enough that an ordinary hiccup is not taken for a stuck clip");
});

test("clipCare: a clip that ran out is restarted from the top", () => {
  assert.equal(clipCare({ ...going, ended: true }), "restart");
  assert.equal(clipCare({ ...going, ended: true, paused: true }), "restart", "a browser that pauses a clip at its end: still from the top");
});

test("clipCare: a clip that has only just been started gets longer to show its first movement", () => {
  const fresh = { ...going, moved: false };
  assert.equal(clipCare({ ...fresh, stuck: CLIP_STUCK_CHECKS }), "none", "still starting");
  assert.equal(clipCare({ ...fresh, stuck: CLIP_START_CHECKS - 1 }), "none");
  assert.equal(clipCare({ ...fresh, stuck: CLIP_START_CHECKS }), "restart", "it never got going");
  assert.ok(CLIP_START_CHECKS > CLIP_STUCK_CHECKS);
});

test("clipCare: a clip that is still loading is not a stuck clip", () => {
  for (const ready of [0, 1, 2]) assert.equal(clipCare({ ...going, ready, stuck: 50 }), "none", `readyState ${ready}`);
  assert.equal(clipCare({ ...going, ready: 3, stuck: CLIP_STUCK_CHECKS }), "restart");
});

test("clipCare: a restart that did not take is followed by loading the clip again, and after CLIP_MAX_TRIES it is left as the still", () => {
  assert.equal(clipCare({ ...going, moved: false, tried: 1, stuck: CLIP_START_CHECKS }), "reload");
  assert.equal(clipCare({ ...going, ended: true, tried: 1 }), "reload");
  assert.equal(clipCare({ ...going, moved: false, tried: CLIP_MAX_TRIES - 1, stuck: CLIP_START_CHECKS }), "reload");
  assert.equal(clipCare({ ...going, moved: false, tried: CLIP_MAX_TRIES, stuck: 500 }), "none", "no endless reloading on a phone");
  assert.equal(clipCare({ ...going, ended: true, tried: CLIP_MAX_TRIES }), "none");
  assert.equal(clipCare({ ...going, paused: true, tried: CLIP_MAX_TRIES }), "play", "a paused clip is still started again");
});

test("clipWatch: readings of the clip's clock become how long it has stood still", () => {
  let seen = clipWatch(CLIP_SEEN, 0);
  assert.deepEqual(seen, { at: 0, stuck: 0, moved: false, tried: 0 }, "the first reading has nothing to compare with");
  seen = clipWatch(seen, 0);
  assert.deepEqual(seen, { at: 0, stuck: 1, moved: false, tried: 0 }, "not started yet");
  seen = clipWatch(seen, 0.14);
  assert.deepEqual(seen, { at: 0.14, stuck: 0, moved: true, tried: 0 });
  seen = clipWatch(seen, 0.14);
  seen = clipWatch(seen, 0.14);
  assert.deepEqual(seen, { at: 0.14, stuck: 2, moved: true, tried: 0 });
  seen = clipWatch(seen, 0.3);
  assert.equal(seen.stuck, 0, "it moved on: the count starts over");
});

test("clipWatch: starting over at the top (a loop that works) counts as moving", () => {
  let seen = clipWatch(clipWatch(CLIP_SEEN, 7.3), 7.5);
  seen = clipWatch(seen, 0.1);
  assert.deepEqual(seen, { at: 0.1, stuck: 0, moved: true, tried: 0 });
});

test("clipWatch + clipCare: a clip stuck on its last frame is restarted within CLIP_STUCK_CHECKS readings, and moving again clears the slate", () => {
  let seen = CLIP_SEEN;
  const cares = [];
  for (const at of [7.2, 7.35, 7.5, 7.56, 7.56, 7.56, 7.56]) {
    seen = clipWatch(seen, at);
    cares.push(clipCare({ ...going, stuck: seen.stuck, moved: seen.moved, tried: seen.tried }));
  }
  assert.deepEqual(cares, ["none", "none", "none", "none", "none", "none", "restart"]);
  seen = clipTried(seen);
  assert.deepEqual(seen, { at: null, stuck: 0, moved: false, tried: 1 }, "after a restart: one try used, and it has to show movement again");
  seen = clipWatch(seen, 0);
  seen = clipWatch(seen, 0.12);
  assert.deepEqual(seen, { at: 0.12, stuck: 0, moved: true, tried: 0 }, "it took: the next time it sticks is a first try again");
});

test("clipWatch + clipCare: a restart that does not take is followed by a reload once CLIP_START_CHECKS readings pass without movement", () => {
  let seen = clipTried({ at: 7.56, stuck: CLIP_STUCK_CHECKS, moved: true, tried: 0 });
  const cares = [];
  for (let i = 0; i <= CLIP_START_CHECKS; i++) {
    seen = clipWatch(seen, 0);
    cares.push(clipCare({ ...going, stuck: seen.stuck, moved: seen.moved, tried: seen.tried }));
  }
  assert.equal(cares.pop(), "reload");
  assert.ok(cares.every((c) => c === "none"), "nothing until then");
});

test("portraitBox: a height keeps her whole 4:5 frame (head and shoulders), the width following from it", () => {
  assert.deepEqual(portraitBox({ shape: "portrait", height: "min(318px, 28vh)" }), { width: "auto", height: "min(318px, 28vh)", aspectRatio: "4 / 5" });
});

test("portraitBox: a pixel width sets the 4:5 or square height", () => {
  assert.deepEqual(portraitBox({ shape: "portrait", width: 168 }), { width: 168, height: 210 });
  assert.deepEqual(portraitBox({ shape: "square", width: 200 }), { width: 200, height: 200 });
});

test("portraitBox: a CSS width keeps the shape through aspect-ratio", () => {
  assert.deepEqual(portraitBox({ shape: "square", width: "min(100%, 420px)" }), { width: "min(100%, 420px)", height: "auto", aspectRatio: "1 / 1" });
});
