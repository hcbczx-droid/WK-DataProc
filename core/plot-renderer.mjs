/**
 * WK-DataProc Headless Plot Renderer (Zero npm dependencies)
 * - Native SVG vector rendering for Curve, LOD linear fit, and ErrorBar views
 * - High-speed batch SVG -> 2x/Nx PNG rasterization via local PyMuPDF (fitz)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const FONT_STACK = "'Microsoft YaHei', 'PingFang SC', 'Segoe UI', Arial, sans-serif";

function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function niceStep(range, targetTicks = 6) {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const rough = range / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  let step;
  if (norm <= 1.2) step = 1;
  else if (norm <= 2.5) step = 2;
  else if (norm <= 5.5) step = 5;
  else step = 10;
  return step * mag;
}

function computeNiceTicks(minV, maxV, targetTicks = 6) {
  if (!Number.isFinite(minV) || !Number.isFinite(maxV)) return [0, 1];
  if (Math.abs(maxV - minV) < 1e-18) {
    const pad = Math.abs(minV) > 0 ? Math.abs(minV) * 0.1 : 1;
    minV -= pad; maxV += pad;
  }
  const step = niceStep(maxV - minV, targetTicks);
  const start = Math.ceil(minV / step - 1e-9) * step;
  const ticks = [];
  for (let v = start; v <= maxV + step * 1e-6 && ticks.length < 24; v += step) {
    ticks.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  }
  return ticks.length ? ticks : [minV, maxV];
}

function formatTickVal(v, span) {
  if (!Number.isFinite(v)) return '';
  if (Math.abs(v) < 1e-15) return '0';
  const a = Math.abs(v);
  if (a < 1e-3 || a >= 1e5 || (span > 0 && span < 1e-3)) {
    return v.toExponential(2);
  }
  const dec = span > 0 ? Math.max(0, Math.min(5, Math.ceil(-Math.log10(span / 10)))) : 2;
  return Number(v.toFixed(dec)).toString();
}

function padRange(lo, hi, ratio = 0.06) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (hi < lo) [lo, hi] = [hi, lo];
  const span = hi - lo;
  if (span < 1e-15) {
    const d = Math.abs(lo) > 0 ? Math.abs(lo) * 0.1 : 1;
    return [lo - d, hi + d];
  }
  return [lo - span * ratio, hi + span * ratio];
}

function renderFrameAndAxes(w, h, pad, xMin, xMax, yMin, yMax, xLabel, yLabel, title) {
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;
  const sx = x => pad.left + ((x - xMin) / ((xMax - xMin) || 1)) * pw;
  const sy = y => pad.top + ph - ((y - yMin) / ((yMax - yMin) || 1)) * ph;

  const xTicks = computeNiceTicks(xMin, xMax, 6);
  const yTicks = computeNiceTicks(yMin, yMax, 6);
  const xSpan = xMax - xMin, ySpan = yMax - yMin;

  const parts = [];
  parts.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>`);
  parts.push(`<rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>`);

  // Grid & ticks
  for (const xt of xTicks) {
    const px = sx(xt);
    if (px < pad.left - 0.5 || px > pad.left + pw + 0.5) continue;
    parts.push(`<line x1="${px.toFixed(2)}" y1="${pad.top}" x2="${px.toFixed(2)}" y2="${pad.top + ph}" stroke="#e2e8f0" stroke-width="0.9"/>`);
    parts.push(`<line x1="${px.toFixed(2)}" y1="${pad.top + ph}" x2="${px.toFixed(2)}" y2="${pad.top + ph + 5}" stroke="#64748b" stroke-width="1.1"/>`);
    parts.push(`<text x="${px.toFixed(2)}" y="${pad.top + ph + 19}" text-anchor="middle" font-size="11.5" fill="#475569" font-family="${FONT_STACK}">${escXml(formatTickVal(xt, xSpan))}</text>`);
  }
  for (const yt of yTicks) {
    const py = sy(yt);
    if (py < pad.top - 0.5 || py > pad.top + ph + 0.5) continue;
    parts.push(`<line x1="${pad.left}" y1="${py.toFixed(2)}" x2="${pad.left + pw}" y2="${py.toFixed(2)}" stroke="#e2e8f0" stroke-width="0.9"/>`);
    parts.push(`<line x1="${pad.left - 5}" y1="${py.toFixed(2)}" x2="${pad.left}" y2="${py.toFixed(2)}" stroke="#64748b" stroke-width="1.1"/>`);
    parts.push(`<text x="${pad.left - 9}" y="${(py + 4).toFixed(2)}" text-anchor="end" font-size="11.5" fill="#475569" font-family="${FONT_STACK}">${escXml(formatTickVal(yt, ySpan))}</text>`);
  }

  if (title) {
    parts.push(`<text x="${(pad.left + pw / 2).toFixed(1)}" y="${Math.max(19, pad.top - 10)}" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a" font-family="${FONT_STACK}">${escXml(title)}</text>`);
  }
  if (xLabel) {
    parts.push(`<text x="${(pad.left + pw / 2).toFixed(1)}" y="${h - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b" font-family="${FONT_STACK}">${escXml(xLabel)}</text>`);
  }
  if (yLabel) {
    const ly = pad.top + ph / 2;
    parts.push(`<text x="18" y="${ly.toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b" font-family="${FONT_STACK}" transform="rotate(-90 18 ${ly.toFixed(1)})">${escXml(yLabel)}</text>`);
  }
  return { parts, sx, sy, pw, ph };
}

function renderLegendBox(items, xRight, yTop) {
  if (!items.length) return '';
  const maxShow = Math.min(items.length, 18);
  const shown = items.slice(0, maxShow);
  const estWidth = Math.min(260, Math.max(115, ...shown.map(it => 44 + String(it.label).length * 7.2)));
  const rowH = 20;
  const extra = items.length > maxShow ? 18 : 0;
  const boxH = 14 + shown.length * rowH + extra;
  const bx = xRight - estWidth - 10;
  const by = yTop + 10;
  const out = [];
  out.push(`<g class="legend">`);
  out.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${estWidth.toFixed(1)}" height="${boxH}" rx="4" fill="#ffffff" fill-opacity="0.9" stroke="#cbd5e1" stroke-width="1"/>`);
  shown.forEach((it, idx) => {
    const cy = by + 17 + idx * rowH;
    const lbl = String(it.label).length > 26 ? String(it.label).slice(0, 25) + '…' : String(it.label);
    out.push(`<line x1="${(bx + 10).toFixed(1)}" y1="${cy}" x2="${(bx + 28).toFixed(1)}" y2="${cy}" stroke="${it.color}" stroke-width="${it.width || 2.2}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''}/>`);
    out.push(`<text x="${(bx + 34).toFixed(1)}" y="${cy + 4}" font-size="11.5" fill="#1e293b" font-family="${FONT_STACK}">${escXml(lbl)}</text>`);
  });
  if (extra) {
    out.push(`<text x="${(bx + 10).toFixed(1)}" y="${by + boxH - 6}" font-size="10.5" fill="#64748b" font-family="${FONT_STACK}">+${items.length - maxShow} more…</text>`);
  }
  out.push(`</g>`);
  return out.join('\n');
}

function renderCurveSvg(session, opts) {
  const st = session.activeDs?.state;
  if (!st || !st.series.length) throw new Error('No active dataset loaded for curve plot.');
  const w = Math.max(320, Math.round(Number(opts.width) || 812));
  const h = Math.max(240, Math.round(Number(opts.height) || 705));
  const pad = { top: opts.title ? 34 : 18, right: 20, bottom: 54, left: 82 };

  let idxs;
  if (opts.series !== undefined && opts.series !== null && opts.series !== 'visible') {
    idxs = session.resolveSeriesIndices(opts.series);
  } else {
    idxs = st.series.map((s, i) => (s.visible !== false ? i : -1)).filter(i => i >= 0);
    if (!idxs.length) idxs = st.series.map((_, i) => i);
  }
  if (!idxs.length) throw new Error('No series matched for curve plot.');

  const useOrig = opts.scope === 'original';
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const i of idxs) {
    const s = st.series[i];
    const ax = (useOrig && !s.isSimulated) ? s.origX : s.curX;
    const ay = (useOrig && !s.isSimulated) ? s.origY : s.curY;
    for (let k = 0; k < ax.length; k++) {
      if (Number.isFinite(ax[k]) && Number.isFinite(ay[k])) {
        if (ax[k] < xMin) xMin = ax[k];
        if (ax[k] > xMax) xMax = ax[k];
        if (ay[k] < yMin) yMin = ay[k];
        if (ay[k] > yMax) yMax = ay[k];
      }
    }
  }
  if (Array.isArray(opts.xRange) && opts.xRange.length === 2) [xMin, xMax] = [Number(opts.xRange[0]), Number(opts.xRange[1])];
  else [xMin, xMax] = padRange(xMin, xMax, 0.03);
  if (Array.isArray(opts.yRange) && opts.yRange.length === 2) [yMin, yMax] = [Number(opts.yRange[0]), Number(opts.yRange[1])];
  else [yMin, yMax] = padRange(yMin, yMax, 0.07);

  const s0 = st.series[idxs[0]];
  const defaultXLabel = s0.xCol >= 0 ? (st.colNames[s0.xCol] || 'X') : 'Index';
  const defaultYLabel = st.colNames[s0.yCol] || 'Y';
  const xLabel = opts.xLabel ?? (idxs.length === 1 ? `${s0.name} · ${defaultXLabel}` : defaultXLabel);
  const yLabel = opts.yLabel ?? (idxs.length === 1 ? `${s0.name} · ${defaultYLabel}` : defaultYLabel);

  const { parts, sx, sy, pw, ph } = renderFrameAndAxes(w, h, pad, xMin, xMax, yMin, yMax, xLabel, yLabel, opts.title || '');
  const clipId = 'plotClip';
  parts.push(`<defs><clipPath id="${clipId}"><rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}"/></clipPath></defs>`);
  parts.push(`<g clip-path="url(#${clipId})">`);

  const legendItems = [];
  for (const i of idxs) {
    const s = st.series[i];
    const color = s.color || '#2563eb';
    if (opts.showOrig && !s.isSimulated && !useOrig) {
      let dOrig = '';
      for (let k = 0; k < s.origX.length; k++) {
        if (!Number.isFinite(s.origX[k]) || !Number.isFinite(s.origY[k])) continue;
        dOrig += (dOrig ? 'L' : 'M') + `${sx(s.origX[k]).toFixed(2)} ${sy(s.origY[k]).toFixed(2)}`;
      }
      if (dOrig) parts.push(`<path d="${dOrig}" fill="none" stroke="${color}" stroke-opacity="0.4" stroke-width="1.3" stroke-dasharray="4 3"/>`);
    }
    const ax = (useOrig && !s.isSimulated) ? s.origX : s.curX;
    const ay = (useOrig && !s.isSimulated) ? s.origY : s.curY;
    let d = '';
    for (let k = 0; k < ax.length; k++) {
      if (!Number.isFinite(ax[k]) || !Number.isFinite(ay[k])) continue;
      d += (d ? 'L' : 'M') + `${sx(ax[k]).toFixed(2)} ${sy(ay[k]).toFixed(2)}`;
    }
    if (d) {
      parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${idxs.length === 1 ? 2.3 : 1.9}" stroke-linejoin="round" stroke-linecap="round"/>`);
    }
    if (opts.showPoints) {
      for (let k = 0; k < ax.length; k++) {
        if (!Number.isFinite(ax[k]) || !Number.isFinite(ay[k])) continue;
        parts.push(`<circle cx="${sx(ax[k]).toFixed(2)}" cy="${sy(ay[k]).toFixed(2)}" r="2.2" fill="#ffffff" stroke="${color}" stroke-width="1.2"/>`);
      }
    }
    legendItems.push({ label: s.name, color, width: idxs.length === 1 ? 2.3 : 1.9 });
  }

  // Peak markers
  if (opts.showPeaks !== false && st.peakStats.length > 0) {
    const idxSet = new Set(idxs);
    for (const rec of st.peakStats) {
      if (!idxSet.has(rec.seriesIdx)) continue;
      const px = sx(rec.xVal), py = sy(rec.yVal);
      const col = st.series[rec.seriesIdx]?.color || '#dc2626';
      parts.push(`<polygon points="${px.toFixed(1)},${(py - 5.5).toFixed(1)} ${(px + 5.5).toFixed(1)},${py.toFixed(1)} ${px.toFixed(1)},${(py + 5.5).toFixed(1)} ${(px - 5.5).toFixed(1)},${py.toFixed(1)}" fill="#ffffff" stroke="${col}" stroke-width="1.8"/>`);
      parts.push(`<text x="${px.toFixed(1)}" y="${(py - 9).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#0f172a" font-family="${FONT_STACK}">${escXml(`${rec.groupName}(${rec.xStr})`)}</text>`);
    }
  }
  parts.push(`</g>`);

  if (opts.showLegend !== false) {
    parts.push(renderLegendBox(legendItems, pad.left + pw, pad.top));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${parts.join('\n')}\n</svg>`;
}

function renderLodSvg(session, opts) {
  const rows = (session.lodRows || []).filter(r => r.enabled !== false && Number.isFinite(r.conc) && Number.isFinite(r.yVal));
  if (rows.length < 2) throw new Error('At least 2 valid LOD rows are required for lod plot.');
  const w = Math.max(320, Math.round(Number(opts.width) || 812));
  const h = Math.max(240, Math.round(Number(opts.height) || 705));
  const pad = { top: opts.title ? 34 : 22, right: 24, bottom: 54, left: 84 };

  const xs = rows.map(r => r.conc);
  const yLows = rows.map(r => r.yVal - (Number.isFinite(r.sd) && r.sd > 0 ? r.sd : 0));
  const yHighs = rows.map(r => r.yVal + (Number.isFinite(r.sd) && r.sd > 0 ? r.sd : 0));
  const [xMin, xMax] = Array.isArray(opts.xRange) ? opts.xRange : padRange(Math.min(...xs), Math.max(...xs), 0.08);
  const [yMin, yMax] = Array.isArray(opts.yRange) ? opts.yRange : padRange(Math.min(...yLows), Math.max(...yHighs), 0.1);
  const xLabel = opts.xLabel ?? `浓度 (${session.lodConcUnit || 'μM'})`;
  const yLabel = opts.yLabel ?? '响应信号 Y';

  const { parts, sx, sy, pw, ph } = renderFrameAndAxes(w, h, pad, xMin, xMax, yMin, yMax, xLabel, yLabel, opts.title || 'LOD 线性回归拟合图');
  parts.push(`<defs><clipPath id="lodClip"><rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}"/></clipPath></defs>`);
  parts.push(`<g clip-path="url(#lodClip)">`);

  const fit = session.lodFitResult;
  if (fit && Number.isFinite(fit.slope) && Number.isFinite(fit.intercept)) {
    const x1 = Math.min(...xs), x2 = Math.max(...xs);
    const y1 = fit.slope * x1 + fit.intercept, y2 = fit.slope * x2 + fit.intercept;
    parts.push(`<line x1="${sx(x1).toFixed(2)}" y1="${sy(y1).toFixed(2)}" x2="${sx(x2).toFixed(2)}" y2="${sy(y2).toFixed(2)}" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="6 4"/>`);
  }
  for (const r of rows) {
    const cx = sx(r.conc), cy = sy(r.yVal);
    if (Number.isFinite(r.sd) && r.sd > 0) {
      const yHi = sy(r.yVal + r.sd), yLo = sy(r.yVal - r.sd);
      parts.push(`<line x1="${cx.toFixed(2)}" y1="${yHi.toFixed(2)}" x2="${cx.toFixed(2)}" y2="${yLo.toFixed(2)}" stroke="#4c1d95" stroke-width="1.5"/>`);
      parts.push(`<line x1="${(cx - 5).toFixed(2)}" y1="${yHi.toFixed(2)}" x2="${(cx + 5).toFixed(2)}" y2="${yHi.toFixed(2)}" stroke="#4c1d95" stroke-width="1.5"/>`);
      parts.push(`<line x1="${(cx - 5).toFixed(2)}" y1="${yLo.toFixed(2)}" x2="${(cx + 5).toFixed(2)}" y2="${yLo.toFixed(2)}" stroke="#4c1d95" stroke-width="1.5"/>`);
    }
    parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="5" fill="#7c3aed" stroke="#ffffff" stroke-width="1.5"/>`);
  }
  parts.push(`</g>`);

  if (fit && Number.isFinite(fit.slope)) {
    const sign = fit.intercept >= 0 ? '+' : '-';
    const eq = `y = ${fit.slope.toExponential(3)} x ${sign} ${Math.abs(fit.intercept).toExponential(3)}`;
    const r2Txt = `R² = ${fit.r2.toFixed(5)}   (n = ${fit.n})`;
    const lodTxt = Number.isFinite(fit.lod) ? `LOD (${session.lodFactor || 3}σ/k) = ${fit.lod.toExponential(3)} ${session.lodConcUnit || 'μM'}` : '';
    const boxH = lodTxt ? 68 : 48;
    parts.push(`<g>`);
    parts.push(`<rect x="${pad.left + 12}" y="${pad.top + 12}" width="295" height="${boxH}" rx="5" fill="#ffffff" fill-opacity="0.93" stroke="#cbd5e1" stroke-width="1"/>`);
    parts.push(`<text x="${pad.left + 22}" y="${pad.top + 31}" font-size="11.5" font-weight="600" fill="#0f172a" font-family="${FONT_STACK}">${escXml(eq)}</text>`);
    parts.push(`<text x="${pad.left + 22}" y="${pad.top + 50}" font-size="11.5" fill="#334155" font-family="${FONT_STACK}">${escXml(r2Txt)}</text>`);
    if (lodTxt) parts.push(`<text x="${pad.left + 22}" y="${pad.top + 69}" font-size="11.5" font-weight="600" fill="#dc2626" font-family="${FONT_STACK}">${escXml(lodTxt)}</text>`);
    parts.push(`</g>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${parts.join('\n')}\n</svg>`;
}

function renderErrBarSvg(session, opts) {
  const rows = session.inspectErrBar().filter(r => r.n > 0 && Number.isFinite(r.mean));
  if (!rows.length) throw new Error('No error bar rows available for errbar plot.');
  const w = Math.max(320, Math.round(Number(opts.width) || 812));
  const h = Math.max(240, Math.round(Number(opts.height) || 705));
  const pad = { top: opts.title ? 34 : 22, right: 24, bottom: 58, left: 84 };
  const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;

  let yMin = Infinity, yMax = -Infinity;
  for (const r of rows) {
    const sd = Number.isFinite(r.sd) ? r.sd : 0;
    if (r.mean - sd < yMin) yMin = r.mean - sd;
    if (r.mean + sd > yMax) yMax = r.mean + sd;
  }
  [yMin, yMax] = Array.isArray(opts.yRange) ? opts.yRange : padRange(Math.min(0, yMin), yMax, 0.12);

  const sy = y => pad.top + ph - ((y - yMin) / ((yMax - yMin) || 1)) * ph;
  const yTicks = computeNiceTicks(yMin, yMax, 6);
  const ySpan = yMax - yMin;

  const parts = [];
  parts.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>`);
  parts.push(`<rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}" fill="#ffffff" stroke="#94a3b8" stroke-width="1.2"/>`);
  for (const yt of yTicks) {
    const py = sy(yt);
    if (py < pad.top - 0.5 || py > pad.top + ph + 0.5) continue;
    parts.push(`<line x1="${pad.left}" y1="${py.toFixed(2)}" x2="${pad.left + pw}" y2="${py.toFixed(2)}" stroke="#e2e8f0" stroke-width="0.9"/>`);
    parts.push(`<line x1="${pad.left - 5}" y1="${py.toFixed(2)}" x2="${pad.left}" y2="${py.toFixed(2)}" stroke="#64748b" stroke-width="1.1"/>`);
    parts.push(`<text x="${pad.left - 9}" y="${(py + 4).toFixed(2)}" text-anchor="end" font-size="11.5" fill="#475569" font-family="${FONT_STACK}">${escXml(formatTickVal(yt, ySpan))}</text>`);
  }

  const slotW = pw / rows.length;
  const barW = Math.min(48, Math.max(14, slotW * 0.45));
  const yZero = Math.min(pad.top + ph, Math.max(pad.top, sy(0)));
  rows.forEach((r, idx) => {
    const cx = pad.left + (idx + 0.5) * slotW;
    const cy = sy(r.mean);
    const sd = Number.isFinite(r.sd) ? r.sd : 0;
    const yHi = sy(r.mean + sd), yLo = sy(r.mean - sd);
    const topY = Math.min(cy, yZero), barH = Math.abs(yZero - cy);
    parts.push(`<rect x="${(cx - barW / 2).toFixed(2)}" y="${topY.toFixed(2)}" width="${barW.toFixed(2)}" height="${barH.toFixed(2)}" fill="#3b82f6" fill-opacity="0.72" stroke="#1d4ed8" stroke-width="1.2"/>`);
    if (sd > 0) {
      parts.push(`<line x1="${cx.toFixed(2)}" y1="${yHi.toFixed(2)}" x2="${cx.toFixed(2)}" y2="${yLo.toFixed(2)}" stroke="#0f172a" stroke-width="1.5"/>`);
      parts.push(`<line x1="${(cx - 6).toFixed(2)}" y1="${yHi.toFixed(2)}" x2="${(cx + 6).toFixed(2)}" y2="${yHi.toFixed(2)}" stroke="#0f172a" stroke-width="1.5"/>`);
      parts.push(`<line x1="${(cx - 6).toFixed(2)}" y1="${yLo.toFixed(2)}" x2="${(cx + 6).toFixed(2)}" y2="${yLo.toFixed(2)}" stroke="#0f172a" stroke-width="1.5"/>`);
    }
    parts.push(`<text x="${cx.toFixed(2)}" y="${pad.top + ph + 19}" text-anchor="middle" font-size="11.5" fill="#334155" font-family="${FONT_STACK}">${escXml(r.label)}</text>`);
  });

  if (opts.title) parts.push(`<text x="${(pad.left + pw / 2).toFixed(1)}" y="${Math.max(19, pad.top - 10)}" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a" font-family="${FONT_STACK}">${escXml(opts.title)}</text>`);
  parts.push(`<text x="${(pad.left + pw / 2).toFixed(1)}" y="${h - 14}" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b" font-family="${FONT_STACK}">${escXml(opts.xLabel ?? '条件 / 浓度分组')}</text>`);
  const ly = pad.top + ph / 2;
  const yLabel = opts.yLabel ?? `Mean ± SD (${session.errBarYUnit || 'A'})`;
  parts.push(`<text x="18" y="${ly.toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#1e293b" font-family="${FONT_STACK}" transform="rotate(-90 18 ${ly.toFixed(1)})">${escXml(yLabel)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${parts.join('\n')}\n</svg>`;
}

export function renderPlotSvg(session, options = {}) {
  const view = String(options.view || 'curve').toLowerCase();
  if (view === 'lod') return renderLodSvg(session, options);
  if (view === 'errbar') return renderErrBarSvg(session, options);
  return renderCurveSvg(session, options);
}

function findPythonWithFitz() {
  const candidates = [];
  if (process.env.WKDP_PYTHON) candidates.push(process.env.WKDP_PYTHON);
  if (process.platform === 'win32') {
    candidates.push('D:\\APP\\python.exe', 'python', 'py');
  } else {
    candidates.push('python3', 'python');
  }
  for (const bin of candidates) {
    try {
      if (path.isAbsolute(bin) && !fs.existsSync(bin)) continue;
      const out = execFileSync(bin, ['-c', 'import fitz; print("OK")'], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
      if (out.trim() === 'OK') return bin;
    } catch {}
  }
  return null;
}

let cachedPythonBin = undefined;

/**
 * Batch rasterize SVGs to PNG files using a single local PyMuPDF (fitz) process.
 * @param {Array<{ svg: string, outputPath: string }>} items
 * @param {number} scale DPR multiplier (default 2 -> 1624x1410 for 812x705 SVG)
 */
