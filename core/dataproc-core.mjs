/**
 * WK-DataProc Core Engine (v5.3) — Zero-dependency ES Module
 * Shared headless engine for MCP Server & CLI automation, 100% compatible with
 * WK-DataProc Web/PWA (.wkdp projects, format preservation, native styled .xlsx).
 */

import fs from 'node:fs';
import path from 'node:path';
import { renderPlotSvg, rasterizeSvgsToPng } from './plot-renderer.mjs';

export const PALETTE = [
  '#2563eb', '#dc2626', '#059669', '#9333ea',
  '#d97706', '#0891b2', '#be185d', '#4f46e5',
  '#15803d', '#b45309', '#0f766e', '#7c2d12'
];

/* =========================================================================
   1. FORMAT PRESERVATION & SMART DECODER
   ========================================================================= */
export function decodeSmartText(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch {
    try { return new TextDecoder('gbk').decode(buf); }
    catch { return new TextDecoder('utf-8').decode(buf); }
  }
}

export function detectNumberFormat(str) {
  if (typeof str !== 'string') return null;
  const s = str.trim();
  if (!s || Number.isNaN(Number(s))) return null;
  const sci = s.match(/^[+-]?\d+(?:\.(\d+))?([eE])([+-]?)(\d+)$/);
  if (sci) return { type: 'sci', decimals: sci[1] ? sci[1].length : 0, expChar: sci[2], expSign: sci[3] || '+', expPad: sci[4].length };
  const fix = s.match(/^[+-]?\d+\.(\d+)$/);
  if (fix) return { type: 'fixed', decimals: fix[1].length };
  if (/^[+-]?\d+$/.test(s)) return { type: 'int', decimals: 0 };
  return { type: 'general' };
}

export function formatLikeOriginal(val, origStr, colFormat) {
  if (val === null || val === undefined || Number.isNaN(val)) return '';
  const cleanVal = Object.is(val, -0) || Math.abs(val) < 1e-18 ? 0 : val;
  const spec = detectNumberFormat(origStr) || colFormat || { type: 'general' };
  if (spec.type === 'sci') {
    const [mantissa, expPart] = cleanVal.toExponential(spec.decimals).split('e');
    const expNum = Number(expPart);
    const sign = expNum < 0 ? '-' : (spec.expSign === '+' ? '+' : '');
    return `${mantissa}${spec.expChar}${sign}${String(Math.abs(expNum)).padStart(spec.expPad, '0')}`;
  }
  if (spec.type === 'fixed') return cleanVal.toFixed(spec.decimals);
  if (spec.type === 'int') return Math.abs(cleanVal - Math.round(cleanVal)) < 1e-9 ? String(Math.round(cleanVal)) : Number(cleanVal.toPrecision(8)).toString();
  return Number(cleanVal.toPrecision(8)).toString();
}

export function formatScientificNice(val) {
  if (!Number.isFinite(val)) return '--';
  if (val === 0) return '0';
  const a = Math.abs(val);
  if (a < 1e-3 || a >= 1e5) {
    const [m, e] = val.toExponential(4).split('e');
    const en = Number(e);
    return `${m}E${en < 0 ? '-' : '+'}${String(Math.abs(en)).padStart(2, '0')}`;
  }
  return Number(val.toPrecision(5)).toString();
}

export function isValModified(orig, cur) {
  if (Number.isNaN(orig) || Number.isNaN(cur)) return false;
  return Math.abs(cur - orig) > Math.max(1, Math.abs(orig), Math.abs(cur)) * 1e-12;
}

export function isNumericToken(t) {
  return t !== undefined && t !== null && String(t).trim() !== '' && !Number.isNaN(Number(String(t).trim()));
}

function detectDelimiter(rawLines) {
  const sample = rawLines.slice(Math.max(0, Math.min(rawLines.length - 1, 3)), Math.min(rawLines.length, 25));
  const checkLines = sample.length > 0 ? sample : rawLines;
  for (const sep of ['\t', ',', ';']) if (checkLines.filter(l => l.includes(sep)).length >= Math.max(1, checkLines.length * 0.5)) return sep;
  return 'whitespace';
}

function splitLinePreserveEmpty(line, sep) {
  return sep === 'whitespace' ? line.trim().split(/\s+/) : line.split(sep).map(s => s.trim().replace(/^"|"$/g, ''));
}

function isMostlyMonotonic(arr) {
  let inc = 0, dec = 0, prev = NaN;
  for (let i = 0; i < arr.length; i++) {
    if (Number.isNaN(arr[i])) continue;
    if (!Number.isNaN(prev)) { if (arr[i] > prev) inc++; else if (arr[i] < prev) dec++; }
    prev = arr[i];
  }
  return (inc + dec) >= 4 && Math.max(inc, dec) / (inc + dec) >= 0.85;
}

function buildColumnMetadata(headerRows, colCount) {
  const colGroups = Array(colCount).fill(''), colNames = Array(colCount).fill('');
  if (headerRows.length === 0) { for (let c = 0; c < colCount; c++) colNames[c] = colCount === 1 ? 'Y' : `Col_${c + 1}`; return { colNames, colGroups }; }
  const expandedRows = headerRows.map(row => {
    const padded = Array.from({ length: colCount }, (_, c) => (row[c] || '').trim());
    const nonEmpty = padded.filter(Boolean).length;
    if (nonEmpty >= 2 && nonEmpty <= Math.ceil(colCount / 2)) { let last = ''; return padded.map(v => { if (v) last = v; return last; }); }
    return padded;
  });
  const lastRow = headerRows[headerRows.length - 1];
  for (let c = 0; c < colCount; c++) {
    colNames[c] = (lastRow[c] || '').trim() || `Col_${c + 1}`;
    for (let r = headerRows.length - 2; r >= 0; r--) {
      const val = expandedRows[r][c];
      if (val && val !== colNames[c]) { colGroups[c] = val; break; }
    }
  }
  return { colNames, colGroups };
}

function autoDetectLayoutMode(colCount, numericCols) {
  if (colCount <= 2) return 'xyyy';
  if (colCount % 2 === 0 && colCount >= 4) {
    let monoEven = 0, pairCount = colCount / 2;
    for (let p = 0; p < pairCount; p++) if (isMostlyMonotonic(numericCols[p * 2])) monoEven++;
    if (monoEven >= Math.ceil(pairCount * 0.7)) return 'xyxy';
  }
  return 'xyyy';
}

export function extractConditionNameFromSeries(name) {
  let s = String(name || '').trim();
  s = s.replace(/\[(?:平行|模拟)[_\-\s]*\d+\]$/i, '').trim();
  s = s.replace(/(?:[_\-\s#]+(?:平行|rep|run|trial|test)?\s*\d+|\(\d+\)|（\d+）)$/i, '').trim();
  return s || String(name || '').trim();
}

export function findIndexRangeByX(xArr, xA, xB) {
  const xMin = Math.min(xA, xB), xMax = Math.max(xA, xB);
  let idxStart = -1, idxEnd = -1;
  for (let i = 0; i < xArr.length; i++) {
    if (!Number.isNaN(xArr[i]) && xArr[i] >= xMin && xArr[i] <= xMax) {
      if (idxStart === -1) idxStart = i;
      idxEnd = i;
    }
  }
  return { idxStart, idxEnd };
}

/* =========================================================================
   2. MATH & SIGNAL PROCESSING ALGORITHMS (100% synced with WK-DataProc v5.2)
   ========================================================================= */
function estimateSlope(xArr, yArr, i0, i1) {
  if (i1 <= i0) return 0;
  let sx = 0, sy = 0, sxx = 0, sxy = 0, cnt = 0;
  for (let i = i0; i <= i1; i++) {
    if (Number.isNaN(xArr[i]) || Number.isNaN(yArr[i])) continue;
    sx += xArr[i]; sy += yArr[i]; sxx += xArr[i] * xArr[i]; sxy += xArr[i] * yArr[i]; cnt++;
  }
  const d = cnt * sxx - sx * sx;
  return (cnt < 2 || Math.abs(d) < 1e-18) ? 0 : (cnt * sxy - sx * sy) / d;
}

function solveLinearSystem(A, b) {
  const m = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-18) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = col + 1; r < m; r++) {
      const fac = M[r][col] / M[col][col];
      for (let c = col; c <= m; c++) M[r][c] -= fac * M[col][c];
    }
  }
  const x = new Array(m).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    let s = M[i][m];
    for (let j = i + 1; j < m; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

function fitQuadratic(uArr, yArr) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (let i = 0; i < uArr.length; i++) {
    const u = uArr[i], y = yArr[i];
    if (Number.isNaN(u) || Number.isNaN(y)) continue;
    const u2 = u * u;
    s0++; s1 += u; s2 += u2; s3 += u2 * u; s4 += u2 * u2; t0 += y; t1 += u * y; t2 += u2 * y;
  }
  return s0 < 3 ? null : solveLinearSystem([[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], [t0, t1, t2]);
}

export function computeSampleStats(vals) {
  const valid = vals.filter(v => Number.isFinite(v));
  const n = valid.length;
  if (n === 0) return null;
  const mean = valid.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { n, mean, sigma: 0, rsd: 0 };
  const variance = valid.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
  const sigma = Math.sqrt(variance);
  const rsd = Math.abs(mean) > 1e-24 ? (sigma / Math.abs(mean)) * 100 : 0;
  return { n, mean, sigma, rsd };
}

export function computeLinearRegression(points) {
  const valid = points.filter(p => Number.isFinite(p.c) && Number.isFinite(p.y));
  const n = valid.length;
  if (n < 2) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const p of valid) { sx += p.c; sy += p.y; sxx += p.c * p.c; sxy += p.c * p.y; }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-24) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const yMean = sy / n;
  let ssTot = 0, ssRes = 0;
  for (const p of valid) {
    const yHat = slope * p.c + intercept;
    ssTot += (p.y - yMean) ** 2;
    ssRes += (p.y - yHat) ** 2;
  }
  const r2 = ssTot > 1e-30 ? Math.max(0, 1 - ssRes / ssTot) : 1;
  return { n, slope, intercept, r2 };
}

