    /* =========================================================================
       SECTION 6: CANVAS RENDERER (双视图：多曲线视图 & LOD 散点线性拟合视图)
       ========================================================================= */
    const PAD = { left: 74, right: 24, top: 22, bottom: 44 };
    function getPlotRect() {
      const rect = dom.canvas.getBoundingClientRect();
      return { w: rect.width, h: rect.height, x: PAD.left, y: PAD.top, pw: Math.max(10, rect.width - PAD.left - PAD.right), ph: Math.max(10, rect.height - PAD.top - PAD.bottom) };
    }
    function dataToPx(dx, dy, pr, v = AppState.view) {
      return { x: pr.x + ((dx - v.xMin) / ((v.xMax - v.xMin) || 1)) * pr.pw, y: pr.y + pr.ph - ((dy - v.yMin) / ((v.yMax - v.yMin) || 1)) * pr.ph };
    }
    function pxToData(px, py, pr, v = AppState.view) {
      return { x: v.xMin + ((px - pr.x) / pr.pw) * (v.xMax - v.xMin), y: v.yMin + ((pr.y + pr.ph - py) / pr.ph) * (v.yMax - v.yMin) };
    }
    function niceTicks(min, max, targetCount = 6) {
      const span = max - min; if (!(span > 0) || !Number.isFinite(span)) return [min];
      const rawStep = span / targetCount, pow10 = Math.pow(10, Math.floor(Math.log10(rawStep))), norm = rawStep / pow10;
      const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * pow10;
      const ticks = []; for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) { ticks.push(Math.abs(v) < step * 1e-9 ? 0 : v); if (ticks.length > 30) break; }
      return ticks;
    }
    function formatTick(v) {
      if (Number.isNaN(v)) return '--';
      if (Math.abs(v) >= 1e5 || (Math.abs(v) > 0 && Math.abs(v) < 1e-3)) return v.toExponential(2);
      return Number(v.toPrecision(6)).toString();
    }

    function fitViewToData() {
      const vis = AppState.series.filter(s => s.visible), targets = vis.length > 0 ? vis : AppState.series;
      if (targets.length === 0) return;
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
      for (const s of targets) {
        for (let i = 0; i < s.origX.length; i++) {
          for (const x of [s.origX[i], s.curX[i]]) if (!Number.isNaN(x)) { if (x < xMin) xMin = x; if (x > xMax) xMax = x; }
          for (const y of [s.origY[i], s.curY[i]]) if (!Number.isNaN(y)) { if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
        }
      }
      if (!Number.isFinite(xMin)) { xMin = 0; xMax = 1; } if (!Number.isFinite(yMin)) { yMin = 0; yMax = 1; }
      const xPad = (xMax - xMin) * 0.04 || 1, yPad = (yMax - yMin) * 0.08 || 1;
      AppState.view = { xMin: xMin - xPad, xMax: xMax + xPad, yMin: yMin - yPad, yMax: yMax + yPad };
    }

    function drawPolyline(ctx, xArr, yArr, pr) {
      ctx.beginPath(); let penDown = false;
      for (let i = 0; i < xArr.length; i++) {
        if (Number.isNaN(xArr[i]) || Number.isNaN(yArr[i])) { penDown = false; continue; }
        const pt = dataToPx(xArr[i], yArr[i], pr);
        if (!penDown) { ctx.moveTo(pt.x, pt.y); penDown = true; } else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    /** 绘制 LOD 校准曲线散点图与线性拟合直线（支持单目标精调 + 多目标同框多曲线对比） */
    function renderLodScatterPlot(ctx, pr) {
      const groups = getDistinctCalcGroups('lod');
      const isMultiAll = groups.length >= 2 && AppState.activeCalcGroup === 'ALL';
      const activeG = (groups.length >= 2 && AppState.activeCalcGroup !== 'ALL' && groups.includes(AppState.activeCalcGroup)) ? AppState.activeCalcGroup : null;
      const scopedRows = activeG ? AppState.lodRows.filter(r => inferGroupAndCondFromRow(r).group === activeG) : AppState.lodRows;
      const validRows = scopedRows.filter(r => !Number.isNaN(r.conc) && !Number.isNaN(r.yVal));
      if (validRows.length === 0) {
        ctx.fillStyle = '#64748b'; ctx.font = '14px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('请在左侧点击“从峰统计导入 Y”或“粘贴 C,Y”，并填好浓度 C 后自动绘制散点拟合图', pr.w / 2, pr.h / 2);
        return;
      }
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
      for (const r of validRows) {
        const sd = (Number.isFinite(r.sd) && r.sd > 0) ? r.sd : 0;
        if (r.conc < xMin) xMin = r.conc; if (r.conc > xMax) xMax = r.conc;
        if (r.yVal - sd < yMin) yMin = r.yVal - sd; if (r.yVal + sd > yMax) yMax = r.yVal + sd;
      }
      const xp = (xMax - xMin) * 0.12 || 1, yp = (yMax - yMin) * 0.14 || 1;
      const v = { xMin: xMin - xp, xMax: xMax + xp, yMin: yMin - yp, yMax: yMax + yp };

      AppState.lodLastView = { v, pr, canvas: ctx.canvas };

      const xTicks = niceTicks(v.xMin, v.xMax, Math.max(4, Math.floor(pr.pw / 110)));
      const yTicks = niceTicks(v.yMin, v.yMax, Math.max(4, Math.floor(pr.ph / 75)));
      ctx.strokeStyle = '#edf1f7'; ctx.lineWidth = 1; ctx.beginPath();
      for (const xt of xTicks) { const px = dataToPx(xt, 0, pr, v).x; ctx.moveTo(px, pr.y); ctx.lineTo(px, pr.y + pr.ph); }
      for (const yt of yTicks) { const py = dataToPx(0, yt, pr, v).y; ctx.moveTo(pr.x, py); ctx.lineTo(pr.x + pr.pw, py); }
      ctx.stroke();

      ctx.save(); ctx.beginPath(); ctx.rect(pr.x, pr.y, pr.pw, pr.ph); ctx.clip();

      const groupColorMap = new Map();
      groups.forEach((g, idx) => groupColorMap.set(g, MULTI_TARGET_PALETTE[idx % MULTI_TARGET_PALETTE.length]));
      const multiFits = Array.isArray(AppState.lodMultiFitResults) ? AppState.lodMultiFitResults : [];

      const fit = AppState.lodFitResult;
      const endLabels = [];
      if (isMultiAll && multiFits.length > 0) {
        for (const mf of multiFits) {
          if (!mf.fit) continue;
          const enCs = mf.rows.filter(r => r.enabled && Number.isFinite(r.conc) && Number.isFinite(r.yVal)).map(r => r.conc);
          if (enCs.length < 2) continue;
          const cx0 = Math.min(...enCs), cx1 = Math.max(...enCs);
          const p0 = dataToPx(cx0, mf.fit.slope * cx0 + mf.fit.intercept, pr, v);
          const p1 = dataToPx(cx1, mf.fit.slope * cx1 + mf.fit.intercept, pr, v);
          ctx.strokeStyle = mf.color; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          endLabels.push({ x: p1.x, y: p1.y, text: mf.group, color: mf.color });
        }
      } else if (fit) {
        if (fit.piecewise && fit.seg1 && fit.seg2) {
          const pSplit = dataToPx(fit.splitConc, 0, pr, v);
          ctx.save();
          ctx.strokeStyle = 'rgba(100,116,139,0.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(pSplit.x, pr.y); ctx.lineTo(pSplit.x, pr.y + pr.ph); ctx.stroke();
          ctx.restore();
          const a0 = dataToPx(fit.seg1.cMin, fit.seg1.slope * fit.seg1.cMin + fit.seg1.intercept, pr, v);
          const a1 = dataToPx(fit.seg1.cMax, fit.seg1.slope * fit.seg1.cMax + fit.seg1.intercept, pr, v);
          ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
          const b0 = dataToPx(fit.seg2.cMin, fit.seg2.slope * fit.seg2.cMin + fit.seg2.intercept, pr, v);
          const b1 = dataToPx(fit.seg2.cMax, fit.seg2.slope * fit.seg2.cMax + fit.seg2.intercept, pr, v);
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
        } else {
          const enabledCs = validRows.filter(r => r.enabled).map(r => r.conc);
          const cx0 = Math.min(...enabledCs), cx1 = Math.max(...enabledCs);
          const p0 = dataToPx(cx0, fit.slope * cx0 + fit.intercept, pr, v);
          const p1 = dataToPx(cx1, fit.slope * cx1 + fit.intercept, pr, v);
          ctx.strokeStyle = activeG ? (groupColorMap.get(activeG) || '#e11d48') : '#e11d48'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
      }

      AppState.lodScatterHitPoints = [];
      const dragUid = AppState.lodDragState ? AppState.lodDragState.row.uid : null;
      for (const r of validRows) {
        const gName = inferGroupAndCondFromRow(r).group;
        const ptColor = isMultiAll ? (groupColorMap.get(gName) || '#7c3aed') : (activeG ? (groupColorMap.get(activeG) || '#7c3aed') : '#7c3aed');
        const pt = dataToPx(r.conc, r.yVal, pr, v);
        const isHov = r.uid === AppState.lodHoverUid || r.uid === dragUid;
        AppState.lodScatterHitPoints.push({ uid: r.uid, x: pt.x, y: pt.y, row: r });
        if (r.uid === dragUid) {
          ctx.save();
          ctx.strokeStyle = 'rgba(245,158,11,0.75)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(pr.x, pt.y); ctx.lineTo(pr.x + pr.pw, pt.y); ctx.stroke();
          ctx.restore();
        }
        if (Number.isFinite(r.sd) && r.sd > 0) {
          const pyHi = dataToPx(r.conc, r.yVal + r.sd, pr, v).y;
          const pyLo = dataToPx(r.conc, r.yVal - r.sd, pr, v).y;
          ctx.save();
          ctx.strokeStyle = r.enabled ? ptColor : '#94a3b8';
          ctx.lineWidth = r.enabled ? 1.5 : 1.1;
          if (!r.enabled) ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(pt.x, pyHi); ctx.lineTo(pt.x, pyLo);
          ctx.moveTo(pt.x - 5, pyHi); ctx.lineTo(pt.x + 5, pyHi);
          ctx.moveTo(pt.x - 5, pyLo); ctx.lineTo(pt.x + 5, pyLo);
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath(); ctx.arc(pt.x, pt.y, isHov ? 7.5 : (r.enabled ? 5.5 : 4.5), 0, Math.PI * 2);
        ctx.fillStyle = r.uid === dragUid ? '#f59e0b' : (r.enabled ? ptColor : '#cbd5e1');
        ctx.fill();
        ctx.lineWidth = isHov ? 2.5 : 1.8; ctx.strokeStyle = isHov ? '#f59e0b' : (r.enabled ? '#ffffff' : '#64748b'); ctx.stroke();
      }
      const tipUid = dragUid !== null ? dragUid : AppState.lodHoverUid;
      if (tipUid !== null) {
        const hp = AppState.lodScatterHitPoints.find(p => p.uid === tipUid);
        if (hp) {
          const r = hp.row;
          const gName = inferGroupAndCondFromRow(r).group;
          const rowFit = isMultiAll ? (multiFits.find(m => m.group === gName)?.fit || null) : fit;
          const yHat = evalLodYHat(rowFit, r.conc);
          const res = Number.isFinite(yHat) ? (r.yVal - yHat) : NaN;
          const sdTxt = (Number.isFinite(r.sd) && r.sd > 0) ? ` ± ${formatScientificNice(r.sd)}` : '';
          const actTxt = dragUid !== null ? '拖动中·松手定稿' : (AppState.plotView === 'split' ? '上下拖调峰 · 单击定位 · 双击剔除' : `上下拖调峰 · 单击${r.enabled ? '剔除' : '恢复'}`);
          const prefix = gName ? `[${gName}] ` : '';
          const tip = `${prefix}C=${r.conc}, Y=${formatScientificNice(r.yVal)}${sdTxt}${Number.isFinite(res) ? `, 残差=${formatScientificNice(res)}` : ''} (${actTxt})`;
          ctx.font = '11px Consolas, "Microsoft YaHei", sans-serif';
          const tw = ctx.measureText(tip).width + 14;
          const tx = Math.min(pr.x + pr.pw - tw - 6, Math.max(pr.x + 6, hp.x + 10));
          const ty = Math.max(pr.y + 6, hp.y - 28);
          ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.fillRect(tx, ty, tw, 22);
          ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(tip, tx + 7, ty + 11);
        }
      }

      if (isMultiAll && endLabels.length > 0) {
        drawNonOverlappingCurveLabels(ctx, endLabels, pr);
      }
      if (isMultiAll && multiFits.length > 0) {
        ctx.font = '600 11px Consolas, "Microsoft YaHei", sans-serif';
        const lines = multiFits.map(mf => {
          if (!mf.fit) return { color: mf.color, text: `${mf.group}: 有效点数不足` };
          const sgn = mf.fit.intercept >= 0 ? '+' : '-';
          const lodPart = Number.isFinite(mf.lod) ? `  LOD=${formatScientificNice(mf.lod)}${AppState.lodConcUnit}` : '';
          return {
            color: mf.color,
            text: `${mf.group}: I = ${formatScientificNice(mf.fit.slope)}C ${sgn} ${formatScientificNice(Math.abs(mf.fit.intercept))}   R²=${mf.fit.r2.toFixed(4)}${lodPart}`
          };
        });
        const maxW = Math.max(...lines.map(l => ctx.measureText(l.text).width), 160);
        const bx = pr.x + 10, by = pr.y + 10, bw = Math.min(pr.pw - 20, maxW + 26), bh = lines.length * 19 + 14;
        ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.2;
        ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        lines.forEach((ln, idx) => {
          ctx.fillStyle = ln.color;
          ctx.fillRect(bx + 8, by + 11 + idx * 19, 10, 3);
          ctx.fillText(ln.text, bx + 22, by + 7 + idx * 19);
        });
      } else if (fit) {
        ctx.font = '600 11.5px Consolas, "Microsoft YaHei", sans-serif';
        if (fit.piecewise && fit.seg1 && fit.seg2) {
          const s1 = fit.seg1.intercept >= 0 ? '+' : '-';
          const s2 = fit.seg2.intercept >= 0 ? '+' : '-';
          const l1 = `低段[${fit.seg1.cMin}~${fit.seg1.cMax}]: Y=${formatScientificNice(fit.seg1.slope)}C ${s1} ${formatScientificNice(Math.abs(fit.seg1.intercept))}  R₁²=${fit.seg1.r2.toFixed(4)}`;
          const l2 = `高段[${fit.seg2.cMin}~${fit.seg2.cMax}]: Y=${formatScientificNice(fit.seg2.slope)}C ${s2} ${formatScientificNice(Math.abs(fit.seg2.intercept))}  R₂²=${fit.seg2.r2.toFixed(4)}`;
          const l3 = Number.isFinite(fit.lod)
            ? `LOD(低段 ${AppState.lodFactor}σ/S₁) = ${formatScientificNice(fit.lod)} ${AppState.lodConcUnit}`
            : '请先在左侧选择或输入 σ 以计算低段 LOD';
          const bw = Math.min(pr.pw - 16, Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width, ctx.measureText(l3).width) + 20);
          const bx = pr.x + 10, by = pr.y + 10, bh = 68;
          ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 1.2;
          ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = '#be123c'; ctx.fillText(l1, bx + 10, by + 8);
          ctx.fillStyle = '#0369a1'; ctx.fillText(l2, bx + 10, by + 27);
          ctx.fillStyle = '#7c3aed'; ctx.fillText(l3, bx + 10, by + 46);
        } else {
          const sign = fit.intercept >= 0 ? '+' : '-';
          const line1 = `Y = ${formatScientificNice(fit.slope)} · C ${sign} ${formatScientificNice(Math.abs(fit.intercept))}`;
          const line2 = `R² = ${fit.r2.toFixed(5)}   (N = ${fit.n})`;
          const line3 = Number.isFinite(fit.lod)
            ? `LOD (${AppState.lodFactor}σ/S) = ${formatScientificNice(fit.lod)} ${AppState.lodConcUnit}`
            : '请先在左侧选择或输入 σ 以计算 LOD';
          const bw = Math.min(pr.pw - 16, Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width, ctx.measureText(line3).width) + 24);
          const bx = pr.x + 12, by = pr.y + 10, bh = 68;
          ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 1.2;
          ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillStyle = '#1e293b'; ctx.fillText(line1, bx + 10, by + 8);
          ctx.fillStyle = fit.r2 >= 0.995 ? '#15803d' : (fit.r2 >= 0.99 ? '#c2410c' : '#dc2626');
          ctx.fillText(line2, bx + 10, by + 27);
          ctx.fillStyle = '#7c3aed'; ctx.fillText(line3, bx + 10, by + 46);
        }
      }
      ctx.restore();

      // 坐标轴与标题
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.strokeRect(pr.x, pr.y, pr.pw, pr.ph);
      ctx.fillStyle = '#475569'; ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const xt of xTicks) { const px = dataToPx(xt, 0, pr, v).x; ctx.beginPath(); ctx.moveTo(px, pr.y + pr.ph); ctx.lineTo(px, pr.y + pr.ph + 4); ctx.stroke(); ctx.fillText(formatTick(xt), px, pr.y + pr.ph + 6); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const yt of yTicks) { const py = dataToPx(0, yt, pr, v).y; ctx.beginPath(); ctx.moveTo(pr.x - 4, py); ctx.lineTo(pr.x, py); ctx.stroke(); ctx.fillText(formatTick(yt), pr.x - 7, py); }
      ctx.fillStyle = '#1e293b'; ctx.font = '600 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(`Concentration C (${AppState.lodConcUnit})`, pr.x + pr.pw / 2, pr.h - 4);
      ctx.save(); ctx.translate(14, pr.y + pr.ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('Peak Response Y', 0, 0); ctx.restore();
    }

    /** 从曲线名称提取条件/浓度基准名（自动剥离 [模拟_k]、-1、_1、#1、(1)、平行1、rep1 等平行后缀） */
    function extractConditionNameFromSeries(name) {
      let s = String(name || '').trim();
      s = s.replace(/\[(?:平行|模拟)[_\-\s]*\d+\]$/i, '').trim();
      s = s.replace(/(?:[_\-\s#]+(?:平行|rep|run|trial|test)?\s*\d+|\(\d+\)|（\d+）)$/i, '').trim();
      return s || String(name || '').trim();
    }

    function computeErrBarRowStats(values, scale = AppState.errBarScale) {
      const k = Number(scale) || 1;
      const valid = (values || []).map(v => Number(v) * k).filter(v => Number.isFinite(v));
      const n = valid.length;
      if (n === 0) return { n: 0, mean: NaN, sd: NaN, rsd: NaN, scaled: [] };
      const mean = valid.reduce((a, b) => a + b, 0) / n;
      if (n === 1) return { n: 1, mean, sd: 0, rsd: 0, scaled: valid };
      const variance = valid.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
      const sd = Math.sqrt(variance);
      const rsd = Math.abs(mean) > 1e-24 ? (sd / Math.abs(mean)) * 100 : 0;
      return { n, mean, sd, rsd, scaled: valid };
    }

    function buildErrBarMatrix() {
      const maxRep = Math.max(1, ...AppState.errBarRows.map(r => (r.values || []).length));
      const unit = AppState.errBarYUnit || 'A';
      const header = ['条件/X'];
      for (let k = 1; k <= maxRep; k++) header.push(`平行${k} (${unit})`);
      header.push('样本数 n', `均值 Mean (${unit})`, `标准偏差 SD [yEr±] (${unit})`, 'RSD (%)');
      const strMatrix = [], numMatrix = [];
      for (const row of AppState.errBarRows) {
        const st = computeErrBarRowStats(row.values, AppState.errBarScale);
        const sRow = [row.label], nRow = [Number.isFinite(Number(row.label)) ? Number(row.label) : NaN];
        for (let k = 0; k < maxRep; k++) {
          const rawV = row.values && k < row.values.length ? Number(row.values[k]) * (Number(AppState.errBarScale) || 1) : NaN;
          sRow.push(Number.isFinite(rawV) ? formatScientificNice(rawV) : '');
          nRow.push(rawV);
        }
        sRow.push(
          String(st.n),
          Number.isFinite(st.mean) ? formatScientificNice(st.mean) : '',
          Number.isFinite(st.sd) ? formatScientificNice(st.sd) : '',
          Number.isFinite(st.rsd) ? st.rsd.toFixed(2) : ''
        );
        nRow.push(st.n, st.mean, st.sd, st.rsd);
        strMatrix.push(sRow); numMatrix.push(nRow);
      }
      return { headerMatrix: [header], strMatrix, numMatrix };
    }

    function buildErrBarOriginMatrix() {
      const unit = AppState.errBarYUnit || 'A';
      const groups = getDistinctCalcGroups('errbar');
      if (groups.length >= 2) {
        const header = [`浓度/条件 (${AppState.lodConcUnit || 'X'})`];
        groups.forEach(g => { header.push(`${g}_Mean (${unit})`, `${g}_SD (${unit})`); });
        const condOrder = [], condMap = new Map();
        for (const row of AppState.errBarRows) {
          const info = inferGroupAndCondFromRow(row);
          const ck = Number.isFinite(info.concNum) ? String(info.concNum) : info.cond;
          if (!condMap.has(ck)) {
            condMap.set(ck, { xVal: Number.isFinite(info.concNum) ? info.concNum : NaN, label: info.cond, byGroup: new Map() });
            condOrder.push(ck);
          }
          condMap.get(ck).byGroup.set(info.group, computeErrBarRowStats(row.values, AppState.errBarScale));
        }
        const sortedEntries = condOrder.map(k => condMap.get(k)).sort((a, b) => {
          if (Number.isFinite(a.xVal) && Number.isFinite(b.xVal)) return a.xVal - b.xVal;
          return 0;
        });
        const strMatrix = sortedEntries.map(ent => {
          const line = [Number.isFinite(ent.xVal) ? String(ent.xVal) : ent.label];
          for (const g of groups) {
            const st = ent.byGroup.get(g);
            line.push(
              (st && Number.isFinite(st.mean)) ? formatScientificNice(st.mean) : '',
              (st && Number.isFinite(st.sd)) ? formatScientificNice(st.sd) : ''
            );
          }
          return line;
        });
        return { headerMatrix: [header], strMatrix };
      }
      const header = ['条件/X', `Mean (${unit})`, `SD [yEr±] (${unit})`];
      const strMatrix = [];
      for (const row of AppState.errBarRows) {
        const st = computeErrBarRowStats(row.values, AppState.errBarScale);
        strMatrix.push([
          row.label,
          Number.isFinite(st.mean) ? formatScientificNice(st.mean) : '',
          Number.isFinite(st.sd) ? formatScientificNice(st.sd) : ''
        ]);
      }
      return { headerMatrix: [header], strMatrix };
    }

    function renderErrBarPlot(ctx, pr) {
      const allGroups = getDistinctCalcGroups('errbar');
      const isMulti = allGroups.length >= 2;
      const activeG = (isMulti && AppState.activeCalcGroup !== 'ALL' && allGroups.includes(AppState.activeCalcGroup)) ? AppState.activeCalcGroup : null;
      const rows = AppState.errBarRows.map(r => {
        const info = inferGroupAndCondFromRow(r);
        return { row: r, uid: r.uid, label: r.label, group: info.group || '默认', cond: info.cond, concNum: info.concNum, st: computeErrBarRowStats(r.values, AppState.errBarScale) };
      }).filter(o => o.st.n >= 1 && (!activeG || o.group === activeG));

      AppState.errBarHitPoints = [];
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1; ctx.strokeRect(pr.x, pr.y, pr.pw, pr.ph);
      if (rows.length === 0) {
        AppState.errBarLastView = null;
        ctx.fillStyle = '#94a3b8'; ctx.font = '14px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('误差棒预览：点击左侧「从峰统计导入」或「粘贴平行数据」自动计算并绘图', pr.w / 2, pr.h / 2);
        return;
      }

      const seriesOrder = [], seriesMap = new Map();
      for (const o of rows) {
        if (!seriesMap.has(o.group)) { seriesMap.set(o.group, []); seriesOrder.push(o.group); }
        seriesMap.get(o.group).push(o);
      }
      const allNumX = rows.every(r => Number.isFinite(r.concNum));
      const catLabels = [];
      if (!allNumX) {
        for (const o of rows) if (!catLabels.includes(o.cond)) catLabels.push(o.cond);
      }
      const seriesList = seriesOrder.map((g, idx) => {
        const items = seriesMap.get(g).slice();
        if (allNumX) items.sort((a, b) => a.concNum - b.concNum);
        const pts = items.map(o => ({ ...o, xVal: allNumX ? o.concNum : (catLabels.indexOf(o.cond) + 1) }));
        const gColorIdx = allGroups.indexOf(g);
        const color = isMulti ? MULTI_TARGET_PALETTE[(gColorIdx >= 0 ? gColorIdx : idx) % MULTI_TARGET_PALETTE.length] : '#7c3aed';
        return { group: g, color, items: pts };
      });

      const allPts = seriesList.flatMap(s => s.items);
      let xMin = Math.min(...allPts.map(p => p.xVal)), xMax = Math.max(...allPts.map(p => p.xVal));
      let yMin = Math.min(...allPts.map(p => p.st.mean - (p.st.sd || 0))), yMax = Math.max(...allPts.map(p => p.st.mean + (p.st.sd || 0)));
      const dx = Math.max((xMax - xMin) * 0.14, allNumX ? 0.5 : 0.6), dy = Math.max((yMax - yMin) * 0.16, Math.abs(yMax) * 0.1 || 1);
      xMin -= dx; xMax += dx; yMin -= dy; yMax += dy;
      if (AppState.errBarDragState && AppState.errBarDragState.viewSnap) {
        const sv = AppState.errBarDragState.viewSnap.v;
        xMin = sv.xMin; xMax = sv.xMax; yMin = sv.yMin; yMax = sv.yMax;
      }
      AppState.errBarLastView = { v: { xMin, xMax, yMin, yMax }, pr: { ...pr } };
      const toPx = (x, y) => ({ x: pr.x + ((x - xMin) / (xMax - xMin)) * pr.pw, y: pr.y + (1 - (y - yMin) / (yMax - yMin)) * pr.ph });

      const yTicks = niceTicks(yMin, yMax, 6);
      const xTicks = allNumX ? niceTicks(xMin, xMax, Math.max(4, Math.floor(pr.pw / 95))) : [];
      ctx.strokeStyle = '#edf1f7'; ctx.lineWidth = 1; ctx.beginPath();
      for (const yt of yTicks) { const py = toPx(xMin, yt).y; ctx.moveTo(pr.x, py); ctx.lineTo(pr.x + pr.pw, py); }
      for (const xt of xTicks) { const px = toPx(xt, yMin).x; ctx.moveTo(px, pr.y); ctx.lineTo(px, pr.y + pr.ph); }
      ctx.stroke();

      const dragUid = AppState.errBarDragState ? AppState.errBarDragState.row.uid : null;
      const hoverUid = AppState.errBarHoverUid;

      ctx.save(); ctx.beginPath(); ctx.rect(pr.x, pr.y, pr.pw, pr.ph); ctx.clip();
      let activeTip = null;
      const errEndLabels = [];
      for (const ser of seriesList) {
        ctx.strokeStyle = ser.color; ctx.lineWidth = 2; ctx.beginPath();
        ser.items.forEach((r, i) => { const pt = toPx(r.xVal, r.st.mean); if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
        ctx.stroke();
        if (seriesList.length >= 2 && ser.items.length > 0) {
          const lastItem = ser.items[ser.items.length - 1];
          const lastPt = toPx(lastItem.xVal, lastItem.st.mean);
          errEndLabels.push({ x: lastPt.x, y: lastPt.y, text: ser.group, color: ser.color });
        }

        ser.items.forEach(r => {
          const pt = toPx(r.xVal, r.st.mean);
          const ptTop = toPx(r.xVal, r.st.mean + (r.st.sd || 0));
          const ptBot = toPx(r.xVal, r.st.mean - (r.st.sd || 0));
          const isActive = (r.uid === dragUid || r.uid === hoverUid);
          ctx.strokeStyle = isActive ? ser.color : '#475569'; ctx.lineWidth = isActive ? 2.0 : 1.5;
          ctx.beginPath();
          ctx.moveTo(pt.x, ptTop.y); ctx.lineTo(pt.x, ptBot.y);
          ctx.moveTo(pt.x - 5, ptTop.y); ctx.lineTo(pt.x + 5, ptTop.y);
          ctx.moveTo(pt.x - 5, ptBot.y); ctx.lineTo(pt.x + 5, ptBot.y);
          ctx.stroke();
          if (isActive) {
            ctx.beginPath(); ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(124,58,237,0.16)'; ctx.fill();
          }
          ctx.beginPath(); ctx.arc(pt.x, pt.y, isActive ? 6.2 : 4.6, 0, Math.PI * 2);
          ctx.fillStyle = ser.color; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#fff'; ctx.stroke();
          AppState.errBarHitPoints.push({ uid: r.uid, row: r.row, x: pt.x, y: pt.y, mean: r.st.mean, sd: r.st.sd || 0, rsd: r.st.rsd });
          if (isActive) activeTip = { r, pt, color: ser.color };
        });
      }

      if (seriesList.length >= 2) {
        drawNonOverlappingCurveLabels(ctx, errEndLabels, pr);
        ctx.font = '600 11.5px "Microsoft YaHei", sans-serif';
        const maxLw = Math.max(...seriesList.map(s => ctx.measureText(s.group).width), 42);
        const lx = pr.x + 12, ly = pr.y + 10, lw = maxLw + 36, lh = seriesList.length * 20 + 12;
        ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
        ctx.fillRect(lx, ly, lw, lh); ctx.strokeRect(lx, ly, lw, lh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        seriesList.forEach((ser, idx) => {
          const cy = ly + 16 + idx * 20;
          ctx.strokeStyle = ser.color; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(lx + 8, cy); ctx.lineTo(lx + 24, cy); ctx.stroke();
          ctx.fillStyle = ser.color; ctx.beginPath(); ctx.arc(lx + 16, cy, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.fillText(ser.group, lx + 30, cy);
        });
      }

      if (activeTip) {
        const { r, pt } = activeTip;
        const prefix = isMulti ? `[${r.group}] ` : '';
        const tipTxt = `${prefix}${r.cond}: ${formatScientificNice(r.st.mean)} ± ${formatScientificNice(r.st.sd || 0)} (上下拖动调峰高)`;
        ctx.font = '600 11px Consolas, "Microsoft YaHei", sans-serif';
        const tw = ctx.measureText(tipTxt).width + 14;
        const bx = Math.max(pr.x + 4, Math.min(pr.x + pr.pw - tw - 4, pt.x - tw / 2));
        const by = (pt.y - 30 >= pr.y + 4) ? (pt.y - 30) : (pt.y + 14);
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        ctx.fillRect(bx, by, tw, 22);
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(tipTxt, bx + 7, by + 11);
      }
      ctx.restore();

      ctx.fillStyle = '#475569'; ctx.font = '11px Consolas, "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const yt of yTicks) { const py = toPx(xMin, yt).y; ctx.fillText(formatTick(yt), pr.x - 7, py); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      if (allNumX) {
        for (const xt of xTicks) {
          const px = toPx(xt, yMin).x;
          ctx.beginPath(); ctx.moveTo(px, pr.y + pr.ph); ctx.lineTo(px, pr.y + pr.ph + 4); ctx.stroke();
          ctx.fillText(formatTick(xt), px, pr.y + pr.ph + 6);
        }
      } else {
        catLabels.forEach((lbl, i) => { const px = toPx(i + 1, yMin).x; ctx.fillText(lbl.slice(0, 12), px, pr.y + pr.ph + 7); });
      }
      ctx.fillStyle = '#334155'; ctx.font = '600 12px "Microsoft YaHei", sans-serif';
      ctx.fillText(allNumX ? `Concentration C (${AppState.lodConcUnit || 'μM'})` : '条件 / 浓度 (X)', pr.x + pr.pw / 2, pr.y + pr.ph + 26);
      ctx.save(); ctx.translate(18, pr.y + pr.ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
      ctx.fillText(`Peak Mean ± SD (${AppState.errBarYUnit || 'A'})`, 0, 0); ctx.restore();
      ctx.fillStyle = '#6d28d9'; ctx.font = '600 11.5px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('Error bars = Mean ± SD (STDEV.S, n-1) · 上下拖动散点实时调曲线峰高', pr.x + pr.pw - 10, pr.y + 8);
    }

    function renderSplitLodPane() {
      if (AppState.plotView !== 'split' || !dom.splitLodCanvas) return;
      const canvas = dom.splitLodCanvas;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 10 || rect.height <= 10) return;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, rect.width, rect.height);
      const padL = Math.min(68, Math.max(54, rect.width * 0.14));
      const pr = { w: rect.width, h: rect.height, x: padL, y: 16, pw: Math.max(10, rect.width - padL - 16), ph: Math.max(10, rect.height - 54) };
      renderLodScatterPlot(ctx, pr);
      updateSplitR2Badge();
    }

    function renderPlot() {
      const canvas = dom.canvas, pr = getPlotRect();
      if (pr.w <= 0 || pr.h <= 0) return;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(pr.w * dpr) || canvas.height !== Math.round(pr.h * dpr)) {
        canvas.width = Math.round(pr.w * dpr); canvas.height = Math.round(pr.h * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, pr.w, pr.h);

      // 按当前 plotView 渲染对应画布（支持顶部快捷按钮与右侧标签页双向自动联动）
      if (AppState.plotView === 'lod') {
        renderLodScatterPlot(ctx, pr);
        return;
      }
      if (AppState.plotView === 'errbar') {
        renderErrBarPlot(ctx, pr);
        return;
      }
      if (AppState.plotView === 'split') {
        renderSplitLodPane();
      }

      const n = getRowCount(), activeS = getActiveSeries();
      if (n === 0 || !activeS) {
        ctx.fillStyle = '#94a3b8'; ctx.font = '14px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('暂无数据：点击上方“导入数据”或直接拖入 CSV / TXT 文件', pr.w / 2, pr.h / 2);
        return;
      }

      const xTicks = niceTicks(AppState.view.xMin, AppState.view.xMax, Math.max(4, Math.floor(pr.pw / 110)));
      const yTicks = niceTicks(AppState.view.yMin, AppState.view.yMax, Math.max(4, Math.floor(pr.ph / 75)));
      ctx.strokeStyle = '#edf1f7'; ctx.lineWidth = 1; ctx.beginPath();
      for (const xt of xTicks) { const px = dataToPx(xt, 0, pr).x; ctx.moveTo(px, pr.y); ctx.lineTo(px, pr.y + pr.ph); }
      for (const yt of yTicks) { const py = dataToPx(0, yt, pr).y; ctx.moveTo(pr.x, py); ctx.lineTo(pr.x + pr.pw, py); }
      ctx.stroke();

      ctx.save(); ctx.beginPath(); ctx.rect(pr.x, pr.y, pr.pw, pr.ph); ctx.clip();

      // 1) 框选高亮
      const viewMode = AppState.compareViewMode || 'normal';
      const isOrigCompare = viewMode !== 'normal';
      const hideAnno = Boolean(AppState.hideAnnotations) || isOrigCompare;
      if (!isOrigCompare && AppState.dragState && ['erase', 'smooth', 'peak_select', 'peak_tilt_select', 'peak_sym_select', 'brush_scale_select', 'brush_fit_select', 'merge_select', 'move_select', 'bl_zone', 'bl_region', 'global_brush', 'sim_zone', 'stat_box', 'sigma_box'].includes(AppState.dragState.type)) {
        const left = Math.min(AppState.dragState.xPxStart, AppState.dragState.xPxEnd);
        const width = Math.abs(AppState.dragState.xPxEnd - AppState.dragState.xPxStart);
        const is2D = AppState.dragState.type === 'smooth';
        const top = is2D ? Math.min(AppState.dragState.yPxStart, AppState.dragState.yPxEnd) : pr.y;
        const height = is2D ? Math.abs(AppState.dragState.yPxEnd - AppState.dragState.yPxStart) : pr.ph;
        const colorMap = {
          erase: ['rgba(225,29,72,0.10)', 'rgba(225,29,72,0.7)'],
          smooth: ['rgba(5,150,105,0.12)', 'rgba(5,150,105,0.85)'],
          peak_select: ['rgba(147,51,234,0.12)', 'rgba(147,51,234,0.75)'],
          peak_tilt_select: ['rgba(79,70,229,0.13)', 'rgba(79,70,229,0.85)'],
          peak_sym_select: ['rgba(14,165,233,0.13)', 'rgba(14,165,233,0.85)'],
          brush_scale_select: ['rgba(16,185,129,0.13)', 'rgba(5,150,105,0.85)'],
          brush_fit_select: ['rgba(234,88,12,0.13)', 'rgba(234,88,12,0.85)'],
          merge_select: (() => {
            const ds = AppState.dragState;
            if (!AppState.mergeSegments || AppState.mergeSegments.length === 0) return ['rgba(15,118,110,0.12)', 'rgba(15,118,110,0.85)'];
            const { ordered } = evaluateMergeSeams(AppState.mergeSegments);
            const last = ordered[ordered.length - 1];
            const xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
            const xMinSel = Math.min(ds.xDataStart, xEndData);
            const gap = xMinSel - last.xMax;
            const tol = Math.max(1e-6, last.avgStep * 1.6);
            return Math.abs(gap) <= tol
              ? ['rgba(22,163,74,0.15)', 'rgba(22,163,74,0.92)']
              : ['rgba(220,38,38,0.13)', 'rgba(220,38,38,0.92)'];
          })(),
          move_select: ['rgba(37,99,235,0.12)', 'rgba(37,99,235,0.85)'],
          bl_zone: ['rgba(217,119,6,0.13)', 'rgba(217,119,6,0.85)'],
          bl_region: ['rgba(5,150,105,0.13)', 'rgba(5,150,105,0.85)'],
          global_brush: ['rgba(37,99,235,0.13)', 'rgba(37,99,235,0.85)'],
          sim_zone: ['rgba(13,148,136,0.13)', 'rgba(13,148,136,0.85)'],
          stat_box: ['rgba(13,148,136,0.12)', 'rgba(13,148,136,0.8)'],
          sigma_box: ['rgba(124,58,237,0.12)', 'rgba(124,58,237,0.8)']
        };
        const [fillC, strokeC] = colorMap[AppState.dragState.type];
        ctx.fillStyle = fillC; ctx.fillRect(left, top, width, height);
        ctx.strokeStyle = strokeC; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.strokeRect(left, top, width, height); ctx.setLineDash([]);
      }

      if (!isOrigCompare && AppState.mode === 'peakshift' && Array.isArray(AppState.peakSelections) && AppState.peakSelections.length > 0) {
        const shiftX = (AppState.dragState && AppState.dragState.type === 'peak_drag') ? AppState.dragState.shiftX : 0;
        const showMulti = AppState.peakSelections.length > 1;
        AppState.peakSelections.forEach((ps, pIdx) => {
          const pxL = dataToPx(ps.xStart + shiftX, 0, pr).x, pxR = dataToPx(ps.xEnd + shiftX, 0, pr).x;
          const xL = Math.min(pxL, pxR), w = Math.abs(pxR - pxL);
          ctx.fillStyle = 'rgba(147,51,234,0.13)'; ctx.fillRect(xL, pr.y, w, pr.ph);
          ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(xL, pr.y, w, pr.ph); ctx.setLineDash([]);
          if (showMulti || w >= 28) {
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = '#7e22ce'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(`峰${pIdx + 1}`, xL + w / 2, pr.y + 4);
          }
        });
      }
      if (AppState.mode === 'baseline' && AppState.blMode === 'region' && AppState.blRegionSub === 'align' && AppState.moveSelection && AppState.moveSelection.seriesId === activeS.id) {
        const ms = AppState.moveSelection, f = AppState.blRegionFeather;
        const dxCur = (AppState.dragState && AppState.dragState.type === 'move_region_drag') ? AppState.dragState.dx : 0;
        const pxL = dataToPx(ms.xStart + dxCur, 0, pr).x, pxR = dataToPx(ms.xEnd + dxCur, 0, pr).x;
        const fLIdx = Math.max(0, ms.idxStart - f), fRIdx = Math.min(n - 1, ms.idxEnd + f);
        const fPxL = dataToPx(activeS.curX[fLIdx], 0, pr).x, fPxR = dataToPx(activeS.curX[fRIdx], 0, pr).x;
        ctx.fillStyle = 'rgba(37,99,235,0.05)'; ctx.fillRect(Math.min(fPxL, fPxR), pr.y, Math.abs(fPxR - fPxL), pr.ph);
        ctx.fillStyle = 'rgba(37,99,235,0.13)'; ctx.fillRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph);
        ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph); ctx.setLineDash([]);
        // 贯穿全图的水平基线参考虚线（实时显示当前选区平均 Y 与目标参考 Y）
        let sumY = 0, cntY = 0;
        for (let i = ms.idxStart; i <= Math.min(n - 1, ms.idxEnd); i++) if (!Number.isNaN(activeS.curY[i])) { sumY += activeS.curY[i]; cntY++; }
        if (cntY > 0) {
          const avgY = sumY / cntY, pyAvg = dataToPx(0, avgY, pr).y;
          ctx.strokeStyle = 'rgba(37,99,235,0.65)'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pr.x, pyAvg); ctx.lineTo(pr.x + pr.pw, pyAvg); ctx.stroke(); ctx.setLineDash([]);
        }
        if (!Number.isNaN(AppState.moveTargetY)) {
          const pyT = dataToPx(0, AppState.moveTargetY, pr).y;
          ctx.strokeStyle = 'rgba(5,150,105,0.85)'; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(pr.x, pyT); ctx.lineTo(pr.x + pr.pw, pyT); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      if (!isOrigCompare && AppState.mode === 'baseline') {
        if (AppState.blMode === 'whole') {
          AppState.blZones.forEach((z, zi) => {
            const pxL = dataToPx(z.xMin, 0, pr).x, pxR = dataToPx(z.xMax, 0, pr).x;
            const l = Math.min(pxL, pxR), w = Math.abs(pxR - pxL);
            ctx.fillStyle = 'rgba(217,119,6,0.12)'; ctx.fillRect(l, pr.y, w, pr.ph);
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.3; ctx.setLineDash([4, 3]); ctx.strokeRect(l, pr.y, w, pr.ph); ctx.setLineDash([]);
            ctx.font = '600 10.5px "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#b45309'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(`保护区${zi + 1}`, l + w / 2, pr.y + 4);
          });
        }
        if (AppState.blMode === 'whole' && !Number.isNaN(AppState.blTargetY)) {
          const pyT = dataToPx(0, AppState.blTargetY, pr).y;
          ctx.strokeStyle = '#059669'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pr.x, pyT); ctx.lineTo(pr.x + pr.pw, pyT); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#047857'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(`目标基线 Y = ${formatTick(AppState.blTargetY)}`, pr.x + 8, pyT - 3);
        }
      }
      if (!isOrigCompare && AppState.mode === 'peak_tilt' && AppState.peakTiltSelection) {
        const ts = AppState.peakTiltSelection;
        const showSel = AppState.peakTiltScope === 'visible' || ts.seriesId === activeS.id;
        if (showSel) {
          const pxL = dataToPx(ts.xStart, 0, pr).x, pxR = dataToPx(ts.xEnd, 0, pr).x;
          ctx.fillStyle = 'rgba(79,70,229,0.11)'; ctx.fillRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph);
          ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph); ctx.setLineDash([]);
        }
      }
      if (!isOrigCompare && AppState.mode === 'peak_sym' && AppState.peakSymSelection) {
        const ss = AppState.peakSymSelection;
        const showSel = AppState.peakSymScope === 'visible' || ss.seriesId === activeS.id;
        if (showSel) {
          const pxL = dataToPx(ss.xStart, 0, pr).x, pxR = dataToPx(ss.xEnd, 0, pr).x;
          ctx.fillStyle = 'rgba(14,165,233,0.11)'; ctx.fillRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph);
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph); ctx.setLineDash([]);
        }
      }
      if (!isOrigCompare && AppState.mode === 'peak_reshape') {
        if (!Number.isNaN(AppState.globalBrushBaseY)) {
          const pyT = dataToPx(0, AppState.globalBrushBaseY, pr).y;
          ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.4; ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pr.x, pyT); ctx.lineTo(pr.x + pr.pw, pyT); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#1d4ed8'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(`目标基线 Y = ${formatTick(AppState.globalBrushBaseY)}`, pr.x + 8, pyT - 3);
        }
        if (!Number.isNaN(AppState.globalBrushPeakX)) {
          const pxV = dataToPx(AppState.globalBrushPeakX, 0, pr).x;
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 3]);
          ctx.beginPath(); ctx.moveTo(pxV, pr.y); ctx.lineTo(pxV, pr.y + pr.ph); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#b91c1c'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(`顶点 X = ${formatTick(AppState.globalBrushPeakX)}`, pxV + 5, pr.y + 6);
        }
      }
      // 工作区框（微扰区/保护区/选区）属于操作必需辅助，不受「隐藏标注」影响，仅在叠层对比视角下隐藏
      if (!isOrigCompare && AppState.mode === 'stat_sim') {
        const activeEditUid = (AppState.dragState && AppState.dragState.type === 'sim_zone_edit') ? AppState.dragState.uid : AppState.hoverSimZoneUid;
        AppState.simZones.forEach((z, zi) => {
          const pxL = dataToPx(z.xMin, 0, pr).x, pxR = dataToPx(z.xMax, 0, pr).x;
          const l = Math.min(pxL, pxR), w = Math.max(2, Math.abs(pxR - pxL));
          const strokeCol = z.autoTarget ? (z.color || '#0d9488') : '#0d9488';
          const isHot = activeEditUid === z.uid;
          ctx.save();
          ctx.fillStyle = isHot ? 'rgba(13,148,136,0.26)' : (z.autoTarget ? 'rgba(13,148,136,0.18)' : 'rgba(13,148,136,0.16)');
          ctx.fillRect(l, pr.y, w, pr.ph);
          ctx.strokeStyle = strokeCol; ctx.lineWidth = isHot ? 2.2 : 1.4;
          if (!isHot) ctx.setLineDash([4, 3]);
          ctx.strokeRect(l, pr.y, w, pr.ph);
          ctx.setLineDash([]);
          // 悬停或推拉时在左右边界中点绘制拉手，直观提示可推拉
          if (isHot) {
            const cy = pr.y + pr.ph * 0.5;
            ctx.fillStyle = strokeCol;
            ctx.fillRect(l - 2.5, cy - 11, 5, 22);
            ctx.fillRect(l + w - 2.5, cy - 11, 5, 22);
          }
          ctx.font = '600 10.5px "Microsoft YaHei", sans-serif'; ctx.fillStyle = strokeCol; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(z.label ? z.label : `微扰区${zi + 1}`, l + w / 2, pr.y + 4 + (zi % 2) * 13);
          ctx.restore();
        });
      }
      if (!isOrigCompare && AppState.mode === 'brush' && AppState.brushMode === 'scale' && AppState.brushScaleSelection) {
        const bs = AppState.brushScaleSelection;
        const showSel = AppState.brushScaleScope === 'visible' || getSelectedSeriesIndices('active').length > 1 || bs.seriesId === activeS.id;
        if (showSel) {
          const pxL = dataToPx(bs.xStart, 0, pr).x, pxR = dataToPx(bs.xEnd, 0, pr).x;
          const xL = Math.min(pxL, pxR), w = Math.abs(pxR - pxL);
          ctx.fillStyle = 'rgba(16,185,129,0.12)'; ctx.fillRect(xL, pr.y, w, pr.ph);
          ctx.strokeStyle = '#059669'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(xL, pr.y, w, pr.ph); ctx.setLineDash([]);
          if (w >= 36) {
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = '#047857'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText('↕ 拖峰高', xL + w / 2, pr.y + 4);
          }
        }
      }
      if (!isOrigCompare && AppState.mode === 'brush' && AppState.brushMode === 'fit' && AppState.brushFitSelection) {
        const bf = AppState.brushFitSelection;
        if (bf.seriesId === activeS.id) {
          const pxL = dataToPx(bf.xStart, 0, pr).x, pxR = dataToPx(bf.xEnd, 0, pr).x;
          const xL = Math.min(pxL, pxR), w = Math.abs(pxR - pxL);
          ctx.fillStyle = 'rgba(234,88,12,0.12)'; ctx.fillRect(xL, pr.y, w, pr.ph);
          ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.strokeRect(xL, pr.y, w, pr.ph); ctx.setLineDash([]);
          if (w >= 42) {
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = '#c2410c'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText('↕ 推拉/贴合', xL + w / 2, pr.y + 4);
          }
        }
      }
      if (AppState.mode === 'brush' && AppState.brushMode === 'free' && AppState.hoverIndex >= 0) {
        const cIdx = (AppState.dragState && AppState.dragState.type === 'brush') ? AppState.dragState.centerIdx : AppState.hoverIndex;
        const xSpan = Math.abs(activeS.curX[n - 1] - activeS.curX[0]) || 1;
        const rX = xSpan * ((Number(AppState.brushRadiusPct) || 8) / 100);
        const cx = activeS.curX[cIdx];
        const pxL = dataToPx(cx - rX, 0, pr).x, pxR = dataToPx(cx + rX, 0, pr).x;
        ctx.fillStyle = 'rgba(37,99,235,0.09)'; ctx.fillRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph);
        ctx.strokeStyle = 'rgba(37,99,235,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.strokeRect(Math.min(pxL, pxR), pr.y, Math.abs(pxR - pxL), pr.ph); ctx.setLineDash([]);
      }

      // 2) 非激活参考曲线（Ctrl 多选中的曲线在编辑模式下同样高亮加粗）
      const mergeIsolateBg = (!isOrigCompare && AppState.mode === 'merge' && AppState.mergeIsolateView && AppState.mergeSegments.length > 0);
      if (mergeIsolateBg) { ctx.save(); ctx.globalAlpha = 0.14; }
      const selIdxSet = new Set(getSelectedSeriesIndices('active'));
      const isSimSer = s => Boolean(s && (s.isSimulated || /\[(?:平行|模拟|仿真)_\d+\]/.test(s.name || '')));
      if (isOrigCompare) {
        // 4 档叠层对比模式：背景层按用户设定不透明度淡化垫底，主显层完整支持单/多曲线高亮聚焦 (v6.12.2)
        const fadeAlpha = Math.max(0, Math.min(1, (Number(AppState.compareFadeOpacity) || 0) / 100));
        const isFocusMode = Boolean(AppState.focusHighlightActive);
        const drawMainLayer = (useOrig, includeSim) => {
          const skip = s => !s.visible || (!includeSim && isSimSer(s));
          const getXY = s => useOrig ? [s.origX, s.origY] : [s.curX, s.curY];
          if (isFocusMode) {
            AppState.series.forEach((s, idx) => {
              if (skip(s) || idx === AppState.activeSeriesIdx || selIdxSet.has(idx)) return;
              const [gx, gy] = getXY(s);
              ctx.save(); ctx.globalAlpha = 0.22;
              ctx.strokeStyle = s.color; ctx.lineWidth = 1.25;
              drawPolyline(ctx, gx, gy, pr); ctx.restore();
            });
            AppState.series.forEach((s, idx) => {
              if (skip(s) || idx === AppState.activeSeriesIdx || !selIdxSet.has(idx)) return;
              const [gx, gy] = getXY(s);
              ctx.save(); ctx.globalAlpha = 1.0;
              ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 4.2;
              drawPolyline(ctx, gx, gy, pr);
              ctx.strokeStyle = s.color; ctx.lineWidth = 2.8;
              drawPolyline(ctx, gx, gy, pr); ctx.restore();
            });
            if (!skip(activeS)) {
              const [gx, gy] = getXY(activeS);
              ctx.save(); ctx.globalAlpha = 1.0;
              ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 4.6;
              drawPolyline(ctx, gx, gy, pr);
              ctx.strokeStyle = activeS.color; ctx.lineWidth = 3.0;
              drawPolyline(ctx, gx, gy, pr); ctx.restore();
            }
          } else {
            AppState.series.forEach((s, idx) => {
              if (skip(s) || idx === AppState.activeSeriesIdx) return;
              const [gx, gy] = getXY(s);
              ctx.save(); ctx.globalAlpha = includeSim ? 0.92 : 0.94;
              ctx.strokeStyle = s.color; ctx.lineWidth = includeSim ? 1.9 : 2.0;
              drawPolyline(ctx, gx, gy, pr); ctx.restore();
            });
            if (!skip(activeS)) {
              const [gx, gy] = getXY(activeS);
              ctx.save(); ctx.globalAlpha = 1.0;
              ctx.strokeStyle = activeS.color; ctx.lineWidth = includeSim ? 2.4 : 2.6;
              drawPolyline(ctx, gx, gy, pr); ctx.restore();
            }
          }
        };
        if (viewMode === 'orig') {
          if (fadeAlpha > 0) {
            AppState.series.forEach(s => {
              if (!s.visible || isSimSer(s)) return;
              ctx.save(); ctx.globalAlpha = fadeAlpha;
              ctx.strokeStyle = s.color; ctx.lineWidth = 1.4;
              drawPolyline(ctx, s.curX, s.curY, pr); ctx.restore();
            });
          }
          drawMainLayer(true, false);
        } else if (viewMode === 'no_sim') {
          if (fadeAlpha > 0) {
            AppState.series.forEach(s => {
              if (!s.visible || isSimSer(s)) return;
              ctx.save(); ctx.globalAlpha = fadeAlpha;
              ctx.strokeStyle = s.color; ctx.lineWidth = 1.4;
              drawPolyline(ctx, s.origX, s.origY, pr); ctx.restore();
            });
          }
          drawMainLayer(false, false);
        } else {
          if (fadeAlpha > 0) {
            AppState.series.forEach(s => {
              if (!s.visible || isSimSer(s)) return;
              ctx.save(); ctx.globalAlpha = fadeAlpha;
              ctx.strokeStyle = s.color; ctx.lineWidth = 1.4;
              drawPolyline(ctx, s.origX, s.origY, pr); ctx.restore();
            });
          }
          drawMainLayer(false, true);
        }
      } else {
        const isFocusMode = Boolean(AppState.focusHighlightActive);
        if (isFocusMode) {
          // 聚焦高亮态：未选中曲线淡化至 24% 垫底，选中的 1 条或多条曲线同等高对比度置顶强化 (v6.10.4)
          AppState.series.forEach((s, idx) => {
            if (!s.visible || idx === AppState.activeSeriesIdx || selIdxSet.has(idx)) return;
            ctx.save(); ctx.globalAlpha = 0.24;
            ctx.strokeStyle = s.color; ctx.lineWidth = 1.25;
            drawPolyline(ctx, s.curX, s.curY, pr); ctx.restore();
          });

          // 多选的其他选中曲线：同等高对比度强化（轻白描边托底 + 满饱和加粗）
          AppState.series.forEach((s, idx) => {
            if (!s.visible || idx === AppState.activeSeriesIdx || !selIdxSet.has(idx)) return;
            ctx.save();
            ctx.globalAlpha = 1.0;
            ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 4.2;
            drawPolyline(ctx, s.curX, s.curY, pr);
            ctx.strokeStyle = s.color; ctx.lineWidth = 2.8;
            drawPolyline(ctx, s.curX, s.curY, pr);
            ctx.restore();
          });

          // 当前激活曲线：最高对比度置顶强化
          if (activeS.visible) {
            if (AppState.showOrig && AppState.workGroup === 'edit') {
              ctx.save();
              ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
              drawPolyline(ctx, activeS.origX, activeS.origY, pr); ctx.setLineDash([]);
              ctx.restore();
            }
            ctx.save();
            ctx.globalAlpha = 1.0;
            ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 4.6;
            drawPolyline(ctx, activeS.curX, activeS.curY, pr);
            ctx.strokeStyle = activeS.color; ctx.lineWidth = 3.0;
            drawPolyline(ctx, activeS.curX, activeS.curY, pr);
            ctx.restore();
          }
        } else {
          // 全亮总览态：所有可见曲线正常清晰显示，不做背景淡化
          AppState.series.forEach((s, idx) => {
            if (!s.visible || idx === AppState.activeSeriesIdx) return;
            ctx.save(); ctx.globalAlpha = 0.92;
            ctx.strokeStyle = s.color; ctx.lineWidth = 1.9;
            drawPolyline(ctx, s.curX, s.curY, pr); ctx.restore();
          });
          if (activeS.visible) {
            if (AppState.showOrig && AppState.workGroup === 'edit') {
              ctx.save();
              ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
              drawPolyline(ctx, activeS.origX, activeS.origY, pr); ctx.setLineDash([]);
              ctx.restore();
            }
            ctx.save(); ctx.globalAlpha = 1.0;
            ctx.strokeStyle = activeS.color; ctx.lineWidth = 2.3;
            drawPolyline(ctx, activeS.curX, activeS.curY, pr); ctx.restore();
          }
        }
      }

      // 4) 抹峰 / 2D 平滑实时绿线预览
      if (isOrigCompare) {
        // 初始曲线只读预览态不叠加编辑预览线
      } else if (AppState.dragState && AppState.dragState.type === 'erase' && AppState.dragState.preview) {
        const { idxStart, preview } = AppState.dragState;
        ctx.strokeStyle = '#059669'; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let k = 0; k < preview.length; k++) { const pt = dataToPx(activeS.curX[idxStart + k], preview[k], pr); if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); }
        ctx.stroke();
      } else if (AppState.dragState && AppState.dragState.type === 'smooth' && Array.isArray(AppState.dragState.previews) && AppState.dragState.previews.length > 0) {
        ctx.save();
        for (const p of AppState.dragState.previews) {
          if (!p.res || !p.res.segX || p.res.segX.length === 0) continue;
          ctx.strokeStyle = p.isActive ? '#059669' : 'rgba(5,150,105,0.6)';
          ctx.lineWidth = p.isActive ? 2.8 : 1.7;
          ctx.beginPath();
          for (let k = 0; k < p.res.segX.length; k++) {
            const pt = dataToPx(p.res.segX[k], p.res.segY[k], pr);
            if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (AppState.dragState && AppState.dragState.type === 'global_brush' && Array.isArray(AppState.dragState.previews)) {
        ctx.save();
        for (const p of AppState.dragState.previews) {
          ctx.strokeStyle = p.isActive ? '#059669' : 'rgba(5,150,105,0.55)';
          ctx.lineWidth = p.isActive ? 2.5 : 1.5;
          drawPolyline(ctx, p.curX, p.curY, pr);
        }
        ctx.restore();
      } else if (AppState.dragState && AppState.dragState.type === 'bl_region' && Array.isArray(AppState.dragState.previews)) {
        ctx.save();
        for (const p of AppState.dragState.previews) {
          ctx.strokeStyle = p.isActive ? '#059669' : 'rgba(5,150,105,0.55)';
          ctx.lineWidth = p.isActive ? 2.5 : 1.5;
          drawPolyline(ctx, p.curX, p.curY, pr);
        }
        ctx.restore();
      } else if (AppState.mode === 'baseline' && AppState.blMode === 'whole' && !Number.isNaN(AppState.blTargetY)) {
        // 基线调平实时预览（绿线）
        const targets = getSelectedSeriesIndices(AppState.blScope).map(i => AppState.series[i]).filter(ser => ser && ser.visible);
        ctx.save();
        for (const ser of targets) {
          const prevY = computeBaselineLeveling(ser.curX, ser.curY, AppState.blZones, AppState.blTargetY, AppState.blModel, AppState.blStrength, AppState.blProtect, AppState.blFeather);
          ctx.strokeStyle = ser === activeS ? '#059669' : 'rgba(5,150,105,0.55)';
          ctx.lineWidth = ser === activeS ? 2.4 : 1.5;
          drawPolyline(ctx, ser.curX, prevY, pr);
        }
        ctx.restore();
      }

      // 5) 修改点高亮
      if (!isOrigCompare && activeS.visible && (AppState.showPoints || AppState.highlightMod)) {
        const step = n > 12000 ? Math.ceil(n / 12000) : 1;
        for (let i = 0; i < n; i += step) {
          const mod = isSeriesRowModified(activeS, i);
          if (!AppState.showPoints && !(AppState.highlightMod && mod)) continue;
          const pt = dataToPx(activeS.curX[i], activeS.curY[i], pr);
          if (pt.x < pr.x - 4 || pt.x > pr.x + pr.pw + 4 || pt.y < pr.y - 4 || pt.y > pr.y + pr.ph + 4) continue;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, mod ? 3.2 : 2.2, 0, Math.PI * 2);
          ctx.fillStyle = mod ? '#ea580c' : activeS.color; ctx.fill();
        }
      }

      if (mergeIsolateBg) ctx.restore();

      // 5.5) 衔接合并模式：跨子项目片段叠层 + 原曲线虚线对照 + 绿/红衔接虚线 + 合成结果实时预览
      if (!isOrigCompare && AppState.mode === 'merge') {
        const { ordered, seams } = evaluateMergeSeams(AppState.mergeSegments);
        // 实时框选时的绿/红状态提示文字
        if (AppState.dragState && AppState.dragState.type === 'merge_select' && ordered.length > 0) {
          const last = ordered[ordered.length - 1];
          const xEndData = pxToData(AppState.dragState.xPxEnd, pr.y, pr).x;
          const xMinSel = Math.min(AppState.dragState.xDataStart, xEndData);
          const gap = xMinSel - last.xMax;
          const tol = Math.max(1e-6, last.avgStep * 1.6);
          const isOk = Math.abs(gap) <= tol;
          const pxRef = dataToPx(last.xMax, 0, pr).x;
          ctx.save();
          ctx.strokeStyle = isOk ? '#16a34a' : '#dc2626'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 3]);
          ctx.beginPath(); ctx.moveTo(pxRef, pr.y); ctx.lineTo(pxRef, pr.y + pr.ph); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '700 11px Consolas, "Microsoft YaHei", sans-serif';
          ctx.fillStyle = isOk ? '#15803d' : '#b91c1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          const tag = isOk ? '✓ 已精准衔接' : (gap < 0 ? `重叠 ${formatTick(Math.abs(gap))}` : `断层 ${formatTick(gap)}`);
          ctx.fillText(tag, pxRef, pr.y + 4);
          ctx.restore();
        }
        // 绘制各已选片段（选中片段加粗 + 区间底色；只要有 dx 或 dy 移动，均画出移动前原曲线虚线对照）
        ordered.forEach((item, k) => {
          const seg = item.seg;
          const isActSeg = seg.uid === AppState.mergeActiveUid;
          const pxL = dataToPx(item.xMin, 0, pr).x, pxR = dataToPx(item.xMax, 0, pr).x;
          const xL = Math.min(pxL, pxR), w = Math.abs(pxR - pxL);
          ctx.save();
          ctx.fillStyle = isActSeg ? 'rgba(37,99,235,0.11)' : 'rgba(15,118,110,0.05)';
          ctx.fillRect(xL, pr.y, w, pr.ph);
          if (isActSeg) {
            ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
            ctx.strokeRect(xL, pr.y, w, pr.ph); ctx.setLineDash([]);
          }
          if (w >= 34) {
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = isActSeg ? '#1d4ed8' : '#0f766e'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(`段${k + 1}${isActSeg ? ' ↕' : ''}`, xL + w / 2, pr.y + 18);
          }
          // 发生上下移或左右移时，画移动前的原曲线虚线对照
          if (Math.abs(seg.dx || 0) > 1e-12 || Math.abs(seg.dy || 0) > 1e-12) {
            ctx.strokeStyle = 'rgba(100,116,139,0.75)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
            drawPolyline(ctx, seg.origX, seg.origY, pr);
            ctx.setLineDash([]);
          }
          // 画当前移动后的片段实线
          ctx.strokeStyle = seg.color || PALETTE[k % PALETTE.length];
          ctx.lineWidth = isActSeg ? 2.8 : 2.1;
          drawPolyline(ctx, item.x, item.y, pr);
          ctx.restore();
        });
        // 绘制相邻片段接缝虚线（对上绿色 / 重叠或断层红色）
        seams.forEach((sm, si) => {
          const isOk = sm.status === 'ok';
          const pxA = dataToPx(sm.xAEnd, 0, pr).x, pxB = dataToPx(sm.xBStart, 0, pr).x;
          ctx.save();
          if (!isOk) {
            ctx.fillStyle = 'rgba(220,38,38,0.12)';
            ctx.fillRect(Math.min(pxA, pxB), pr.y, Math.abs(pxB - pxA), pr.ph);
          }
          const pxMid = 0.5 * (pxA + pxB);
          ctx.strokeStyle = isOk ? '#16a34a' : '#dc2626'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 3]);
          ctx.beginPath(); ctx.moveTo(pxMid, pr.y); ctx.lineTo(pxMid, pr.y + pr.ph); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '600 10px Consolas, "Microsoft YaHei", sans-serif';
          ctx.fillStyle = isOk ? '#15803d' : '#b91c1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          const lbl = isOk ? `✓ 接缝${si + 1}` : (sm.status === 'overlap' ? `重叠 ${formatTick(Math.abs(sm.gap))}` : `断层 ${formatTick(sm.gap)}`);
          ctx.fillText(lbl, pxMid, pr.y + pr.ph - 4);
          ctx.restore();
        });
        // 在最后一段右端点画全局跨子项目「衔接参考虚线」
        if (ordered.length > 0 && !(AppState.dragState && AppState.dragState.type === 'merge_select')) {
          const last = ordered[ordered.length - 1];
          const pxRef = dataToPx(last.xMax, 0, pr).x;
          if (pxRef >= pr.x && pxRef <= pr.x + pr.pw) {
            ctx.save();
            ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
            ctx.beginPath(); ctx.moveTo(pxRef, pr.y); ctx.lineTo(pxRef, pr.y + pr.ph); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = '#6d28d9'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText(`衔接参考 X=${formatTick(last.xMax)}`, Math.min(pr.x + pr.pw - 118, pxRef + 4), pr.y + 4);
            ctx.restore();
          }
        }
        // 当选了 >= 2 段且启用了 smart/feather 时，叠画最终无缝合成预览线
        if (ordered.length >= 2 && AppState.mergeSmoothMode !== 'raw') {
          const preview = computeMergedCurve(AppState.mergeSegments, AppState.mergeSmoothMode, AppState.mergeBlendWidth);
          if (preview.x.length >= 2) {
            ctx.save();
            ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.6;
            drawPolyline(ctx, preview.x, preview.y, pr);
            ctx.restore();
          }
        }
      }

      // 6) 统计模式峰点标注
      if (!hideAnno && AppState.showPeakMarkers && AppState.peakStats.length > 0) {
        for (const st of AppState.peakStats) {
          const s = AppState.series[st.seriesIdx]; if (!s || !s.visible) continue;
          const pt = dataToPx(st.xVal, st.yVal, pr);
          if (pt.x < pr.x - 10 || pt.x > pr.x + pr.pw + 10 || pt.y < pr.y - 10 || pt.y > pr.y + pr.ph + 10) continue;
          const isEditing = st.uid === AppState.editingStatUid, r = isEditing ? 7 : 5.5;
          ctx.save(); ctx.beginPath(); ctx.moveTo(pt.x, pt.y - r); ctx.lineTo(pt.x + r, pt.y); ctx.lineTo(pt.x, pt.y + r); ctx.lineTo(pt.x - r, pt.y); ctx.closePath();
          ctx.fillStyle = isEditing ? '#f59e0b' : '#ffffff'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = isEditing ? '#b45309' : s.color; ctx.stroke();
          ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          ctx.fillText(`${st.groupName}(${formatTick(st.xVal)})`, pt.x, pt.y - r - 3); ctx.restore();
        }
      }

      // 7) 计算 σ 模式下已提取空白点标注 + 多目标电位竖虚线与曲线交点空心圆点（受「隐藏标注」统一控制）
      if (!hideAnno && AppState.mode === 'calc_sigma') {
        if (AppState.sigmaPickMode === 'multi_ep' && Array.isArray(AppState.sigmaTargetEps)) {
          const epColors = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#e11d48', '#0891b2'];
          const visSeries = AppState.series.filter(s => s && s.visible && s.curX && s.curX.length >= 2);
          AppState.sigmaTargetEps.forEach((item, idx) => {
            if (!item || !item.enabled || !Number.isFinite(Number(item.ep))) return;
            const epVal = Number(item.ep);
            const px = dataToPx(epVal, 0, pr).x;
            if (px < pr.x || px > pr.x + pr.pw) return;
            const col = epColors[idx % epColors.length];
            ctx.save();
            ctx.strokeStyle = col; ctx.lineWidth = 1.25; ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(px, pr.y); ctx.lineTo(px, pr.y + pr.ph); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '600 10.5px Consolas, "Microsoft YaHei", sans-serif';
            ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(`${item.label}(${epVal >= 0 ? '+' : ''}${epVal}V)`, px, pr.y + 5 + (idx % 2) * 14);
            // 在每条可见曲线与该目标电位的插值交点处画取样空心圆点
            for (const s of visSeries) {
              const yv = interpolateYAtX(s.curX, s.curY, epVal);
              if (!Number.isFinite(yv)) continue;
              const pt = dataToPx(epVal, yv, pr);
              if (pt.y < pr.y - 6 || pt.y > pr.y + pr.ph + 6) continue;
              ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.4, 0, Math.PI * 2);
              ctx.fillStyle = '#ffffff'; ctx.fill();
              ctx.lineWidth = 2.0; ctx.strokeStyle = col; ctx.stroke();
            }
            ctx.restore();
          });
        }
        if (AppState.sigmaPoints.length > 0) {
          for (const p of AppState.sigmaPoints) {
            const pt = dataToPx(p.xVal, p.yVal, pr);
            ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#f5f3ff'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#7c3aed'; ctx.stroke();
          }
        }
      }

      // 8) 表格点击行定位高亮 + 十字准星与悬停点
      if (!hideAnno && AppState.selectedTableRow >= 0 && AppState.selectedTableRow < n && activeS.visible) {
        const sr = AppState.selectedTableRow;
        const pt = dataToPx(activeS.curX[sr], activeS.curY[sr], pr);
        ctx.save();
        ctx.strokeStyle = 'rgba(234, 88, 12, 0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(pt.x, pr.y); ctx.lineTo(pt.x, pr.y + pr.ph); ctx.moveTo(pr.x, pt.y); ctx.lineTo(pr.x + pr.pw, pt.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.lineWidth = 2.4; ctx.strokeStyle = '#ea580c'; ctx.stroke();
        ctx.restore();
      }
      if (AppState.mousePx) {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(AppState.mousePx.x, pr.y); ctx.lineTo(AppState.mousePx.x, pr.y + pr.ph); ctx.moveTo(pr.x, AppState.mousePx.y); ctx.lineTo(pr.x + pr.pw, AppState.mousePx.y); ctx.stroke(); ctx.setLineDash([]);
      }
      const hoverS = AppState.series[AppState.hoverSeriesIdx >= 0 ? AppState.hoverSeriesIdx : AppState.activeSeriesIdx];
      if (!isOrigCompare && AppState.hoverIndex >= 0 && hoverS && hoverS.visible) {
        const pt = dataToPx(hoverS.curX[AppState.hoverIndex], hoverS.curY[AppState.hoverIndex], pr);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.2;
        ctx.strokeStyle = AppState.workGroup === 'calc' ? '#7c3aed' : (AppState.workGroup === 'stat' ? '#0d9488' : '#e11d48'); ctx.stroke();
      }

      // 9) 右上角图例
      AppState.legendHitBoxes = [];
      if (AppState.series.length > 1) {
        const hideSimInLegend = viewMode === 'orig' || viewMode === 'no_sim';
        const visibleList = AppState.series.map((s, idx) => ({ s, idx })).filter(o => o.s.visible && !(hideSimInLegend && isSimSer(o.s)));
        if (visibleList.length > 0 && visibleList.length <= 16) {
          ctx.font = '11.5px "Microsoft YaHei", sans-serif';
          const maxW = Math.min(140, Math.max(...visibleList.map(o => ctx.measureText(o.s.name).width)));
          const boxW = maxW + 38, rowH = 20, boxH = visibleList.length * rowH + 10;
          const bx = pr.x + pr.pw - boxW - 10, by = pr.y + 10;
          ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
          ctx.fillRect(bx, by, boxW, boxH); ctx.strokeRect(bx, by, boxW, boxH);
          visibleList.forEach((item, k) => {
            const ry = by + 5 + k * rowH, isAct = selIdxSet.has(item.idx);
            if (isAct) { ctx.fillStyle = 'rgba(37,99,235,0.12)'; ctx.fillRect(bx + 2, ry, boxW - 4, rowH); }
            ctx.strokeStyle = item.s.color; ctx.lineWidth = isAct ? 3 : 1.6;
            ctx.beginPath(); ctx.moveTo(bx + 8, ry + rowH / 2); ctx.lineTo(bx + 24, ry + rowH / 2); ctx.stroke();
            ctx.fillStyle = isAct ? '#1d4ed8' : '#334155';
            ctx.font = isAct ? '600 11.5px "Microsoft YaHei", sans-serif' : '11.5px "Microsoft YaHei", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(item.s.name, bx + 30, ry + rowH / 2, boxW - 36);
            AppState.legendHitBoxes.push({ x: bx, y: ry, w: boxW, h: rowH, seriesIdx: item.idx });
          });
        }
      }
      ctx.restore();

      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.strokeRect(pr.x, pr.y, pr.pw, pr.ph);
      ctx.fillStyle = '#475569'; ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const xt of xTicks) { const px = dataToPx(xt, 0, pr).x; ctx.beginPath(); ctx.moveTo(px, pr.y + pr.ph); ctx.lineTo(px, pr.y + pr.ph + 4); ctx.stroke(); ctx.fillText(formatTick(xt), px, pr.y + pr.ph + 6); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const yt of yTicks) { const py = dataToPx(0, yt, pr).y; ctx.beginPath(); ctx.moveTo(pr.x - 4, py); ctx.lineTo(pr.x, py); ctx.stroke(); ctx.fillText(formatTick(yt), pr.x - 7, py); }
      ctx.fillStyle = '#1e293b'; ctx.font = '600 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(activeS.xCol === -1 ? 'Index' : (AppState.colNames[activeS.xCol] || 'X'), pr.x + pr.pw / 2, pr.h - 4);
      ctx.save(); ctx.translate(14, pr.y + pr.ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(AppState.colNames[activeS.yCol] || activeS.name, 0, 0); ctx.restore();
    }

