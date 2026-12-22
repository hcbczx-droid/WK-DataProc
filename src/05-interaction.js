    /* =========================================================================
       SECTION 7: INTERACTION CONTROLLER
       ========================================================================= */
    function findNearestPoint(mousePx, pr, searchAllVisible = false) {
      let bestSIdx = AppState.activeSeriesIdx, bestIdx = -1, bestDist2 = Infinity;
      const targets = searchAllVisible
        ? AppState.series.map((s, idx) => ({ s, idx })).filter(o => o.s.visible)
        : [{ s: getActiveSeries(), idx: AppState.activeSeriesIdx }].filter(o => o.s);
      for (const { s, idx } of targets) {
        for (let i = 0; i < s.curX.length; i++) {
          if (Number.isNaN(s.curX[i]) || Number.isNaN(s.curY[i])) continue;
          const pt = dataToPx(s.curX[i], s.curY[i], pr);
          const dx = pt.x - mousePx.x, dy = pt.y - mousePx.y;
          const use2D = AppState.mode === 'point' || AppState.mode === 'stat_pick' || (AppState.mode === 'calc_sigma' && AppState.sigmaPickMode === 'click_pt');
          const d2 = use2D ? (dx * dx + dy * dy) : (dx * dx + dy * dy * 0.15);
          if (d2 < bestDist2) { bestDist2 = d2; bestIdx = i; bestSIdx = idx; }
        }
      }
      return { seriesIdx: bestSIdx, rowIdx: bestIdx };
    }
    function findIndexRangeByX(xArr, xMinSel, xMaxSel) {
      let idxStart = -1, idxEnd = -1;
      for (let i = 0; i < xArr.length; i++) if (xArr[i] >= xMinSel && xArr[i] <= xMaxSel) { if (idxStart === -1) idxStart = i; idxEnd = i; }
      return { idxStart, idxEnd };
    }
    function getCanvasMousePos(e) { const r = dom.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

    function isCurveCanvasActive() {
      return AppState.plotView === 'curve' || AppState.plotView === 'split';
    }
    let _lastLiveLodSyncTs = 0;
    function syncLodLiveDuringDrag() {
      if (AppState.plotView !== 'split') return;
      const now = performance.now();
      if (now - _lastLiveLodSyncTs < 38) return;
      _lastLiveLodSyncTs = now;
      syncStatsWithCurves();
      recomputeLodFit();
    }

    function setupCanvasEvents() {
      const canvas = dom.canvas;
      canvas.addEventListener('contextmenu', e => e.preventDefault());

      const handleLodMouseDown = (targetCanvas, pos, e) => {
        if (e.button !== 0) return false;
        for (const hp of AppState.lodScatterHitPoints) {
          if ((hp.x - pos.x) ** 2 + (hp.y - pos.y) ** 2 <= 121) {
            const isLockR2 = AppState.lodDragMode === 'lock_r2';
            const snaps = captureLodRowCurveSnapshots(hp.row);
            let allRowGroups = null, anchorY = NaN;
            if (isLockR2) {
              const enabledRows = AppState.lodRows
                .filter(r => r.enabled && Number.isFinite(r.conc) && Number.isFinite(r.yVal))
                .sort((a, b) => a.conc - b.conc);
              if (enabledRows.length >= 2) {
                // 锚点取最低浓度点（若用户拖的就是最低浓度点，则取最高浓度点作锚点，保证拉动方向直观）
                const anchorRow = (enabledRows[0].uid === hp.row.uid) ? enabledRows[enabledRows.length - 1] : enabledRows[0];
                anchorY = anchorRow.yVal;
                allRowGroups = enabledRows.map(r => ({
                  row: r,
                  origY: r.yVal,
                  origYStr: r.yStr,
                  snaps: captureLodRowCurveSnapshots(r)
                }));
              }
            }
            AppState.lodDragState = {
              canvas: targetCanvas,
              row: hp.row,
              dragMode: (isLockR2 && allRowGroups) ? 'lock_r2' : 'single',
              startPxY: pos.y,
              origRowY: hp.row.yVal,
              origRowYStr: hp.row.yStr,
              snaps,
              allRowGroups,
              anchorY,
              moved: false,
              historyPushed: false,
              viewSnap: AppState.lodLastView ? { v: { ...AppState.lodLastView.v }, pr: { ...AppState.lodLastView.pr } } : null
            };
            targetCanvas.style.cursor = 'ns-resize';
            return true;
          }
        }
        return false;
      };

      const handleLodMouseMove = (targetCanvas, pos) => {
        const lds = AppState.lodDragState;
        if (lds && lds.canvas === targetCanvas) {
          if (Math.abs(pos.y - lds.startPxY) > 3) lds.moved = true;
          if (!lds.moved || !lds.viewSnap) return true;
          const { v, pr } = lds.viewSnap;
          const targetY = pxToData(pr.x, pos.y, pr, v).y;
          if (lds.dragMode === 'lock_r2' && lds.allRowGroups) {
            if (!lds.historyPushed) {
              const allSeriesIdxs = [...new Set(lds.allRowGroups.flatMap(g => g.snaps.map(x => x.seriesIdx)))];
              if (allSeriesIdxs.length > 0) pushHistoryBatch(`保R²整体调斜率 (LOD联动)`, allSeriesIdxs);
              lds.historyPushed = true;
            }
            const denom = lds.origRowY - lds.anchorY;
            const rawAlpha = Math.abs(denom) > 1e-18 ? ((targetY - lds.anchorY) / denom) : 1;
            const alpha = Math.max(0.15, Math.min(6.0, rawAlpha));
            for (const grp of lds.allRowGroups) {
              const newY = lds.anchorY + alpha * (grp.origY - lds.anchorY);
              const dY = newY - grp.origY;
              if (grp.snaps.length > 0) {
                applyLodRowPeakScale(grp.snaps, dY);
              } else {
                grp.row.yVal = newY;
                grp.row.yStr = formatScientificNice(newY);
              }
            }
            syncStatsWithCurves();
            recomputeLodFit();
            renderPlot();
            const fit = AppState.lodFitResult;
            const r2Txt = fit ? `R²=${fit.r2.toFixed(5)} (锁定)` : '--';
            const lodTxt = (fit && Number.isFinite(fit.lod)) ? ` | LOD=${formatNmNice(convertConcToNm(fit.lod, AppState.lodConcUnit, AppState.lodAnalyte))}` : '';
            setStatus(`保 R² 整体调斜率：倍率 ${alpha.toFixed(2)}× | ${r2Txt}${lodTxt}`);
            return true;
          }
          if (!lds.historyPushed && lds.snaps.length > 0) {
            pushHistoryBatch(`LOD 联动调峰高 (C=${lds.row.conc})`, lds.snaps.map(x => x.seriesIdx));
            lds.historyPushed = true;
          }
          const deltaY = targetY - lds.origRowY;
          if (lds.snaps.length > 0) {
            applyLodRowPeakScale(lds.snaps, deltaY);
            syncStatsWithCurves();
          } else {
            lds.row.yVal = targetY;
            lds.row.yStr = formatScientificNice(targetY);
          }
          recomputeLodFit();
          renderPlot();
          const fit = AppState.lodFitResult;
          const r2Txt = fit ? (fit.piecewise && fit.seg1 && fit.seg2 ? `R₁²=${fit.seg1.r2.toFixed(4)}, R₂²=${fit.seg2.r2.toFixed(4)}` : `R²=${fit.r2.toFixed(5)}`) : '--';
          setStatus(`LOD 联动调峰高：C=${lds.row.conc} → Y=${formatScientificNice(lds.row.yVal)} | ${r2Txt}${lds.snaps.length > 0 ? `（同步缩放 ${lds.snaps.length} 条曲线）` : ''}`);
          return true;
        }
        const inCanvas = pos.x >= 0 && pos.x <= targetCanvas.clientWidth && pos.y >= 0 && pos.y <= targetCanvas.clientHeight;
        let hitUid = null;
        for (const hp of AppState.lodScatterHitPoints) {
          if ((hp.x - pos.x) ** 2 + (hp.y - pos.y) ** 2 <= 121) { hitUid = hp.uid; break; }
        }
        if (hitUid !== AppState.lodHoverUid) {
          AppState.lodHoverUid = hitUid;
          targetCanvas.style.cursor = hitUid !== null ? 'ns-resize' : 'default';
          if (AppState.plotView === 'split') renderSplitLodPane();
          else renderPlot();
        }
        if (!inCanvas && AppState.lodHoverUid !== null) {
          AppState.lodHoverUid = null;
          if (AppState.plotView === 'split') renderSplitLodPane();
          else renderPlot();
        }
        return false;
      };

      const finishLodDrag = () => {
        const lds = AppState.lodDragState;
        if (!lds) return false;
        AppState.lodDragState = null;
        lds.canvas.style.cursor = 'default';
        if (lds.moved) {
          refreshAll();
          const fit = AppState.lodFitResult;
          const r2Txt = fit ? (fit.piecewise && fit.seg1 && fit.seg2 ? `R₁²=${fit.seg1.r2.toFixed(4)}, R₂²=${fit.seg2.r2.toFixed(4)}` : `R²=${fit.r2.toFixed(5)}`) : '--';
          setStatus(`已完成 LOD 联动调峰高（C=${lds.row.conc}，当前 ${r2Txt}，Ctrl+Z 可撤销）。`);
        } else {
          if (AppState.plotView === 'split') {
            if (!focusCurveByLodRow(lds.row)) {
              lds.row.enabled = !lds.row.enabled;
              recomputeLodFit(); renderPlot(); renderDataTable();
            }
          } else {
            lds.row.enabled = !lds.row.enabled;
            recomputeLodFit(); renderPlot(); renderDataTable();
            setStatus(`已${lds.row.enabled ? '恢复' : '剔除'}浓度 C=${lds.row.conc} 参与线性拟合。`);
          }
        }
        return true;
      };

      const handleErrBarMouseDown = (targetCanvas, pos, e) => {
        if (e.button !== 0) return false;
        for (const hp of AppState.errBarHitPoints) {
          if ((hp.x - pos.x) ** 2 + (hp.y - pos.y) ** 2 <= 144) {
            const snaps = captureErrBarRowCurveSnapshots(hp.row);
            AppState.errBarDragState = {
              canvas: targetCanvas,
              row: hp.row,
              startPxY: pos.y,
              origMean: hp.mean,
              origValues: Array.isArray(hp.row.values) ? [...hp.row.values] : [],
              snaps,
              moved: false,
              historyPushed: false,
              viewSnap: AppState.errBarLastView ? { v: { ...AppState.errBarLastView.v }, pr: { ...AppState.errBarLastView.pr } } : null
            };
            targetCanvas.style.cursor = 'ns-resize';
            return true;
          }
        }
        return false;
      };

      const handleErrBarMouseMove = (targetCanvas, pos) => {
        const eds = AppState.errBarDragState;
        if (eds && eds.canvas === targetCanvas) {
          if (Math.abs(pos.y - eds.startPxY) > 3) eds.moved = true;
          if (!eds.moved || !eds.viewSnap) return true;
          const { v, pr } = eds.viewSnap;
          const targetY = pxToData(pr.x, pos.y, pr, v).y;
          const deltaY = targetY - eds.origMean;
          if (!eds.historyPushed && eds.snaps.length > 0) {
            pushHistoryBatch(`误差棒联动调峰高 (${eds.row.label})`, eds.snaps.map(x => x.seriesIdx));
            eds.historyPushed = true;
          }
          if (eds.snaps.length > 0) {
            applyLodRowPeakScale(eds.snaps, deltaY);
            syncStatsWithCurves();
            if (AppState.lodRows.length > 0) recomputeLodFit();
          } else {
            const errScale = Number(AppState.errBarScale) || 1;
            const rawDelta = deltaY / errScale;
            eds.row.values = eds.origValues.map(val => Number.isFinite(val) ? (val + rawDelta) : val);
          }
          renderPlot();
          const st = computeErrBarRowStats(eds.row.values, AppState.errBarScale);
          setStatus(`误差棒联动调峰高：${eds.row.label} → Mean=${formatScientificNice(st.mean)} ± ${formatScientificNice(st.sd || 0)}${eds.snaps.length > 0 ? `（同步缩放 ${eds.snaps.length} 条曲线）` : ''}`);
          return true;
        }
        const inCanvas = pos.x >= 0 && pos.x <= targetCanvas.clientWidth && pos.y >= 0 && pos.y <= targetCanvas.clientHeight;
        let hitUid = null;
        for (const hp of AppState.errBarHitPoints) {
          if ((hp.x - pos.x) ** 2 + (hp.y - pos.y) ** 2 <= 144) { hitUid = hp.uid; break; }
        }
        if (hitUid !== AppState.errBarHoverUid) {
          AppState.errBarHoverUid = hitUid;
          targetCanvas.style.cursor = hitUid !== null ? 'ns-resize' : 'default';
          renderPlot();
        }
        if (!inCanvas && AppState.errBarHoverUid !== null) {
          AppState.errBarHoverUid = null;
          renderPlot();
        }
        return false;
      };

      const finishErrBarDrag = () => {
        const eds = AppState.errBarDragState;
        if (!eds) return false;
        AppState.errBarDragState = null;
        eds.canvas.style.cursor = 'default';
        if (eds.moved) {
          refreshAll();
          const st = computeErrBarRowStats(eds.row.values, AppState.errBarScale);
          setStatus(`已完成误差棒联动调峰高（${eds.row.label}，Mean=${formatScientificNice(st.mean)} ± ${formatScientificNice(st.sd || 0)}，Ctrl+Z 可撤销）。`);
        } else if (eds.snaps.length > 0) {
          const primaryIdx = eds.snaps.find(s => !AppState.series[s.seriesIdx].isSimulated)?.seriesIdx ?? eds.snaps[0].seriesIdx;
          AppState.activeSeriesIdx = primaryIdx;
          AppState.selectedSeriesIds = new Set(eds.snaps.map(s => AppState.series[s.seriesIdx].id));
          AppState.lastSeriesAnchorIdx = primaryIdx;
          renderSeriesList();
          setStatus(`已定位到条件「${eds.row.label}」对应的 ${eds.snaps.length} 条曲线（上下拖动紫点可实时调峰高）。`);
        }
        return true;
      };

      if (dom.splitLodCanvas) {
        dom.splitLodCanvas.addEventListener('contextmenu', e => e.preventDefault());
        dom.splitLodCanvas.addEventListener('mousedown', e => {
          if (AppState.plotView !== 'split') return;
          const r = dom.splitLodCanvas.getBoundingClientRect();
          handleLodMouseDown(dom.splitLodCanvas, { x: e.clientX - r.left, y: e.clientY - r.top }, e);
        });
        dom.splitLodCanvas.addEventListener('dblclick', e => {
          if (AppState.plotView !== 'split') return;
          const r = dom.splitLodCanvas.getBoundingClientRect();
          const pos = { x: e.clientX - r.left, y: e.clientY - r.top };
          for (const hp of AppState.lodScatterHitPoints) {
            if ((hp.x - pos.x) ** 2 + (hp.y - pos.y) ** 2 <= 121) {
              hp.row.enabled = !hp.row.enabled;
              recomputeLodFit(); renderPlot(); renderDataTable();
              setStatus(`已${hp.row.enabled ? '恢复' : '剔除'}浓度 C=${hp.row.conc} 参与线性拟合。`);
              return;
            }
          }
        });
      }

      canvas.addEventListener('mousedown', e => {
        hideCoordTooltip();
        const pos = getCanvasMousePos(e);
        if (AppState.plotView === 'lod') {
          handleLodMouseDown(canvas, pos, e);
          return;
        }
        if (AppState.plotView === 'errbar') {
          handleErrBarMouseDown(canvas, pos, e);
          return;
        }
        if (!isCurveCanvasActive()) return;
        const s = getActiveSeries(); if (getRowCount() === 0 || !s) return;

        if (e.button === 0 && !AppState.spaceDown) {
          for (const hb of AppState.legendHitBoxes) {
            if (pos.x >= hb.x && pos.x <= hb.x + hb.w && pos.y >= hb.y && pos.y <= hb.y + hb.h) {
              handleSeriesSelectClick(hb.seriesIdx, e); return;
            }
          }
        }

        const pr = getPlotRect(), dPos = pxToData(pos.x, pos.y, pr);
        if (e.button === 2 || AppState.spaceDown || AppState.mode === 'pan') {
          AppState.dragState = { type: 'pan', startPx: pos, startView: { ...AppState.view } };
          canvas.style.cursor = 'grabbing'; return;
        }
        if (e.button !== 0) return;
        if (AppState.compareViewMode && AppState.compareViewMode !== 'normal') {
          setStatus('当前处于叠层对比视角（只读），连续点击「切换视图」回到常规模式即可编辑。');
          return;
        }

        // 计算模式：计算 σ 取数
        if (AppState.mode === 'calc_sigma') {
          if (AppState.sigmaPickMode === 'box_max') {
            AppState.dragState = { type: 'sigma_box', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
          } else if (AppState.sigmaPickMode === 'click_x') {
            // 在点击的电位 X 处，对所有可见空白曲线取最近 X 点的 Y 值
            const xTarget = dPos.x;
            let added = 0;
            AppState.series.forEach((ser, sIdx) => {
              if (!ser.visible) return;
              let bestR = -1, bestDx = Infinity;
              for (let i = 0; i < ser.curX.length; i++) {
                const dx = Math.abs(ser.curX[i] - xTarget);
                if (dx < bestDx && !Number.isNaN(ser.curY[i])) { bestDx = dx; bestR = i; }
              }
              if (bestR >= 0) {
                AppState.sigmaPoints.push({
                  uid: AppState.sigmaUidCounter++, seriesIdx: sIdx, seriesName: ser.name, rowIdx: bestR,
                  xVal: ser.curX[bestR], yVal: ser.curY[bestR],
                  xStr: getFormattedSeriesVal(ser, bestR, 'x'), yStr: getFormattedSeriesVal(ser, bestR, 'y')
                });
                added++;
              }
            });
            switchRightTab('sigma');
            setStatus(`已在电位 X≈${formatTick(xTarget)} 处提取 ${added} 条空白曲线的响应值。`);
            refreshAll();
          } else {
            const hit = findNearestPoint(pos, pr, true);
            if (hit.rowIdx < 0) return;
            const ser = AppState.series[hit.seriesIdx];
            AppState.sigmaPoints.push({
              uid: AppState.sigmaUidCounter++, seriesIdx: hit.seriesIdx, seriesName: ser.name, rowIdx: hit.rowIdx,
              xVal: ser.curX[hit.rowIdx], yVal: ser.curY[hit.rowIdx],
              xStr: getFormattedSeriesVal(ser, hit.rowIdx, 'x'), yStr: getFormattedSeriesVal(ser, hit.rowIdx, 'y')
            });
            switchRightTab('sigma');
            setStatus(`已添加空白点：${ser.name} #${hit.rowIdx + 1}。`);
            refreshAll();
          }
          return;
        }

        // 统计模式
        if (AppState.mode === 'stat_box') { AppState.dragState = { type: 'stat_box', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x }; return; }
        if (AppState.mode === 'stat_pick') {
          const hit = findNearestPoint(pos, pr, AppState.editingStatUid === null ? AppState.statAllVisible : false);
          if (hit.rowIdx < 0) return;
          if (AppState.editingStatUid !== null) {
            const rec = AppState.peakStats.find(r => r.uid === AppState.editingStatUid);
            if (rec) {
              const ts = AppState.series[rec.seriesIdx];
              let bestR = hit.rowIdx, bestD = Infinity;
              for (let i = 0; i < ts.curX.length; i++) { const pt = dataToPx(ts.curX[i], ts.curY[i], pr), d2 = (pt.x - pos.x) ** 2 + (pt.y - pos.y) ** 2; if (d2 < bestD) { bestD = d2; bestR = i; } }
              rec.rowIdx = bestR; rec.xVal = ts.curX[bestR]; rec.yVal = ts.curY[bestR];
              rec.xStr = getFormattedSeriesVal(ts, bestR, 'x'); rec.yStr = getFormattedSeriesVal(ts, bestR, 'y');
              setStatus(`已修改「${rec.groupName} - ${ts.name}」为 #${bestR + 1}。`);
            }
            AppState.editingStatUid = null;
          } else {
            const gName = dom.txtPeakGroupName.value.trim() || `手动点${AppState.peakGroupCounter}`;
            addOrUpdateStatRecord(hit.seriesIdx, hit.rowIdx, gName, AppState.peakGroupCounter++);
            setStatus(`已手动记录「${AppState.series[hit.seriesIdx].name}」点 #${hit.rowIdx + 1}。`);
          }
          switchRightTab('stats'); refreshAll(); return;
        }

        if (AppState.mode === 'stat_sim') {
          const hitZ = hitTestSimZone(pos.x, pr);
          if (hitZ) {
            AppState.dragState = {
              type: 'sim_zone_edit',
              uid: hitZ.zone.uid,
              part: hitZ.part,
              origXMin: hitZ.zone.xMin,
              origXMax: hitZ.zone.xMax,
              startDataX: dPos.x
            };
            dom.canvas.style.cursor = hitZ.part === 'body' ? 'grabbing' : 'ew-resize';
            renderPlot();
            return;
          }
          AppState.dragState = { type: 'sim_zone', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x }; return;
        }
        // 编辑模式
        if (AppState.mode === 'baseline') {
          if (AppState.blPickingY) {
            const hit = findNearestPoint(pos, pr, true);
            const refY = (hit.rowIdx >= 0 && AppState.series[hit.seriesIdx]) ? AppState.series[hit.seriesIdx].curY[hit.rowIdx] : dPos.y;
            AppState.blTargetY = refY; AppState.blPickingY = false;
            dom.numBlTargetY.value = Number(refY.toPrecision(6));
            dom.btnBlPickY.classList.remove('btn-primary'); dom.btnBlPickY.textContent = '图上吸取 Y';
            setStatus(`已吸取目标基线 Y = ${formatScientificNice(refY)}，画布已实时预览调平效果。`);
            renderPlot(); return;
          }
          if (AppState.blMode === 'region') {
            if (AppState.blRegionSub === 'align') {
              if (AppState.movePickingRefY) {
                const hit = findNearestPoint(pos, pr, true);
                const refY = (hit.rowIdx >= 0 && AppState.series[hit.seriesIdx]) ? AppState.series[hit.seriesIdx].curY[hit.rowIdx] : dPos.y;
                AppState.moveTargetY = refY;
                AppState.movePickingRefY = false;
                dom.numTargetBaseY.value = Number(refY.toPrecision(6));
                dom.btnPickBaseY.classList.remove('btn-primary');
                dom.btnPickBaseY.textContent = '吸取参考 Y';
                updateMoveControls();
                setStatus(`已吸取参考基线 Y = ${formatScientificNice(refY)}，点击「齐平对齐」即可应用。`);
                renderPlot(); return;
              }
              const ms = AppState.moveSelection;
              if (ms && ms.seriesId === s.id && dPos.x >= ms.xStart && dPos.x <= ms.xEnd) {
                pushHistory(`框选压向基线 (${s.name})`);
                const refBaseY = estimateLocalRefBaseY(s.curY, ms.idxStart, ms.idxEnd, AppState.moveTargetY);
                let maxDev = 0, sumOff = 0, cntOff = 0;
                for (let i = ms.idxStart; i <= ms.idxEnd; i++) {
                  if (Number.isNaN(s.curY[i])) continue;
                  const off = s.curY[i] - refBaseY;
                  maxDev = Math.max(maxDev, Math.abs(off));
                  sumOff += off; cntOff++;
                }
                const meanOff = cntOff > 0 ? sumOff / cntOff : 0;
                AppState.dragState = {
                  type: 'move_region_drag', op: 'compress',
                  startData: dPos, dx: 0, dy: 0, ratio: 0, refBaseY, maxDev, meanOff,
                  baseX: new Float64Array(s.curX), baseY: new Float64Array(s.curY)
                };
                canvas.style.cursor = 'ns-resize';
              } else {
                AppState.dragState = { type: 'move_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
              }
            } else {
              AppState.dragState = { type: 'bl_region', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x, previews: null };
            }
          } else {
            AppState.dragState = { type: 'bl_zone', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
          }
          return;
        }
        if (AppState.mode === 'erase') {
          AppState.dragState = { type: 'erase', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x, idxStart: -1, idxEnd: -1, preview: null };
        } else if (AppState.mode === 'smooth') {
          AppState.dragState = { type: 'smooth', xPxStart: pos.x, yPxStart: pos.y, xPxEnd: pos.x, yPxEnd: pos.y, xDataStart: dPos.x, yDataStart: dPos.y, indices: [], preview: null };
        } else if (AppState.mode === 'peakshift') {
          const sels = Array.isArray(AppState.peakSelections) ? AppState.peakSelections : [];
          const wantAdd = Boolean(e.ctrlKey || e.metaKey || e.shiftKey);
          const hitAny = !wantAdd && sels.some(ps => dPos.x >= ps.xStart && dPos.x <= ps.xEnd);
          if (hitAny) {
            const targetIdxs = getSelectedSeriesIndices(AppState.peakShiftScope);
            const snapshots = [];
            for (const i of targetIdxs) {
              const ser = AppState.series[i];
              const ranges = [];
              for (const ps of sels) {
                const rng = findIndexRangeByX(ser.curX, ps.xStart, ps.xEnd);
                if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) ranges.push(rng);
              }
              if (ranges.length > 0) snapshots.push({ seriesIdx: i, baseY: new Float64Array(ser.curY), ranges });
            }
            if (snapshots.length > 0) {
              const peakTag = sels.length > 1 ? `${sels.length}峰同步` : '单峰';
              const serTag = snapshots.length > 1 ? `${snapshots.length}条曲线` : AppState.series[snapshots[0].seriesIdx].name;
              pushHistoryBatch(`峰挪位·${peakTag} (${serTag})`, snapshots.map(o => o.seriesIdx));
              AppState.dragState = { type: 'peak_drag', startDataX: dPos.x, shiftX: 0, snapshots };
              canvas.style.cursor = 'ew-resize';
            }
          } else {
            AppState.dragState = { type: 'peak_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x, append: Boolean(AppState.peakShiftMulti || wantAdd) };
          }
        } else if (AppState.mode === 'move') {
          const targetIdxs = getSelectedSeriesIndices(AppState.moveCurveScope);
          const snapshots = targetIdxs.map(i => {
            const ser = AppState.series[i];
            return { seriesIdx: i, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) };
          });
          if (snapshots.length === 0) return;
          const label = snapshots.length > 1 ? `整体平移 (${snapshots.length}条曲线)` : `整体平移 (${AppState.series[snapshots[0].seriesIdx].name})`;
          pushHistoryBatch(label, snapshots.map(o => o.seriesIdx));
          AppState.dragState = { type: 'move', startData: dPos, snapshots };
          canvas.style.cursor = 'move';
        } else if (AppState.mode === 'peak_reshape') {
          if (AppState.globalBrushPickingX) {
            const hit = findNearestPoint(pos, pr, true);
            const refX = (hit.rowIdx >= 0 && AppState.series[hit.seriesIdx]) ? AppState.series[hit.seriesIdx].curX[hit.rowIdx] : dPos.x;
            AppState.globalBrushPeakX = refX; AppState.globalBrushPickingX = false;
            dom.numGlobalBrushPeakX.value = Number(refX.toPrecision(6));
            dom.btnGlobalBrushPickX.classList.remove('btn-primary'); dom.btnGlobalBrushPickX.textContent = '图上选顶点 X';
            if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot();
            setStatus(`已锁定峰型重塑顶点 X = ${formatTick(refX)}。`);
            return;
          }
          if (AppState.globalBrushPickingY) {
            const hit = findNearestPoint(pos, pr, true);
            const refY = (hit.rowIdx >= 0 && AppState.series[hit.seriesIdx]) ? AppState.series[hit.seriesIdx].curY[hit.rowIdx] : dPos.y;
            AppState.globalBrushBaseY = refY; AppState.globalBrushPickingY = false;
            dom.numGlobalBrushBaseY.value = Number(refY.toPrecision(6));
            dom.btnGlobalBrushPickY.classList.remove('btn-primary'); dom.btnGlobalBrushPickY.textContent = '图上吸取 Y';
            if (!reapplyLastLiveOp('peak_reshape', false)) renderPlot();
            setStatus(`已吸取峰型重塑目标基线 Y = ${formatScientificNice(refY)}。`);
            return;
          }
          AppState.dragState = { type: 'global_brush', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x, previews: null };
        } else if (AppState.mode === 'peak_tilt') {
          const ts = AppState.peakTiltSelection;
          const hitSel = ts && dPos.x >= ts.xStart && dPos.x <= ts.xEnd && (AppState.peakTiltScope === 'visible' || ts.seriesId === s.id);
          if (hitSel) {
            const targetIdxs = getSelectedSeriesIndices(AppState.peakTiltScope);
            const snapshots = [];
            for (const i of targetIdxs) {
              const ser = AppState.series[i];
              const rng = findIndexRangeByX(ser.curX, ts.xStart, ts.xEnd);
              if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 2) {
                snapshots.push({ seriesIdx: i, idxStart: rng.idxStart, idxEnd: rng.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) });
              }
            }
            if (snapshots.length > 0) {
              pushHistoryBatch(`峰位倾斜 (${snapshots.length}条曲线)`, snapshots.map(o => o.seriesIdx));
              AppState.dragState = { type: 'peak_tilt_drag', startDataX: dPos.x, shear: 0, snapshots };
              canvas.style.cursor = 'ew-resize';
            }
          } else {
            AppState.dragState = { type: 'peak_tilt_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
          }
        } else if (AppState.mode === 'peak_sym') {
          AppState.dragState = { type: 'peak_sym_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
        } else if (AppState.mode === 'brush') {
          if (AppState.brushMode === 'scale') {
            const bs = AppState.brushScaleSelection;
            const hitSel = bs && dPos.x >= bs.xStart && dPos.x <= bs.xEnd
              && (AppState.brushScaleScope === 'visible' || getSelectedSeriesIndices('active').length > 1 || bs.seriesId === s.id);
            if (hitSel) {
              const targetIdxs = getSelectedSeriesIndices(AppState.brushScaleScope);
              const snapshots = [];
              for (const i of targetIdxs) {
                const ser = AppState.series[i];
                const rng = findIndexRangeByX(ser.curX, bs.xStart, bs.xEnd);
                if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) {
                  let bestIdx = rng.idxStart, bestAbs = -1;
                  for (let k = rng.idxStart; k <= rng.idxEnd; k++) {
                    const baseK = computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, k);
                    const dev = Math.abs(ser.curY[k] - baseK);
                    if (!Number.isNaN(dev) && dev > bestAbs) { bestAbs = dev; bestIdx = k; }
                  }
                  const baseAtPeak = computeSlopeBaselineAt(ser.curX, ser.curY, rng.idxStart, rng.idxEnd, bestIdx);
                  const h0 = ser.curY[bestIdx] - baseAtPeak;
                  snapshots.push({ seriesIdx: i, idxStart: rng.idxStart, idxEnd: rng.idxEnd, peakIdx: bestIdx, baseAtPeak, h0, baseY: new Float64Array(ser.curY) });
                }
              }
              if (snapshots.length > 0) {
                const primarySnap = snapshots.find(o => o.seriesIdx === AppState.activeSeriesIdx) || snapshots[0];
                const serTag = snapshots.length > 1 ? `${snapshots.length}条曲线` : AppState.series[primarySnap.seriesIdx].name;
                pushHistoryBatch(`保形调峰高 (${serTag})`, snapshots.map(o => o.seriesIdx));
                AppState.dragState = { type: 'brush_scale_drag', startMouseY: dPos.y, scale: 1, primaryH0: primarySnap.h0, snapshots };
                canvas.style.cursor = 'ns-resize';
              }
            } else {
              AppState.dragState = { type: 'brush_scale_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
            }
          } else if (AppState.brushMode === 'fit') {
            const bf = AppState.brushFitSelection;
            if (bf && bf.seriesId === s.id && dPos.x >= bf.xStart && dPos.x <= bf.xEnd) {
              const rng = findIndexRangeByX(s.curX, bf.xStart, bf.xEnd);
              if (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1) {
                pushHistory(`区间推拉 (${s.name})`);
                AppState.dragState = { type: 'brush_fit_drag', startMouseY: dPos.y, idxStart: rng.idxStart, idxEnd: rng.idxEnd, baseY: new Float64Array(s.curY) };
                canvas.style.cursor = 'ns-resize';
              }
            } else {
              AppState.dragState = { type: 'brush_fit_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
            }
          } else {
            const { rowIdx } = findNearestPoint(pos, pr, false); if (rowIdx < 0) return;
            pushHistory(`自由笔刷 (${s.name})`);
            const xSpan = Math.abs(s.curX[s.curX.length - 1] - s.curX[0]) || 1;
            const radiusX = xSpan * ((Number(AppState.brushRadiusPct) || 8) / 100);
            AppState.dragState = { type: 'brush', centerIdx: rowIdx, centerX: s.curX[rowIdx], radiusX, startMouseY: dPos.y, baseSnapshot: new Float64Array(s.curY) };
          }
        } else if (AppState.mode === 'merge') {
          const actSeg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
          if (actSeg) {
            const shifted = getMergeSegmentShiftedXY(actSeg);
            const xMinS = Math.min(shifted.x[0], shifted.x[shifted.x.length - 1]);
            const xMaxS = Math.max(shifted.x[0], shifted.x[shifted.x.length - 1]);
            if (dPos.x >= xMinS && dPos.x <= xMaxS) {
              AppState.dragState = { type: 'merge_drag', segUid: actSeg.uid, startData: dPos, baseDx: actSeg.dx || 0, baseDy: actSeg.dy || 0 };
              canvas.style.cursor = AppState.mergeAllowX ? 'move' : 'ns-resize';
              return;
            }
          }
          AppState.dragState = { type: 'merge_select', xPxStart: pos.x, xPxEnd: pos.x, xDataStart: dPos.x };
        } else if (AppState.mode === 'point') {
          const { rowIdx } = findNearestPoint(pos, pr, false); if (rowIdx < 0) return;
          pushHistory(`单点微调 #${rowIdx + 1} (${s.name})`);
          AppState.dragState = { type: 'point', targetIdx: rowIdx };
          s.curY[rowIdx] = dPos.y; renderPlot();
        }
      });

      window.addEventListener('mousemove', e => {
        if (AppState.lodDragState) {
          const tc = AppState.lodDragState.canvas;
          const r = tc.getBoundingClientRect();
          handleLodMouseMove(tc, { x: e.clientX - r.left, y: e.clientY - r.top });
          return;
        }
        if (AppState.errBarDragState) {
          const tc = AppState.errBarDragState.canvas;
          const r = tc.getBoundingClientRect();
          handleErrBarMouseMove(tc, { x: e.clientX - r.left, y: e.clientY - r.top });
          return;
        }
        if (AppState.plotView === 'lod') {
          handleLodMouseMove(dom.canvas, getCanvasMousePos(e));
          return;
        }
        if (AppState.plotView === 'errbar') {
          handleErrBarMouseMove(dom.canvas, getCanvasMousePos(e));
          return;
        }
        if (AppState.plotView === 'split' && dom.splitLodCanvas && !AppState.dragState) {
          const r = dom.splitLodCanvas.getBoundingClientRect();
          const sp = { x: e.clientX - r.left, y: e.clientY - r.top };
          if (sp.x >= 0 && sp.x <= r.width && sp.y >= 0 && sp.y <= r.height) {
            handleLodMouseMove(dom.splitLodCanvas, sp);
            hideCoordTooltip();
            return;
          } else if (AppState.lodHoverUid !== null) {
            AppState.lodHoverUid = null;
            renderSplitLodPane();
          }
        }
        if (!isCurveCanvasActive()) { hideCoordTooltip(); return; }
        const s = getActiveSeries(); if (getRowCount() === 0 || !s) { hideCoordTooltip(); return; }
        const pr = getPlotRect(), pos = getCanvasMousePos(e);
        const inPlot = pos.x >= pr.x && pos.x <= pr.x + pr.pw && pos.y >= pr.y && pos.y <= pr.y + pr.ph;

        if (inPlot || AppState.dragState) {
          AppState.mousePx = pos; AppState.mouseData = pxToData(pos.x, pos.y, pr);
          if (!AppState.dragState) {
            const searchAll = (AppState.mode === 'stat_pick' && AppState.statAllVisible && AppState.editingStatUid === null) || (AppState.mode === 'calc_sigma' && AppState.sigmaPickMode === 'click_pt');
            const hit = findNearestPoint(pos, pr, searchAll);
            AppState.hoverIndex = hit.rowIdx; AppState.hoverSeriesIdx = hit.seriesIdx;
            if (AppState.mode === 'peakshift' && Array.isArray(AppState.peakSelections) && AppState.peakSelections.length > 0) {
              const overAny = AppState.peakSelections.some(ps => AppState.mouseData.x >= ps.xStart && AppState.mouseData.x <= ps.xEnd);
              dom.canvas.style.cursor = (overAny && !(e.ctrlKey || e.metaKey || e.shiftKey)) ? 'ew-resize' : 'crosshair';
            } else if (AppState.mode === 'brush' && AppState.brushMode === 'scale') {
              const bs = AppState.brushScaleSelection;
              const overBs = bs && AppState.mouseData.x >= bs.xStart && AppState.mouseData.x <= bs.xEnd
                && (AppState.brushScaleScope === 'visible' || getSelectedSeriesIndices('active').length > 1 || bs.seriesId === s.id);
              dom.canvas.style.cursor = overBs ? 'ns-resize' : 'crosshair';
            } else if (AppState.mode === 'brush' && AppState.brushMode === 'fit') {
              const bf = AppState.brushFitSelection;
              const overBf = bf && bf.seriesId === s.id && AppState.mouseData.x >= bf.xStart && AppState.mouseData.x <= bf.xEnd;
              dom.canvas.style.cursor = overBf ? 'ns-resize' : 'crosshair';
            } else if (AppState.mode === 'merge') {
              const actSeg = AppState.mergeSegments.find(g => g.uid === AppState.mergeActiveUid);
              let overAct = false;
              if (actSeg) {
                const sh = getMergeSegmentShiftedXY(actSeg);
                const xMinS = Math.min(sh.x[0], sh.x[sh.x.length - 1]), xMaxS = Math.max(sh.x[0], sh.x[sh.x.length - 1]);
                overAct = AppState.mouseData.x >= xMinS && AppState.mouseData.x <= xMaxS;
              }
              dom.canvas.style.cursor = overAct ? (AppState.mergeAllowX ? 'move' : 'ns-resize') : 'crosshair';
            } else if (AppState.mode === 'baseline' && AppState.blMode === 'region' && AppState.blRegionSub === 'align') {
              if (AppState.movePickingRefY) dom.canvas.style.cursor = 'crosshair';
              else if (AppState.moveSelection && AppState.moveSelection.seriesId === s.id && AppState.mouseData.x >= AppState.moveSelection.xStart && AppState.mouseData.x <= AppState.moveSelection.xEnd) {
                dom.canvas.style.cursor = 'ns-resize';
              } else dom.canvas.style.cursor = 'crosshair';
            } else if (AppState.mode === 'stat_sim') {
              const hitZ = hitTestSimZone(pos.x, pr);
              const nextUid = hitZ ? hitZ.zone.uid : null;
              if (AppState.hoverSimZoneUid !== nextUid) { AppState.hoverSimZoneUid = nextUid; renderPlot(); }
              dom.canvas.style.cursor = hitZ ? (hitZ.part === 'body' ? 'grab' : 'ew-resize') : 'crosshair';
            }
            if (inPlot) scheduleCoordTooltip(pos);
            else hideCoordTooltip();
          } else {
            hideCoordTooltip();
          }
          updateCoordReadout();
        } else { AppState.mousePx = null; AppState.hoverIndex = -1; hideCoordTooltip(); }

        const ds = AppState.dragState; if (!ds) { renderPlot(); return; }

        if (ds.type === 'pan') {
          const sv = ds.startView, dxData = ((pos.x - ds.startPx.x) / pr.pw) * (sv.xMax - sv.xMin), dyData = ((pos.y - ds.startPx.y) / pr.ph) * (sv.yMax - sv.yMin);
          AppState.view = { xMin: sv.xMin - dxData, xMax: sv.xMax - dxData, yMin: sv.yMin + dyData, yMax: sv.yMax + dyData }; renderPlot();
        } else if (ds.type === 'erase') {
          ds.xPxEnd = Math.max(pr.x, Math.min(pr.x + pr.pw, pos.x));
          const xDataEnd = pxToData(ds.xPxEnd, pos.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xDataEnd), Math.max(ds.xDataStart, xDataEnd));
          ds.idxStart = idxStart; ds.idxEnd = idxEnd;
          ds.preview = (idxStart >= 0 && idxEnd >= idxStart) ? computePeakErase(s.curX, s.curY, idxStart, idxEnd, AppState.interpMethod, AppState.anchorSpan, AppState.keepNoise) : null;
          renderPlot();
        } else if (ds.type === 'smooth') {
          ds.xPxEnd = Math.max(pr.x, Math.min(pr.x + pr.pw, pos.x)); ds.yPxEnd = Math.max(pr.y, Math.min(pr.y + pr.ph, pos.y));
          const endData = pxToData(ds.xPxEnd, ds.yPxEnd, pr);
          const xMin = Math.min(ds.xDataStart, endData.x), xMax = Math.max(ds.xDataStart, endData.x), yMin = Math.min(ds.yDataStart, endData.y), yMax = Math.max(ds.yDataStart, endData.y);
          const targetIdxs = getSelectedSeriesIndices(AppState.smoothScope);
          const useXOnly = targetIdxs.length > 1 || AppState.smoothMethod === 'fillet';
          const previews = [];
          for (const sIdx of targetIdxs) {
            const ser = AppState.series[sIdx]; if (!ser) continue;
            let idxStart = -1, idxEnd = -1;
            for (let i = 0; i < ser.curX.length; i++) {
              if (Number.isNaN(ser.curX[i]) || Number.isNaN(ser.curY[i])) continue;
              const inX = ser.curX[i] >= xMin && ser.curX[i] <= xMax;
              const inY = useXOnly || (ser.curY[i] >= yMin && ser.curY[i] <= yMax);
              if (inX && inY) {
                if (idxStart === -1) idxStart = i;
                idxEnd = i;
              }
            }
            if (idxStart >= 0 && idxEnd >= idxStart) {
              const res = computeSeamlessBoxSmooth(ser.curX, ser.curY, idxStart, idxEnd, AppState.smoothMethod, AppState.smoothWindow, AppState.smoothIter, AppState.smoothDensify);
              if (res) previews.push({ seriesIdx: sIdx, isActive: sIdx === AppState.activeSeriesIdx, idxStart, idxEnd, res });
            }
          }
          ds.previews = previews;
          if (previews.length > 0) {
            const first = previews[0].res;
            const densMsg = first.added > 0 ? ` → 加密 +${first.added} 点` : '';
            setStatus(`${AppState.smoothMethod === 'fillet' ? '拐角倒圆' : '局部平滑'}预览：命中 ${previews.length} 条曲线（区间约 ${first.origCount} 点${densMsg}），松手应用。`);
          }
          renderPlot();
        } else if (ds.type === 'global_brush') {
          ds.xPxEnd = Math.max(pr.x, Math.min(pr.x + pr.pw, pos.x));
          const xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const xMin = Math.min(ds.xDataStart, xEndData), xMax = Math.max(ds.xDataStart, xEndData);
          const idxs = getSelectedSeriesIndices(AppState.globalBrushScope);
          // 使用所有目标曲线的全局联合 Y 跨度，并计算统一公共基线（防止未填 Y 时各曲线各飞各的）
          let gMin = Infinity, gMax = -Infinity;
          const lowMeans = [];
          for (const i of idxs) {
            const ser = AppState.series[i];
            const vals = [];
            for (const y of ser.curY) if (Number.isFinite(y)) { if (y < gMin) gMin = y; if (y > gMax) gMax = y; vals.push(y); }
            if (vals.length) {
              vals.sort((a, b) => a - b);
              const take = Math.max(1, Math.floor(vals.length * 0.2));
              lowMeans.push(vals.slice(0, take).reduce((a, b) => a + b, 0) / take);
            }
          }
          const refSpan = gMax > gMin ? (gMax - gMin) : undefined;
          const commonBaseY = Number.isFinite(AppState.globalBrushBaseY)
            ? AppState.globalBrushBaseY
            : (lowMeans.length ? Math.min(...lowMeans) : NaN);
          const previews = [];
          idxs.forEach((i, j) => {
            const ser = AppState.series[i];
            const { idxStart, idxEnd } = findIndexRangeByX(ser.curX, xMin, xMax);
            if (idxStart >= 0 && idxEnd > idxStart) {
              const r = computeGlobalPeakSculpt(ser.curX, ser.curY, idxStart, idxEnd, commonBaseY, AppState.globalBrushSteep, AppState.globalBrushOuter, 1, {
                peakX: AppState.globalBrushPeakX, slotIndex: j, slotCount: idxs.length, refSpan, seed: i * 1.73 + 0.41
              });
              previews.push({ seriesIdx: i, isActive: i === AppState.activeSeriesIdx, curX: r.curX, curY: r.curY });
            }
          });
          ds.previews = previews;
          renderPlot();
        } else if (ds.type === 'bl_region') {
          ds.xPxEnd = Math.max(pr.x, Math.min(pr.x + pr.pw, pos.x));
          const xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const xMin = Math.min(ds.xDataStart, xEndData), xMax = Math.max(ds.xDataStart, xEndData);
          const idxs = getSelectedSeriesIndices(AppState.blScope);
          const previews = [];
          for (const i of idxs) {
            const ser = AppState.series[i];
            const { idxStart, idxEnd } = findIndexRangeByX(ser.curX, xMin, xMax);
            if (idxStart >= 0 && idxEnd >= idxStart) {
              const r = computeBoxBaselineLeveling(ser.curX, ser.curY, idxStart, idxEnd, AppState.blRegionRipple, AppState.blRegionFeather, 1);
              previews.push({ seriesIdx: i, isActive: i === AppState.activeSeriesIdx, curX: r.curX, curY: r.curY });
            }
          }
          ds.previews = previews;
          renderPlot();
        } else if (ds.type === 'sim_zone_edit') {
          const z = (AppState.simZones || []).find(item => item.uid === ds.uid);
          if (!z) return;
          const curX = pxToData(pos.x, pos.y, pr).x;
          const minGap = Math.max(1e-4, Math.abs(AppState.view.xMax - AppState.view.xMin) * 0.002);
          if (ds.part === 'left') {
            z.xMin = Math.min(ds.origXMax - minGap, curX);
          } else if (ds.part === 'right') {
            z.xMax = Math.max(ds.origXMin + minGap, curX);
          } else {
            const dx = curX - ds.startDataX;
            z.xMin = ds.origXMin + dx;
            z.xMax = ds.origXMax + dx;
          }
          const minInp = dom.simZoneList && dom.simZoneList.querySelector(`[data-simz-min="${z.uid}"]`);
          const maxInp = dom.simZoneList && dom.simZoneList.querySelector(`[data-simz-max="${z.uid}"]`);
          if (minInp) minInp.value = Number(z.xMin.toFixed(4));
          if (maxInp) maxInp.value = Number(z.xMax.toFixed(4));
          renderPlot();
        } else if (ds.type === 'peak_select' || ds.type === 'peak_tilt_select' || ds.type === 'peak_sym_select' || ds.type === 'brush_scale_select' || ds.type === 'brush_fit_select' || ds.type === 'merge_select' || ds.type === 'move_select' || ds.type === 'bl_zone' || ds.type === 'sim_zone' || ds.type === 'stat_box' || ds.type === 'sigma_box') {
          ds.xPxEnd = Math.max(pr.x, Math.min(pr.x + pr.pw, pos.x)); renderPlot();
        } else if (ds.type === 'peak_tilt_drag') {
          const ts = AppState.peakTiltSelection; if (!ts || !ds.snapshots) return;
          const xSpan = (ts.xEnd - ts.xStart) || 1;
          ds.shear = Math.max(-0.80, Math.min(0.80, ((pxToData(pos.x, pos.y, pr).x - ds.startDataX) / xSpan) * 1.8));
          for (const snap of ds.snapshots) {
            const ser = AppState.series[snap.seriesIdx];
            const r = computeLocalPeakShear(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, ds.shear, 1);
            ser.curX = r.curX; ser.curY = r.curY;
          }
          const pct = Math.round(ds.shear * 100);
          dom.rngPeakTiltPos.value = String(pct); dom.lblPeakTiltPos.textContent = `${pct > 0 ? '+' : ''}${pct}%`;
          syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'peak_drag') {
          ds.shiftX = pxToData(pos.x, pos.y, pr).x - ds.startDataX;
          for (const snap of (ds.snapshots || [])) {
            const ser = AppState.series[snap.seriesIdx];
            if (ser) ser.curY = computeMultiPeakShift(ser.curX, snap.baseY, snap.ranges, ds.shiftX, AppState.peakBaseMethod);
          }
          dom.numPeakShiftX.value = Number(ds.shiftX.toPrecision(5)); syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'move') {
          const curD = pxToData(pos.x, pos.y, pr), dx = AppState.moveAxis === 'y' ? 0 : (curD.x - ds.startData.x), dy = AppState.moveAxis === 'x' ? 0 : (curD.y - ds.startData.y);
          for (const snap of (ds.snapshots || [])) {
            const ser = AppState.series[snap.seriesIdx];
            if (!ser) continue;
            for (let i = 0; i < ser.curX.length; i++) { ser.curX[i] = snap.baseX[i] + dx; ser.curY[i] = snap.baseY[i] + dy; }
          }
          dom.numMoveDx.value = Number(dx.toPrecision(5)); dom.numMoveDy.value = Number(dy.toPrecision(5)); syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'move_region_drag') {
          const ms = AppState.moveSelection; if (!ms) return;
          const curD = pxToData(pos.x, pos.y, pr);
          ds.dy = curD.y - ds.startData.y;
          if (ds.op === 'compress') {
            ds.dx = 0;
            const denom = Math.max(ds.maxDev, (AppState.view.yMax - AppState.view.yMin) * 0.12, 1e-12);
            // 无论选区在基线上方(向下压)还是下方(向上压)，朝向基线拖或任意垂直压动均平滑增大压缩程度 0%~100%
            let rawProgress = 0;
            if (Math.abs(ds.meanOff) >= ds.maxDev * 0.15) {
              rawProgress = ds.meanOff > 0 ? (-ds.dy / denom) : (ds.dy / denom);
            } else {
              rawProgress = Math.abs(ds.dy) / denom;
            }
            ds.ratio = Math.max(0, Math.min(1, rawProgress));
            const res = computeLocalYCompress(ds.baseX, ds.baseY, ms.idxStart, ms.idxEnd, ds.ratio, AppState.blRegionFeather, ds.refBaseY, 1);
            s.curX = res.curX; s.curY = res.curY;
            const pct = Math.round(ds.ratio * 100);
            AppState.moveCompressScale = pct;
            dom.rngCompressScale.value = String(pct);
            dom.lblCompressScale.textContent = `${pct}%`;
            setStatus(`框选局部压缩至基线中：压缩程度 ${pct}%，目标基线 Y=${formatTick(ds.refBaseY)}（保留微起伏）`);
            renderPlot();
          } else {
            ds.dx = AppState.moveAxis === 'y' ? 0 : (curD.x - ds.startData.x);
            ds.dy = AppState.moveAxis === 'x' ? 0 : (curD.y - ds.startData.y);
            const res = computeLocalRegionMove(ds.baseX, ds.baseY, ms.idxStart, ms.idxEnd, ds.dx, ds.dy, AppState.moveFeather, null, 1);
            s.curX = res.curX; s.curY = res.curY;
            dom.numMoveDx.value = Number(ds.dx.toPrecision(5)); dom.numMoveDy.value = Number(ds.dy.toPrecision(5)); renderPlot();
          }
        } else if (ds.type === 'brush_scale_drag') {
          const deltaY = pxToData(pos.x, pos.y, pr).y - ds.startMouseY;
          const h0 = ds.primaryH0;
          const rawScale = Math.abs(h0) > 1e-15 ? ((h0 + deltaY) / h0) : 1;
          ds.scale = Math.max(0.05, Math.min(5.0, rawScale));
          for (const snap of (ds.snapshots || [])) {
            const ser = AppState.series[snap.seriesIdx];
            if (ser) ser.curY = computeConformalPeakScale(ser.curX, snap.baseY, snap.idxStart, snap.idxEnd, ds.scale);
          }
          const pct = Math.round(ds.scale * 100);
          if (dom.rngBrushScalePct) { dom.rngBrushScalePct.value = String(Math.max(10, Math.min(300, pct))); dom.lblBrushScalePct.textContent = `${pct}%`; }
          const pSnap = (ds.snapshots || []).find(o => o.seriesIdx === AppState.activeSeriesIdx) || (ds.snapshots || [])[0];
          if (pSnap && dom.numBrushTargetPeakY && AppState.series[pSnap.seriesIdx]) {
            dom.numBrushTargetPeakY.value = Number(AppState.series[pSnap.seriesIdx].curY[pSnap.peakIdx].toPrecision(6));
          }
          syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'merge_drag') {
          const seg = AppState.mergeSegments.find(g => g.uid === ds.segUid);
          if (seg) {
            const curD = pxToData(pos.x, pos.y, pr);
            seg.dy = ds.baseDy + (curD.y - ds.startData.y);
            if (AppState.mergeAllowX) seg.dx = ds.baseDx + (curD.x - ds.startData.x);
            if (dom.numMergeSegDy) dom.numMergeSegDy.value = Number(seg.dy.toPrecision(5));
            if (dom.numMergeSegDx) dom.numMergeSegDx.value = Number((seg.dx || 0).toPrecision(5));
            setStatus(`片段调位（${seg.yMode === 'keep_peak' ? '保峰强移基线' : '整体上下移'}）：ΔY=${formatTick(seg.dy)}${AppState.mergeAllowX ? `，ΔX=${formatTick(seg.dx)}` : ''}（虚线为原曲线对照）`);
            renderPlot();
          }
        } else if (ds.type === 'brush_fit_drag') {
          const deltaY = pxToData(pos.x, pos.y, pr).y - ds.startMouseY;
          s.curY = computeRegionPushPull(ds.baseY, ds.idxStart, ds.idxEnd, deltaY);
          syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'brush') {
          const deltaY = pxToData(pos.x, pos.y, pr).y - ds.startMouseY;
          const cx = ds.centerX, rX = ds.radiusX;
          for (let i = 0; i < s.curY.length; i++) {
            const dx = Math.abs(s.curX[i] - cx);
            if (dx <= rX) s.curY[i] = ds.baseSnapshot[i] + deltaY * brushWeight(dx, rX, AppState.brushKernel);
          }
          AppState.hoverIndex = ds.centerIdx; syncLodLiveDuringDrag(); renderPlot();
        } else if (ds.type === 'point') {
          s.curY[ds.targetIdx] = pxToData(pos.x, pos.y, pr).y; AppState.hoverIndex = ds.targetIdx; syncLodLiveDuringDrag(); renderPlot();
        }
      });

      window.addEventListener('mouseup', () => {
        if (finishLodDrag()) return;
        if (finishErrBarDrag()) return;
        const ds = AppState.dragState, s = getActiveSeries(); if (!ds) return;
        AppState.dragState = null; updateCanvasCursor();

        if (ds.type === 'erase') {
          if (ds.preview && ds.idxStart >= 0 && ds.idxEnd >= ds.idxStart) {
            const snap = { seriesIdx: AppState.activeSeriesIdx, idxStart: ds.idxStart, idxEnd: ds.idxEnd, baseX: new Float64Array(s.curX), baseY: new Float64Array(s.curY) };
            pushHistory(`框选抹峰 [${s.name} #${ds.idxStart + 1}~#${ds.idxEnd + 1}]`);
            for (let k = 0; k < ds.preview.length; k++) s.curY[ds.idxStart + k] = ds.preview[k];
            AppState.lastLiveOp = { type: 'erase', datasetId: AppState.activeDatasetId, snapshots: [snap] };
            setStatus(`已完成「${s.name}」框选抹峰（共 ${ds.preview.length} 点，可继续微调右侧参数实时联动）。`); refreshAll();
          } else renderPlot();
        } else if (ds.type === 'smooth') {
          if (Array.isArray(ds.previews) && ds.previews.length > 0) {
            const snaps = ds.previews.map(p => {
              const ser = AppState.series[p.seriesIdx];
              return { seriesIdx: p.seriesIdx, idxStart: p.idxStart, idxEnd: p.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) };
            });
            const opName = AppState.smoothMethod === 'fillet' ? '拐角倒圆' : '局部平滑';
            pushHistoryBatch(`${opName} (${ds.previews.length}条曲线)`, ds.previews.map(p => p.seriesIdx));
            let totalAdded = 0;
            for (const p of ds.previews) {
              const ser = AppState.series[p.seriesIdx];
              ser.curX = p.res.curX; ser.curY = p.res.curY;
              if (p.res.added > 0) { totalAdded += p.res.added; remapStatsAfterDensify(p.seriesIdx); }
            }
            AppState.lastLiveOp = { type: 'smooth', datasetId: AppState.activeDatasetId, snapshots: snaps };
            const densTxt = totalAdded > 0 ? `，加密插点 +${totalAdded}` : '';
            setStatus(`已完成 ${ds.previews.length} 条曲线的${opName}${densTxt}（可继续调滑块实时联动，Ctrl+Z 可撤销）。`); refreshAll();
          } else { setStatus('所选区域内未包含目标曲线的数据点。'); renderPlot(); }
        } else if (ds.type === 'stat_box') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) < 4) { renderPlot(); return; }
          const xMinSel = Math.min(ds.xDataStart, xEndData), xMaxSel = Math.max(ds.xDataStart, xEndData);
          const xMidSel = (xMinSel + xMaxSel) / 2;
          let autoTargetName = '';
          if (!dom.txtPeakGroupName.value.trim() && Array.isArray(AppState.sigmaTargetEps)) {
            let bestDist = 0.08;
            for (const t of AppState.sigmaTargetEps) {
              const ep = Number(t && t.ep);
              if (Number.isFinite(ep) && Math.abs(ep - xMidSel) <= bestDist) {
                bestDist = Math.abs(ep - xMidSel);
                autoTargetName = String(t.label || '').trim();
              }
            }
          }
          const gOrder = AppState.peakGroupCounter++, gName = dom.txtPeakGroupName.value.trim() || autoTargetName || `峰${gOrder}`;
          let foundCnt = 0;
          AppState.series.forEach((ser, sIdx) => {
            if (AppState.statAllVisible ? !ser.visible : sIdx !== AppState.activeSeriesIdx) return;
            let bestRow = -1, bestY = -Infinity;
            for (let i = 0; i < ser.curX.length; i++) if (ser.curX[i] >= xMinSel && ser.curX[i] <= xMaxSel && !Number.isNaN(ser.curY[i]) && ser.curY[i] > bestY) { bestY = ser.curY[i]; bestRow = i; }
            if (bestRow >= 0) { addOrUpdateStatRecord(sIdx, bestRow, gName, gOrder, { xMinSel, xMaxSel }); foundCnt++; }
          });
          if (foundCnt > 0) { dom.txtPeakGroupName.value = ''; switchRightTab('stats'); setStatus(`已统计到 ${foundCnt} 条曲线的最高峰（按数据表顺序记录）。`); }
          refreshAll();
        } else if (ds.type === 'sigma_box') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) < 4) { renderPlot(); return; }
          const xMinSel = Math.min(ds.xDataStart, xEndData), xMaxSel = Math.max(ds.xDataStart, xEndData);
          let foundCnt = 0;
          AppState.series.forEach((ser, sIdx) => {
            if (!ser.visible) return;
            let bestRow = -1, bestY = -Infinity;
            for (let i = 0; i < ser.curX.length; i++) if (ser.curX[i] >= xMinSel && ser.curX[i] <= xMaxSel && !Number.isNaN(ser.curY[i]) && ser.curY[i] > bestY) { bestY = ser.curY[i]; bestRow = i; }
            if (bestRow >= 0) {
              AppState.sigmaPoints.push({
                uid: AppState.sigmaUidCounter++, seriesIdx: sIdx, seriesName: ser.name, rowIdx: bestRow,
                xMinSel, xMaxSel,
                xVal: ser.curX[bestRow], yVal: ser.curY[bestRow],
                xStr: getFormattedSeriesVal(ser, bestRow, 'x'), yStr: getFormattedSeriesVal(ser, bestRow, 'y')
              });
              foundCnt++;
            }
          });
          if (foundCnt > 0) { switchRightTab('sigma'); setStatus(`已提取 ${foundCnt} 条空白曲线在区间内的最高点用于计算 σ。`); }
          refreshAll();
        } else if (ds.type === 'peak_tilt_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xEndData), Math.max(ds.xDataStart, xEndData));
          if (idxStart >= 0 && idxEnd > idxStart + 2) {
            const xStart = Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd = Math.max(s.curX[idxStart], s.curX[idxEnd]);
            AppState.peakTiltSelection = { seriesId: s.id, idxStart, idxEnd, xStart, xEnd };
            updatePeakTiltControls();
            setStatus(`已锁定峰底区间 [#${idxStart + 1}~#${idxEnd + 1}]：按住蓝色选区左右拖动或点「峰顶居中扶正」即可倾斜调整。`);
          }
          renderPlot();
        } else if (ds.type === 'peak_sym_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xEndData), Math.max(ds.xDataStart, xEndData));
          if (idxStart >= 0 && idxEnd > idxStart + 2) {
            const xStart = Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd = Math.max(s.curX[idxStart], s.curX[idxEnd]);
            AppState.peakSymSelection = { seriesId: s.id, idxStart, idxEnd, xStart, xEnd };
            AppState.peakSymFwhm = 100; AppState.peakSymSkew = 0; AppState.peakSymRipple = 0;
            if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'peak_sym') AppState.lastLiveOp = null;
            updatePeakSymControls();
            setStatus(`已锁定峰型对称区间 [#${idxStart + 1}~#${idxEnd + 1}]：拖动左侧「半峰宽」与「左右拖尾」滑块即可实时调形（峰高/峰位不变）。`);
          }
          renderPlot();
        } else if (ds.type === 'peak_tilt_drag') {
          const ts = AppState.peakTiltSelection;
          if (ts && ds.snapshots && AppState.peakTiltDensify > 1 && Math.abs(ds.shear) > 1e-4) {
            for (const snap of ds.snapshots) {
              const ser = AppState.series[snap.seriesIdx];
              const r = computeLocalPeakShear(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, ds.shear, AppState.peakTiltDensify);
              ser.curX = r.curX; ser.curY = r.curY;
              if (r.added > 0) remapStatsAfterDensify(snap.seriesIdx);
            }
          }
          if (ds.snapshots && ds.snapshots.length > 0) {
            AppState.lastLiveOp = { type: 'peak_tilt', datasetId: AppState.activeDatasetId, snapshots: ds.snapshots };
          }
          const pct = Math.round(ds.shear * 100);
          dom.rngPeakTiltPos.value = String(pct); dom.lblPeakTiltPos.textContent = `${pct > 0 ? '+' : ''}${pct}%`;
          setStatus(`已完成 ${ds.snapshots ? ds.snapshots.length : 1} 条曲线的峰位倾斜（倾斜度 ${pct}%，可继续拖滑块实时微调）。`);
          refreshAll();
        } else if (ds.type === 'peak_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const xMinSel = Math.min(ds.xDataStart, xEndData), xMaxSel = Math.max(ds.xDataStart, xEndData);
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, xMinSel, xMaxSel);
          if (idxStart >= 0 && idxEnd > idxStart + 1) {
            const newSel = { seriesId: s.id, idxStart, idxEnd, xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd]) };
            if (ds.append) {
              const next = [...(AppState.peakSelections || []), newSel].sort((a, b) => a.xStart - b.xStart);
              const merged = [];
              for (const item of next) {
                const prev = merged[merged.length - 1];
                if (prev && item.xStart <= prev.xEnd) {
                  prev.xEnd = Math.max(prev.xEnd, item.xEnd);
                  const r = findIndexRangeByX(s.curX, prev.xStart, prev.xEnd);
                  prev.idxStart = r.idxStart; prev.idxEnd = r.idxEnd;
                } else merged.push({ ...item });
              }
              AppState.peakSelections = merged;
            } else {
              AppState.peakSelections = [newSel];
            }
            AppState.peakSelection = AppState.peakSelections[0] || null;
            updatePeakShiftControls();
            const cnt = AppState.peakSelections.length;
            setStatus(cnt > 1
              ? `已选中 ${cnt} 个峰区：按住任意紫色选区左右拖动即可全部同步挪位。`
              : `已选中峰区 [#${idxStart + 1}~#${idxEnd + 1}]：按住紫色选区左右拖动即可挪位（切「多峰同步」或按住 Ctrl 拖选可追加更多峰）。`);
          }
          renderPlot();
        } else if (ds.type === 'peak_drag') {
          if (Array.isArray(AppState.peakSelections) && AppState.peakSelections.length > 0 && Math.abs(ds.shiftX) > 1e-12) {
            AppState.peakSelections = AppState.peakSelections.map(ps => {
              const nxStart = ps.xStart + ds.shiftX, nxEnd = ps.xEnd + ds.shiftX;
              const rng = findIndexRangeByX(s.curX, nxStart, nxEnd);
              return (rng.idxStart >= 0 && rng.idxEnd > rng.idxStart + 1)
                ? { seriesId: s.id, idxStart: rng.idxStart, idxEnd: rng.idxEnd, xStart: Math.min(s.curX[rng.idxStart], s.curX[rng.idxEnd]), xEnd: Math.max(s.curX[rng.idxStart], s.curX[rng.idxEnd]) }
                : { ...ps, xStart: nxStart, xEnd: nxEnd };
            });
            AppState.peakSelection = AppState.peakSelections[0] || null;
            updatePeakShiftControls();
            const pCnt = AppState.peakSelections.length, sCnt = (ds.snapshots || []).length;
            setStatus(`已完成 ${pCnt > 1 ? `${pCnt} 个峰同步` : '单峰'}挪位 ΔX = ${formatTick(ds.shiftX)}${sCnt > 1 ? `（共 ${sCnt} 条曲线）` : ''}。`);
          }
          refreshAll();
        } else if (ds.type === 'move_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xEndData), Math.max(ds.xDataStart, xEndData));
          if (idxStart >= 0 && idxEnd >= idxStart + 1) {
            AppState.moveSelection = { seriesId: s.id, idxStart, idxEnd, xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd]) };
            updateMoveControls();
            setStatus(`已选中局部基线 [#${idxStart + 1}~#${idxEnd + 1}]：按住蓝色选区上下拖动，或点「吸取参考 Y」一键齐平。`);
          }
          renderPlot();
        } else if (ds.type === 'move_region_drag') {
          const ms = AppState.moveSelection;
          if (ms && ds.op === 'compress') {
            if (AppState.blRegionDensify > 1 && ds.ratio > 1e-4) {
              const res = computeLocalYCompress(ds.baseX, ds.baseY, ms.idxStart, ms.idxEnd, ds.ratio, AppState.blRegionFeather, ds.refBaseY, AppState.blRegionDensify);
              s.curX = res.curX; s.curY = res.curY;
              if (res.added > 0) remapStatsAfterDensify(AppState.activeSeriesIdx);
            }
            const { idxStart, idxEnd } = findIndexRangeByX(s.curX, ms.xStart, ms.xEnd);
            if (idxStart >= 0 && idxEnd >= idxStart + 1) AppState.moveSelection = { seriesId: s.id, idxStart, idxEnd, xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd]) };
            AppState.lastLiveOp = { type: 'move_compress', datasetId: AppState.activeDatasetId, refBaseY: ds.refBaseY, snapshots: [{ seriesIdx: AppState.activeSeriesIdx, idxStart: ms.idxStart, idxEnd: ms.idxEnd, baseX: ds.baseX, baseY: ds.baseY }] };
            setStatus(`已完成「${s.name}」框选压向基线（压缩程度 ${Math.round(ds.ratio * 100)}%，可继续调滑块实时联动）。`);
            refreshAll();
          }
        } else if (ds.type === 'global_brush') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) < 4) { renderPlot(); return; }
          const xMin = Math.min(ds.xDataStart, xEndData), xMax = Math.max(ds.xDataStart, xEndData);
          const idxs = getSelectedSeriesIndices(AppState.globalBrushScope);
          const matched = idxs.filter(i => {
            const r = findIndexRangeByX(AppState.series[i].curX, xMin, xMax);
            return r.idxStart >= 0 && r.idxEnd > r.idxStart;
          });
          if (matched.length === 0) { renderPlot(); return; }
          const reshapeSnaps = matched.map(i => {
            const ser = AppState.series[i], rg = findIndexRangeByX(ser.curX, xMin, xMax);
            return { seriesIdx: i, idxStart: rg.idxStart, idxEnd: rg.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) };
          });
          pushHistoryBatch(`峰型重塑 (${matched.length}条曲线)`, matched);
          let gMin = Infinity, gMax = -Infinity;
          const lowMeans = [];
          for (const i of matched) {
            const vals = [];
            for (const y of AppState.series[i].curY) if (Number.isFinite(y)) { if (y < gMin) gMin = y; if (y > gMax) gMax = y; vals.push(y); }
            if (vals.length) {
              vals.sort((a, b) => a - b);
              const take = Math.max(1, Math.floor(vals.length * 0.2));
              lowMeans.push(vals.slice(0, take).reduce((a, b) => a + b, 0) / take);
            }
          }
          const refSpan = gMax > gMin ? (gMax - gMin) : undefined;
          const commonBaseY = Number.isFinite(AppState.globalBrushBaseY)
            ? AppState.globalBrushBaseY
            : (lowMeans.length ? Math.min(...lowMeans) : NaN);
          let totalAdded = 0, usedBaseY = commonBaseY, usedPeakX = NaN;
          reshapeSnaps.forEach((snap, j) => {
            const ser = AppState.series[snap.seriesIdx];
            const res = computeGlobalPeakSculpt(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, commonBaseY, AppState.globalBrushSteep, AppState.globalBrushOuter, AppState.globalBrushDensify, {
              peakX: AppState.globalBrushPeakX, slotIndex: j, slotCount: reshapeSnaps.length, refSpan, seed: snap.seriesIdx * 1.73 + 0.41
            });
            ser.curX = res.curX; ser.curY = res.curY;
            if (res.added > 0) { totalAdded += res.added; remapStatsAfterDensify(snap.seriesIdx); }
            if (!Number.isFinite(usedBaseY) && Number.isFinite(res.baseY)) usedBaseY = res.baseY;
            if (!Number.isFinite(usedPeakX) && Number.isFinite(res.xPeak)) usedPeakX = res.xPeak;
          });
          AppState.lastLiveOp = { type: 'peak_reshape', datasetId: AppState.activeDatasetId, refSpan, commonBaseY: usedBaseY, snapshots: reshapeSnaps };
          if (!Number.isFinite(AppState.globalBrushBaseY) && Number.isFinite(usedBaseY)) {
            AppState.globalBrushBaseY = usedBaseY;
            dom.numGlobalBrushBaseY.value = Number(usedBaseY.toPrecision(6));
          }
          setStatus(`已完成 ${matched.length} 条曲线的峰型重塑（可继续调整右侧参数实时联动图形与数据，Ctrl+Z 可撤销）。`);
          refreshAll();
        } else if (ds.type === 'bl_region') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) < 4) { renderPlot(); return; }
          const xMin = Math.min(ds.xDataStart, xEndData), xMax = Math.max(ds.xDataStart, xEndData);
          const idxs = getSelectedSeriesIndices(AppState.blScope);
          const matched = idxs.filter(i => {
            const r = findIndexRangeByX(AppState.series[i].curX, xMin, xMax);
            return r.idxStart >= 0 && r.idxEnd >= r.idxStart;
          });
          if (matched.length === 0) { renderPlot(); return; }
          const blSnaps = matched.map(i => {
            const ser = AppState.series[i], rg = findIndexRangeByX(ser.curX, xMin, xMax);
            return { seriesIdx: i, idxStart: rg.idxStart, idxEnd: rg.idxEnd, baseX: new Float64Array(ser.curX), baseY: new Float64Array(ser.curY) };
          });
          pushHistoryBatch(`框选区抹平对齐 (${matched.length}条曲线)`, matched);
          let totalAdded = 0;
          for (const snap of blSnaps) {
            const ser = AppState.series[snap.seriesIdx];
            const res = computeBoxBaselineLeveling(snap.baseX, snap.baseY, snap.idxStart, snap.idxEnd, AppState.blRegionRipple, AppState.blRegionFeather, AppState.blRegionDensify);
            ser.curX = res.curX; ser.curY = res.curY;
            if (res.added > 0) { totalAdded += res.added; remapStatsAfterDensify(snap.seriesIdx); }
          }
          AppState.lastLiveOp = { type: 'bl_region', datasetId: AppState.activeDatasetId, snapshots: blSnaps };
          setStatus(`已完成 ${matched.length} 条曲线的框选区抹平对齐（可继续调滑块实时联动，Ctrl+Z 可撤销）。`);
          refreshAll();
        } else if (ds.type === 'bl_zone') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) >= 4) {
            AppState.blZones.push({ uid: AppState.blZoneUidCounter++, xMin: Math.min(ds.xDataStart, xEndData), xMax: Math.max(ds.xDataStart, xEndData) });
            renderBlZoneList();
            setStatus(`已添加保护区（共 ${AppState.blZones.length} 个），画布已实时更新调平预览。`);
          }
          renderPlot();
        } else if (ds.type === 'sim_zone_edit') {
          const z = (AppState.simZones || []).find(item => item.uid === ds.uid);
          if (z) {
            if (z.xMin > z.xMax) { const tmp = z.xMin; z.xMin = z.xMax; z.xMax = tmp; }
            if (z.autoTarget && z.label) {
              if (!AppState.simZoneOverrides || typeof AppState.simZoneOverrides !== 'object') AppState.simZoneOverrides = {};
              AppState.simZoneOverrides[z.label] = { xMin: Number(z.xMin.toFixed(5)), xMax: Number(z.xMax.toFixed(5)) };
              saveUserPreferences(true);
            }
            renderSimZoneList();
            setStatus(`已调整「${z.label || '微扰区'}」范围：[${Number(z.xMin.toFixed(4))}, ${Number(z.xMax.toFixed(4))}] V。`);
          }
          renderPlot();
        } else if (ds.type === 'sim_zone') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          if (Math.abs(ds.xPxEnd - ds.xPxStart) >= 4) {
            AppState.simZones.push({ uid: AppState.simZoneUidCounter++, xMin: Math.min(ds.xDataStart, xEndData), xMax: Math.max(ds.xDataStart, xEndData) });
            renderSimZoneList();
            setStatus(`已添加重点微扰峰区（共 ${AppState.simZones.length} 个）。`);
          }
          renderPlot();
        } else if (ds.type === 'brush_scale_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xEndData), Math.max(ds.xDataStart, xEndData));
          if (idxStart >= 0 && idxEnd > idxStart + 1) {
            let bestIdx = idxStart, bestAbs = -1;
            for (let k = idxStart; k <= idxEnd; k++) {
              const dev = Math.abs(s.curY[k] - computeSlopeBaselineAt(s.curX, s.curY, idxStart, idxEnd, k));
              if (!Number.isNaN(dev) && dev > bestAbs) { bestAbs = dev; bestIdx = k; }
            }
            AppState.brushScaleSelection = {
              seriesId: s.id, idxStart, idxEnd, peakIdx: bestIdx,
              xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd])
            };
            if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_scale') AppState.lastLiveOp = null;
            updateBrushControls();
            setStatus(`已锁定保形峰区 [#${idxStart + 1}~#${idxEnd + 1}]：按住绿色选区上下拖动或调倍率滑块，完整保留原峰型与斜基线。`);
          }
          renderPlot();
        } else if (ds.type === 'brush_scale_drag') {
          if (ds.snapshots && ds.snapshots.length > 0) {
            AppState.lastLiveOp = { type: 'brush_scale', datasetId: AppState.activeDatasetId, snapshots: ds.snapshots };
          }
          const pct = Math.round((ds.scale || 1) * 100);
          setStatus(`已完成 ${ds.snapshots ? ds.snapshots.length : 1} 条曲线的保形调峰高（倍率 ${pct}%，可继续拖滑块微调）。`);
          refreshAll();
        } else if (ds.type === 'merge_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const xMinSel = Math.min(ds.xDataStart, xEndData), xMaxSel = Math.max(ds.xDataStart, xEndData);
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, xMinSel, xMaxSel);
          if (idxStart >= 0 && idxEnd > idxStart + 1) {
            const origX = Float64Array.from(s.curX.slice(idxStart, idxEnd + 1));
            const origY = Float64Array.from(s.curY.slice(idxStart, idxEnd + 1));
            const curDs = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
            const seg = {
              uid: AppState.mergeSegUidCounter++,
              datasetId: AppState.activeDatasetId,
              datasetName: curDs ? curDs.name : '当前子项目',
              seriesId: s.id,
              seriesName: s.name,
              color: PALETTE[(AppState.mergeSegments.length) % PALETTE.length],
              origX, origY,
              xStart: Math.min(origX[0], origX[origX.length - 1]),
              xEnd: Math.max(origX[0], origX[origX.length - 1]),
              yMode: 'keep_peak',
              dx: 0, dy: 0
            };
            AppState.mergeSegments.push(seg);
            AppState.mergeActiveUid = seg.uid;
            renderMergePanel();
            const { seams } = evaluateMergeSeams(AppState.mergeSegments);
            const lastSeam = seams[seams.length - 1];
            if (lastSeam) {
              const seamMsg = lastSeam.status === 'ok'
                ? '✓ 已与前段精准衔接（绿色）'
                : (lastSeam.status === 'overlap' ? `⚠ 与前段重叠 ${formatTick(Math.abs(lastSeam.gap))}（红色，可点「贴齐」或用智能衔接融合）` : `⚠ 与前段断层 ${formatTick(lastSeam.gap)}（红色，可点「贴齐」或用智能衔接桥接）`);
              setStatus(`已添加片段「${s.name}」[${formatTick(seg.xStart)}~${formatTick(seg.xEnd)}]：${seamMsg}。`);
            } else {
              setStatus(`已添加第 1 段「${s.name}」[${formatTick(seg.xStart)}~${formatTick(seg.xEnd)}]：右端点 X=${formatTick(seg.xEnd)} 已标衔接虚线（切子项目同样可见）。`);
            }
          }
          renderPlot();
        } else if (ds.type === 'merge_drag') {
          renderMergePanel();
          renderPlot();
        } else if (ds.type === 'brush_fit_select') {
          const pr = getPlotRect(), xEndData = pxToData(ds.xPxEnd, pr.y, pr).x;
          const { idxStart, idxEnd } = findIndexRangeByX(s.curX, Math.min(ds.xDataStart, xEndData), Math.max(ds.xDataStart, xEndData));
          if (idxStart >= 0 && idxEnd > idxStart + 1) {
            AppState.brushFitSelection = {
              seriesId: s.id, idxStart, idxEnd,
              xStart: Math.min(s.curX[idxStart], s.curX[idxEnd]), xEnd: Math.max(s.curX[idxStart], s.curX[idxEnd])
            };
            if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_fit') AppState.lastLiveOp = null;
            if (dom.rngBrushFitStrength) { dom.rngBrushFitStrength.value = '0'; dom.lblBrushFitStrength.textContent = '0%'; }
            updateBrushControls();
            setStatus(`已锁定区间 [#${idxStart + 1}~#${idxEnd + 1}]（框外严格不动）：可按住橙区上下推拉，或选参考曲线拖滑块贴合。`);
          }
          renderPlot();
        } else if (ds.type === 'brush_fit_drag') {
          if (AppState.lastLiveOp && AppState.lastLiveOp.type === 'brush_fit') AppState.lastLiveOp = null;
          if (dom.rngBrushFitStrength) { dom.rngBrushFitStrength.value = '0'; dom.lblBrushFitStrength.textContent = '0%'; }
          setStatus(`已完成「${s.name}」区间推拉（框外主峰未改动，Ctrl+Z 可撤销）。`);
          refreshAll();
        } else if (ds.type === 'move') {
          const cnt = (ds.snapshots || []).length || 1;
          setStatus(cnt > 1 ? `已完成 ${cnt} 条曲线的批量整体平移（Ctrl+Z 可撤销）。` : `已更新「${s.name}」数据。`);
          refreshAll();
        } else if (ds.type === 'brush' || ds.type === 'point') {
          setStatus(`已更新「${s.name}」数据。`); refreshAll();
        }
      });

      canvas.addEventListener('wheel', e => {
        hideCoordTooltip();
        if (getRowCount() === 0 || !isCurveCanvasActive()) return;
        e.preventDefault();
        const pr = getPlotRect(), pos = getCanvasMousePos(e), center = pxToData(pos.x, pos.y, pr), factor = e.deltaY < 0 ? 0.82 : 1.22, v = AppState.view;
        AppState.view = { xMin: center.x - (center.x - v.xMin) * factor, xMax: center.x + (v.xMax - center.x) * factor, yMin: AppState.zoomXOnly ? v.yMin : center.y - (center.y - v.yMin) * factor, yMax: AppState.zoomXOnly ? v.yMax : center.y + (v.yMax - center.y) * factor };
        renderPlot();
      }, { passive: false });

      canvas.addEventListener('mouseleave', () => { hideCoordTooltip(); });
      canvas.addEventListener('dblclick', () => { if (AppState.mode === 'pan') { fitViewToData(); renderPlot(); } });
      let _savedViewBeforeCompare = null;
      const VIEW_MODE_ORDER = ['normal', 'orig', 'no_sim', 'all'];
      const VIEW_MODE_META = {
        normal: { btn: '切换视图', tip: '已切回常规模式（可编辑）。' },
        orig: { btn: '切换视图 · 原图', tip: '已切换至【原图显化】：最初始原图清晰置顶，调整后主曲线淡化垫底。' },
        no_sim: { btn: '切换视图 · 无平行', tip: '已切换至【无平行图显化】：调整后主曲线清晰置顶，原图淡化垫底（已隐藏平行样）。' },
        all: { btn: '切换视图 · 全部', tip: '已切换至【所有图显化】：调整后全部曲线（含平行样）清晰置顶，原图淡化垫底。' }
      };
      function updateCompareViewUI() {
        const mode = VIEW_MODE_META[AppState.compareViewMode] ? AppState.compareViewMode : 'normal';
        const isComp = mode !== 'normal';
        if (dom.btnCycleView) {
          dom.btnCycleView.textContent = VIEW_MODE_META[mode].btn;
          dom.btnCycleView.classList.toggle('btn-primary', isComp);
        }
        if (dom.compareFadeRow) dom.compareFadeRow.style.display = isComp ? '' : 'none';
        if (dom.rngCompareFade) dom.rngCompareFade.value = String(AppState.compareFadeOpacity);
        if (dom.lblCompareFade) dom.lblCompareFade.textContent = `${AppState.compareFadeOpacity}%`;
      }
      function setCompareViewMode(nextMode) {
        const prev = AppState.compareViewMode || 'normal';
        const next = VIEW_MODE_META[nextMode] ? nextMode : 'normal';
        if (prev === next) return;
        AppState.compareViewMode = next;
        if (prev === 'normal' && next !== 'normal') {
          _savedViewBeforeCompare = { ...AppState.view };
          let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
          for (const s of AppState.series) {
            if (!s.visible) continue;
            const sim = Boolean(s.isSimulated || /\[(?:平行|模拟|仿真)_\d+\]/.test(s.name || ''));
            const xArrs = sim ? [s.curX] : [s.origX, s.curX];
            const yArrs = sim ? [s.curY] : [s.origY, s.curY];
            for (const arr of xArrs) for (let i = 0; i < arr.length; i++) { const v = arr[i]; if (Number.isFinite(v)) { if (v < xMin) xMin = v; if (v > xMax) xMax = v; } }
            for (const arr of yArrs) for (let i = 0; i < arr.length; i++) { const v = arr[i]; if (Number.isFinite(v)) { if (v < yMin) yMin = v; if (v > yMax) yMax = v; } }
          }
          if (Number.isFinite(xMin) && Number.isFinite(yMin)) {
            const xPad = (xMax - xMin || 1) * 0.04, yPad = (yMax - yMin || 1) * 0.08;
            const v = AppState.view;
            if (xMin < v.xMin || xMax > v.xMax || yMin < v.yMin || yMax > v.yMax) {
              AppState.view = {
                xMin: Math.min(v.xMin, xMin - xPad),
                xMax: Math.max(v.xMax, xMax + xPad),
                yMin: Math.min(v.yMin, yMin - yPad),
                yMax: Math.max(v.yMax, yMax + yPad)
              };
            }
          }
        } else if (next === 'normal' && _savedViewBeforeCompare) {
          AppState.view = { ..._savedViewBeforeCompare };
          _savedViewBeforeCompare = null;
        }
        updateCompareViewUI();
        renderPlot();
        setStatus(VIEW_MODE_META[next].tip);
      }
      window.cycleCompareViewMode = () => {
        const curIdx = VIEW_MODE_ORDER.indexOf(AppState.compareViewMode || 'normal');
        const nextMode = VIEW_MODE_ORDER[(curIdx + 1) % VIEW_MODE_ORDER.length];
        setCompareViewMode(nextMode);
      };
      window.updateCompareViewUI = updateCompareViewUI;
      window.addEventListener('keydown', e => {
        const tag = e.target && e.target.tagName;
        const inputType = tag === 'INPUT' ? ((e.target.type || 'text').toLowerCase()) : '';
        const isTextEditing = tag === 'TEXTAREA' || (tag === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file'].includes(inputType));
        if (!isTextEditing && e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undoActiveSeries();
          return;
        }
        if (!isTextEditing && e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redoActiveSeries();
          return;
        }
        if (!isTextEditing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo(); else undo();
          return;
        }
        if (!isTextEditing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redo();
          return;
        }
        if (isTextEditing || tag === 'SELECT') return;
        if (e.code === 'Space') { AppState.spaceDown = true; canvas.style.cursor = 'grab'; }
      });
      window.addEventListener('keyup', e => {
        if (e.code === 'Space') { AppState.spaceDown = false; updateCanvasCursor(); }
      });
    }

    function setupPanelResizers() {
      const bindDrag = (resizerEl, targetEl, direction) => {
        resizerEl.addEventListener('mousedown', e => {
          e.preventDefault(); const startX = e.clientX, startW = targetEl.getBoundingClientRect().width;
          resizerEl.classList.add('dragging'); document.body.style.cursor = 'col-resize';
          const onMove = ev => {
            const dx = ev.clientX - startX, nextW = direction === 'left' ? startW + dx : startW - dx;
            targetEl.style.width = `${Math.max(direction === 'left' ? 225 : 270, Math.min(direction === 'left' ? 440 : Math.floor(window.innerWidth * 0.76), nextW))}px`;
          };
          const onUp = () => { resizerEl.classList.remove('dragging'); document.body.style.cursor = ''; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
          window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
        });
      };
      bindDrag(dom.resizerLeft, dom.sidebarLeft, 'left'); bindDrag(dom.resizerRight, dom.sidebarRight, 'right');
      if (dom.splitPlotResizer && dom.splitLodPane) {
        dom.splitPlotResizer.addEventListener('mousedown', e => {
          e.preventDefault();
          const startX = e.clientX, startW = dom.splitLodPane.getBoundingClientRect().width;
          const wrapW = dom.canvasWrap.getBoundingClientRect().width || 800;
          dom.splitPlotResizer.classList.add('dragging'); document.body.style.cursor = 'col-resize';
          const onMove = ev => {
            const nextW = Math.max(240, Math.min(Math.floor(wrapW * 0.68), startW - (ev.clientX - startX)));
            dom.splitLodPane.style.width = `${nextW}px`;
            renderPlot();
          };
          const onUp = () => {
            dom.splitPlotResizer.classList.remove('dragging'); document.body.style.cursor = '';
            window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
        });
      }
      if (window.ResizeObserver) new ResizeObserver(() => renderPlot()).observe(dom.canvasWrap);
    }

    function updateCanvasCursor() {
      if (!isCurveCanvasActive()) dom.canvas.style.cursor = 'default';
      else if (AppState.spaceDown || AppState.mode === 'pan') dom.canvas.style.cursor = 'grab';
      else if (AppState.mode === 'move') dom.canvas.style.cursor = 'move';
      else if (AppState.mode === 'brush') dom.canvas.style.cursor = AppState.brushMode === 'free' ? 'ns-resize' : 'crosshair';
      else dom.canvas.style.cursor = 'crosshair';
    }