export function computePeakErase(xArr, yArr, idxStart, idxEnd, method = 'hermite', anchorSpan = 6, keepNoise = false) {
  const n = yArr.length, len = idxEnd - idxStart + 1, out = new Float64Array(len);
  const leftIdx = Math.max(0, idxStart - 1), rightIdx = Math.min(n - 1, idxEnd + 1);
  const x0 = xArr[leftIdx], y0 = yArr[leftIdx], x1 = xArr[rightIdx], y1 = yArr[rightIdx], dx = (x1 - x0) || 1;
  if (method === 'linear' || len <= 1) {
    for (let k = 0; k < len; k++) out[k] = y0 + (y1 - y0) * ((xArr[idxStart + k] - x0) / dx);
  } else if (method === 'hermite') {
    const m0 = estimateSlope(xArr, yArr, Math.max(0, leftIdx - anchorSpan + 1), leftIdx);
    const m1 = estimateSlope(xArr, yArr, rightIdx, Math.min(n - 1, rightIdx + anchorSpan - 1));
    for (let k = 0; k < len; k++) {
      const t = Math.max(0, Math.min(1, (xArr[idxStart + k] - x0) / dx)), t2 = t * t, t3 = t2 * t;
      out[k] = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * dx * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * dx * m1;
    }
  } else {
    const xs = [], ys = [];
    for (let i = Math.max(0, leftIdx - anchorSpan + 1); i <= leftIdx; i++) { xs.push(xArr[i]); ys.push(yArr[i]); }
    for (let i = rightIdx; i <= Math.min(n - 1, rightIdx + anchorSpan - 1); i++) { xs.push(xArr[i]); ys.push(yArr[i]); }
    const xCenter = 0.5 * (x0 + x1), xScale = Math.max(Math.abs(x1 - x0), 1e-12);
    const coeffs = fitQuadratic(xs.map(v => (v - xCenter) / xScale), ys);
    for (let k = 0; k < len; k++) {
      const u = (xArr[idxStart + k] - xCenter) / xScale;
      out[k] = coeffs ? (coeffs[0] + coeffs[1] * u + coeffs[2] * u * u) : (y0 + (y1 - y0) * ((xArr[idxStart + k] - x0) / dx));
    }
  }
  if (keepNoise && len > 2) {
    const res = [];
    for (let i = Math.max(1, leftIdx - anchorSpan); i < leftIdx; i++) res.push(yArr[i] - 0.5 * (yArr[i - 1] + yArr[i + 1]));
    for (let i = rightIdx + 1; i < Math.min(n - 1, rightIdx + anchorSpan); i++) res.push(yArr[i] - 0.5 * (yArr[i - 1] + yArr[i + 1]));
    if (res.length > 0) for (let k = 1; k < len - 1; k++) out[k] += res[(idxStart + k) % res.length] * 0.65;
  }
  return out;
}

export function densifySegmentPCHIP(xArr, yArr, idxStart, idxEnd, factor = 1) {
  const n = xArr.length;
  const f = Math.max(1, Math.min(8, Math.round(factor || 1)));
  const s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd));
  if (f <= 1 || s1 <= s0) return { curX: new Float64Array(xArr), curY: new Float64Array(yArr), added: 0, newStart: s0, newEnd: s1 };
  const ctxL = Math.max(0, s0 - 1), ctxR = Math.min(n - 1, s1 + 1), m = ctxR - ctxL + 1;
  const h = new Float64Array(m - 1), delta = new Float64Array(m - 1), d = new Float64Array(m);
  for (let k = 0; k < m - 1; k++) {
    const dx = xArr[ctxL + k + 1] - xArr[ctxL + k];
    h[k] = dx;
    delta[k] = Math.abs(dx) > 1e-15 ? (yArr[ctxL + k + 1] - yArr[ctxL + k]) / dx : 0;
  }
  if (m === 2) { d[0] = delta[0]; d[1] = delta[0]; }
  else {
    for (let k = 1; k < m - 1; k++) {
      if (delta[k - 1] * delta[k] <= 0 || Math.abs(h[k - 1]) < 1e-15 || Math.abs(h[k]) < 1e-15) d[k] = 0;
      else {
        const ah0 = Math.abs(h[k - 1]), ah1 = Math.abs(h[k]);
        const w1 = 2 * ah1 + ah0, w2 = ah1 + 2 * ah0;
        d[k] = (w1 + w2) / (w1 / delta[k - 1] + w2 / delta[k]);
      }
    }
    const endpointSlope = (h0, h1, del0, del1) => {
      const ah0 = Math.abs(h0), ah1 = Math.abs(h1);
      if (ah0 + ah1 < 1e-15) return del0;
      let slope = ((2 * ah0 + ah1) * del0 - ah0 * del1) / (ah0 + ah1);
      if (slope * del0 <= 0) slope = 0;
      else if (del0 * del1 <= 0 && Math.abs(slope) > Math.abs(3 * del0)) slope = 3 * del0;
      return slope;
    };
    d[0] = endpointSlope(h[0], h[1], delta[0], delta[1]);
    d[m - 1] = endpointSlope(h[m - 2], h[m - 3], delta[m - 2], delta[m - 3]);
  }
  const outX = [], outY = [];
  for (let i = 0; i < s0; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
  let added = 0;
  for (let i = s0; i < s1; i++) {
    outX.push(xArr[i]); outY.push(yArr[i]);
    const k = i - ctxL, hk = h[k];
    if (Math.abs(hk) > 1e-15 && !Number.isNaN(yArr[i]) && !Number.isNaN(yArr[i + 1])) {
      const y0 = yArr[i], y1 = yArr[i + 1], d0 = d[k], d1 = d[k + 1];
      for (let step = 1; step < f; step++) {
        const t = step / f, t2 = t * t, t3 = t2 * t;
        outX.push(xArr[i] + hk * t);
        outY.push((2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * hk * d0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * hk * d1);
        added++;
      }
    }
  }
  for (let i = s1; i < n; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
  return { curX: Float64Array.from(outX), curY: Float64Array.from(outY), added, newStart: s0, newEnd: s1 + added };
}

export function densifySegmentMakima(xArr, yArr, idxStart, idxEnd, factor = 4) {
  const n = xArr.length;
  const f = Math.max(2, Math.min(8, Math.round(factor || 4)));
  const s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd));
  if (s1 <= s0) return { curX: new Float64Array(xArr), curY: new Float64Array(yArr), added: 0, newStart: s0, newEnd: s1 };
  const ctxL = Math.max(0, s0 - 2), ctxR = Math.min(n - 1, s1 + 2), m = ctxR - ctxL + 1;
  if (m < 3) return densifySegmentPCHIP(xArr, yArr, s0, s1, f);
  const h = new Float64Array(m - 1), sl = new Array(m + 3).fill(0);
  for (let k = 0; k < m - 1; k++) {
    const dx = xArr[ctxL + k + 1] - xArr[ctxL + k];
    h[k] = dx; sl[k + 2] = Math.abs(dx) > 1e-15 ? (yArr[ctxL + k + 1] - yArr[ctxL + k]) / dx : 0;
  }
  sl[1] = 2 * sl[2] - sl[3]; sl[0] = 2 * sl[1] - sl[2];
  sl[m + 1] = 2 * sl[m] - sl[m - 1]; sl[m + 2] = 2 * sl[m + 1] - sl[m];
  const d = new Float64Array(m);
  for (let k = 0; k < m; k++) {
    const s_m2 = sl[k], s_m1 = sl[k + 1], s_0 = sl[k + 2], s_p1 = sl[k + 3];
    const w1 = Math.abs(s_p1 - s_0) + 0.5 * Math.abs(s_p1 + s_0);
    const w2 = Math.abs(s_m1 - s_m2) + 0.5 * Math.abs(s_m1 + s_m2);
    d[k] = (w1 + w2 > 1e-18) ? ((w1 * s_m1 + w2 * s_0) / (w1 + w2)) : (0.5 * (s_m1 + s_0));
  }
  const outX = [], outY = [];
  for (let i = 0; i < s0; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
  let added = 0;
  for (let i = s0; i < s1; i++) {
    outX.push(xArr[i]); outY.push(yArr[i]);
    const k = i - ctxL, hk = h[k];
    if (Math.abs(hk) > 1e-15 && !Number.isNaN(yArr[i]) && !Number.isNaN(yArr[i + 1])) {
      const y0 = yArr[i], y1 = yArr[i + 1], d0 = d[k], d1 = d[k + 1];
      for (let step = 1; step < f; step++) {
        const t = step / f, t2 = t * t, t3 = t2 * t;
        outX.push(xArr[i] + hk * t);
        outY.push((2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * hk * d0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * hk * d1);
        added++;
      }
    }
  }
  for (let i = s1; i < n; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
  return { curX: Float64Array.from(outX), curY: Float64Array.from(outY), added, newStart: s0, newEnd: s1 + added };
}

export function computeSeamlessBoxSmooth(xArr, yArr, idxStart, idxEnd, method = 'gaussian', windowSize = 9, iterations = 3, densifyFactor = 1) {
  const n = yArr.length, s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd)), len = s1 - s0 + 1;
  if (len <= 0) return null;
  if (method === 'akima') {
    const f = Math.max(2, Math.min(8, Number(densifyFactor) > 1 ? Number(densifyFactor) : 4));
    const dens = densifySegmentMakima(xArr, yArr, s0, s1, f);
    return { curX: dens.curX, curY: dens.curY, added: dens.added, origCount: len, maxDelta: 0 };
  }
  const half = Math.max(1, Math.floor(windowSize / 2));
  let work = new Float64Array(yArr);
  for (let iter = 0; iter < Math.max(1, iterations); iter++) {
    const next = new Float64Array(work);
    for (let i = s0; i <= s1; i++) {
      const i0 = Math.max(0, i - half), i1 = Math.min(n - 1, i + half);
      if (method === 'sg' && (i1 - i0 + 1) >= 5) {
        const us = [], ys = [], xCenter = xArr[i], scale = Math.max(Math.abs(xArr[i1] - xArr[i0]), 1e-12);
        for (let j = i0; j <= i1; j++) if (!Number.isNaN(xArr[j]) && !Number.isNaN(work[j])) { us.push((xArr[j] - xCenter) / scale); ys.push(work[j]); }
        const coeffs = fitQuadratic(us, ys); if (coeffs) next[i] = coeffs[0];
      } else if (method === 'gaussian') {
        const sigma = Math.max(0.8, half / 1.8); let sum = 0, wSum = 0;
        for (let j = i0; j <= i1; j++) { if (Number.isNaN(work[j])) continue; const w = Math.exp(-0.5 * ((j - i) / sigma) ** 2); sum += work[j] * w; wSum += w; }
        if (wSum > 0) next[i] = sum / wSum;
      } else {
        let sum = 0, cnt = 0; for (let j = i0; j <= i1; j++) if (!Number.isNaN(work[j])) { sum += work[j]; cnt++; }
        if (cnt > 0) next[i] = sum / cnt;
      }
    }
    work = next;
  }
  const outY = new Float64Array(yArr);
  const hasL = s0 > 0, hasR = s1 < n - 1;
  const anchorLIdx = hasL ? s0 - 1 : s0, anchorRIdx = hasR ? s1 + 1 : s1;
  const xL = xArr[anchorLIdx], yL = yArr[anchorLIdx], xR = xArr[anchorRIdx], yR = yArr[anchorRIdx], dxSpan = xR - xL;
  const mL = hasL ? estimateSlope(xArr, yArr, Math.max(0, anchorLIdx - 4), anchorLIdx) : 0;
  const mR = hasR ? estimateSlope(xArr, yArr, anchorRIdx, Math.min(n - 1, anchorRIdx + 4)) : 0;
  const taper = len >= 6 ? Math.min(6, Math.max(2, Math.floor(len * 0.25))) : Math.max(1, Math.floor(len * 0.4));
  for (let i = s0; i <= s1; i++) {
    const k = i - s0;
    let baseH = work[i];
    if (Math.abs(dxSpan) > 1e-15 && (hasL || hasR)) {
      const t = Math.max(0, Math.min(1, (xArr[i] - xL) / dxSpan)), t2 = t * t, t3 = t2 * t;
      baseH = (2 * t3 - 3 * t2 + 1) * yL + (t3 - 2 * t2 + t) * dxSpan * mL + (-2 * t3 + 3 * t2) * yR + (t3 - t2) * dxSpan * mR;
    }
    let wL = 1, wR = 1;
    if (hasL && k < taper) { const u = (k + 0.5) / (taper + 0.5); wL = u * u * (3 - 2 * u); }
    if (hasR && (len - 1 - k) < taper) { const u = ((len - 1 - k) + 0.5) / (taper + 0.5); wR = u * u * (3 - 2 * u); }
    const w = Math.min(wL, wR);
    outY[i] = baseH * (1 - w) + work[i] * w;
  }
  const dens = densifySegmentPCHIP(xArr, outY, s0, s1, densifyFactor);
  let maxDelta = 0;
  for (let i = s0; i <= s1; i++) maxDelta = Math.max(maxDelta, Math.abs(outY[i] - yArr[i]));
  return { curX: dens.curX, curY: dens.curY, added: dens.added, origCount: len, maxDelta };
}

export function computeLocalPeakShift(xArr, yArr, idxStart, idxEnd, shiftX, baseMethod = 'linear') {
  const n = yArr.length, outY = new Float64Array(yArr);
  if (idxEnd <= idxStart || Math.abs(shiftX) < 1e-15) return outY;
  const base = computePeakErase(xArr, yArr, idxStart, idxEnd, baseMethod, 6, false);
  const len = idxEnd - idxStart + 1, peakX = new Float64Array(len), peakDelta = new Float64Array(len);
  for (let k = 0; k < len; k++) { peakX[k] = xArr[idxStart + k]; peakDelta[k] = yArr[idxStart + k] - base[k]; outY[idxStart + k] = base[k]; }
  peakDelta[0] = 0; peakDelta[len - 1] = 0;
  const xMinPeak = Math.min(peakX[0], peakX[len - 1]), xMaxPeak = Math.max(peakX[0], peakX[len - 1]), asc = peakX[len - 1] >= peakX[0];
  for (let i = 0; i < n; i++) {
    const xSrc = xArr[i] - shiftX; if (xSrc < xMinPeak || xSrc > xMaxPeak) continue;
    let lo = 0, hi = len - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if ((asc && peakX[mid] <= xSrc) || (!asc && peakX[mid] >= xSrc)) lo = mid; else hi = mid; }
    const t = Math.max(0, Math.min(1, (xSrc - peakX[lo]) / ((peakX[hi] - peakX[lo]) || 1)));
    outY[i] += peakDelta[lo] + (peakDelta[hi] - peakDelta[lo]) * t;
  }
  return outY;
}

