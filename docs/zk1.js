// ZK1 georeference cues — the zukaku side (spec/georef-sheet.md, ADR 0016).
//
// @dwg7/maplibre-gl-atlas draws the cues (ArUco markers, QR, text, north
// arrow) outside each sheet's map image; this module supplies what only
// zukaku knows: the atlas ID, each page's ID, the neighbouring pages, and
// the exact ZK1 QR line. It is shared, unchanged, by both render paths —
// docs/index.html (Print in Browser) and scripts/render/atlas-page.html
// (GitHub Actions) — so they produce identical cues from the same request
// (spec R-7). No dependencies; runs in browsers and in Node ≥ 20.

/** Crockford Base32 alphabet (no I, L, O, U). */
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * Atlas ID (spec 4.2): SHA-256 of JSON.stringify(pages) (UTF-8, no
 * whitespace), first 40 bits, as 8 Crockford Base32 characters.
 * `pages` is the request array — computePages()'s output, the same shape as
 * docs/requests/*.json.
 * @param {object[]} pages
 * @returns {Promise<string>}
 */
export async function atlasId(pages) {
  const bytes = new TextEncoder().encode(JSON.stringify(pages));
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
  // 40 bits = 5 bytes = 8 groups of 5 bits.
  let bits = 0n;
  for (let i = 0; i < 5; i++) bits = (bits << 8n) | BigInt(digest[i]);
  let out = "";
  for (let i = 7; i >= 0; i--) out += CROCKFORD[Number((bits >> BigInt(i * 5)) & 31n)];
  return out;
}

/** `7KQ2XMDA` → `7KQ2-XMDA`, for people (never inside the QR). */
export function formatAtlasId(id) {
  return `${id.slice(0, 4)}-${id.slice(4)}`;
}

const GRID_REF = /^([A-Z]+)([0-9]+)$/;

/**
 * Page ID (spec 4.1): the grid reference for a detail page (`A1`, `C10`),
 * `IX` for the overview page. A hand-written request page with no grid
 * reference (e.g. scripts/render/sample-atlas.json) gets `P<n>`, its
 * 1-based position in the request.
 * @param {object} page
 * @param {number} index - position of `page` in the request
 */
export function pageId(page, index) {
  if (page.grid) return "IX";
  const ref = String(page.ref ?? "");
  return GRID_REF.test(ref) ? ref : `P${index + 1}`;
}

function letterToRow(letters) {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function rowToLetter(row) {
  let s = "";
  let n = row + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * The neighbouring detail pages of a detail page (spec 5.2), by grid
 * reference: row letters run north → south, column numbers west → east
 * (computePages()). A neighbour that isn't in this atlas — off the grid, or
 * dropped by Save Paper — is left out.
 * @returns {{top?: string, right?: string, bottom?: string, left?: string}}
 */
export function neighbours(page, pages) {
  if (page.grid) return {};
  const m = GRID_REF.exec(String(page.ref ?? ""));
  if (!m) return {};
  const row = letterToRow(m[1]);
  const col = Number(m[2]);
  const present = new Set(pages.filter((p) => !p.grid).map((p) => p.ref));
  const at = (r, c) => {
    if (r < 0 || c < 1) return undefined;
    const ref = `${rowToLetter(r)}${c}`;
    return present.has(ref) ? ref : undefined;
  };
  const out = {};
  const top = at(row - 1, col);
  const bottom = at(row + 1, col);
  const left = at(row, col - 1);
  const right = at(row, col + 1);
  if (top) out.top = top;
  if (right) out.right = right;
  if (bottom) out.bottom = bottom;
  if (left) out.left = left;
  return out;
}

/** One coordinate, exactly six decimals (spec 4.1). */
function deg(v) {
  const s = v.toFixed(6);
  return s === "-0.000000" ? "0.000000" : s;
}

/**
 * The QR line (spec 4.1): `ZK1 <ATLAS> <PAGE> <W> <S> <E> <N>`, where the
 * bounds are the ones read back from the render (spec R-4).
 * @param {string} atlas
 * @param {string} page
 * @param {[number, number, number, number]} bounds
 */
export function zk1Line(atlas, page, bounds) {
  return ["ZK1", atlas, page, ...bounds.map(deg)].join(" ");
}

/**
 * The `georef` option for one AtlasSheet, or `undefined` for a page ZK1
 * doesn't cover (bearing or pitch ≠ 0, spec 2 and 8).
 * @param {object} page - one request page
 * @param {number} index - its position in the request
 * @param {object[]} pages - the whole request
 * @param {string} atlas - from atlasId(pages)
 */
export function georefFor(page, index, pages, atlas) {
  if (page.bearing || page.pitch) return undefined;
  const id = pageId(page, index);
  return {
    code: ({ bounds }) => zk1Line(atlas, id, bounds),
    edgeLabels: neighbours(page, pages),
  };
}

/** Header text with the atlas ID appended (spec 4.4), for headerLeft. */
export function headerWithAtlasId(base, atlas) {
  return `${base} · ${formatAtlasId(atlas)}`;
}
