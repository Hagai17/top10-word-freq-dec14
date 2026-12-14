// Fastest Top-10 Word Frequency Sprint in Node
// Single pass over the raw bytes with a custom open-addressing hash table
// over typed arrays: no string is allocated per token, words are compared
// in place inside the input buffer. The table is pre-sized from the input
// length and occupied slots are listed, so the top-10 pass never scans
// empty slots.
const fs = require('fs');
const imul = Math.imul;

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const b = fs.readFileSync(inDir + '/' + name);
const n = b.length;

let cap = 1 << 14;
while (cap < n / 12 && cap < (1 << 21)) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let slots = new Int32Array(1024);
let distinct = 0;

function grow() {
  const os = starts, ol = lens, oc = counts;
  cap *= 2; mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  for (let j = 0; j < distinct; j++) {
    const o = slots[j];
    let hh = 0;
    for (let k = 0; k < ol[o]; k++) hh = (imul(hh, 31) + (b[os[o] + k] - 96)) | 0;
    let idx = (hh ^ (hh >>> 16)) & mask;
    while (starts[idx] >= 0) idx = (idx + 1) & mask;
    starts[idx] = os[o]; lens[idx] = ol[o]; counts[idx] = oc[o];
    slots[j] = idx;
  }
}

let s = -1, h = 0;
for (let i = 0; i <= n; i++) {
  const c = i < n ? b[i] : 32;
  if (c > 32) {
    if (s < 0) { s = i; h = 0; }
    h = (imul(h, 31) + (c - 96)) | 0;
  } else if (s >= 0) {
    const len = i - s;
    let idx = (h ^ (h >>> 16)) & mask;
    for (;;) {
      const st = starts[idx];
      if (st < 0) {
        starts[idx] = s; lens[idx] = len; counts[idx] = 1;
        if (distinct === slots.length) {
          const ns = new Int32Array(slots.length * 2);
          ns.set(slots); slots = ns;
        }
        slots[distinct++] = idx;
        if (distinct * 2 > cap) grow();
        break;
      }
      if (lens[idx] === len) {
        let eq = true;
        for (let k = 0; k < len; k++) if (b[st + k] !== b[s + k]) { eq = false; break; }
        if (eq) { counts[idx]++; break; }
      }
      idx = (idx + 1) & mask;
    }
    s = -1;
  }
}

// Bounded top-10 selection: count desc, then word lexicographically asc.
// Most distinct words are rejected by one count comparison against #10.
function wordCmp(s1, l1, s2, l2) {
  const m = l1 < l2 ? l1 : l2;
  for (let k = 0; k < m; k++) {
    const d = b[s1 + k] - b[s2 + k];
    if (d !== 0) return d;
  }
  return l1 - l2;
}
const topS = [], topL = [], topC = [];
for (let j = 0; j < distinct; j++) {
  const idx = slots[j];
  const st = starts[idx], c = counts[idx], l = lens[idx];
  const t = topC.length;
  if (t === 10) {
    if (c < topC[9]) continue;
    if (c === topC[9] && wordCmp(st, l, topS[9], topL[9]) >= 0) continue;
  }
  let p = t < 10 ? t : 9;
  while (p > 0 && (c > topC[p - 1] ||
        (c === topC[p - 1] && wordCmp(st, l, topS[p - 1], topL[p - 1]) < 0))) {
    topS[p] = topS[p - 1]; topL[p] = topL[p - 1]; topC[p] = topC[p - 1];
    p--;
  }
  topS[p] = st; topL[p] = l; topC[p] = c;
}

let out = '';
for (let i = 0; i < topC.length; i++)
  out += b.toString('latin1', topS[i], topS[i] + topL[i]) + ' ' + topC[i] + '\n';
fs.writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