export function computeLocalRegionMove(xArr, yArr, idxStart, idxEnd, dx, dy, featherPts = 8, densifyFactor = 1) {
  const n = yArr.length, s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd));
  const f = Math.max(0, Math.min(40, Math.round(featherPts || 0)));
  const outX = new Float64Array(xArr), outY = new Float64Array(yArr);
  const leftBound = Math.max(0, s0 - f), rightBound = Math.min(n - 1, s1 + f);
  const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };
  for (let i = leftBound; i <= rightBound; i++) {
    let w = 1;
    if (i < s0) w = f > 0 ? smooth5((i - leftBound) / Math.max(1, s0 - leftBound)) : 0;
    else if (i > s1) w = f > 0 ? smooth5((rightBound - i) / Math.max(1, rightBound - s1)) : 0;
    outX[i] = xArr[i] + dx * w; outY[i] = yArr[i] + dy * w;
  }
  return densifySegmentPCHIP(outX, outY, leftBound, rightBound, densifyFactor);
}

export function computeBaselineLeveling(xArr, yArr, excludeZones, targetY, model = 'smooth', strengthPct = 85, protectMode = 'shift', featherPts = 10) {
  const n = yArr.length, outY = new Float64Array(yArr);
  if (n < 3 || Number.isNaN(targetY)) return outY;
  const alpha = Math.max(0, Math.min(1, (Number(strengthPct) || 0) / 100));
  if (alpha <= 0) return outY;
  const zones = Array.isArray(excludeZones) ? excludeZones : [];
  const isExcl = new Uint8Array(n);
  let baseCnt = 0, xMin = Infinity, xMax = -Infinity;
  for (let i = 0; i < n; i++) {
    const xv = xArr[i], yv = yArr[i];
    if (Number.isNaN(xv) || Number.isNaN(yv)) { isExcl[i] = 1; continue; }
    if (xv < xMin) xMin = xv; if (xv > xMax) xMax = xv;
    let hit = false; for (const z of zones) if (xv >= z.xMin && xv <= z.xMax) { hit = true; break; }
    if (hit) isExcl[i] = 1; else baseCnt++;
  }
  if (baseCnt < 2) return outY;
  const B = new Float64Array(n);
  if (model === 'linear' || model === 'poly2' || model === 'poly3') {
    const deg = model === 'linear' ? 1 : (model === 'poly2' ? 2 : 3), m = deg + 1;
    const xCenter = 0.5 * (xMin + xMax), halfSpan = Math.max(0.5 * (xMax - xMin), 1e-12);
    const A = Array.from({ length: m }, () => new Array(m).fill(0)), rhs = new Array(m).fill(0);
    for (let i = 0; i < n; i++) {
      if (isExcl[i]) continue;
      const u = (xArr[i] - xCenter) / halfSpan, y = yArr[i], p = [1];
      for (let k = 1; k <= 2 * deg; k++) p.push(p[k - 1] * u);
      for (let r = 0; r < m; r++) { rhs[r] += p[r] * y; for (let c = 0; c < m; c++) A[r][c] += p[r + c]; }
    }
    const coeffs = solveLinearSystem(A, rhs);
    if (!coeffs) {
      let sum = 0; for (let i = 0; i < n; i++) if (!isExcl[i]) sum += yArr[i];
      const avg = sum / baseCnt; for (let i = 0; i < n; i++) B[i] = avg;
    } else {
      for (let i = 0; i < n; i++) {
        const u = (xArr[i] - xCenter) / halfSpan; let val = 0, uk = 1;
        for (let k = 0; k < m; k++) { val += coeffs[k] * uk; uk *= u; }
        B[i] = val;
      }
    }
  } else {
    const half = Math.max(6, Math.min(45, Math.floor(n * 0.08))), sigma = Math.max(3, half / 2.0), hasVal = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (isExcl[i]) continue;
      const i0 = Math.max(0, i - half), i1 = Math.min(n - 1, i + half); let sum = 0, wSum = 0;
      for (let j = i0; j <= i1; j++) { if (isExcl[j]) continue; const w = Math.exp(-0.5 * ((j - i) / sigma) ** 2); sum += yArr[j] * w; wSum += w; }
      if (wSum > 0) { B[i] = sum / wSum; hasVal[i] = 1; }
    }
    let i = 0;
    while (i < n) {
      if (hasVal[i]) { i++; continue; }
      let j = i; while (j < n && !hasVal[j]) j++;
      const hasL = i > 0 && hasVal[i - 1], hasR = j < n && hasVal[j];
      for (let k = i; k < j; k++) {
        if (hasL && hasR) { const t = Math.max(0, Math.min(1, (xArr[k] - xArr[i - 1]) / ((xArr[j] - xArr[i - 1]) || 1))); B[k] = B[i - 1] + (B[j] - B[i - 1]) * t; }
        else if (hasL) B[k] = B[i - 1]; else if (hasR) B[k] = B[j]; else B[k] = targetY;
      }
      i = j;
    }
  }
  const delta = new Float64Array(n);
  for (let i = 0; i < n; i++) delta[i] = alpha * (targetY - B[i]);
  if (protectMode === 'lock') {
    const f = Math.max(1, Math.min(40, Math.round(featherPts || 10))), dist = new Int32Array(n).fill(f + 1);
    for (let i = 0; i < n; i++) if (isExcl[i]) dist[i] = 0;
    for (let i = 1; i < n; i++) dist[i] = Math.min(dist[i], dist[i - 1] + 1);
    for (let i = n - 2; i >= 0; i--) dist[i] = Math.min(dist[i], dist[i + 1] + 1);
    const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };
    for (let i = 0; i < n; i++) outY[i] = isExcl[i] ? yArr[i] : (yArr[i] + (dist[i] >= f ? 1 : smooth5(dist[i] / f)) * delta[i]);
  } else {
    let i = 0;
    while (i < n) {
      if (!isExcl[i]) { outY[i] = yArr[i] + delta[i]; i++; continue; }
      let j = i; while (j < n && isExcl[j]) j++;
      const hasL = i > 0 && !isExcl[i - 1], hasR = j < n && !isExcl[j];
      const dL = hasL ? delta[i - 1] : (hasR ? delta[j] : 0), dR = hasR ? delta[j] : dL;
      const xL = hasL ? xArr[i - 1] : xArr[i], xR = hasR ? xArr[j] : xArr[j - 1], span = (xR - xL) || 1;
      for (let k = i; k < j; k++) outY[k] = yArr[k] + (dL + (dR - dL) * Math.max(0, Math.min(1, (xArr[k] - xL) / span)));
      i = j;
    }
  }
  return outY;
}

