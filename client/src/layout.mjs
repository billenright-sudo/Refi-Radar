// Phone layout helpers. Below 768px the app switches to a drawer nav and stacked grids; 768px and up is unchanged.
export const PHONE_MAX_WIDTH = 767;
export const PHONE_QUERY = `(max-width: ${PHONE_MAX_WIDTH}px)`;

export const isPhoneWidth = (width) => typeof width === "number" && width > 0 && width <= PHONE_MAX_WIDTH;

// The gridTemplateColumns for an n-column row: on phone 4 -> 2 columns, 3 or 2 -> 1 column.
export const gridCols = (n, isPhone) => {
  const cols = !isPhone ? n : n >= 4 ? 2 : 1;
  return Array(cols).fill("1fr").join(" ");
};

// Typing on an iPhone. An iPhone zooms the whole page in when a text box typed smaller than 16px is tapped, and the app, which
// swaps screens without reloading, then stays zoomed (Bill's phone, 2026-11-27: signed in, and every screen opened too big). So on
// an iPhone or iPad every text box, list and text area is typed at IPHONE_TYPE_PX, whatever its own inline style says (hence
// !important). IPHONE_ONLY is something only their browser knows, so a computer is unchanged, touch screen or not (a touch-screen
// laptop answers "(pointer: coarse)" too, and a phone on its side is wider than PHONE_MAX_WIDTH). Goes into the app's page-wide
// styles (App.jsx globalStyles).
export const IPHONE_TYPE_PX = 16;
export const IPHONE_ONLY = "(-webkit-touch-callout: none)";
export const IPHONE_TYPING_CSS = `@supports ${IPHONE_ONLY} { input, select, textarea { font-size: ${IPHONE_TYPE_PX}px !important; } }`;
