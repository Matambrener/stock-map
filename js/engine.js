// Market-structure + statistics engine. Port of analyze.py and stats.py.
// Input: daily bars [[date,o,h,l,c,v],...] for the stock, BTC-USD and QQQ.
// Output: { D, S, LV } in the shapes index.html renders.
(function () {
  "use strict";
  const r2 = (x) => Math.round(x * 100) / 100;
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const pvar = (a) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length; };
  const median = (a) => { const b = a.slice().sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
  const quant = (a, x) => { const b = a.slice().sort((p, q) => p - q); return b[Math.min(b.length - 1, Math.floor(x * b.length))]; };
  const maxIdx = (n, f) => { let b = 0; for (let i = 1; i < n; i++) if (f(i) > f(b)) b = i; return b; };
  function smaArr(x, p) { const o = new Array(x.length).fill(null); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= p) s -= x[i - p]; if (i >= p - 1) o[i] = s / p; } return o; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rsiSeries(c, p = 14) {
    const o = new Array(c.length).fill(null); if (c.length <= p) return o; let g = 0, l = 0;
    for (let i = 1; i <= p; i++) { const d = c[i] - c[i - 1]; g += Math.max(d, 0); l += Math.max(-d, 0); }
    g /= p; l /= p; o[p] = 100 - 100 / (1 + (l ? g / l : 1e9));
    for (let i = p + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (p - 1) + Math.max(d, 0)) / p; l = (l * (p - 1) + Math.max(-d, 0)) / p; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); }
    return o;
  }

  function analyze(B) {
    const n = B.length, T = B.map((b) => b[0]), H = B.map((b) => b[2]), L = B.map((b) => b[3]), C = B.map((b) => b[4]), V = B.map((b) => b[5] || 0);
    // ATR (Wilder, 14)
    const tr = [H[0] - L[0]]; for (let i = 1; i < n; i++) tr.push(Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1])));
    let atr = mean(tr.slice(0, 14)); for (let i = 14; i < n; i++) atr = (atr * 13 + tr[i]) / 14;
    // zigzag
    function zigzag(th) {
      const piv = []; let d = 0, ei = 0;
      for (let i = 1; i < n; i++) {
        if (d >= 0) {
          if (H[i] >= H[ei]) ei = i;
          if (L[i] <= H[ei] * (1 - th)) { piv.push(["H", ei]); d = -1; ei = i; continue; }
        }
        if (d <= 0) {
          if (L[i] <= L[ei]) ei = i;
          if (H[i] >= L[ei] * (1 + th)) { piv.push(["L", ei]); d = 1; ei = i; }
        }
      }
      piv.push([d === 1 ? "H" : "L", ei]);
      return piv;
    }
    const pv = ([k, i]) => ({ k, i, t: T[i], p: k === "H" ? H[i] : L[i] });
    const major = zigzag(0.18).map(pv), minor = zigzag(0.08).map(pv);
    let lastH = null, lastL = null;
    for (const p of minor) {
      if (p.k === "H") { p.lab = lastH ? (p.p > lastH ? "HH" : "LH") : "H"; lastH = p.p; }
      else { p.lab = lastL ? (p.p > lastL ? "HL" : "LL") : "L"; lastL = p.p; }
    }
    // BOS / CHoCH
    const events = []; let trend = 0, ph = null, pl = null, pi = 0; const used = new Set();
    for (let i = 0; i < n; i++) {
      while (pi < minor.length && minor[pi].i + 3 <= i) { if (minor[pi].k === "H") ph = minor[pi]; else pl = minor[pi]; pi++; }
      if (ph && C[i] > ph.p && !used.has(ph)) { used.add(ph); events.push({ t: T[i], from_t: ph.t, p: ph.p, k: trend === -1 ? "CHoCH" : "BOS", d: 1 }); trend = 1; }
      if (pl && C[i] < pl.p && !used.has(pl)) { used.add(pl); events.push({ t: T[i], from_t: pl.t, p: pl.p, k: trend === 1 ? "CHoCH" : "BOS", d: -1 }); trend = -1; }
    }
    // zones
    const start = Math.max(0, n - 520), last = C[n - 1];
    const pts = minor.filter((p) => p.i >= start).sort((a, b) => a.p - b.p), zs = [];
    for (const p of pts) {
      const z = zs[zs.length - 1];
      if (z && Math.abs(p.p - mean(z.m.map((m) => m.p))) <= p.p * 0.03 && p.p <= z.lo * 1.06) { z.m.push(p); z.hi = Math.max(z.hi, p.p); z.lo = Math.min(z.lo, p.p); }
      else zs.push({ lo: p.p, hi: p.p, m: [p] });
    }
    const zones = [];
    for (const z of zs) {
      if (z.m.length < 2) continue;
      let lo = z.lo, hi = z.hi; if (hi - lo < atr * 0.6) { const mid = (hi + lo) / 2; lo = mid - atr * 0.3; hi = mid + atr * 0.3; }
      const kinds = new Set(z.m.map((m) => m.k)), ts = z.m.map((m) => m.t).sort();
      zones.push({ lo: r2(lo), hi: r2(hi), n: z.m.length, flip: kinds.size === 2, role: lo > last ? "R" : hi < last ? "S" : "X", first: ts[0], last: ts[ts.length - 1] });
    }
    // trendlines
    const line = (a, b) => ({ a: { t: a.t, p: a.p, i: a.i }, b: { t: b.t, p: b.p, i: b.i }, slope: (b.p - a.p) / (b.i - a.i) });
    const rec = minor.filter((p) => p.i >= n - 200), hs = rec.filter((p) => p.k === "H"), ls = rec.filter((p) => p.k === "L");
    let topI = maxIdx(Math.min(200, n), (k) => H[n - Math.min(200, n) + k]) + n - Math.min(200, n);
    const top = hs.length ? hs.reduce((a, b) => (b.p > a.p ? b : a)) : { k: "H", i: topI, t: T[topI], p: H[topI] };
    const later = pivots(2).filter((p) => p.k === "H" && p.i > top.i && p.i <= n - 4 && p.p < top.p);
    const valid = (b) => { const s = (b.p - top.p) / (b.i - top.i); for (let j = top.i; j <= b.i; j++) if (C[j] > top.p + s * (j - top.i) + 0.01) return false; return true; };
    let tl_outer = null, tl_main = null, best = -1;
    for (const b of later) {
      if (!valid(b)) continue; const l = line(top, b); if (!tl_outer || l.slope > tl_outer.slope) tl_outer = l;
      if (b.i - top.i < 5) continue;
      let bk = null; for (let j = b.i + 1; j < n; j++) if (C[j] > top.p + l.slope * (j - top.i)) { bk = j; break; }
      const touches = later.filter((p) => p.i < (bk ?? n) && Math.abs(p.p - (top.p + l.slope * (p.i - top.i))) <= 0.5 * atr).length;
      const score = touches * 1000 + ((bk ?? n) - b.i);
      if (score > best) { best = score; tl_main = l; l.brk = bk == null ? null : T[bk]; }
    }
    if (!tl_main && tl_outer) { tl_main = tl_outer; tl_main.brk = null; for (let j = tl_main.b.i + 1; j < n; j++) if (C[j] > tl_main.a.p + tl_main.slope * (j - tl_main.a.i)) { tl_main.brk = T[j]; break; } }
    if (tl_outer && tl_main && tl_outer.b.i === tl_main.b.i) tl_outer = null;
    function pivots(k) {
      const out = [];
      for (let i = k; i < n - k; i++) {
        let mh = true, ml = true;
        for (let j = i - k; j <= i + k; j++) { if (H[j] > H[i]) mh = false; if (L[j] < L[i]) ml = false; }
        if (mh) out.push({ k: "H", i, t: T[i], p: H[i] }); if (ml) out.push({ k: "L", i, t: T[i], p: L[i] });
      }
      return out;
    }
    const lows2 = ls.slice(-2); let tl_up = lows2.length === 2 && lows2[1].p > lows2[0].p ? line(lows2[0], lows2[1]) : null;
    const rl = pivots(3).filter((p) => p.i >= n - 30 && p.k === "L");
    if (rl.length >= 2 && !tl_up) { const a = rl[rl.length - 2], b = rl[rl.length - 1]; if (b.p > a.p) tl_up = line(a, b); }
    // fib
    let up_leg = null; for (let j = major.length - 1; j > 0; j--) if (major[j].k === "H" && major[j - 1].k === "L") { up_leg = [major[j - 1], major[j]]; break; }
    let loAll = n - 60; for (let i = Math.max(0, n - 60); i < n; i++) if (L[i] < L[loAll]) loAll = i;
    const rngF = top.p - L[loAll];
    const fib_down = { a: { t: top.t, p: top.p }, b: { t: T[loAll], p: L[loAll] }, lv: [0.236, 0.382, 0.5, 0.618, 0.786].map((r) => ({ r, p: r2(L[loAll] + rngF * r) })) };
    const fib_up = up_leg ? { a: { t: up_leg[0].t, p: up_leg[0].p }, b: { t: up_leg[1].t, p: up_leg[1].p }, lv: [0.382, 0.5, 0.618, 0.786].map((r) => ({ r, p: r2(up_leg[1].p - (up_leg[1].p - up_leg[0].p) * r) })) } : null;
    // volume profile
    const vs = Math.max(1, n - 260); let loP = Infinity, hiP = -Infinity; for (let i = vs; i < n; i++) { loP = Math.min(loP, L[i]); hiP = Math.max(hiP, H[i]); }
    const nb = 40, step = (hiP - loP) / nb || 1, vol = new Array(nb).fill(0);
    for (let i = vs; i < n; i++) { let a = Math.floor((L[i] - loP) / step), z = Math.floor((H[i] - loP) / step); a = Math.max(0, Math.min(nb - 1, a)); z = Math.max(0, Math.min(nb - 1, z)); for (let k = a; k <= z; k++) vol[k] += V[i] / (z - a + 1); }
    const poc = maxIdx(nb, (k) => vol[k]), tot = vol.reduce((s, x) => s + x, 0); let acc = vol[poc], lk = poc, hk = poc;
    while (acc < tot * 0.7 && (lk > 0 || hk < nb - 1)) { const u = hk + 1 < nb ? vol[hk + 1] : -1, d = lk - 1 >= 0 ? vol[lk - 1] : -1; if (u >= d) { hk++; acc += u; } else { lk--; acc += d; } }
    const vp = { lo: r2(loP), step, vol: vol.map(Math.round), poc: r2(loP + step * (poc + 0.5)), vah: r2(loP + step * (hk + 1)), val: r2(loP + step * lk), from_t: T[vs] };
    // gaps
    const gaps = [];
    for (let i = Math.max(1, n - 260); i < n; i++) {
      if (L[i] > H[i - 1] * 1.01) { const bot = H[i - 1]; let filled = false, part = L[i]; for (let j = i + 1; j < n; j++) { if (L[j] <= bot) filled = true; part = Math.min(part, L[j]); } if (!filled) gaps.push({ t: T[i - 1], t2: T[i], lo: r2(bot), hi: r2(Math.min(L[i], Math.max(part, bot))), d: 1 }); }
      if (H[i] < L[i - 1] * 0.99) { const topG = L[i - 1]; let filled = false, part = H[i]; for (let j = i + 1; j < n; j++) { if (H[j] >= topG) filled = true; part = Math.max(part, H[j]); } if (!filled) gaps.push({ t: T[i - 1], t2: T[i], lo: r2(Math.max(H[i], Math.min(part, topG))), hi: r2(topG), d: -1 }); }
    }
    // base
    let bi = n - 1, hb = H[n - 1], lb = L[n - 1];
    for (let i = n - 1; i > Math.max(0, n - 80); i--) { const h2 = Math.max(hb, H[i]), l2 = Math.min(lb, L[i]); if ((h2 - l2) / l2 > 0.26) break; hb = h2; lb = l2; bi = i; }
    const base = { t: T[bi], t2: T[n - 1], lo: r2(lb), hi: r2(hb), bars: n - bi };
    const mm = r2(hb + (hb - lb));
    // double bottom
    const lowsIn = pivots(2).filter((p) => p.k === "L" && p.i >= bi); let dbl = null;
    if (lowsIn.length >= 2) {
      const a = lowsIn.reduce((x, y) => (y.p < x.p ? y : x));
      const others = lowsIn.filter((p) => Math.abs(p.i - a.i) >= 8 && Math.abs(p.p - a.p) / a.p < 0.04);
      if (others.length) {
        const b = others.reduce((x, y) => (Math.abs(y.i - a.i) > Math.abs(x.i - a.i) ? y : x)); const [x, y] = [a, b].sort((p, q) => p.i - q.i);
        let neck = -Infinity; for (let j = x.i; j <= y.i; j++) neck = Math.max(neck, H[j]);
        dbl = { a: x, b: y, neck: r2(neck), target: r2(neck + (neck - Math.min(x.p, y.p))) };
      }
    }
    // historical ranges
    const ranges = []; let i = 0;
    while (i < n - 25) {
      let j = i, hr = H[i], lr = L[i];
      while (j + 1 < n && (Math.max(hr, H[j + 1]) - Math.min(lr, L[j + 1])) / Math.min(lr, L[j + 1]) < 0.3) { j++; hr = Math.max(hr, H[j]); lr = Math.min(lr, L[j]); }
      if (j - i >= 35 && j < n - 1) {
        const after = C[Math.min(n - 1, j + 20)], brk = C[Math.min(n - 1, j + 1)] > hr * 0.99 || after > hr ? "up" : after < lr ? "down" : "-";
        const seg = (a) => a.slice(j, Math.min(n, j + 60));
        ranges.push({ t: T[i], t2: T[j], lo: r2(lr), hi: r2(hr), len: j - i + 1, brk, move: Math.round((brk === "up" ? Math.max(...seg(H)) / hr - 1 : Math.min(...seg(L)) / lr - 1) * 1000) / 10 });
        i = j + 1;
      } else i++;
    }
    // support inside the base: later bottom of double bottom, else latest 3-bar pivot low in base, else base low
    let hl = dbl ? dbl.b.p : null, hlI = dbl ? dbl.b.i : -1;
    if (!hl) { const pl3 = pivots(3).filter((p) => p.k === "L" && p.i >= bi && p.i < n - 1); if (pl3.length) { hl = pl3[pl3.length - 1].p; hlI = pl3[pl3.length - 1].i; } else hl = lb; }
    // a lower low after that support means it is no longer a higher low: fall back to the range low
    let lbI = bi; for (let k = bi; k < n; k++) if (L[k] <= L[lbI]) lbI = k;
    if (hl >= last * 0.995 || (hlI >= 0 && lbI > hlI)) hl = lb;
    const cut = n - 520 >= 0 ? T[n - 520] : T[0];
    return { bars: B, atr: r2(atr), major, minor: minor.filter((p) => p.i >= n - 520), events: events.filter((e) => e.t >= cut), zones, tl_main, tl_outer, tl_up, fib_down, fib_up, vp, gaps, base, mm, dbl, ranges, hl: r2(hl), top };
  }

  function mapClose(B) { const m = new Map(); for (const b of B) m.set(b[0], b[4]); return m; }
  function corrBeta(A, Bm, dates, win) {
    const common = dates.filter((d) => A.has(d) && Bm.has(d)).slice(-(win + 1)); if (common.length < 10) return { corr: 0, beta: 0 };
    const a = [], b = []; for (let k = 1; k < common.length; k++) { a.push(Math.log(A.get(common[k]) / A.get(common[k - 1]))); b.push(Math.log(Bm.get(common[k]) / Bm.get(common[k - 1]))); }
    const ma = mean(a), mb = mean(b); let cov = 0; for (let k = 0; k < a.length; k++) cov += (a[k] - ma) * (b[k] - mb); cov /= a.length;
    const va = pvar(a), vb = pvar(b); return { corr: r2(cov / Math.sqrt(va * vb || 1)), beta: r2(vb ? cov / vb : 0) };
  }

  function levels(D, cur) {
    const out = [], add = (p, name) => { if (p && p > cur * 0.5 && p < cur * 1.6) out.push({ p: r2(p), name }); };
    const C = D.bars.map((b) => b[4]);
    add(D.base.lo, "שפל הדשדוש"); add(D.hl, "רצפה אחרונה"); add(D.base.hi, "תקרת הדשדוש"); add(D.mm, "יעד לפי הגרף");
    add(smaArr(C, 20).at(-1), "ממוצע 20 יום"); add(smaArr(C, 50).at(-1), "ממוצע 50 יום"); add(smaArr(C, 200).at(-1), "ממוצע 200 יום");
    D.fib_down.lv.filter((l) => [0.382, 0.5, 0.618].includes(l.r)).forEach((l) => add(l.p, "Fib " + l.r));
    out.sort((a, b) => a.p - b.p); const ded = [];
    for (const l of out) { const q = ded[ded.length - 1]; if (q && Math.abs(l.p / q.p - 1) < 0.007) continue; if (Math.abs(l.p / cur - 1) < 0.004) continue; ded.push(l); }
    return ded;
  }

  function stats(D, btcB, qqqB, LV) {
    const B = D.bars, n = B.length, dates = B.map((b) => b[0]), H = B.map((b) => b[2]), L = B.map((b) => b[3]), C = B.map((b) => b[4]), O = B.map((b) => b[1]), V = B.map((b) => b[5] || 0);
    const R = []; for (let i = 1; i < n; i++) R.push(Math.log(C[i] / C[i - 1]));
    const last = C[n - 1], RSI = rsiSeries(C), rand = rng(7);
    // Monte Carlo
    const pool0 = R.slice(-250), mu0 = mean(pool0), pool = pool0.map((r) => r - mu0), volD = Math.sqrt(pvar(pool)), volY = volD * Math.sqrt(252);
    const LEV = LV.levels.map((l) => l.p), NP = 20000, HZ = 60, BLK = 5;
    const touch = LEV.map(() => [0, 0]), first = { up: 0, down: 0, none: 0 }, first2 = { up: 0, down: 0, none: 0 }, pct = { 5: [], 20: [], 60: [] }, ends = Array.from({ length: HZ + 1 }, () => []);
    const path = new Float64Array(HZ + 1);
    for (let k = 0; k < NP; k++) {
      let p = last, t = 0; path[0] = p;
      while (t < HZ) { const s = Math.floor(rand() * (pool.length - BLK)); for (let j = 0; j < BLK && t < HZ; j++) { p *= Math.exp(pool[s + j]); path[++t] = p; } }
      const hit = new Uint8Array(LEV.length); let f = null, f2 = null;
      for (let t2 = 1; t2 <= HZ; t2++) {
        const x = path[t2];
        for (let q = 0; q < LEV.length; q++) { const lv = LEV[q]; if (!hit[q] && ((lv > last && x >= lv) || (lv < last && x <= lv))) { hit[q] = 1; if (t2 <= 20) touch[q][0]++; touch[q][1]++; } }
        if (!f) { if (x >= LV.up) f = "up"; else if (x <= LV.dn) f = "down"; }
        if (!f2) { if (x >= LV.tgt) f2 = "up"; else if (x <= LV.low) f2 = "down"; }
      }
      first[f || "none"]++; first2[f2 || "none"]++;
      for (const h of [5, 20, 60]) pct[h].push(path[h] / last - 1);
      if (k < 4000) for (let t2 = 0; t2 <= HZ; t2++) ends[t2].push(path[t2]);
    }
    const pc = (v) => Math.round((v / NP) * 1000) / 10;
    const mc = {
      n: NP, horizon: HZ, drift_removed: Math.round(mu0 * 252 * 1000) / 10, vol_y: Math.round(volY * 1000) / 10, vol_d: r2(volD * 100),
      touch: LEV.map((p, q) => ({ p, t20: pc(touch[q][0]), t60: pc(touch[q][1]) })),
      first: { up: pc(first.up), down: pc(first.down), none: pc(first.none) }, first2: { up: pc(first2.up), down: pc(first2.down), none: pc(first2.none) },
      pup: Object.fromEntries([5, 20, 60].map((h) => [h, Math.round((pct[h].filter((x) => x > 0).length / NP) * 1000) / 10])),
      med: Object.fromEntries([5, 20, 60].map((h) => [h, Math.round(median(pct[h]) * 1000) / 10])),
      cone: ends.map((a) => [0.05, 0.25, 0.5, 0.75, 0.95].map((x) => r2(quant(a, x)))), pool: pool.map((x) => Math.round(x * 1e5) / 1e5),
    };
    // conditional base rate: same simple "state" as today
    const s20 = smaArr(C, 20), s50 = smaArr(C, 50);
    const hi252 = (i) => { let m = -Infinity; for (let j = Math.max(0, i - 251); j <= i; j++) m = Math.max(m, H[j]); return m; };
    const ddB = (d) => (d > -0.1 ? 0 : d > -0.3 ? 1 : 2), rsB = (r) => (r < 30 ? 0 : r < 42 ? 1 : r < 58 ? 2 : r < 70 ? 3 : 4);
    const sig = (i) => [C[i] > s20[i], C[i] > s50[i], ddB(C[i] / hi252(i) - 1), rsB(RSI[i])].join();
    const now = n - 1, sigNow = sig(now), ddNow = C[now] / hi252(now) - 1;
    const fwd = (i, h) => (i + h < n ? C[i + h] / C[i] - 1 : null);
    const cand = []; for (let i = 200; i < n - 1; i++) if (RSI[i] != null && s50[i] != null && sig(i) === sigNow) cand.push(i);
    const dc = []; for (const i of cand) if (!dc.length || i - dc[dc.length - 1] >= 5) dc.push(i);
    const statsFor = (idx, h) => { const a = idx.map((i) => fwd(i, h)).filter((x) => x != null); if (!a.length) return { n: 0, pup: 50, med: 0, avg: 0, p10: 0, p90: 0 };
      return { n: a.length, pup: Math.round((a.filter((x) => x > 0).length / a.length) * 1000) / 10, med: Math.round(median(a) * 1000) / 10, avg: Math.round(mean(a) * 1000) / 10, p10: Math.round(quant(a, 0.1) * 1000) / 10, p90: Math.round(quant(a, 0.9) * 1000) / 10 }; };
    const ddTxt = ["פחות מ-10% מתחת לשיא השנתי", "10%–30% מתחת לשיא השנתי", "יותר מ-30% מתחת לשיא השנתי"][ddB(ddNow)];
    const rsTxt = ["RSI מתחת ל-30", "RSI בין 30 ל-42", "RSI בין 42 ל-58", "RSI בין 58 ל-70", "RSI מעל 70"][rsB(RSI[now])];
    const rule = `מחיר ${C[now] > s20[now] ? "מעל " : "מתחת ל"}ממוצע 20 יום, ${C[now] > s50[now] ? "מעל " : "מתחת ל"}ממוצע 50 יום, ${ddTxt}, ${rsTxt}`;
    const all = []; for (let i = 200; i < n; i++) all.push(i);
    const base_rate = { rule, n: dc.length, h5: statsFor(dc, 5), h20: statsFor(dc, 20), h60: statsFor(dc, 60) };
    const base_all = { h5: statsFor(all, 5), h20: statsFor(all, 20), h60: statsFor(all, 60) };
    // analogs
    const W = 40, z = (a) => { const m = mean(a), s = Math.sqrt(pvar(a)) || 1; return a.map((x) => (x - m) / s); }, cz = z(C.slice(-W)), cands = [];
    for (let i = W; i < n - 61; i++) { const seg = z(C.slice(i - W, i)); let d = 0; for (let k = 0; k < W; k++) d += (cz[k] - seg[k]) ** 2; cands.push([d, i]); }
    cands.sort((a, b) => a[0] - b[0]); const an = [];
    for (const [d, i] of cands) { if (an.some(([, j]) => Math.abs(i - j) < 25)) continue; an.push([d, i]); if (an.length === 8) break; }
    const items = an.map(([d, i]) => { const b0 = C[i - 1], rel = (j) => r2((C[j] / b0) * 100 - 100);
      return { t: dates[i - 1], score: Math.round(Math.max(0, 1 - d / (2 * W)) * 100), past: Array.from({ length: W }, (_, k) => rel(i - W + k)), fut: Array.from({ length: 61 }, (_, k) => rel(i + k)), r20: Math.round((C[i + 19] / b0 - 1) * 1000) / 10, r60: Math.round((C[i + 59] / b0 - 1) * 1000) / 10 }; });
    const analogs = items.length ? { w: W, items, up20: Math.round((items.filter((a) => a.r20 > 0).length / items.length) * 100), up60: Math.round((items.filter((a) => a.r60 > 0).length / items.length) * 100),
      med: Array.from({ length: 61 }, (_, k) => r2(median(items.map((a) => a.fut[k])))), cur: Array.from({ length: W }, (_, k) => r2((C[n - W + k] / last) * 100 - 100)) } : null;
    // BTC / QQQ
    const A = mapClose(B), Bt = mapClose(btcB || []), Qq = mapClose(qqqB || []), roll = [];
    const common = dates.filter((d) => Bt.has(d));
    for (let k = 120; k < common.length; k += 5) {
      const seg = common.slice(k - 60, k + 1), a = [], b = [];
      for (let j = 1; j < seg.length; j++) { a.push(Math.log(A.get(seg[j]) / A.get(seg[j - 1]))); b.push(Math.log(Bt.get(seg[j]) / Bt.get(seg[j - 1]))); }
      const ma = mean(a), mb = mean(b); let cov = 0; for (let j = 0; j < a.length; j++) cov += (a[j] - ma) * (b[j] - mb); cov /= a.length;
      roll.push([seg[seg.length - 1], r2(cov / Math.sqrt(pvar(a) * pvar(b) || 1))]);
    }
    const rel = { btc60: corrBeta(A, Bt, dates, 60), btc250: corrBeta(A, Bt, dates, 250), qqq60: corrBeta(A, Qq, dates, 60), qqq250: corrBeta(A, Qq, dates, 250), roll, btc_last: btcB && btcB.length ? Math.round(btcB[btcB.length - 1][4]) : 0 };
    // seasonality
    const months = new Map(); for (let i = 1; i < n; i++) { const m = dates[i].slice(0, 7); if (!months.has(m)) months.set(m, [C[i - 1], C[i]]); else months.get(m)[1] = C[i]; }
    const by = new Map(), curM = dates[n - 1].slice(0, 7); for (const [m, [a, b]] of months) { if (m === curM) continue; const k = +m.slice(5); if (!by.has(k)) by.set(k, []); by.get(k).push(b / a - 1); }
    const season = [...by.keys()].sort((a, b) => a - b).map((k) => { const v = by.get(k); return { m: k, n: v.length, avg: Math.round(mean(v) * 1000) / 10, pup: Math.round((v.filter((x) => x > 0).length / v.length) * 100) }; });
    // candle patterns, last 30 bars
    const pats = [];
    for (let i = Math.max(21, n - 30); i < n; i++) {
      const o = O[i], h = H[i], l = L[i], c = C[i], body = Math.abs(c - o), rg = h - l || 1e-9, po = O[i - 1], pcl = C[i - 1], lw = Math.min(o, c) - l, uw = h - Math.max(o, c);
      if (c > o && pcl < po && c >= po && o <= pcl) pats.push([dates[i], "Bullish engulfing", 1]);
      if (c < o && pcl > po && o >= pcl && c <= po) pats.push([dates[i], "Bearish engulfing", -1]);
      if (lw > 2 * body && uw < body && body / rg > 0.1) pats.push([dates[i], "Hammer", 1]);
      if (uw > 2 * body && lw < body && body / rg > 0.1) pats.push([dates[i], "Shooting star", -1]);
      if (body / rg < 0.1) pats.push([dates[i], "Doji", 0]);
      if (c > o && body / rg > 0.75 && V[i] > 1.2 * mean(V.slice(i - 20, i))) pats.push([dates[i], "Marubozu בווליום", 1]);
      if (o > H[i - 1] * 1.01) pats.push([dates[i], "Gap up", 1]);
    }
    return { mc, base_rate, base_all, analogs, rel, season, pats };
  }

  function run(input) {
    const B = input.bars.filter((b) => b.slice(1, 5).every((x) => x != null && isFinite(x)));
    if (B.length < 300) throw new Error(`יש רק ${B.length} ימי מסחר. צריך לפחות 300 כדי לנתח.`);
    const D = analyze(B), cur = B[B.length - 1][4];
    D.sym = input.sym; D.name = input.name || input.sym;
    const LV = { sym: input.sym, name: D.name, cur, prev: B[B.length - 2][4], date: B[B.length - 1][0], up: D.base.hi, dn: D.hl, low: D.base.lo, tgt: D.mm, top: D.fib_down.a.p, atr: D.atr };
    LV.levels = levels(D, cur);
    const S = stats(D, input.btc, input.qqq, LV);
    return { D, S, LV };
  }

  // Yahoo chart JSON -> bars
  function fromYahoo(j) {
    const r = j && j.chart && j.chart.result && j.chart.result[0];
    if (!r || !r.timestamp) { const e = j && j.chart && j.chart.error; throw new Error(e ? e.description || e.code : "לא נמצאו נתונים"); }
    const q = r.indicators.quote[0], off = r.meta.gmtoffset || 0, bars = [];
    r.timestamp.forEach((t, i) => { const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i]; if ([o, h, l, c].some((x) => x == null)) return;
      bars.push([new Date((t + off) * 1000).toISOString().slice(0, 10), r2(o), r2(h), r2(l), r2(c), q.volume[i] || 0]); });
    const ded = []; for (const b of bars) { if (ded.length && ded[ded.length - 1][0] === b[0]) ded[ded.length - 1] = b; else ded.push(b); }
    return { sym: r.meta.symbol, name: r.meta.longName || r.meta.shortName || r.meta.symbol, bars: ded, price: r.meta.regularMarketPrice, time: r.meta.regularMarketTime };
  }

  const api = { run, fromYahoo, smaArr, rsiSeries };
  if (typeof module !== "undefined") module.exports = api; else window.Engine = api;
})();
