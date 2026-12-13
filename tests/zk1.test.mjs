// Unit tests for docs/zk1.js (ADR 0016). No dependencies: `node --test tests/`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { atlasId, formatAtlasId, georefFor, headerWithAtlasId, neighbours, pageId, zk1Line } from "../docs/zk1.js";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

test("atlasId is the first 40 bits of SHA-256(JSON.stringify(pages)) in Crockford Base32", async () => {
  const pages = JSON.parse(await readFile(new URL("../docs/requests/atlas-pr3-verification-test.json", import.meta.url), "utf8"));
  const id = await atlasId(pages);
  assert.match(id, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  // Independent reference computation with node:crypto.
  const h = createHash("sha256").update(JSON.stringify(pages), "utf8").digest();
  let bits = "";
  for (let i = 0; i < 5; i++) bits += h[i].toString(2).padStart(8, "0");
  const ref = bits.match(/.{5}/g).map((b) => CROCKFORD[parseInt(b, 2)]).join("");
  assert.equal(id, ref);
});

test("atlasId ignores JSON formatting of the request file (parsed, then re-stringified)", async () => {
  const pages = [{ style: "positron", bbox: [1, 2, 3, 4], ref: "A1" }];
  const pretty = JSON.parse(JSON.stringify(pages, null, 2));
  assert.equal(await atlasId(pages), await atlasId(pretty));
  assert.notEqual(await atlasId(pages), await atlasId([{ ...pages[0], ref: "A2" }]));
});

test("formatAtlasId / headerWithAtlasId", () => {
  assert.equal(formatAtlasId("7KQ2XMDA"), "7KQ2-XMDA");
  assert.equal(headerWithAtlasId("Zukaku: Vientiane", "7KQ2XMDA"), "Zukaku: Vientiane · 7KQ2-XMDA");
});

test("pageId: grid ref, IX for the overview, P<n> otherwise", () => {
  assert.equal(pageId({ ref: "B4" }, 3), "B4");
  assert.equal(pageId({ ref: "C10" }, 9), "C10");
  assert.equal(pageId({ ref: "概要", grid: [] }, 0), "IX");
  assert.equal(pageId({}, 1), "P2");
});

test("neighbours follow rows (N→S) and columns (W→E), skipping pages not in the atlas", () => {
  const pages = [{ grid: [], ref: "概要" }, ...["A1", "A2", "A3", "B1", "B3"].map((ref) => ({ ref }))]; // B2 dropped (Save Paper)
  assert.deepEqual(neighbours({ ref: "A2" }, pages), { right: "A3", left: "A1" });
  assert.deepEqual(neighbours({ ref: "B1" }, pages), { top: "A1" });
  assert.deepEqual(neighbours({ ref: "A1" }, pages), { right: "A2", bottom: "B1" });
  assert.deepEqual(neighbours(pages[0], pages), {});
});

test("zk1Line: fixed six decimals, alphanumeric-mode characters only", () => {
  const line = zk1Line("7KQ2XMDA", "A1", [102.63001234, 17.9700109, 102.6375, -0.0000001]);
  assert.equal(line, "ZK1 7KQ2XMDA A1 102.630012 17.970011 102.637500 0.000000");
  assert.match(line, /^[0-9A-Z .\-]+$/);
});

test("georefFor: QR from the read-back bounds; none for rotated or tilted pages", () => {
  const pages = [{ ref: "A1" }, { ref: "A2" }];
  const g = georefFor(pages[0], 0, pages, "7KQ2XMDA");
  assert.equal(g.code({ bounds: [1, 2, 3, 4] }), "ZK1 7KQ2XMDA A1 1.000000 2.000000 3.000000 4.000000");
  assert.deepEqual(g.edgeLabels, { right: "A2" });
  assert.equal(georefFor({ ref: "A1", bearing: 10 }, 0, pages, "X"), undefined);
  assert.equal(georefFor({ ref: "A1", pitch: 30 }, 0, pages, "X"), undefined);
});