export function generateSyntheticCurveData(xArr, yArr, zones = [], peakRsdPct = 2.0, shiftXMax = 0, baseNoisePct = 0.8, opts = {}) {
  const n = yArr.length, outX = new Float64Array(xArr); let outY = new Float64Array(yArr);
  if (n < 3) return { curX: outX, curY: outY };
  const randn = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth3 = t => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < n; i++) if (!Number.isNaN(yArr[i])) { if (yArr[i] < yMin) yMin = yArr[i]; if (yArr[i] > yMax) yMax = yArr[i]; }
  const ySpan = Math.max(yMax - yMin, 1e-12);
  const shapeAmt = Math.max(0, Math.min(15, Number(opts?.peakShapePct ?? 3.0))) / 100;
  const zList = Array.isArray(zones) ? zones : [];

  for (const z of zList) {
    const { idxStart, idxEnd } = findIndexRangeByX(outX, z.xMin, z.xMax);
    if (idxStart < 0 || idxEnd <= idxStart + 1) continue;
    const len = idxEnd - idxStart + 1, y0 = outY[idxStart], y1 = outY[idxEnd], x0 = outX[idxStart], dxSpan = (outX[idxEnd] - x0) || 1;
    const tGrid = new Float64Array(len), rel = new Float64Array(len);
    let kPeak = Math.floor(len / 2), peakAbs = -1;
    for (let k = 0; k < len; k++) {
      const i = idxStart + k, t = clamp((outX[i] - x0) / dxSpan, 0, 1);
      tGrid[k] = t;
      const r = Number.isNaN(outY[i]) ? 0 : (outY[i] - (y0 + (y1 - y0) * t));
      rel[k] = r;
      if (Math.abs(r) > peakAbs) { peakAbs = Math.abs(r); kPeak = k; }
    }
    const tPeak = clamp(tGrid[kPeak], 0.12, 0.88);
    let warpedRel = rel;
    if (shapeAmt > 0 && len >= 5 && peakAbs > 1e-15) {
      const wStretch = clamp(randn(), -1.8, 1.8) * shapeAmt * 1.45;
      const skew = clamp(randn(), -1.8, 1.8) * shapeAmt * 1.15;
      const cLeft = clamp(randn(), -1.6, 1.6) * shapeAmt * 0.95;
      const cRight = clamp(randn(), -1.6, 1.6) * shapeAmt * 0.95;
      const cHarm = clamp(randn(), -1.6, 1.6) * shapeAmt * 0.45;
      const phPeak = Math.random() * Math.PI * 2;
      const tSrc = new Float64Array(len);
      for (let k = 0; k < len; k++) {
        const t = tGrid[k], win = Math.sin(Math.PI * t), win2 = win * win;
        const sideWave = t < tPeak ? -Math.sin(Math.PI * (t / tPeak)) : Math.sin(Math.PI * ((t - tPeak) / (1 - tPeak)));
        tSrc[k] = clamp(t - wStretch * (t - tPeak) * win2 + skew * sideWave * 0.22 * win, 0, 1);
      }
      tSrc[0] = 0; tSrc[len - 1] = 1;
      for (let k = 1; k < len - 1; k++) if (tSrc[k] < tSrc[k - 1]) tSrc[k] = tSrc[k - 1];
      warpedRel = new Float64Array(len);
      let j = 0;
      for (let k = 0; k < len; k++) {
        const ts = tSrc[k];
        while (j < len - 2 && tGrid[j + 1] < ts) j++;
        const denom = tGrid[j + 1] - tGrid[j];
        const frac = denom > 1e-12 ? clamp((ts - tGrid[j]) / denom, 0, 1) : 0;
        const v = rel[j] + (rel[j + 1] - rel[j]) * frac;
        const t = tGrid[k];
        const flankRaw = t < tPeak ? Math.sin(Math.PI * (t / tPeak)) : Math.sin(Math.PI * ((t - tPeak) / (1 - tPeak)));
        const flankEnv = Math.pow(Math.max(0, flankRaw), 1.5);
        warpedRel[k] = v * (1 + ((t < tPeak ? cLeft : cRight) + cHarm * Math.sin(Math.PI * 2 * t + phPeak)) * flankEnv);
      }
      warpedRel[0] = rel[0]; warpedRel[len - 1] = rel[len - 1];
    }
    const ampFactor = clamp(randn(), -2.2, 2.2) * (Math.max(0, peakRsdPct) / 100);
    const edge = Math.min(4, Math.max(1, Math.floor(len * 0.15)));
    for (let k = 0; k < len; k++) {
      const i = idxStart + k;
      if (Number.isNaN(outY[i])) continue;
      const base = y0 + (y1 - y0) * tGrid[k];
      const env = Math.min(k < edge ? smooth3(k / edge) : 1, (len - 1 - k) < edge ? smooth3((len - 1 - k) / edge) : 1);
      outY[i] = base + warpedRel[k] * (1 + ampFactor * env);
    }
    if (shiftXMax > 0) {
      const shiftX = (Math.random() * 2 - 1) * shiftXMax;
      if (Math.abs(shiftX) > 1e-15) outY = computeLocalPeakShift(outX, outY, idxStart, idxEnd, shiftX, 'linear');
    }
  }

  const sepPct = Math.max(0, Math.min(5, Number(baseNoisePct) || 0));
  if (sepPct > 0) {
    const refSpan = (Number.isFinite(opts?.refSpan) && opts.refSpan > 1e-12) ? opts.refSpan : ySpan;
    const maxBand = refSpan * (sepPct / 100);
    const slotCount = Number(opts?.slotCount) || 0, slotIndex = Number(opts?.slotIndex);
    const dcOff = (slotCount > 1 && Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex < slotCount)
      ? (-0.65 + ((slotIndex + 0.5) / slotCount) * 1.3 + (Math.random() * 2 - 1) * (0.55 / slotCount))
      : clamp(randn(), -1.5, 1.5) * 0.45;
    const slope = clamp(randn(), -1.8, 1.8) * 0.42;
    const bend1 = clamp(randn(), -1.6, 1.6) * 0.32, bend2 = clamp(randn(), -1.6, 1.6) * 0.18;
    const f1 = 1.1 + Math.random() * 0.45, f2 = 2.1 + Math.random() * 0.65;
    const ph1 = Math.random() * Math.PI * 2, ph2 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      if (Number.isNaN(outY[i])) continue;
      const u = i / Math.max(1, n - 1);
      const rawOff = dcOff + slope * (u - 0.5) + bend1 * Math.sin(Math.PI * f1 * u + ph1) + bend2 * Math.cos(Math.PI * f2 * u + ph2);
      outY[i] += maxBand * Math.tanh(rawOff);
    }
  }
  return { curX: outX, curY: outY };
}

/* =========================================================================
   3. ZERO-DEP STYLED OOXML .XLSX GENERATOR (Store-ZIP + Peak/Sigma Highlight)
   ========================================================================= */
