/**
 * Pure zero-dependency Byte-mode QR Code SVG generator (ISO/IEC 18004 Versions 1-6, ECC-L)
 * for Cloudflare Workers without native Python/Canvas binaries.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGf() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// Version 1..8 Byte-mode ECC-L capacity tables: [totalDataCodewords, ecPerBlock, blocks]
const VERSIONS = [
  null,
  { ver: 1, cap: 19, ec: 7, align: [] },
  { ver: 2, cap: 34, ec: 10, align: [6, 18] },
  { ver: 3, cap: 55, ec: 15, align: [6, 22] },
  { ver: 4, cap: 80, ec: 20, align: [6, 26] },
  { ver: 5, cap: 108, ec: 26, align: [6, 30] },
  { ver: 6, cap: 136, ec: 36, align: [6, 34] }, // single-block custom clean or V6 2-block handled below
];

// Exact single-block ECC-L specs (V1..V5 single block, V6..V10 multi-block)
const QR_SPECS = [
  { ver: 1, size: 21, dc: 19, ec: 7, blocks: 1, align: [] },
  { ver: 2, size: 25, dc: 34, ec: 10, blocks: 1, align: [6, 18] },
  { ver: 3, size: 29, dc: 55, ec: 15, blocks: 1, align: [6, 22] },
  { ver: 4, size: 33, dc: 80, ec: 20, blocks: 1, align: [6, 26] },
  { ver: 5, size: 37, dc: 108, ec: 26, blocks: 1, align: [6, 30] },
  { ver: 6, size: 41, dc: 136, ec: 18, blocks: 2, align: [6, 34] },
  { ver: 7, size: 45, dc: 156, ec: 20, blocks: 2, align: [6, 22, 38] },
  { ver: 8, size: 49, dc: 194, ec: 24, blocks: 2, align: [6, 24, 42] },
  { ver: 9, size: 53, dc: 232, ec: 30, blocks: 2, align: [6, 26, 46] },
  { ver: 10, size: 57, dc: 274, ec: 18, blocks: 4, align: [6, 28, 50] },
];

function buildBitStream(bytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, spec.ver >= 10 ? 16 : 8);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = spec.dc * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  let padToggle = 0;
  while (bits.length < maxBits) {
    pushBits(padToggle % 2 === 0 ? 0xec : 0x11, 8);
    padToggle++;
  }
  const codewords = new Uint8Array(spec.dc);
  for (let i = 0; i < spec.dc; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    codewords[i] = b;
  }

  // Interleave into blocks
  const bCount = spec.blocks;
  const shortLen = Math.floor(spec.dc / bCount);
  const longCount = spec.dc % bCount;
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < bCount; i++) {
    const len = shortLen + (i >= bCount - longCount ? 1 : 0);
    const blk = codewords.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, spec.ec));
  }
  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const ec of ecBlocks) if (i < ec.length) out.push(ec[i]);
  }
  return out;
}

function drawFinder(grid, res, r0, c0) {
  const n = grid.length;
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= n || c < 0 || c >= n) continue;
      const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      grid[r][c] = inOuter && (isBorder || isCore) ? 1 : 0;
      res[r][c] = true;
    }
  }
}

function drawAlignment(grid, res, cr, cc) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (res[cr + dr][cc + dc]) return;
    }
  }
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      grid[cr + dr][cc + dc] = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0) ? 1 : 0;
      res[cr + dr][cc + dc] = true;
    }
  }
}

function computeFormatBits(maskIdx) {
  // ECC-L (01) + 3-bit mask => 5 bits + BCH(15,5) + XOR 0x5412
  let d = ((0b01 << 3) | maskIdx) << 10;
  let rem = d;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0b10100110111 << (i - 10);
  }
  return (((0b01 << 3) | maskIdx) << 10 | rem) ^ 0x5412;
}

function renderMatrix(text) {
  const rawBytes = new TextEncoder().encode(String(text || "https://llinktr.com").slice(0, 260));
  const spec = QR_SPECS.find((s) => rawBytes.length + 3 <= s.dc) || QR_SPECS[QR_SPECS.length - 1];
  const bytes = rawBytes.slice(0, spec.dc - 3);
  const n = spec.size;

  const grid = Array.from({ length: n }, () => new Uint8Array(n));
  const res = Array.from({ length: n }, () => new Array(n).fill(false));

  drawFinder(grid, res, 0, 0);
  drawFinder(grid, res, 0, n - 7);
  drawFinder(grid, res, n - 7, 0);

  for (let i = 8; i < n - 8; i++) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
    res[6][i] = true;
    res[i][6] = true;
  }

  for (const r of spec.align) {
    for (const c of spec.align) drawAlignment(grid, res, r, c);
  }

  // Reserve format & dark module
  for (let i = 0; i <= 8; i++) {
    if (i < n) {
      res[8][i] = true;
      res[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    res[8][n - 1 - i] = true;
    if (i < 7) res[n - 1 - i][8] = true;
  }
  grid[n - 8][8] = 1;
  res[n - 8][8] = true;

  const finalCodewords = buildBitStream(bytes, spec);
  const allBits = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) allBits.push((cw >> b) & 1);
  }

  // Place zigzag data bits using mask 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  let col = n - 1;
  let dir = -1;
  while (col > 0) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = dir === -1 ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (res[r][c]) continue;
        let bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        if ((r + c) % 2 === 0) bit ^= 1;
        grid[r][c] = bit;
      }
    }
    dir *= -1;
    col -= 2;
  }

  // Apply format info bits (mask = 0)
  const fmt = computeFormatBits(0);
  const fCoords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const fCoords2 = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
  ];
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >> i) & 1;
    grid[fCoords1[i][0]][fCoords1[i][1]] = bit;
    grid[fCoords2[i][0]][fCoords2[i][1]] = bit;
  }

  return grid;
}

function sanitizeHex(c, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(c || "").trim()) ? String(c).trim() : fallback;
}

export function generateQrSvg(text, dark = "#0A0D10", light = "#FFFFFF") {
  const fg = sanitizeHex(dark, "#0A0D10");
  const bg = sanitizeHex(light, "#FFFFFF");
  const grid = renderMatrix(text);
  const n = grid.length;
  const q = 4; // quiet zone
  const total = n + q * 2;
  let dPath = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) dPath += `M${c + q},${r + q}h1v1h-1z`;
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${dPath}" fill="${fg}"/></svg>`;
}
