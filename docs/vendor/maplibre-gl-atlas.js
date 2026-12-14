var Et = Object.defineProperty;
var vt = (i, t, e) => t in i ? Et(i, t, { enumerable: !0, configurable: !0, writable: !0, value: e }) : i[t] = e;
var w = (i, t, e) => vt(i, typeof t != "symbol" ? t + "" : t, e);
import { Map as xt, ScaleControl as Mt, LngLatBounds as $t } from "maplibre-gl";
const Ct = { width: 210, height: 297 }, P = 15;
function W(i) {
  return i ?? Ct;
}
function st(i) {
  return i == null ? { top: P, right: P, bottom: P, left: P } : typeof i == "number" ? { top: i, right: i, bottom: i, left: i } : {
    top: i.top ?? P,
    right: i.right ?? P,
    bottom: i.bottom ?? P,
    left: i.left ?? P
  };
}
function At() {
  return `
#maplibre-gl-atlas-print-root { display: none; }
@media print {
  body > *:not(#maplibre-gl-atlas-print-root) { display: none !important; }
  #maplibre-gl-atlas-print-root { display: block; }
  #maplibre-gl-atlas-print-root .print-page {
    position: relative;
    box-sizing: border-box;
    break-after: page;
    overflow: hidden;
  }
  /* An atlas with exactly one sheet (no index/overview page, or every other
     sheet excluded by the caller) would otherwise get a trailing blank page
     — break-after still forces a break after the last .print-page even
     though nothing follows it. Confirmed empirically via a headless
     Chromium print-to-PDF run (dwg7/zukaku's scripts/render/render.js CLI,
     ADR 0013): a single-sheet atlas came out as a 2-page PDF, page 2 blank.
     Multi-sheet atlases were unaffected — this only bites the last page. */
  #maplibre-gl-atlas-print-root .print-page:last-child {
    break-after: auto;
  }
}
`;
}
function Pt(i, t = !0) {
  const e = st(i), n = e.top / 3, o = e.top / 3, s = e.bottom / 5, r = t ? "border: 0.75pt solid #000;" : "";
  return `
@media print {
  #maplibre-gl-atlas-print-root .print-page-inner .print-map {
    position: absolute;
    top: ${e.top}mm; left: ${e.left}mm; right: ${e.right}mm; bottom: ${e.bottom}mm;
    box-sizing: border-box;
    ${r}
    overflow: hidden;
  }
  #maplibre-gl-atlas-print-root .print-page-inner .print-map img {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain;
  }
  #maplibre-gl-atlas-print-root .print-page-inner .print-header {
    position: absolute;
    top: 0; left: ${e.left}mm; right: ${e.right}mm; height: ${e.top}mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  #maplibre-gl-atlas-print-root .print-page-inner .print-brand { font: bold ${n}mm/1 sans-serif; color: #222; }
  #maplibre-gl-atlas-print-root .print-page-inner .print-ref { font: bold ${o}mm/1 sans-serif; color: #222; text-align: right; }
  #maplibre-gl-atlas-print-root .print-page-inner .print-footer {
    position: absolute;
    bottom: 0; left: ${e.left}mm; right: ${e.right}mm; height: ${e.bottom}mm;
    display: flex;
    align-items: center;
  }
  #maplibre-gl-atlas-print-root .print-page-inner .print-footer .maplibregl-ctrl-scale { margin: 0; font-size: ${s}mm; }
  #maplibre-gl-atlas-print-root .print-page-inner .print-footer .print-north { display: block; flex: none; }
  #maplibre-gl-atlas-print-root .print-page-inner .print-georef { position: absolute; top: 0; left: 0; pointer-events: none; overflow: visible; }
}
`;
}
var R = /* @__PURE__ */ ((i) => (i[i.Border = -1] = "Border", i[i.Data = 0] = "Data", i[i.Function = 1] = "Function", i[i.Position = 2] = "Position", i[i.Timing = 3] = "Timing", i[i.Alignment = 4] = "Alignment", i))(R || {});
const zt = [0, 1], rt = [1, 0], at = [2, 3], lt = [3, 2], Rt = {
  L: zt,
  M: rt,
  Q: at,
  H: lt
}, St = /^\d*$/, kt = /^[A-Z0-9 $%*+./:-]*$/, O = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:", Y = 1, V = 40, J = 3, Nt = 3, L = 40, _t = 10, ct = [
  // Version: (note that index 0 is for padding, and is set to an illegal value)
  // 0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40    Error correction level
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // Low
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  // Medium
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  // Quartile
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  // High
], ht = [
  // Version: (note that index 0 is for padding, and is set to an illegal value)
  // 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40    Error correction level
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  // Low
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  // Medium
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  // Quartile
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  // High
];
class Lt {
  /* -- Constructor (low level) and fields -- */
  // Creates a new QR Code with the given version number,
  // error correction level, data codeword bytes, and mask number.
  // This is a low-level API that most users should not use directly.
  // A mid-level API is the encodeSegments() function.
  constructor(t, e, n, o) {
    /* -- Fields -- */
    // The width and height of this QR Code, measured in modules, between
    // 21 and 177 (inclusive). This is equal to version * 4 + 17.
    w(this, "size");
    // The index of the mask pattern used in this QR Code, which is between 0 and 7 (inclusive).
    // Even if a QR Code is created with automatic masking requested (mask = -1),
    // the resulting object still has a mask value between 0 and 7.
    w(this, "mask");
    // The modules of this QR Code (false = light, true = dark).
    // Immutable after constructor finishes. Accessed through getModule().
    w(this, "modules", []);
    w(this, "types", []);
    if (this.version = t, this.ecc = e, t < Y || t > V)
      throw new RangeError("Version value out of range");
    if (o < -1 || o > 7)
      throw new RangeError("Mask value out of range");
    this.size = t * 4 + 17;
    const s = Array.from({ length: this.size }).fill(!1);
    for (let a = 0; a < this.size; a++)
      this.modules.push(s.slice()), this.types.push(s.map(() => 0));
    this.drawFunctionPatterns();
    const r = this.addEccAndInterleave(n);
    if (this.drawCodewords(r), o === -1) {
      let a = 1e9;
      for (let l = 0; l < 8; l++) {
        this.applyMask(l), this.drawFormatBits(l);
        const c = this.getPenaltyScore();
        c < a && (o = l, a = c), this.applyMask(l);
      }
    }
    this.mask = o, this.applyMask(o), this.drawFormatBits(o);
  }
  /* -- Accessor methods -- */
  // Returns the color of the module (pixel) at the given coordinates, which is false
  // for light or true for dark. The top left corner has the coordinates (x=0, y=0).
  // If the given coordinates are out of bounds, then false (light) is returned.
  getModule(t, e) {
    return t >= 0 && t < this.size && e >= 0 && e < this.size && this.modules[e][t];
  }
  /* -- Private helper methods for constructor: Drawing function modules -- */
  // Reads this object's version field, and draws and marks all function modules.
  drawFunctionPatterns() {
    for (let n = 0; n < this.size; n++)
      this.setFunctionModule(6, n, n % 2 === 0, R.Timing), this.setFunctionModule(n, 6, n % 2 === 0, R.Timing);
    this.drawFinderPattern(3, 3), this.drawFinderPattern(this.size - 4, 3), this.drawFinderPattern(3, this.size - 4);
    const t = this.getAlignmentPatternPositions(), e = t.length;
    for (let n = 0; n < e; n++)
      for (let o = 0; o < e; o++)
        n === 0 && o === 0 || n === 0 && o === e - 1 || n === e - 1 && o === 0 || this.drawAlignmentPattern(t[n], t[o]);
    this.drawFormatBits(0), this.drawVersion();
  }
  // Draws two copies of the format bits (with its own error correction code)
  // based on the given mask and this object's error correction level field.
  drawFormatBits(t) {
    const e = this.ecc[1] << 3 | t;
    let n = e;
    for (let s = 0; s < 10; s++)
      n = n << 1 ^ (n >>> 9) * 1335;
    const o = (e << 10 | n) ^ 21522;
    for (let s = 0; s <= 5; s++)
      this.setFunctionModule(8, s, C(o, s));
    this.setFunctionModule(8, 7, C(o, 6)), this.setFunctionModule(8, 8, C(o, 7)), this.setFunctionModule(7, 8, C(o, 8));
    for (let s = 9; s < 15; s++)
      this.setFunctionModule(14 - s, 8, C(o, s));
    for (let s = 0; s < 8; s++)
      this.setFunctionModule(this.size - 1 - s, 8, C(o, s));
    for (let s = 8; s < 15; s++)
      this.setFunctionModule(8, this.size - 15 + s, C(o, s));
    this.setFunctionModule(8, this.size - 8, !0);
  }
  // Draws two copies of the version bits (with its own error correction code),
  // based on this object's version field, iff 7 <= version <= 40.
  drawVersion() {
    if (this.version < 7)
      return;
    let t = this.version;
    for (let n = 0; n < 12; n++)
      t = t << 1 ^ (t >>> 11) * 7973;
    const e = this.version << 12 | t;
    for (let n = 0; n < 18; n++) {
      const o = C(e, n), s = this.size - 11 + n % 3, r = Math.floor(n / 3);
      this.setFunctionModule(s, r, o), this.setFunctionModule(r, s, o);
    }
  }
  // Draws a 9*9 finder pattern including the border separator,
  // with the center module at (x, y). Modules can be out of bounds.
  drawFinderPattern(t, e) {
    for (let n = -4; n <= 4; n++)
      for (let o = -4; o <= 4; o++) {
        const s = Math.max(Math.abs(o), Math.abs(n)), r = t + o, a = e + n;
        r >= 0 && r < this.size && a >= 0 && a < this.size && this.setFunctionModule(r, a, s !== 2 && s !== 4, R.Position);
      }
  }
  // Draws a 5*5 alignment pattern, with the center module
  // at (x, y). All modules must be in bounds.
  drawAlignmentPattern(t, e) {
    for (let n = -2; n <= 2; n++)
      for (let o = -2; o <= 2; o++)
        this.setFunctionModule(
          t + o,
          e + n,
          Math.max(Math.abs(o), Math.abs(n)) !== 1,
          R.Alignment
        );
  }
  // Sets the color of a module and marks it as a function module.
  // Only used by the constructor. Coordinates must be in bounds.
  setFunctionModule(t, e, n, o = R.Function) {
    this.modules[e][t] = n, this.types[e][t] = o;
  }
  /* -- Private helper methods for constructor: Codewords and masking -- */
  // Returns a new byte string representing the given data with the appropriate error correction
  // codewords appended to it, based on this object's version and error correction level.
  addEccAndInterleave(t) {
    const e = this.version, n = this.ecc;
    if (t.length !== B(e, n))
      throw new RangeError("Invalid argument");
    const o = ht[n[0]][e], s = ct[n[0]][e], r = Math.floor(q(e) / 8), a = o - r % o, l = Math.floor(r / o), c = [], g = Ut(s);
    for (let d = 0, p = 0; d < o; d++) {
      const m = t.slice(p, p + l - s + (d < a ? 0 : 1));
      p += m.length;
      const u = Ht(m, g);
      d < a && m.push(0), c.push(m.concat(u));
    }
    const h = [];
    for (let d = 0; d < c[0].length; d++)
      c.forEach((p, m) => {
        (d !== l - s || m >= a) && h.push(p[d]);
      });
    return h;
  }
  // Draws the given sequence of 8-bit codewords (data and error correction) onto the entire
  // data area of this QR Code. Function modules need to be marked off before this is called.
  drawCodewords(t) {
    if (t.length !== Math.floor(q(this.version) / 8))
      throw new RangeError("Invalid argument");
    let e = 0;
    for (let n = this.size - 1; n >= 1; n -= 2) {
      n === 6 && (n = 5);
      for (let o = 0; o < this.size; o++)
        for (let s = 0; s < 2; s++) {
          const r = n - s, l = (n + 1 & 2) === 0 ? this.size - 1 - o : o;
          !this.types[l][r] && e < t.length * 8 && (this.modules[l][r] = C(t[e >>> 3], 7 - (e & 7)), e++);
        }
    }
  }
  // XORs the codeword modules in this QR Code with the given mask pattern.
  // The function modules must be marked and the codeword bits must be drawn
  // before masking. Due to the arithmetic of XOR, calling applyMask() with
  // the same mask value a second time will undo the mask. A final well-formed
  // QR Code needs exactly one (not zero, two, etc.) mask applied.
  applyMask(t) {
    if (t < 0 || t > 7)
      throw new RangeError("Mask value out of range");
    for (let e = 0; e < this.size; e++)
      for (let n = 0; n < this.size; n++) {
        let o;
        switch (t) {
          case 0:
            o = (n + e) % 2 === 0;
            break;
          case 1:
            o = e % 2 === 0;
            break;
          case 2:
            o = n % 3 === 0;
            break;
          case 3:
            o = (n + e) % 3 === 0;
            break;
          case 4:
            o = (Math.floor(n / 3) + Math.floor(e / 2)) % 2 === 0;
            break;
          case 5:
            o = n * e % 2 + n * e % 3 === 0;
            break;
          case 6:
            o = (n * e % 2 + n * e % 3) % 2 === 0;
            break;
          case 7:
            o = ((n + e) % 2 + n * e % 3) % 2 === 0;
            break;
          default:
            throw new Error("Unreachable");
        }
        !this.types[e][n] && o && (this.modules[e][n] = !this.modules[e][n]);
      }
  }
  // Calculates and returns the penalty score based on state of this QR Code's current modules.
  // This is used by the automatic mask choice algorithm to find the mask pattern that yields the lowest score.
  getPenaltyScore() {
    let t = 0;
    for (let s = 0; s < this.size; s++) {
      let r = !1, a = 0;
      const l = [0, 0, 0, 0, 0, 0, 0];
      for (let c = 0; c < this.size; c++)
        this.modules[s][c] === r ? (a++, a === 5 ? t += J : a > 5 && t++) : (this.finderPenaltyAddHistory(a, l), r || (t += this.finderPenaltyCountPatterns(l) * L), r = this.modules[s][c], a = 1);
      t += this.finderPenaltyTerminateAndCount(r, a, l) * L;
    }
    for (let s = 0; s < this.size; s++) {
      let r = !1, a = 0;
      const l = [0, 0, 0, 0, 0, 0, 0];
      for (let c = 0; c < this.size; c++)
        this.modules[c][s] === r ? (a++, a === 5 ? t += J : a > 5 && t++) : (this.finderPenaltyAddHistory(a, l), r || (t += this.finderPenaltyCountPatterns(l) * L), r = this.modules[c][s], a = 1);
      t += this.finderPenaltyTerminateAndCount(r, a, l) * L;
    }
    for (let s = 0; s < this.size - 1; s++)
      for (let r = 0; r < this.size - 1; r++) {
        const a = this.modules[s][r];
        a === this.modules[s][r + 1] && a === this.modules[s + 1][r] && a === this.modules[s + 1][r + 1] && (t += Nt);
      }
    let e = 0;
    for (const s of this.modules)
      e = s.reduce((r, a) => r + (a ? 1 : 0), e);
    const n = this.size * this.size, o = Math.ceil(Math.abs(e * 20 - n * 10) / n) - 1;
    return t += o * _t, t;
  }
  /* -- Private helper functions -- */
  // Returns an ascending list of positions of alignment patterns for this version number.
  // Each position is in the range [0,177), and are used on both the x and y axes.
  // This could be implemented as lookup table of 40 variable-length lists of integers.
  getAlignmentPatternPositions() {
    if (this.version === 1)
      return [];
    {
      const t = Math.floor(this.version / 7) + 2, e = this.version === 32 ? 26 : Math.ceil((this.version * 4 + 4) / (t * 2 - 2)) * 2, n = [6];
      for (let o = this.size - 7; n.length < t; o -= e)
        n.splice(1, 0, o);
      return n;
    }
  }
  // Can only be called immediately after a light run is added, and
  // returns either 0, 1, or 2. A helper function for getPenaltyScore().
  finderPenaltyCountPatterns(t) {
    const e = t[1], n = e > 0 && t[2] === e && t[3] === e * 3 && t[4] === e && t[5] === e;
    return (n && t[0] >= e * 4 && t[6] >= e ? 1 : 0) + (n && t[6] >= e * 4 && t[0] >= e ? 1 : 0);
  }
  // Must be called at the end of a line (row or column) of modules. A helper function for getPenaltyScore().
  finderPenaltyTerminateAndCount(t, e, n) {
    return t && (this.finderPenaltyAddHistory(e, n), e = 0), e += this.size, this.finderPenaltyAddHistory(e, n), this.finderPenaltyCountPatterns(n);
  }
  // Pushes the given value to the front and drops the last value. A helper function for getPenaltyScore().
  finderPenaltyAddHistory(t, e) {
    e[0] === 0 && (t += this.size), e.pop(), e.unshift(t);
  }
}
function A(i, t, e) {
  if (t < 0 || t > 31 || i >>> t)
    throw new RangeError("Value out of range");
  for (let n = t - 1; n >= 0; n--)
    e.push(i >>> n & 1);
}
function C(i, t) {
  return (i >>> t & 1) !== 0;
}
class K {
  // Creates a new QR Code segment with the given attributes and data.
  // The character count (numChars) must agree with the mode and the bit buffer length,
  // but the constraint isn't checked. The given bit buffer is cloned and stored.
  constructor(t, e, n) {
    if (this.mode = t, this.numChars = e, this.bitData = n, e < 0)
      throw new RangeError("Invalid argument");
    this.bitData = n.slice();
  }
  /* -- Methods -- */
  // Returns a new copy of the data bits of this segment.
  getData() {
    return this.bitData.slice();
  }
}
const Bt = [1, 10, 12, 14], Ft = [2, 9, 11, 13], It = [4, 8, 16, 16];
function dt(i, t) {
  return i[Math.floor((t + 7) / 17) + 1];
}
function pt(i) {
  const t = [];
  for (const e of i)
    A(e, 8, t);
  return new K(It, i.length, t);
}
function Ot(i) {
  if (!mt(i))
    throw new RangeError("String contains non-numeric characters");
  const t = [];
  for (let e = 0; e < i.length; ) {
    const n = Math.min(i.length - e, 3);
    A(Number.parseInt(i.substring(e, e + n), 10), n * 3 + 1, t), e += n;
  }
  return new K(Bt, i.length, t);
}
function Tt(i) {
  if (!ft(i))
    throw new RangeError("String contains unencodable characters in alphanumeric mode");
  const t = [];
  let e;
  for (e = 0; e + 2 <= i.length; e += 2) {
    let n = O.indexOf(i.charAt(e)) * 45;
    n += O.indexOf(i.charAt(e + 1)), A(n, 11, t);
  }
  return e < i.length && A(O.indexOf(i.charAt(e)), 6, t), new K(Ft, i.length, t);
}
function Dt(i) {
  return i === "" ? [] : mt(i) ? [Ot(i)] : ft(i) ? [Tt(i)] : [pt(qt(i))];
}
function mt(i) {
  return St.test(i);
}
function ft(i) {
  return kt.test(i);
}
function jt(i, t) {
  let e = 0;
  for (const n of i) {
    const o = dt(n.mode, t);
    if (n.numChars >= 1 << o)
      return Number.POSITIVE_INFINITY;
    e += 4 + o + n.bitData.length;
  }
  return e;
}
function qt(i) {
  i = encodeURI(i);
  const t = [];
  for (let e = 0; e < i.length; e++)
    i.charAt(e) !== "%" ? t.push(i.charCodeAt(e)) : (t.push(Number.parseInt(i.substring(e + 1, e + 3), 16)), e += 2);
  return t;
}
function q(i) {
  if (i < Y || i > V)
    throw new RangeError("Version number out of range");
  let t = (16 * i + 128) * i + 64;
  if (i >= 2) {
    const e = Math.floor(i / 7) + 2;
    t -= (25 * e - 10) * e - 55, i >= 7 && (t -= 36);
  }
  return t;
}
function B(i, t) {
  return Math.floor(q(i) / 8) - ct[t[0]][i] * ht[t[0]][i];
}
function Ut(i) {
  if (i < 1 || i > 255)
    throw new RangeError("Degree out of range");
  const t = [];
  for (let n = 0; n < i - 1; n++)
    t.push(0);
  t.push(1);
  let e = 1;
  for (let n = 0; n < i; n++) {
    for (let o = 0; o < t.length; o++)
      t[o] = U(t[o], e), o + 1 < t.length && (t[o] ^= t[o + 1]);
    e = U(e, 2);
  }
  return t;
}
function Ht(i, t) {
  const e = t.map((n) => 0);
  for (const n of i) {
    const o = n ^ e.shift();
    e.push(0), t.forEach((s, r) => e[r] ^= U(s, o));
  }
  return e;
}
function U(i, t) {
  if (i >>> 8 || t >>> 8)
    throw new RangeError("Byte out of range");
  let e = 0;
  for (let n = 7; n >= 0; n--)
    e = e << 1 ^ (e >>> 7) * 285, e ^= (t >>> n & 1) * i;
  return e;
}
function Gt(i, t, e = 1, n = 40, o = -1, s = !0) {
  if (!(Y <= e && e <= n && n <= V) || o < -1 || o > 7)
    throw new RangeError("Invalid value");
  let r, a;
  for (r = e; ; r++) {
    const h = B(r, t) * 8, d = jt(i, r);
    if (d <= h) {
      a = d;
      break;
    }
    if (r >= n)
      throw new RangeError("Data too long");
  }
  for (const h of [rt, at, lt])
    s && a <= B(r, h) * 8 && (t = h);
  const l = [];
  for (const h of i) {
    A(h.mode[0], 4, l), A(h.numChars, dt(h.mode, r), l);
    for (const d of h.getData())
      l.push(d);
  }
  const c = B(r, t) * 8;
  A(0, Math.min(4, c - l.length), l), A(0, (8 - l.length % 8) % 8, l);
  for (let h = 236; l.length < c; h ^= 253)
    A(h, 8, l);
  const g = Array.from({ length: Math.ceil(l.length / 8) }, () => 0);
  return l.forEach((h, d) => g[d >>> 3] |= h << 7 - (d & 7)), new Lt(r, t, g, o);
}
function Wt(i, t) {
  var h;
  const {
    ecc: e = "L",
    boostEcc: n = !1,
    minVersion: o = 1,
    maxVersion: s = 40,
    maskPattern: r = -1,
    border: a = 1
  } = t || {}, l = typeof i == "string" ? Dt(i) : Array.isArray(i) ? [pt(i)] : void 0;
  if (!l)
    throw new Error(`uqr only supports encoding string and binary data, but got: ${typeof i}`);
  const c = Gt(
    l,
    Rt[e],
    o,
    s,
    r,
    n
  ), g = Yt({
    version: c.version,
    maskPattern: c.mask,
    size: c.size,
    data: c.modules,
    types: c.types
  }, a);
  return t != null && t.invert && (g.data = g.data.map((d) => d.map((p) => !p))), (h = t == null ? void 0 : t.onEncoded) == null || h.call(t, g), g;
}
function Yt(i, t = 1) {
  if (!t)
    return i;
  const { size: e } = i, n = e + t * 2;
  i.size = n, i.data.forEach((s) => {
    for (let r = 0; r < t; r++)
      s.unshift(!1), s.push(!1);
  });
  for (let s = 0; s < t; s++)
    i.data.unshift(Array.from({ length: n }, (r) => !1)), i.data.push(Array.from({ length: n }, (r) => !1));
  const o = R.Border;
  i.types.forEach((s) => {
    for (let r = 0; r < t; r++)
      s.unshift(o), s.push(o);
  });
  for (let s = 0; s < t; s++)
    i.types.unshift(Array.from({ length: n }, (r) => o)), i.types.push(Array.from({ length: n }, (r) => o));
  return i;
}
const Vt = [
  "1011010100110010",
  "0000111110011010",
  "0011001100101101",
  "1001100101000110",
  "0101010010011110",
  "0111100111001101",
  "1001111000101110",
  "1100010011110010"
], N = 6, H = 5, ut = 4, G = 0.5, T = [
  { marker: 8, module: 0.4 },
  { marker: 6.5, module: 0.36 },
  { marker: 5, module: 0.33 }
];
function Kt(i, t) {
  const e = Math.min(i.width, i.height), n = Math.max(i.width, i.height);
  return t === "landscape" ? { width: n, height: e } : { width: e, height: n };
}
function Xt(i, t) {
  return {
    x: t.left,
    y: t.top,
    width: i.width - t.left - t.right,
    height: i.height - t.top - t.bottom
  };
}
function Jt(i, t) {
  if (i.width / i.height > t) {
    const n = i.height * t;
    return { x: i.x + (i.width - n) / 2, y: i.y, width: n, height: i.height };
  }
  const e = i.width / t;
  return { x: i.x, y: i.y + (i.height - e) / 2, width: i.width, height: e };
}
function Zt(i, t) {
  const e = i.width * t, n = i.height * t;
  return { x: i.x + (i.width - e) / 2, y: i.y + (i.height - n) / 2, width: e, height: n };
}
function Qt(i, t, e) {
  const n = (r) => ({
    top: r.y,
    left: r.x,
    bottom: i.height - r.y - r.height,
    right: i.width - r.x - r.width
  }), o = (r, a, l) => {
    const c = n(r), g = a / N, h = g + a + H, d = c.bottom >= c.right ? "bottom" : "right";
    if (Math.min(c.top, c.left, c.bottom, c.right) < h) return { ok: !1, qrSide: d };
    if (e === 0) return { ok: !0, qrSide: d };
    const p = e * l, m = ut * l;
    return (d === "bottom" ? c.bottom : c.right) < G + m + p + H ? { ok: !1, qrSide: d } : (d === "bottom" ? r.width : r.height) / 2 - a / 2 - g < p + 2 * m ? { ok: !1, qrSide: d } : { ok: !0, qrSide: d };
  };
  for (const r of T) {
    const a = o(t, r.marker, r.module);
    if (a.ok)
      return {
        mapRect: t,
        markerMm: r.marker,
        cellMm: r.marker / N,
        moduleMm: r.module,
        qrSide: a.qrSide,
        mapShrunk: !1
      };
  }
  const s = T[T.length - 1];
  for (let r = 0.99; r > 0.5; r -= 0.01) {
    const a = Zt(t, r), l = o(a, s.marker, s.module);
    if (l.ok)
      return {
        mapRect: a,
        markerMm: s.marker,
        cellMm: s.marker / N,
        moduleMm: s.module,
        qrSide: l.qrSide,
        mapShrunk: !0
      };
  }
  throw new Error("[maplibre-gl-atlas] georef: page too small to fit georeference cues outside the map.");
}
function te(i, t, e = !0) {
  const n = t, o = t / N, { x: s, y: r, width: a, height: l } = i, c = [
    { id: 0, x: s - o - n, y: r - o - n, size: n },
    { id: 1, x: s + a + o, y: r - o - n, size: n },
    { id: 2, x: s + a + o, y: r + l + o, size: n },
    { id: 3, x: s - o - n, y: r + l + o, size: n }
  ];
  return e && c.push(
    { id: 4, x: s + a / 2 - n / 2, y: r - o - n, size: n },
    { id: 5, x: s + a + o, y: r + l / 2 - n / 2, size: n },
    { id: 6, x: s + a / 2 - n / 2, y: r + l + o, size: n },
    { id: 7, x: s - o - n, y: r + l / 2 - n / 2, size: n }
  ), c;
}
function gt(i) {
  return Wt(i, { ecc: "Q", border: 0 }).data;
}
const X = "http://www.w3.org/2000/svg";
function S(i, t) {
  const e = document.createElementNS(X, i);
  for (const [n, o] of Object.entries(t)) e.setAttribute(n, String(o));
  return e;
}
const b = (i) => (Math.round(i * 1e3) / 1e3).toString();
function ee(i) {
  const t = Vt[i.id], e = i.size / N;
  let n = `M${b(i.x)} ${b(i.y)}h${b(i.size)}v${b(i.size)}h${b(-i.size)}z`;
  for (let o = 0; o < 4; o++)
    for (let s = 0; s < 4; s++)
      t[o * 4 + s] === "1" && (n += `M${b(i.x + (s + 1) * e)} ${b(i.y + (o + 1) * e)}h${b(e)}v${b(e)}h${b(-e)}z`);
  return n;
}
function ne(i, t, e, n) {
  let o = "";
  return i.forEach((s, r) => {
    let a = 0;
    for (; a < s.length; ) {
      if (!s[a]) {
        a++;
        continue;
      }
      const l = a;
      for (; a < s.length && s[a]; ) a++;
      o += `M${b(t + l * n)} ${b(e + r * n)}h${b((a - l) * n)}v${b(n)}h${b(-(a - l) * n)}z`;
    }
  }), o;
}
function Z(i, t) {
  const e = i.split(" "), n = [];
  let o = "";
  for (const s of e)
    o && o.length + 1 + s.length > t ? (n.push(o), o = s) : o = o ? `${o} ${s}` : s;
  return o && n.push(o), n;
}
const bt = 0.62;
function ie({ page: i, layout: t, georef: e, codeText: n }) {
  const { mapRect: o, markerMm: s, cellMm: r, moduleMm: a } = t, l = S("svg", {
    class: "print-georef",
    xmlns: X,
    viewBox: `0 0 ${b(i.width)} ${b(i.height)}`,
    width: `${b(i.width)}mm`,
    height: `${b(i.height)}mm`
  }), c = e.fiducials !== !1, g = te(o, s, e.midpoints !== !1);
  if (c) {
    const m = g.map(ee).join("");
    l.appendChild(S("path", { d: m, fill: "#000", "fill-rule": "evenodd", "data-georef": "markers" }));
  }
  const h = Math.min(2.8, Math.max(2, s * 0.35)), d = (m, u, v, x, f, M = {}) => {
    const E = S("text", {
      x: b(m),
      y: b(u),
      "font-size": b(x),
      "text-anchor": f,
      fill: "#222",
      ...M
    });
    return E.textContent = v, E;
  }, p = e.edgeLabels ?? {};
  if (p.top && l.appendChild(d(o.x + o.width / 2 + s / 2 + r, o.y - r - 0.4, `↑ ${p.top}`, h, "start", { "font-family": "sans-serif", "font-weight": "bold" })), p.bottom && l.appendChild(d(o.x + o.width / 2 + s / 2 + r, o.y + o.height + r + h, `↓ ${p.bottom}`, h, "start", { "font-family": "sans-serif", "font-weight": "bold" })), p.right && l.appendChild(d(o.x + o.width + r, o.y + o.height / 2 + s / 2 + r + h, `→ ${p.right}`, h, "start", { "font-family": "sans-serif", "font-weight": "bold" })), p.left && l.appendChild(d(o.x - r, o.y + o.height / 2 + s / 2 + r + h, `← ${p.left}`, h, "end", { "font-family": "sans-serif", "font-weight": "bold" })), n) {
    const m = gt(n), u = m.length * a, v = ut * a;
    let x, f;
    if (t.qrSide === "bottom" ? (x = o.x + o.width - u - v, f = o.y + o.height + G + v) : (x = o.x + o.width + G + v, f = o.y + o.height - u - v), l.appendChild(S("path", { d: ne(m, x, f, a), fill: "#000", "data-georef": "qr" })), t.qrSide === "bottom") {
      const M = o.x + o.width / 2 + s / 2 + r, E = p.bottom ? h * bt * (p.bottom.length + 2) + r : 0, z = x - v - (M + E + r), $ = Q(n, z, u), _ = $.size * 1.2, I = f + (u - $.lines.length * _) / 2 + $.size;
      $.lines.forEach(
        (wt, yt) => l.appendChild(d(x - v, I + yt * _, wt, $.size, "end", { "font-family": "monospace", "data-georef": "code-text" }))
      );
    } else {
      const M = i.width - H - x, E = Q(n, M, u), z = E.size * 1.2, $ = f - v;
      E.lines.forEach(
        (_, I) => l.appendChild(
          d(x, $ - (E.lines.length - 1 - I) * z, _, E.size, "start", { "font-family": "monospace", "data-georef": "code-text" })
        )
      );
    }
  }
  return l;
}
function Q(i, t, e) {
  for (let n = 2; n >= 1.2; n -= 0.1) {
    const o = Math.floor(t / (n * bt)), s = Z(i, o);
    if (!s.some((a) => a.length > o) && s.length * n * 1.2 <= Math.max(e, n * 1.2 * 4))
      return { lines: s, size: Math.round(n * 10) / 10 };
  }
  return { lines: Z(i, 12), size: 1.2 };
}
function oe(i) {
  const t = i * 0.6, e = S("svg", {
    class: "print-north",
    xmlns: X,
    viewBox: "0 0 6 10",
    width: `${b(t)}mm`,
    height: `${b(i)}mm`
  });
  e.appendChild(S("path", { d: "M3 0L6 6L3 4.8L0 6Z", fill: "#222" }));
  const n = S("text", { x: 3, y: 9.8, "font-size": 3.6, "text-anchor": "middle", "font-family": "sans-serif", "font-weight": "bold", fill: "#222" });
  return n.textContent = "N", e.appendChild(n), e;
}
function se(i, t) {
  return i.width * 96 / 25.4 / t;
}
function re(i, t, e, n, o, s) {
  var x;
  const r = document.createElement("section");
  r.className = `print-page ${t}-page${i.className ? ` ${i.className}` : ""}`;
  const a = document.createElement("div");
  a.className = `print-page-inner ${t}-page${e ? " rotated" : ""}`;
  const l = Kt(o, t), c = st(s), g = n.canvasSize.width / n.canvasSize.height;
  let h = Jt(Xt(l, c), g);
  const d = i.georef;
  let p;
  if (d) {
    const f = { bounds: n.bounds, mapRect: h }, M = (x = d.code) == null ? void 0 : x.call(d, f), E = M ? gt(M).length : 0, z = Qt(l, h, E);
    z.mapShrunk && console.warn(
      `[maplibre-gl-atlas] georef: margins too small for the cues at minimum size; the map on sheet "${i.headerRight ?? ""}" was shrunk to fit them outside it.`
    ), h = z.mapRect, p = ie({ page: l, layout: z, georef: d, codeText: M }), r.dataset.mapBounds = n.bounds.map(($) => $.toFixed(6)).join(" "), r.dataset.mapRectMm = [h.x, h.y, h.width, h.height].map(($) => $.toFixed(3)).join(" "), M && (r.dataset.georefCode = M);
  }
  const m = document.createElement("div");
  if (m.className = "print-header", d && (m.style.left = `${Math.max(c.left, h.x)}mm`, m.style.right = `${Math.max(c.right, l.width - h.x - h.width)}mm`), i.headerLeft) {
    const f = document.createElement("div");
    f.className = "print-brand", f.textContent = i.headerLeft, m.appendChild(f);
  }
  if (i.headerRight) {
    const f = document.createElement("div");
    f.className = "print-ref", f.textContent = i.headerRight, m.appendChild(f);
  }
  a.appendChild(m);
  const u = document.createElement("div");
  u.className = "print-map", d && (u.style.top = `${h.y}mm`, u.style.left = `${h.x}mm`, u.style.width = `${h.width}mm`, u.style.height = `${h.height}mm`, u.style.right = "auto", u.style.bottom = "auto");
  const v = document.createElement("img");
  if (v.src = n.dataUrl, v.alt = "", u.appendChild(v), a.appendChild(u), i.footer !== !1) {
    const f = document.createElement("div");
    f.className = "print-footer", d && (f.style.left = `${Math.max(c.left, h.x) + 1}mm`), f.innerHTML = n.scaleHtml;
    const M = f.querySelector(".maplibregl-ctrl-scale");
    if (M) {
      const E = parseFloat(M.style.width);
      Number.isNaN(E) || (M.style.width = `${E * se(h, n.canvasSize.width)}px`);
    }
    if (d && d.northArrow !== !1) {
      const E = oe(Math.min(8, c.bottom * 0.5));
      E.style.marginLeft = "6mm", f.appendChild(E);
    }
    a.appendChild(f);
  }
  return p && a.appendChild(p), r.appendChild(a), r;
}
function ae(i) {
  const t = i ?? (typeof navigator < "u" ? navigator : void 0);
  if (!t) return !1;
  const e = t.userAgentData;
  return e && e.platform ? e.platform === "Windows" : /Windows/i.test(t.userAgent || "");
}
function le() {
  return ae() ? "rotate" : "mixed";
}
function tt(i) {
  return !i || i === "auto" ? le() : i;
}
function ce(i) {
  const t = i.filter((e) => e === "landscape").length;
  return t > i.length - t ? "landscape" : "portrait";
}
function he(i) {
  return {
    width: Math.min(i.width, i.height),
    height: Math.max(i.width, i.height)
  };
}
function de(i, t) {
  const { width: e, height: n } = he(W(i)), o = `calc(${e}mm - 1mm)`;
  return t === "mixed" ? `
@page atlas-portrait { size: ${e}mm ${n}mm; margin: 0; }
@page atlas-landscape { size: ${n}mm ${e}mm; margin: 0; }
@media print {
  #maplibre-gl-atlas-print-root.strategy-mixed .print-page.portrait-page { page: atlas-portrait; width: ${e}mm; height: ${n}mm; }
  #maplibre-gl-atlas-print-root.strategy-mixed .print-page.landscape-page { page: atlas-landscape; width: ${n}mm; height: ${o}; }
  #maplibre-gl-atlas-print-root.strategy-mixed .print-page-inner { position: absolute; inset: 0; }
}
` : `
@page atlas-base-portrait { size: ${e}mm ${n}mm; margin: 0; }
@page atlas-base-landscape { size: ${n}mm ${e}mm; margin: 0; }
@media print {
  #maplibre-gl-atlas-print-root.strategy-rotate.base-portrait .print-page { page: atlas-base-portrait; width: ${e}mm; height: ${n}mm; }
  #maplibre-gl-atlas-print-root.strategy-rotate.base-landscape .print-page { page: atlas-base-landscape; width: ${n}mm; height: ${o}; }
  #maplibre-gl-atlas-print-root.strategy-rotate .print-page-inner.portrait-page { width: ${e}mm; height: ${n}mm; }
  #maplibre-gl-atlas-print-root.strategy-rotate .print-page-inner.landscape-page { width: ${n}mm; height: ${e}mm; }
  #maplibre-gl-atlas-print-root.strategy-rotate .print-page-inner:not(.rotated) { position: absolute; top: 0; left: 0; }
  #maplibre-gl-atlas-print-root.strategy-rotate.base-portrait .print-page-inner.rotated {
    position: absolute; top: 0; left: ${e}mm;
    transform-origin: 0 0; transform: rotate(90deg);
  }
  #maplibre-gl-atlas-print-root.strategy-rotate.base-landscape .print-page-inner.rotated {
    position: absolute; top: 0; left: ${n}mm;
    transform-origin: 0 0; transform: rotate(90deg);
  }
}
`;
}
const pe = 96, me = 25.4;
function et(i) {
  return i * pe / me;
}
function fe(i, t) {
  const e = W(i), n = Math.min(e.width, e.height), o = Math.max(e.width, e.height), s = et(n), r = et(o);
  return t === "landscape" ? { width: Math.round(r), height: Math.round(s) } : { width: Math.round(s), height: Math.round(r) };
}
function ue(i, t, e) {
  const n = fe(i, t);
  return e ? {
    width: n.width * e.x,
    height: n.height * e.y
  } : n;
}
async function ge(i, t) {
  const e = i.orientation === "landscape" ? "landscape" : "portrait", n = ue(t, e, i.renderScale), o = document.createElement("div");
  o.setAttribute("aria-hidden", "true"), o.setAttribute("data-maplibre-gl-atlas-stage", ""), o.style.cssText = `position:fixed; top:0; left:0; opacity:0; pointer-events:none; width:${n.width}px; height:${n.height}px;`, document.body.appendChild(o);
  const s = {
    container: o,
    style: i.style,
    bearing: i.bearing ?? 0,
    pitch: i.pitch ?? 0,
    interactive: !1,
    attributionControl: !1,
    fadeDuration: 0
  };
  i.bounds ? (s.bounds = i.bounds, s.fitBoundsOptions = { padding: i.padding ?? 0, animate: !1 }) : (s.center = i.center, s.zoom = i.zoom);
  const r = new xt(s), a = i.renderScale ? Math.max(i.renderScale.x, i.renderScale.y) : 1;
  r.addControl(new Mt({ maxWidth: 100 * a, unit: "metric" }), "bottom-left");
  try {
    await new Promise((v, x) => {
      r.on("error", (f) => x(f.error ?? f)), r.on("load", () => {
        var f;
        r.setProjection({ type: "mercator" }), i.terrain || r.setTerrain(null), Promise.resolve((f = i.decorate) == null ? void 0 : f.call(i, r)).then(() => {
          r.once("idle", () => v());
        }).catch(x);
      });
    });
    const l = r.getCanvas().toDataURL("image/png"), c = r.getContainer().querySelector(".maplibregl-ctrl-scale"), g = c ? c.outerHTML : "", h = r.getContainer(), d = { width: h.clientWidth, height: h.clientHeight }, p = r.unproject([0, 0]), m = r.unproject([d.width, d.height]), u = [p.lng, m.lat, m.lng, p.lat];
    return { dataUrl: l, scaleHtml: g, orientation: e, canvasSize: d, bounds: u };
  } finally {
    r.remove(), o.remove();
  }
}
const k = "__maplibre-gl-atlas-review__", D = "__maplibre-gl-atlas-review-fill__", j = "__maplibre-gl-atlas-review-lines__", y = "maplibre-gl-atlas-review-panel", F = "maplibre-gl-atlas-review-toggle";
class be {
  constructor(t) {
    w(this, "options");
    w(this, "rows", []);
    w(this, "panel");
    w(this, "countEl");
    w(this, "confirmButton");
    w(this, "previouslyFocused");
    w(this, "hasMap");
    w(this, "onKeyDown", (t) => {
      t.key === "Escape" && this.cancel();
    });
    w(this, "repositionToggles", () => {
      const t = this.options.map;
      if (!t) return;
      const e = t.getContainer().getBoundingClientRect();
      for (const n of this.rows) {
        if (!n.toggleEl || !n.anchor) continue;
        const o = t.project(n.anchor);
        n.toggleEl.style.left = `${e.left + o.x}px`, n.toggleEl.style.top = `${e.top + o.y}px`;
      }
    });
    w(this, "disposed", !1);
    var r, a;
    this.options = t, this.hasMap = !!t.map, this.previouslyFocused = document.activeElement, t.sheets.forEach((l) => {
      const c = nt(l.bounds), g = c ? Ee(c) : l.center;
      this.rows.push({ sheet: l, included: !0, anchor: g });
    }), this.panel = document.createElement("div"), this.panel.className = y, this.panel.setAttribute("role", "dialog"), this.panel.setAttribute("aria-label", "Review atlas before printing"), this.panel.setAttribute("tabindex", "-1");
    const e = document.createElement("div");
    e.className = `${y}-header`;
    const n = document.createElement("strong");
    n.textContent = "Review atlas", this.countEl = document.createElement("span"), this.countEl.className = `${y}-count`, e.append(n, this.countEl);
    const o = document.createElement("div");
    o.className = `${y}-actions`;
    const s = document.createElement("button");
    if (s.type = "button", s.className = `${y}-cancel`, s.textContent = "Cancel", s.addEventListener("click", () => this.cancel()), this.confirmButton = document.createElement("button"), this.confirmButton.type = "button", this.confirmButton.className = `${y}-confirm`, this.confirmButton.addEventListener("click", () => this.confirm()), o.append(s, this.confirmButton), this.hasMap)
      this.panel.append(e, o), this.buildMapToggles(), this.addMapOverlay(), (r = this.options.map) == null || r.on("move", this.repositionToggles), (a = this.options.map) == null || a.on("resize", this.repositionToggles), this.repositionToggles();
    else {
      const l = document.createElement("ul");
      l.className = `${y}-list`, this.rows.forEach((c, g) => {
        const h = document.createElement("li"), d = document.createElement("label"), p = document.createElement("input");
        p.type = "checkbox", p.checked = !0, p.addEventListener("change", () => {
          c.included = p.checked, this.handleToggle();
        });
        const m = document.createElement("span");
        m.className = `${y}-label`, m.textContent = ye(c.sheet, g);
        const u = document.createElement("span");
        u.className = `${y}-orientation`, u.textContent = we(c.sheet), d.append(p, m, u), h.appendChild(d), l.appendChild(h), c.checkbox = p;
      }), this.panel.append(e, l, o);
    }
    document.body.appendChild(this.panel), document.addEventListener("keydown", this.onKeyDown), this.handleToggle(), this.panel.focus();
  }
  buildMapToggles() {
    this.rows.forEach((t) => {
      const e = document.createElement("button");
      e.type = "button", e.className = F, this.paintToggle(e, t.included), e.addEventListener("click", () => {
        t.included = !t.included, this.paintToggle(e, t.included), this.handleToggle();
      }), document.body.appendChild(e), t.toggleEl = e;
    });
  }
  paintToggle(t, e) {
    t.textContent = e ? "×" : "+", t.title = e ? "Exclude this sheet from printing" : "Include this sheet in printing", t.setAttribute("aria-label", t.title), t.classList.toggle(`${F}-excluded`, !e);
  }
  handleToggle() {
    const t = this.rows.filter((e) => e.included);
    this.countEl.textContent = `${t.length} / ${this.rows.length} sheets selected`, this.confirmButton.textContent = `Print ${t.length} sheet${t.length === 1 ? "" : "s"}`, this.confirmButton.disabled = t.length === 0, this.updateMapOverlay();
  }
  confirm() {
    if (this.disposed) return;
    const t = this.rows.filter((e) => e.included).map((e) => e.sheet);
    this.dispose(), this.options.onConfirm(t);
  }
  cancel() {
    this.disposed || (this.dispose(), this.options.onCancel());
  }
  addMapOverlay() {
    const t = this.options.map;
    t && (t.addSource(k, { type: "geojson", data: this.overlayGeoJson() }), t.addLayer({
      id: D,
      type: "fill",
      source: k,
      paint: {
        "fill-color": "#000",
        "fill-opacity": ["case", ["get", "included"], 0, 0.35]
      }
    }), t.addLayer({
      id: j,
      type: "line",
      source: k,
      paint: {
        "line-color": "#1a73e8",
        "line-width": ["case", ["get", "included"], 2.5, 1],
        "line-opacity": ["case", ["get", "included"], 1, 0.5]
      }
    }));
  }
  updateMapOverlay() {
    var n;
    const t = this.options.map;
    if (!t) return;
    const e = t.getSource(k);
    (n = e == null ? void 0 : e.setData) == null || n.call(e, this.overlayGeoJson());
  }
  overlayGeoJson() {
    const t = [];
    return this.rows.forEach((e) => {
      const n = nt(e.sheet.bounds);
      n && t.push({
        type: "Feature",
        properties: { included: e.included },
        geometry: { type: "Polygon", coordinates: [n] }
      });
    }), { type: "FeatureCollection", features: t };
  }
  /** Removes the panel DOM, on-map toggles/layers, and event listeners. Idempotent. */
  dispose() {
    var e;
    if (this.disposed) return;
    this.disposed = !0, this.panel.remove(), document.removeEventListener("keydown", this.onKeyDown);
    for (const n of this.rows)
      (e = n.toggleEl) == null || e.remove();
    const t = this.options.map;
    t && (t.off("move", this.repositionToggles), t.off("resize", this.repositionToggles), t.getLayer(j) && t.removeLayer(j), t.getLayer(D) && t.removeLayer(D), t.getSource(k) && t.removeSource(k)), this.previouslyFocused instanceof HTMLElement && this.previouslyFocused.focus();
  }
}
function we(i) {
  return i.orientation === "landscape" ? "landscape" : "portrait";
}
function ye(i, t) {
  const e = [i.headerLeft, i.headerRight].filter((n) => !!n);
  return e.length ? e.join(" — ") : i.role ? `${i.role} ${t + 1}` : `Sheet ${t + 1}`;
}
function nt(i) {
  if (!i) return null;
  const t = $t.convert(i), e = t.getWest(), n = t.getSouth(), o = t.getEast(), s = t.getNorth();
  return [
    [e, s],
    [o, s],
    [o, n],
    [e, n],
    [e, s]
  ];
}
function Ee(i) {
  const t = i.map((n) => n[0]), e = i.map((n) => n[1]);
  return [(Math.min(...t) + Math.max(...t)) / 2, (Math.min(...e) + Math.max(...e)) / 2];
}
function ve() {
  return `
.${y} {
  position: fixed; top: 10px; right: 10px; z-index: 10;
  width: 220px; max-height: calc(100vh - 20px); overflow-y: auto;
  background: #fff; color: #222; border-radius: 6px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  font: 13px/1.4 system-ui, sans-serif;
  padding: 10px;
}
.${y}-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
.${y}-count { color: #555; font-size: 12px; }
.${y}-list { list-style: none; margin: 0 0 10px; padding: 0; }
.${y}-list li { border-bottom: 1px solid #eee; }
.${y}-list label { display: flex; align-items: center; gap: 6px; padding: 6px 2px; cursor: pointer; }
.${y}-label { flex: 1; }
.${y}-orientation { color: #888; font-size: 11px; }
.${y}-actions { display: flex; justify-content: flex-end; gap: 8px; }
.${y}-actions button { font: inherit; padding: 6px 12px; border-radius: 4px; border: 1px solid #ccc; background: #f5f5f5; cursor: pointer; }
.${y}-confirm { background: #1a73e8; border-color: #1a73e8; color: #fff; }
.${y}-confirm:disabled { background: #9ec1f2; border-color: #9ec1f2; cursor: not-allowed; }

/* On-map toggle button — a circle with ×/+, anchored over each sheet's
   center (dwg7/zukaku's Save Paper cell-toggle, ADR 0008). Positioned via
   left/top set in JS (repositionToggles), tracking the map's own pan/zoom. */
.${F} {
  position: fixed; transform: translate(-50%, -50%);
  z-index: 11; width: 26px; height: 26px; border-radius: 50%;
  border: 1px solid rgba(0,0,0,0.5); background: rgba(255,255,255,0.92);
  font: bold 15px/24px system-ui, sans-serif; text-align: center; color: #333;
  cursor: pointer; padding: 0; box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}
.${F}-excluded { background: rgba(255,255,255,0.6); color: #666; }
`;
}
const it = "maplibre-gl-atlas-print-root";
class Ce {
  constructor(t) {
    w(this, "options");
    w(this, "map");
    w(this, "container");
    w(this, "printRoot");
    w(this, "styleEl");
    w(this, "activeReview");
    if (typeof document > "u")
      throw new Error(
        "AtlasControl requires a DOM (`document` is undefined) — it cannot be constructed outside a browser."
      );
    if (!t || typeof t.sheets != "function")
      throw new Error("AtlasControl requires `options.sheets: () => AtlasSheet[] | Promise<AtlasSheet[]>`.");
    this.options = {
      ...t,
      pageSize: W(t.pageSize),
      margin: t.margin ?? 15,
      strategy: t.strategy ?? "auto",
      showButton: t.showButton ?? !0,
      confirm: t.confirm ?? !0,
      neatline: t.neatline ?? !0,
      injectStyles: t.injectStyles ?? !0
    };
  }
  // Sheets themselves are always rendered via their own offscreen MapLibre
  // instance (snapshot.ts), independent of this map — but review() draws
  // sheet-bounds outlines onto it, so (unlike before the review feature)
  // the control now needs to hold onto it.
  onAdd(t) {
    this.map = t, this.options.injectStyles && this.injectStyles(tt(this.options.strategy));
    const e = document.createElement("div");
    if (this.options.showButton) {
      e.className = "maplibregl-ctrl maplibregl-ctrl-group maplibre-gl-atlas-ctrl";
      const n = document.createElement("button");
      n.type = "button", n.className = "maplibre-gl-atlas-ctrl-button", n.title = "Print atlas", n.setAttribute("aria-label", "Print atlas"), n.textContent = "🖨", n.addEventListener("click", () => {
        (this.options.confirm ? this.review() : this.print()).catch((s) => this.handleError(s));
      }), e.appendChild(n);
    }
    return this.container = e, e;
  }
  onRemove() {
    var t, e, n;
    (t = this.activeReview) == null || t.dispose(), this.activeReview = void 0, (e = this.container) == null || e.remove(), this.container = void 0, this.cleanup(), (n = this.styleEl) == null || n.remove(), this.styleEl = void 0, this.map = void 0;
  }
  /**
   * Shows the interactive review panel: how many sheets, where each one is
   * (outlined on the live map, for sheets with `bounds`), with a checkbox
   * per sheet to deselect it before printing. Resolves once the user either
   * confirms (after which the selected subset is printed, same as calling
   * `print()` with that subset) or cancels (nothing is printed). This is
   * what the built-in button calls by default (`confirm: true`) — see
   * adr/0002 for why `print()`/`prepare()` themselves never show this.
   */
  async review() {
    var e;
    (e = this.activeReview) == null || e.dispose();
    const t = await this.options.sheets();
    await new Promise((n, o) => {
      this.activeReview = new be({
        map: this.map,
        sheets: t,
        onConfirm: (s) => {
          this.activeReview = void 0, this.printSheets(s).then(n, o);
        },
        onCancel: () => {
          this.activeReview = void 0, n();
        }
      });
    });
  }
  /** Builds the print DOM (sheets resolved, snapshotted, and laid out) without calling `window.print()`. Never shows the review panel. */
  async prepare() {
    const t = await this.options.sheets();
    await this.buildPrintDom(t);
  }
  /** `prepare()`, then triggers `window.print()` and waits for it to finish (the `afterprint` event). Never shows the review panel. */
  async print() {
    const t = await this.options.sheets();
    await this.printSheets(t);
  }
  /** Shared by `print()` and `review()`'s confirm handler: an already-resolved (and possibly user-filtered) sheet list, straight through to printing. */
  async printSheets(t) {
    var e, n;
    await this.buildPrintDom(t), await new Promise((o) => {
      const s = () => {
        window.removeEventListener("afterprint", s), o();
      };
      window.addEventListener("afterprint", s), window.print();
    });
    try {
      await ((n = (e = this.options).onAfterPrint) == null ? void 0 : n.call(e));
    } catch (o) {
      this.handleError(o);
    } finally {
      this.cleanup();
    }
  }
  async buildPrintDom(t) {
    var e, n;
    try {
      await ((n = (e = this.options).onBeforePrint) == null ? void 0 : n.call(e)), xe(t);
      const o = tt(this.options.strategy), s = t.map(ot), r = ce(s);
      this.options.injectStyles && this.injectStyles(o);
      const a = this.getOrCreatePrintRoot();
      a.innerHTML = "", a.className = o === "rotate" ? `strategy-rotate base-${r}` : "strategy-mixed";
      for (const l of t) {
        const c = ot(l), g = await ge(l, this.options.pageSize), h = o === "rotate" && c !== r;
        a.appendChild(
          re(l, c, h, g, this.options.pageSize, this.options.margin)
        );
      }
    } catch (o) {
      throw this.handleError(o), o;
    }
  }
  /** Empties the print DOM and removes any offscreen staging elements left behind by a failed snapshot. */
  cleanup() {
    this.printRoot && (this.printRoot.innerHTML = ""), document.querySelectorAll("[data-maplibre-gl-atlas-stage]").forEach((t) => t.remove());
  }
  injectStyles(t) {
    const e = [
      At(),
      de(this.options.pageSize, t),
      Pt(this.options.margin, this.options.neatline),
      ve()
    ].join(`
`);
    this.styleEl || (this.styleEl = document.createElement("style"), document.head.appendChild(this.styleEl)), this.styleEl.textContent = e;
  }
  getOrCreatePrintRoot() {
    var e;
    if ((e = this.printRoot) != null && e.isConnected) return this.printRoot;
    let t = document.getElementById(it);
    return t || (t = document.createElement("div"), t.id = it, t.setAttribute("aria-hidden", "true"), document.body.appendChild(t)), this.printRoot = t, t;
  }
  handleError(t) {
    this.options.onError ? this.options.onError(t) : console.error("[maplibre-gl-atlas]", t);
  }
}
function ot(i) {
  return i.orientation === "landscape" ? "landscape" : "portrait";
}
function xe(i) {
  if (i.length <= 1) return;
  i.some((e) => !!e.pitch) && console.warn(
    "[maplibre-gl-atlas] One or more sheets have a non-zero `pitch`. Pitch introduces perspective distortion — the map scale varies across the sheet, and physical edges won't line up with neighboring sheets. Reserve `pitch` for a standalone sheet (e.g. a cover page) that isn't meant to be tiled edge-to-edge with the others."
  );
}
export {
  Vt as ARUCO_4X4_50,
  Ce as AtlasControl,
  be as ReviewPanel,
  le as choosePrintStrategy,
  ae as isLikelyWindows,
  te as placeMarkers,
  gt as qrMatrix
};
//# sourceMappingURL=maplibre-gl-atlas.js.map
