import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PHONE_MAX_WIDTH, PHONE_QUERY, isPhoneWidth, gridCols, IPHONE_TYPE_PX, IPHONE_ONLY, IPHONE_TYPING_CSS } from "./layout.mjs";

test("phone constants agree", () => {
  assert.equal(PHONE_MAX_WIDTH, 767);
  assert.equal(PHONE_QUERY, "(max-width: 767px)");
});

test("isPhoneWidth: 0 < width <= 767", () => {
  assert.equal(isPhoneWidth(390), true);
  assert.equal(isPhoneWidth(767), true);
  assert.equal(isPhoneWidth(768), false);
  assert.equal(isPhoneWidth(1280), false);
  assert.equal(isPhoneWidth(0), false);
  assert.equal(isPhoneWidth(-5), false);
  assert.equal(isPhoneWidth(undefined), false);
  assert.equal(isPhoneWidth(NaN), false);
});

test("gridCols keeps the desktop template, shrinks on phone", () => {
  assert.equal(gridCols(4, false), "1fr 1fr 1fr 1fr");
  assert.equal(gridCols(3, false), "1fr 1fr 1fr");
  assert.equal(gridCols(2, false), "1fr 1fr");
  assert.equal(gridCols(4, true), "1fr 1fr");
  assert.equal(gridCols(3, true), "1fr");
  assert.equal(gridCols(2, true), "1fr");
});

test("iPhone typing: on an iPhone or iPad every text box, list and text area is typed at 16px, so the page is never zoomed", () => {
  assert.equal(IPHONE_TYPE_PX, 16, "an iPhone zooms the page for anything smaller");
  assert.equal(IPHONE_ONLY, "(-webkit-touch-callout: none)", "only an iPhone or iPad knows this: a computer, touch screen or not, is unchanged");
  assert.equal(IPHONE_TYPING_CSS, "@supports (-webkit-touch-callout: none) { input, select, textarea { font-size: 16px !important; } }");
  assert.match(IPHONE_TYPING_CSS, /!important/, "the boxes carry their own inline size, which only !important outranks");
  assert.doesNotMatch(IPHONE_TYPING_CSS, /pointer|max-width/, "not by touch or width: a touch-screen laptop counts as touch, and a phone on its side is wide");
});

test("iPhone typing: the rule is in the app's page-wide styles, which every screen carries", () => {
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.match(app, /import \{[^}]*\bIPHONE_TYPING_CSS\b[^}]*\} from "\.\/layout\.mjs";/);
  const styles = app.slice(app.indexOf("const globalStyles = `"));
  const block = styles.slice(0, styles.indexOf("`;"));
  assert.ok(block.includes("${IPHONE_TYPING_CSS}"), "inside globalStyles");
});