export function rasterizeSvgsToPng(items, scale = 2) {
  if (!items.length) return [];
  if (cachedPythonBin === undefined) cachedPythonBin = findPythonWithFitz();
  if (!cachedPythonBin) {
    throw new Error('PNG export requires Python with PyMuPDF (fitz) installed (or set WKDP_PYTHON). Use format="svg" for zero-dependency vector export.');
  }
  const s = Math.max(0.5, Math.min(6, Number(scale) || 2));
  const payload = JSON.stringify({
    scale: s,
    items: items.map(it => ({
      outputPath: path.resolve(it.outputPath),
      svgB64: Buffer.from(it.svg, 'utf8').toString('base64')
    }))
  });
  const pyCode = [
    'import sys, json, os, base64, fitz',
    'data = json.loads(sys.stdin.read())',
    'mat = fitz.Matrix(data["scale"], data["scale"])',
    'res = []',
    'for it in data["items"]:',
    '    out = it["outputPath"]',
    '    os.makedirs(os.path.dirname(out), exist_ok=True)',
    '    raw = base64.b64decode(it["svgB64"])',
    '    doc = fitz.open(stream=raw, filetype="svg")',
    '    pix = doc[0].get_pixmap(matrix=mat, alpha=False)',
    '    pix.save(out)',
    '    res.append({"path": out, "width": pix.width, "height": pix.height})',
    '    doc.close()',
    'print(json.dumps(res, ensure_ascii=False))'
  ].join('\n');

  const out = execFileSync(cachedPythonBin, ['-c', pyCode], {
    input: payload,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: Math.max(30000, items.length * 1000)
  });
  return JSON.parse(out.trim());
}