const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[i] = c >>> 0; }
  return t;
})();
function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function buildMinimalZip(entries) {
  const te = new TextEncoder(), locals = [], centrals = []; let offset = 0;
  for (const e of entries) {
    const nameB = te.encode(e.name), dataB = typeof e.content === 'string' ? te.encode(e.content) : e.content, crc = crc32(dataB);
    const lh = new Uint8Array(30 + nameB.length), lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint32(14, crc, true); lv.setUint32(18, dataB.length, true); lv.setUint32(22, dataB.length, true); lv.setUint16(26, nameB.length, true); lh.set(nameB, 30);
    locals.push(lh, dataB);
    const ch = new Uint8Array(46 + nameB.length), cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint32(16, crc, true); cv.setUint32(20, dataB.length, true); cv.setUint32(24, dataB.length, true); cv.setUint16(28, nameB.length, true); cv.setUint32(42, offset, true); ch.set(nameB, 46);
    centrals.push(ch); offset += lh.length + dataB.length;
  }
  const cdSize = centrals.reduce((s, b) => s + b.length, 0), eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  const all = [...locals, ...centrals, eocd], total = all.reduce((s, b) => s + b.length, 0), out = new Uint8Array(total);
  let p = 0; for (const b of all) { out.set(b, p); p += b.length; }
  return Buffer.from(out);
}
function xmlEsc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function colToExcelLetter(col) { let s = '', n = col + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function buildSheetXml(headerMatrix, strMatrix, numMatrix, styleMap = null) {
  const rows = []; let rNum = 1;
  for (const hr of headerMatrix) {
    const cells = hr.map((val, c) => val === '' ? '' : `<c r="${colToExcelLetter(c)}${rNum}" t="inlineStr"><is><t>${xmlEsc(val)}</t></is></c>`).filter(Boolean).join('');
    rows.push(`<row r="${rNum++}">${cells}</row>`);
  }
  for (let r = 0; r < strMatrix.length; r++) {
    const sRow = strMatrix[r], nRow = numMatrix ? numMatrix[r] : null, cells = [];
    for (let c = 0; c < sRow.length; c++) {
      const ref = `${colToExcelLetter(c)}${rNum}`, num = nRow ? nRow[c] : NaN, str = sRow[c];
      const stId = styleMap ? (styleMap.get(`${r},${c}`) || 0) : 0;
      const stAttr = stId ? ` s="${stId}"` : '';
      if (num !== undefined && !Number.isNaN(num) && str !== '') cells.push(`<c r="${ref}"${stAttr}><v>${num}</v></c>`);
      else if (str !== '' && str !== undefined) cells.push(`<c r="${ref}" t="inlineStr"${stAttr}><is><t>${xmlEsc(str)}</t></is></c>`);
      else if (stId) cells.push(`<c r="${ref}"${stAttr}/>`);
    }
    rows.push(`<row r="${rNum++}">${cells.join('')}</row>`);
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.join('')}</sheetData></worksheet>`;
}
export function buildMultiSheetXlsxBuffer(sheets) {
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF9A3412"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF5B21B6"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF08A"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FE"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;
  const entries = [
    { name: '_rels/.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/styles.xml', content: stylesXml }
  ];
  const ctOverrides = [`<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`, `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`];
  const wbSheets = [], wbRels = [];
  sheets.forEach((sh, idx) => {
    const id = idx + 1, safeName = xmlEsc(sh.name.replace(/[\\/*?:[\]]/g, '_').slice(0, 31) || `Sheet${id}`);
    entries.push({ name: `xl/worksheets/sheet${id}.xml`, content: buildSheetXml(sh.headerMatrix, sh.strMatrix, sh.numMatrix, sh.styleMap || null) });
    ctOverrides.push(`<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    wbSheets.push(`<sheet name="${safeName}" sheetId="${id}" r:id="rId${id}"/>`);
    wbRels.push(`<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${id}.xml"/>`);
  });
  wbRels.push(`<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`);
  entries.push(
    { name: '[Content_Types].xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ctOverrides.join('')}</Types>` },
    { name: 'xl/workbook.xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheets.join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRels.join('')}</Relationships>` }
  );
  return buildMinimalZip(entries);
}

/* =========================================================================
   4. HEADLESS SESSION ENGINE (Multi-dataset + Cascade Sync + .wkdp I/O)
   ========================================================================= */
export class DataProcSession {
  constructor() {
    this.datasets = [];
    this.activeDatasetId = null;
    this.datasetUidCounter = 1;
    this.peakUidCounter = 1;
    this.sigmaUidCounter = 1;
    this.lodUidCounter = 1;
    this.errBarUidCounter = 1;
    this.sigmaUnit = 'A';
    this.savedSigmas = [];
    this.lodRows = [];
    this.lodFactor = 3;
    this.lodConcUnit = 'μM';
    this.lodManualSigma = NaN;
    this.lodFitResult = null;
    this.errBarRows = [];
    this.errBarScale = 1;
    this.errBarYUnit = 'A';
  }

  get activeDs() {
    return this.datasets.find(d => d.id === this.activeDatasetId) || this.datasets[0] || null;
  }

  loadFile(filePath, opts = {}) {
    const absPath = path.resolve(filePath);
    const buf = fs.readFileSync(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const baseName = path.basename(absPath);
    if (ext === '.wkdp' || ext === '.json') {
      const obj = JSON.parse(buf.toString('utf8'));
      if (obj && obj.format === 'WK-DataProc-Project') return this.restoreWkdp(obj, baseName);
    }
    const text = decodeSmartText(buf);
    return this.importDelimitedText(text, baseName, Boolean(opts.overwrite));
  }

  importDelimitedText(text, fileName = 'data.tsv', overwrite = false) {
    const rawLines = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim() !== '');
    if (rawLines.length === 0) throw new Error('Input file has no non-empty lines.');
    const sep = detectDelimiter(rawLines);
    const tokenized = rawLines.map(l => splitLinePreserveEmpty(l, sep));
    const colCount = Math.max(...tokenized.map(r => r.length));

    let dataStart = -1;
    for (let i = 0; i < tokenized.length; i++) {
      const numCnt = tokenized[i].filter(isNumericToken).length;
      if (numCnt < Math.min(2, colCount)) continue;
      let ok = true;
      for (let d = 1; d <= 2 && i + d < tokenized.length; d++) {
        if (tokenized[i + d].filter(isNumericToken).length !== numCnt) { ok = false; break; }
      }
      if (ok) { dataStart = i; break; }
    }
    if (dataStart < 0) {
      for (let i = 0; i < tokenized.length; i++) if (tokenized[i].filter(isNumericToken).length >= Math.min(2, colCount)) { dataStart = i; break; }
    }
    if (dataStart < 0) throw new Error('No numeric data rows detected.');

    const headerRows = tokenized.slice(0, dataStart).map(r => Array.from({ length: colCount }, (_, c) => r[c] ?? ''));
    const rawRows = tokenized.slice(dataStart).filter(r => r.some(isNumericToken)).map(r => Array.from({ length: colCount }, (_, c) => r[c] ?? ''));
    const numericCols = Array.from({ length: colCount }, () => new Float64Array(rawRows.length));
    const colFormats = Array(colCount).fill(null);
    for (let r = 0; r < rawRows.length; r++) {
      for (let c = 0; c < colCount; c++) {
        const token = rawRows[r][c];
        numericCols[c][r] = isNumericToken(token) ? Number(token) : NaN;
        if (!colFormats[c] && isNumericToken(token)) colFormats[c] = detectNumberFormat(token);
      }
    }
    const { colNames, colGroups } = buildColumnMetadata(headerRows, colCount);
    const layoutMode = autoDetectLayoutMode(colCount, numericCols);
    const series = [];
    const n = rawRows.length;
    const makeSeries = (id, name, xCol, yCol, ci) => {
      const origX = xCol === -1 ? Float64Array.from({ length: n }, (_, i) => i) : numericCols[xCol];
      const origY = numericCols[yCol];
      return { id, name, xCol, yCol, color: PALETTE[ci % PALETTE.length], visible: true, isSimulated: false, origX, origY, curX: new Float64Array(origX), curY: new Float64Array(origY) };
    };
    if (layoutMode === 'xyxy' && colCount >= 4 && colCount % 2 === 0) {
      for (let p = 0; p < colCount / 2; p++) {
        const xc = p * 2, yc = p * 2 + 1;
        const label = colGroups[yc] || colGroups[xc] || (colNames[yc] && !/^Col_\d+$/.test(colNames[yc]) ? colNames[yc] : `曲线${p + 1}`);
        series.push(makeSeries(`xy_${xc}_${yc}`, label, xc, yc, p));
      }
    } else if (colCount >= 2) {
      for (let yc = 1; yc < colCount; yc++) series.push(makeSeries(`share_0_${yc}`, colGroups[yc] || colNames[yc] || `曲线${yc}`, 0, yc, yc - 1));
    } else {
      series.push(makeSeries('single_0', colNames[0] || 'Y', -1, 0, 0));
    }

    const dsState = {
      fileName, headerRows, colNames, colGroups, colFormats, rawRows, numericCols,
      layoutMode, series, peakStats: [], peakGroupCounter: 1, sigmaPoints: [], history: [], redoStack: []
    };
    const dsName = fileName.replace(/\.[^.]+$/, '');
    if (overwrite && this.activeDs) {
      this.activeDs.name = dsName;
      this.activeDs.state = dsState;
    } else {
      const id = `ds_${this.datasetUidCounter++}`;
      this.datasets.push({ id, name: dsName, state: dsState });
      this.activeDatasetId = id;
    }
    return this.getSummary();
  }

  restoreWkdp(proj, sourceLabel = 'project.wkdp') {
    this.datasets = (proj.datasets || []).map((ds, idx) => {
      const st = ds.state || {};
      return {
        id: ds.id || `ds_${idx + 1}`,
        name: ds.name || `数据集${idx + 1}`,
        state: {
          fileName: st.fileName || '', headerRows: st.headerRows || [], colNames: st.colNames || [],
          colGroups: st.colGroups || [], colFormats: st.colFormats || [], rawRows: st.rawRows || [],
          numericCols: (st.numericCols || []).map(a => Float64Array.from(a)),
          layoutMode: st.layoutMode || 'xyxy',
          series: (st.series || []).map(s => ({
            ...s, origX: Float64Array.from(s.origX || []), origY: Float64Array.from(s.origY || []),
            curX: Float64Array.from(s.curX || []), curY: Float64Array.from(s.curY || [])
          })),
          peakStats: st.peakStats || [], peakGroupCounter: st.peakGroupCounter || 1,
          sigmaPoints: st.sigmaPoints || [], history: [], redoStack: []
        }
      };
    });
    this.datasetUidCounter = this.datasets.length + 1;
    this.activeDatasetId = proj.activeDatasetId || (this.datasets[0] && this.datasets[0].id) || null;
    this.sigmaUnit = proj.sigmaUnit || 'A';
    this.savedSigmas = Array.isArray(proj.savedSigmas) ? proj.savedSigmas : [];
    this.lodRows = Array.isArray(proj.lodRows) ? proj.lodRows : [];
    this.lodFactor = proj.lodFactor || 3;
    this.lodConcUnit = proj.lodConcUnit || 'μM';
    this.lodManualSigma = typeof proj.lodManualSigma === 'number' ? proj.lodManualSigma : NaN;
    this.errBarRows = Array.isArray(proj.errBarRows) ? proj.errBarRows : [];
    this.errBarScale = Number(proj.errBarScale) || 1;
    this.errBarYUnit = proj.errBarYUnit || 'A';
    this.cascadeSync();
    return { restoredFrom: sourceLabel, ...this.getSummary() };
  }

  serializeWkdp() {
    const serializeSeries = list => (list || []).map(s => ({
      id: s.id, name: s.name, xCol: s.xCol, yCol: s.yCol, color: s.color, visible: s.visible,
      isSimulated: Boolean(s.isSimulated), simBaseId: s.simBaseId || '',
      origX: Array.from(s.origX || []), origY: Array.from(s.origY || []),
      curX: Array.from(s.curX || []), curY: Array.from(s.curY || [])
    }));
    return {
      format: 'WK-DataProc-Project', version: '5.3', savedAt: new Date().toISOString(),
      activeDatasetId: this.activeDatasetId,
      workGroup: 'edit', mode: 'erase', rightTab: 'data',
      sigmaUnit: this.sigmaUnit, lodRows: this.lodRows, lodSelectedSigmaId: '',
      lodManualSigma: Number.isFinite(this.lodManualSigma) ? this.lodManualSigma : null,
      lodFactor: this.lodFactor, lodConcUnit: this.lodConcUnit,
      errBarRows: this.errBarRows, errBarScale: this.errBarScale, errBarYUnit: this.errBarYUnit,
      savedSigmas: this.savedSigmas,
      datasets: this.datasets.map(ds => ({
        id: ds.id, name: ds.name,
        state: {
          fileName: ds.state.fileName || '', headerRows: ds.state.headerRows || [],
          colNames: ds.state.colNames || [], colGroups: ds.state.colGroups || [],
          colFormats: ds.state.colFormats || [], rawRows: ds.state.rawRows || [],
          numericCols: (ds.state.numericCols || []).map(a => Array.from(a)),
          layoutMode: ds.state.layoutMode || 'xyxy', series: serializeSeries(ds.state.series),
          activeSeriesIdx: 0, manualXCol: 0, manualYCol: 1,
          peakStats: ds.state.peakStats || [], peakGroupCounter: ds.state.peakGroupCounter || 1,
          sigmaPoints: ds.state.sigmaPoints || [], view: { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }
        }
      }))
    };
  }

  getFormattedSeriesVal(dsState, s, row, axis) {
    const origArr = axis === 'x' ? s.origX : s.origY, curArr = axis === 'x' ? s.curX : s.curY;
    if (row < 0 || row >= curArr.length) return '';
    const colIdx = axis === 'x' ? s.xCol : s.yCol;
    const sameLen = s.curX.length === s.origX.length;
    if (!s.isSimulated) {
      const origStr = (row < dsState.rawRows.length && colIdx >= 0) ? (dsState.rawRows[row][colIdx] ?? '') : (row < origArr.length ? String(row) : '');
      if (sameLen && row < origArr.length && !isValModified(origArr[row], curArr[row])) return origStr;
    }
    let sampleStr = (row < dsState.rawRows.length && colIdx >= 0) ? (dsState.rawRows[row][colIdx] ?? '') : '';
    if (!sampleStr && colIdx >= 0 && dsState.rawRows.length > 0) sampleStr = dsState.rawRows[0][colIdx] ?? '';
    return formatLikeOriginal(curArr[row], sampleStr, colIdx >= 0 ? dsState.colFormats[colIdx] : null);
  }

  resolveSeriesIndices(selector) {
    const ds = this.activeDs;
    if (!ds) throw new Error('No active dataset loaded.');
    const list = ds.state.series;
    if (!selector || selector === 'all') return list.map((_, i) => i);
    if (selector === 'real') return list.map((s, i) => (!s.isSimulated ? i : -1)).filter(i => i >= 0);
    const names = Array.isArray(selector) ? selector : [selector];
    const idxs = [];
    for (const q of names) {
      if (typeof q === 'number' && q >= 0 && q < list.length) idxs.push(q);
      else {
        const i = list.findIndex(s => s.name === q || s.id === q);
        if (i >= 0) idxs.push(i);
      }
    }
    if (idxs.length === 0) throw new Error(`No matching series found for: ${JSON.stringify(selector)}`);
    return [...new Set(idxs)];
  }

  pushHistory(label, indices) {
    const st = this.activeDs.state;
    const multi = indices.map(i => ({ seriesIdx: i, xSnap: new Float64Array(st.series[i].curX), ySnap: new Float64Array(st.series[i].curY) }));
    st.history.push({ multi, label });
    if (st.history.length > 50) st.history.shift();
    st.redoStack = [];
  }

  cascadeSync() {
    const ds = this.activeDs;
    if (!ds) return;
    const st = ds.state;
    const statByUid = new Map();
    for (const rec of st.peakStats) {
      const s = st.series[rec.seriesIdx]; if (!s || s.curX.length === 0) continue;
      if (Number.isFinite(rec.xMinSel) && Number.isFinite(rec.xMaxSel)) {
        let bestR = -1, bestY = -Infinity;
        for (let i = 0; i < s.curX.length; i++) if (s.curX[i] >= rec.xMinSel && s.curX[i] <= rec.xMaxSel && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) { bestY = s.curY[i]; bestR = i; }
        if (bestR >= 0) rec.rowIdx = bestR;
      }
      if (rec.rowIdx < 0 || rec.rowIdx >= s.curX.length) continue;
      rec.xVal = s.curX[rec.rowIdx]; rec.yVal = s.curY[rec.rowIdx];
      rec.xStr = this.getFormattedSeriesVal(st, s, rec.rowIdx, 'x');
      rec.yStr = this.getFormattedSeriesVal(st, s, rec.rowIdx, 'y');
      statByUid.set(rec.uid, rec);
    }
    for (const p of st.sigmaPoints) {
      const s = st.series[p.seriesIdx]; if (!s || s.curX.length === 0) continue;
      if (Number.isFinite(p.xMinSel) && Number.isFinite(p.xMaxSel)) {
        let bestR = -1, bestY = -Infinity;
        for (let i = 0; i < s.curX.length; i++) if (s.curX[i] >= p.xMinSel && s.curX[i] <= p.xMaxSel && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) { bestY = s.curY[i]; bestR = i; }
        if (bestR >= 0) p.rowIdx = bestR;
      }
      if (p.rowIdx < 0 || p.rowIdx >= s.curX.length) continue;
      p.xVal = s.curX[p.rowIdx]; p.yVal = s.curY[p.rowIdx];
      p.xStr = this.getFormattedSeriesVal(st, s, p.rowIdx, 'x');
      p.yStr = this.getFormattedSeriesVal(st, s, p.rowIdx, 'y');
    }
    for (const row of this.lodRows) {
      if (row.statUid && statByUid.has(row.statUid)) { const r = statByUid.get(row.statUid); row.yVal = r.yVal; row.yStr = r.yStr; }
    }
    for (const row of this.errBarRows) {
      if (Array.isArray(row.statUids)) {
        for (let k = 0; k < row.statUids.length; k++) if (row.statUids[k] && statByUid.has(row.statUids[k])) row.values[k] = statByUid.get(row.statUids[k]).yVal;
      }
    }
    const reg = computeLinearRegression(this.lodRows.filter(r => r.enabled).map(r => ({ c: r.conc, y: r.yVal })));
    if (reg) {
      const S = Math.abs(reg.slope);
      const lod = (Number.isFinite(this.lodManualSigma) && this.lodManualSigma > 0 && S > 1e-24) ? (this.lodFactor * this.lodManualSigma / S) : NaN;
      const loq = (Number.isFinite(this.lodManualSigma) && this.lodManualSigma > 0 && S > 1e-24) ? (10 * this.lodManualSigma / S) : NaN;
      this.lodFitResult = { ...reg, sigmaUsed: this.lodManualSigma, lod, loq };
    } else this.lodFitResult = null;
  }

  edit(params) {
    const st = this.activeDs?.state;
    if (!st) throw new Error('No active dataset loaded.');
    const { action } = params;
    if (action === 'undo') {
      const entry = st.history.pop();
      if (!entry) return { ok: false, message: 'Nothing to undo.' };
      for (const item of entry.multi) { st.series[item.seriesIdx].curX = item.xSnap; st.series[item.seriesIdx].curY = item.ySnap; }
      this.cascadeSync();
      return { ok: true, undone: entry.label };
    }
    const idxs = this.resolveSeriesIndices(params.series);
    this.pushHistory(`${action} (${idxs.length} series)`, idxs);
    const details = [];
    for (const idx of idxs) {
      const s = st.series[idx];
      if (action === 'erase') {
        const { idxStart, idxEnd } = findIndexRangeByX(s.curX, params.xMin, params.xMax);
        if (idxStart < 0 || idxEnd < idxStart) continue;
        const res = computePeakErase(s.curX, s.curY, idxStart, idxEnd, params.method || 'hermite', params.anchorSpan || 6, Boolean(params.keepNoise));
        for (let k = 0; k < res.length; k++) s.curY[idxStart + k] = res[k];
        details.push({ series: s.name, modifiedPoints: res.length });
      } else if (action === 'smooth') {
        const { idxStart, idxEnd } = (Number.isFinite(params.xMin) && Number.isFinite(params.xMax))
          ? findIndexRangeByX(s.curX, params.xMin, params.xMax)
          : { idxStart: 0, idxEnd: s.curX.length - 1 };
        if (idxStart < 0 || idxEnd < idxStart) continue;
        const res = computeSeamlessBoxSmooth(s.curX, s.curY, idxStart, idxEnd, params.method || 'gaussian', params.windowSize || 9, params.iterations || 3, params.densifyFactor || 1);
        if (res) { s.curX = res.curX; s.curY = res.curY; details.push({ series: s.name, origCount: res.origCount, added: res.added }); }
      } else if (action === 'upsample') {
        const f = Math.max(2, Math.min(8, Number(params.densifyFactor) || 4));
        const res = densifySegmentMakima(s.curX, s.curY, 0, s.curX.length - 1, f);
        s.curX = res.curX; s.curY = res.curY;
        details.push({ series: s.name, points: s.curX.length, added: res.added });
      } else if (action === 'peakshift') {
        const { idxStart, idxEnd } = findIndexRangeByX(s.curX, params.xMin, params.xMax);
        if (idxStart < 0 || idxEnd <= idxStart) continue;
        s.curY = computeLocalPeakShift(s.curX, s.curY, idxStart, idxEnd, Number(params.shiftX) || 0, params.baseMethod || 'linear');
        details.push({ series: s.name, shiftX: params.shiftX });
      } else if (action === 'move') {
        const dx = Number(params.dx) || 0, dy = Number(params.dy) || 0;
        if (Number.isFinite(params.xMin) && Number.isFinite(params.xMax)) {
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, params.xMin, params.xMax);
          if (idxStart >= 0 && idxEnd >= idxStart) {
            const res = computeLocalRegionMove(s.curX, s.curY, idxStart, idxEnd, dx, dy, params.featherPts ?? 8, params.densifyFactor || 1);
            s.curX = res.curX; s.curY = res.curY;
          }
        } else {
          for (let i = 0; i < s.curX.length; i++) { s.curX[i] += dx; s.curY[i] += dy; }
        }
        details.push({ series: s.name, dx, dy });
      } else if (action === 'baseline') {
        s.curY = computeBaselineLeveling(s.curX, s.curY, params.excludeZones || [], Number(params.targetY), params.model || 'smooth', params.strengthPct ?? 85, params.protectMode || 'shift', params.featherPts ?? 10);
        details.push({ series: s.name, targetY: params.targetY });
      } else {
        throw new Error(`Unsupported edit action: ${action}`);
      }
    }
    this.cascadeSync();
    return { ok: true, action, affected: details.length, details };
  }

  analyze(params) {
    const st = this.activeDs?.state;
    if (!st) throw new Error('No active dataset loaded.');
    const { task } = params;
    if (task === 'find_peaks') {
      const idxs = this.resolveSeriesIndices(params.series || 'all');
      const gOrder = st.peakGroupCounter++, gName = params.groupName || `峰${gOrder}`;
      if (params.replaceExisting) st.peakStats = [];
      const found = [];
      for (const sIdx of idxs) {
        const s = st.series[sIdx];
        let bestR = -1, bestY = -Infinity;
        for (let i = 0; i < s.curX.length; i++) {
          if (s.curX[i] >= params.xMin && s.curX[i] <= params.xMax && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) { bestY = s.curY[i]; bestR = i; }
        }
        if (bestR >= 0) {
          const rec = {
            uid: this.peakUidCounter++, groupName: gName, groupOrder: gOrder, seriesIdx: sIdx, rowIdx: bestR,
            xMinSel: params.xMin, xMaxSel: params.xMax, xVal: s.curX[bestR], yVal: s.curY[bestR],
            xStr: this.getFormattedSeriesVal(st, s, bestR, 'x'), yStr: this.getFormattedSeriesVal(st, s, bestR, 'y')
          };
          st.peakStats.push(rec);
          found.push({ series: s.name, x: rec.xStr, y: rec.yStr, row: bestR + 1 });
        }
      }
      this.cascadeSync();
      return { ok: true, task, groupName: gName, count: found.length, peaks: found };
    }
    if (task === 'calc_sigma') {
      const idxs = this.resolveSeriesIndices(params.series || 'all');
      if (params.replaceExisting !== false) st.sigmaPoints = [];
      for (const sIdx of idxs) {
        const s = st.series[sIdx];
        let bestR = -1, bestY = -Infinity;
        for (let i = 0; i < s.curX.length; i++) {
          if (s.curX[i] >= params.xMin && s.curX[i] <= params.xMax && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) { bestY = s.curY[i]; bestR = i; }
        }
        if (bestR >= 0) {
          st.sigmaPoints.push({
            uid: this.sigmaUidCounter++, seriesIdx: sIdx, seriesName: s.name, rowIdx: bestR,
            xMinSel: params.xMin, xMaxSel: params.xMax, xVal: s.curX[bestR], yVal: s.curY[bestR],
            xStr: this.getFormattedSeriesVal(st, s, bestR, 'x'), yStr: this.getFormattedSeriesVal(st, s, bestR, 'y')
          });
        }
      }
      const stats = computeSampleStats(st.sigmaPoints.map(p => p.yVal));
      if (stats && params.saveName) {
        this.savedSigmas.unshift({ id: `sig_${Date.now()}`, name: params.saveName, sigma: stats.sigma, mean: stats.mean, n: stats.n, unit: params.unit || this.sigmaUnit, createdAt: new Date().toISOString() });
        this.lodManualSigma = stats.sigma;
      }
      return { ok: true, task, stats };
    }
    if (task === 'calc_lod') {
      if (params.fromPeakStats !== false && Array.isArray(st.peakStats) && st.peakStats.length > 0 && !params.rows) {
        this.lodRows = st.peakStats.map(rec => {
          const s = st.series[rec.seriesIdx], sName = s ? s.name : '';
          const m = sName.match(/([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
          return { uid: this.lodUidCounter++, enabled: true, conc: m ? Number(m[1]) : NaN, yVal: rec.yVal, yStr: rec.yStr, statUid: rec.uid, source: `${rec.groupName}-${sName}` };
        });
      } else if (Array.isArray(params.rows)) {
        this.lodRows = params.rows.map(r => ({ uid: this.lodUidCounter++, enabled: r.enabled !== false, conc: Number(r.conc), yVal: Number(r.yVal), yStr: String(r.yVal), source: 'MCP' }));
      }
      if (Number.isFinite(params.sigma)) this.lodManualSigma = params.sigma;
      if (Number.isFinite(params.factor)) this.lodFactor = params.factor;
      if (params.concUnit) this.lodConcUnit = params.concUnit;
      this.cascadeSync();
      return { ok: true, task, fit: this.lodFitResult, concUnit: this.lodConcUnit, rows: this.lodRows.length };
    }
    if (task === 'calc_errbar') {
      if (Number.isFinite(params.scale)) this.errBarScale = params.scale;
      if (params.yUnit) this.errBarYUnit = params.yUnit;
      const groups = new Map();
      for (const rec of st.peakStats) {
        const s = st.series[rec.seriesIdx];
        const label = s ? extractConditionNameFromSeries(s.name) : rec.groupName;
        if (!groups.has(label)) groups.set(label, { vals: [], uids: [] });
        groups.get(label).vals.push(rec.yVal); groups.get(label).uids.push(rec.uid);
      }
      this.errBarRows = [];
      for (const [label, g] of groups.entries()) {
        this.errBarRows.push({ uid: this.errBarUidCounter++, label, values: g.vals, statUids: g.uids, source: '峰统计自动归类' });
      }
      return { ok: true, task, rows: this.inspectErrBar() };
    }
    throw new Error(`Unsupported analyze task: ${task}`);
  }

  simulate(params) {
    const st = this.activeDs?.state;
    if (!st) throw new Error('No active dataset loaded.');
    const baseIdxs = this.resolveSeriesIndices(params.series || 'real').filter(i => !st.series[i].isSimulated);
    const cnt = Math.max(1, Math.min(20, Math.round(Number(params.count) || 2)));
    const peakRsd = Math.max(0, Math.min(100, Number(params.peakRsdPct ?? 2.0))), shiftX = Number(params.shiftXMax ?? 0);
    const peakShape = Math.max(0, Math.min(15, Number(params.peakShapePct ?? 3.0)));
    const baseSep = Math.max(0, Math.min(5, Number(params.baseSepPct ?? params.baseNoisePct ?? 0.8)));
    const zones = params.zones || [], overwrite = Boolean(params.overwrite);
    const makeSlots = m => { const a = Array.from({ length: m }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const spans = baseIdxs.map(i => { let mn = Infinity, mx = -Infinity; for (const y of st.series[i].curY) if (!Number.isNaN(y)) { if (y < mn) mn = y; if (y > mx) mx = y; } return mx > mn ? mx - mn : 0; }).filter(v => v > 0).sort((a, b) => a - b);
    const refSpan = spans.length ? spans[Math.floor(spans.length / 2)] : undefined;
    let updated = 0, created = 0;
    for (const bIdx of baseIdxs) {
      const baseS = st.series[bIdx];
      const matched = [];
      st.series.forEach((s, i) => { if (s.isSimulated && (s.simBaseId === baseS.id || s.name.startsWith(`${baseS.name}[平行_`) || s.name.startsWith(`${baseS.name}[模拟_`))) matched.push(i); });
      if (overwrite && matched.length > 0) {
        const slots = makeSlots(matched.length);
        matched.forEach((i, j) => {
          const g = generateSyntheticCurveData(baseS.curX, baseS.curY, zones, peakRsd, shiftX, baseSep, { peakShapePct: peakShape, slotIndex: slots[j], slotCount: matched.length, refSpan });
          st.series[i].curX = g.curX; st.series[i].curY = g.curY; st.series[i].simBaseId = baseS.id; updated++;
        });
      } else {
        const slots = makeSlots(cnt);
        for (let k = 1; k <= cnt; k++) {
          const g = generateSyntheticCurveData(baseS.curX, baseS.curY, zones, peakRsd, shiftX, baseSep, { peakShapePct: peakShape, slotIndex: slots[k - 1], slotCount: cnt, refSpan });
          const simIdx = matched.length + k;
          st.series.push({
            id: `sim_${Date.now()}_${created}_${Math.random().toString(36).slice(2, 6)}`,
            name: `${baseS.name}[平行_${simIdx}]`, xCol: baseS.xCol, yCol: baseS.yCol,
            color: PALETTE[st.series.length % PALETTE.length], visible: true, isSimulated: true, simBaseId: baseS.id,
            origX: new Float64Array(g.curX), origY: new Float64Array(g.curY), curX: g.curX, curY: g.curY
          });
          created++;
        }
      }
    }
    this.cascadeSync();
    return { ok: true, baseCount: baseIdxs.length, updated, created, totalSeries: st.series.length };
  }

  inspectErrBar() {
    const k = Number(this.errBarScale) || 1;
    return this.errBarRows.map(r => {
      const st = computeSampleStats(r.values.map(v => v * k));
      return { label: r.label, n: st ? st.n : 0, mean: st ? st.mean : NaN, sd: st ? st.sigma : NaN, rsdPct: st ? Number(st.rsd.toFixed(2)) : NaN };
    });
  }

  exportFile(outputPath, format = 'xlsx', scope = 'edited', opts = {}) {
    const absOut = path.resolve(outputPath);
    if (format === 'svg' || format === 'png') {
      const renderOpts = { ...opts, scope };
      const scale = Number(opts.scale) || 2;
      if (opts.perSeries && String(opts.view || 'curve').toLowerCase() === 'curve') {
        const st = this.activeDs?.state;
        if (!st || !st.series.length) throw new Error('No active dataset loaded.');
        const idxs = (opts.series !== undefined && opts.series !== null && opts.series !== 'visible')
          ? this.resolveSeriesIndices(opts.series)
          : st.series.map((s, i) => (s.visible !== false ? i : -1)).filter(i => i >= 0);
        if (!idxs.length) throw new Error('No series matched for batch image export.');
        fs.mkdirSync(absOut, { recursive: true });
        const ext = format === 'svg' ? '.svg' : '.png';
        const usedNames = new Map();
        const batchItems = idxs.map(i => {
          const s = st.series[i];
          const base = String(s.name || `series_${i + 1}`).replace(/[\\/:*?"<>|]+/g, '_').trim() || `series_${i + 1}`;
          const cnt = (usedNames.get(base) || 0) + 1;
          usedNames.set(base, cnt);
          const fileName = cnt === 1 ? `${base}${ext}` : `${base}_${cnt}${ext}`;
          const filePath = path.join(absOut, fileName);
          const svg = renderPlotSvg(this, { ...renderOpts, series: i });
          return { svg, outputPath: filePath, series: s.name };
        });
        if (format === 'svg') {
          for (const it of batchItems) fs.writeFileSync(it.outputPath, it.svg, 'utf8');
          return { ok: true, format: 'svg', mode: 'perSeries', count: batchItems.length, dir: absOut, files: batchItems.map(it => it.outputPath) };
        }
        const rendered = rasterizeSvgsToPng(batchItems, scale);
        return { ok: true, format: 'png', mode: 'perSeries', count: rendered.length, scale, width: rendered[0]?.width, height: rendered[0]?.height, dir: absOut, files: rendered.map(r => r.path) };
      }

      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      const svg = renderPlotSvg(this, renderOpts);
      if (format === 'svg') {
        fs.writeFileSync(absOut, svg, 'utf8');
        return { ok: true, format: 'svg', view: opts.view || 'curve', width: Number(opts.width) || 812, height: Number(opts.height) || 705, path: absOut };
      }
      const [r] = rasterizeSvgsToPng([{ svg, outputPath: absOut }], scale);
      return { ok: true, format: 'png', view: opts.view || 'curve', scale, width: r.width, height: r.height, path: r.path };
    }

    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    if (format === 'wkdp') {
      fs.writeFileSync(absOut, JSON.stringify(this.serializeWkdp(), null, 2), 'utf8');
      return { ok: true, format: 'wkdp', path: absOut };
    }
    const st = this.activeDs?.state;
    if (!st) throw new Error('No active dataset loaded.');
    const maxN = Math.max(st.rawRows.length, ...st.series.map(s => s.curX.length));
    const headerMatrix = [st.series.flatMap(s => [s.name, '']), st.series.flatMap(s => [s.xCol >= 0 ? st.colNames[s.xCol] : 'Index', st.colNames[s.yCol]])];
    const strMatrix = [], numMatrix = [], styleMap = new Map();
    for (let r = 0; r < maxN; r++) {
      const sRow = [], nRow = [];
      for (const s of st.series) {
        const useOrig = scope === 'original' && !s.isSimulated;
        const arrX = useOrig ? s.origX : s.curX, arrY = useOrig ? s.origY : s.curY;
        if (r < arrX.length) {
          sRow.push(this.getFormattedSeriesVal(st, s, r, 'x'), this.getFormattedSeriesVal(st, s, r, 'y'));
          nRow.push(arrX[r], arrY[r]);
        } else { sRow.push('', ''); nRow.push(NaN, NaN); }
      }
      strMatrix.push(sRow); numMatrix.push(nRow);
    }
    for (const p of st.sigmaPoints) { styleMap.set(`${p.rowIdx},${p.seriesIdx * 2}`, 2); styleMap.set(`${p.rowIdx},${p.seriesIdx * 2 + 1}`, 2); }
    for (const rec of st.peakStats) { styleMap.set(`${rec.rowIdx},${rec.seriesIdx * 2}`, 1); styleMap.set(`${rec.rowIdx},${rec.seriesIdx * 2 + 1}`, 1); }

    if (format === 'origin_errbar') {
      const unit = this.errBarYUnit || 'A';
      const lines = [`条件/X\tMean (${unit})\tSD [yEr±] (${unit})`];
      for (const r of this.inspectErrBar()) lines.push(`${r.label}\t${formatScientificNice(r.mean)}\t${formatScientificNice(r.sd)}`);
      fs.writeFileSync(absOut, '\uFEFF' + lines.join('\r\n'), 'utf8');
      return { ok: true, format, path: absOut, rows: this.errBarRows.length };
    }
    if (format === 'csv' || format === 'txt') {
      const sep = format === 'csv' ? ',' : '\t';
      const lines = [...headerMatrix.map(r => r.join(sep)), ...strMatrix.map(r => r.join(sep))];
      fs.writeFileSync(absOut, (format === 'csv' ? '\uFEFF' : '') + lines.join('\r\n'), 'utf8');
      return { ok: true, format, path: absOut, rows: maxN };
    }
    const sheets = [{ name: this.activeDs.name || 'CurveData', headerMatrix, strMatrix, numMatrix, styleMap }];
    if (st.peakStats.length > 0) {
      sheets.push({
        name: 'PeakStats', headerMatrix: [['峰组', '曲线名称', '峰位 X', '峰高 Y', '数据行号']],
        strMatrix: st.peakStats.map(r => [r.groupName, st.series[r.seriesIdx]?.name || '', r.xStr, r.yStr, String(r.rowIdx + 1)]),
        numMatrix: st.peakStats.map(r => [NaN, NaN, r.xVal, r.yVal, r.rowIdx + 1])
      });
    }
    if (this.errBarRows.length > 0) {
      const maxRep = Math.max(1, ...this.errBarRows.map(r => r.values.length)), k = Number(this.errBarScale) || 1, u = this.errBarYUnit || 'A';
      const h = ['条件/X', ...Array.from({ length: maxRep }, (_, i) => `平行${i + 1} (${u})`), '样本数 n', `均值 Mean (${u})`, `标准偏差 SD [yEr±] (${u})`, 'RSD (%)'];
      const sm = [], nm = [];
      for (const row of this.errBarRows) {
        const sObj = computeSampleStats(row.values.map(v => v * k));
        const sr = [row.label], nr = [Number.isFinite(Number(row.label)) ? Number(row.label) : NaN];
        for (let i = 0; i < maxRep; i++) { const v = i < row.values.length ? row.values[i] * k : NaN; sr.push(Number.isFinite(v) ? formatScientificNice(v) : ''); nr.push(v); }
        sr.push(String(sObj?.n || 0), sObj ? formatScientificNice(sObj.mean) : '', sObj ? formatScientificNice(sObj.sigma) : '', sObj ? sObj.rsd.toFixed(2) : '');
        nr.push(sObj?.n || 0, sObj?.mean ?? NaN, sObj?.sigma ?? NaN, sObj?.rsd ?? NaN);
        sm.push(sr); nm.push(nr);
      }
      sheets.push({ name: 'ErrorBar', headerMatrix: [h], strMatrix: sm, numMatrix: nm });
    }
    fs.writeFileSync(absOut, buildMultiSheetXlsxBuffer(sheets));
    return { ok: true, format: 'xlsx', path: absOut, sheets: sheets.map(s => s.name) };
  }

  getSummary() {
    const ds = this.activeDs;
    if (!ds) return { loaded: false, datasets: 0 };
    const st = ds.state;
    return {
      loaded: true,
      activeDataset: ds.name,
      datasetCount: this.datasets.length,
      layoutMode: st.layoutMode,
      series: st.series.map((s, i) => ({
        index: i, name: s.name, points: s.curX.length, isSimulated: Boolean(s.isSimulated),
        xRange: [Math.min(...s.curX), Math.max(...s.curX)], yRange: [Math.min(...s.curY), Math.max(...s.curY)]
      })),
      peakStatsCount: st.peakStats.length,
      sigmaPointsCount: st.sigmaPoints.length,
      lodRowsCount: this.lodRows.length,
      errBarGroupsCount: this.errBarRows.length
    };
  }
}
