    /* =========================================================================
       SECTION 4: FORMAT PRESERVATION, PARSER & MULTI-SHEET EXPORTER
       ========================================================================= */
    function parseFormatSpec(str) {
      if (!str) return null;
      const s = str.trim();
      const sci = s.match(/^[+-]?\d+(?:\.(\d+))?([eE])([+-]?)(\d+)$/);
      if (sci) return { type: 'sci', decimals: sci[1] ? sci[1].length : 0, eChar: sci[2], expSignPlus: sci[3] === '+', expWidth: sci[4].length };
      const fix = s.match(/^[+-]?\d+\.(\d+)$/);
      if (fix) return { type: 'fixed', decimals: fix[1].length };
      if (/^[+-]?\d+$/.test(s)) return { type: 'int', decimals: 0 };
      return null;
    }
    function inferColumnFormat(rawRows, colIndex) {
      const specs = [];
      for (let r = 0; r < Math.min(rawRows.length, 40); r++) { const sp = parseFormatSpec(rawRows[r][colIndex]); if (sp) specs.push(sp); }
      if (specs.length === 0) return { type: 'general', decimals: 5 };
      const sciSpecs = specs.filter(s => s.type === 'sci');
      if (sciSpecs.length >= specs.length * 0.4) return { ...sciSpecs[0], decimals: Math.max(...sciSpecs.map(s => s.decimals)) };
      const fixSpecs = specs.filter(s => s.type === 'fixed');
      if (fixSpecs.length > 0) return { type: 'fixed', decimals: Math.max(...fixSpecs.map(s => s.decimals)) };
      return { type: 'int', decimals: 0 };
    }
    function formatLikeOriginal(val, origStr, colSpec) {
      if (Number.isNaN(val) || !Number.isFinite(val)) return origStr ?? '';
      const spec = parseFormatSpec(origStr) || colSpec || { type: 'general', decimals: 5 };
      const cleanVal = Math.abs(val) < 1e-18 ? 0 : val;
      if (spec.type === 'sci') {
        const [mantissa, expPart] = cleanVal.toExponential(spec.decimals).split('e');
        const expNum = Number(expPart);
        return `${mantissa}${spec.eChar}${expNum < 0 ? '-' : '+'}${String(Math.abs(expNum)).padStart(spec.expWidth, '0')}`;
      }
      if (spec.type === 'fixed') return cleanVal.toFixed(spec.decimals);
      if (spec.type === 'int') return Math.abs(cleanVal - Math.round(cleanVal)) < 1e-9 ? String(Math.round(cleanVal)) : Number(cleanVal.toPrecision(8)).toString();
      return Number(cleanVal.toPrecision(8)).toString();
    }
    function getFormattedOrigVal(s, row, axis) {
      const origArr = axis === 'x' ? s.origX : s.origY;
      if (row < 0 || row >= origArr.length) return '';
      const colIdx = axis === 'x' ? s.xCol : s.yCol;
      if (!s.isSimulated && colIdx >= 0 && row < AppState.rawRows.length) {
        return AppState.rawRows[row][colIdx] ?? '';
      }
      if (!s.isSimulated && axis === 'x' && colIdx < 0 && s.yCol >= 0) return String(row);
      const sampleStr = (colIdx >= 0 && AppState.rawRows.length > 0) ? (AppState.rawRows[0][colIdx] ?? '') : '';
      return formatLikeOriginal(origArr[row], sampleStr, colIdx >= 0 ? AppState.colFormats[colIdx] : null);
    }
    function getFormattedSeriesVal(s, row, axis) {
      const origArr = axis === 'x' ? s.origX : s.origY, curArr = axis === 'x' ? s.curX : s.curY;
      if (row < 0 || row >= curArr.length) return '';
      const colIdx = axis === 'x' ? s.xCol : s.yCol;
      const sameLen = s.curX.length === s.origX.length;
      if (!s.isSimulated && colIdx >= 0) {
        const origStr = (row < AppState.rawRows.length) ? (AppState.rawRows[row][colIdx] ?? '') : '';
        if (sameLen && row < origArr.length && !isValModified(origArr[row], curArr[row])) return origStr;
      }
      if (!s.isSimulated && axis === 'x' && colIdx < 0 && s.yCol >= 0 && sameLen && row < origArr.length && !isValModified(origArr[row], curArr[row])) {
        return String(row);
      }
      let sampleStr = (row < AppState.rawRows.length && colIdx >= 0) ? (AppState.rawRows[row][colIdx] ?? '') : '';
      if (!sampleStr && colIdx >= 0 && AppState.rawRows.length > 0) sampleStr = AppState.rawRows[0][colIdx] ?? '';
      return formatLikeOriginal(curArr[row], sampleStr, colIdx >= 0 ? AppState.colFormats[colIdx] : null);
    }

    function isNumericToken(t) { return t !== undefined && t !== null && t.trim() !== '' && !Number.isNaN(Number(t.trim())); }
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
      const bottomRow = expandedRows[expandedRows.length - 1];
      const groupRow = expandedRows.length >= 2 ? expandedRows[expandedRows.length - 2] : null;
      const gNonEmptyOrig = headerRows.length >= 2 ? headerRows[headerRows.length - 2].filter(Boolean).length : 0;
      for (let c = 0; c < colCount; c++) {
        const g = (groupRow && gNonEmptyOrig >= 2) ? (groupRow[c] || '') : '', b = bottomRow[c] || '';
        colGroups[c] = g; colNames[c] = (g && b && g !== b) ? `${g} · ${b}` : (b || g || `Col_${c + 1}`);
      }
      return { colNames, colGroups };
    }
    function autoDetectLayoutMode(colCount, numericCols, colNames) {
      if (colCount <= 2) return 'xyyy';
      if (colCount >= 4 && colCount % 2 === 0) {
        let monoEven = 0; const pairs = colCount / 2;
        for (let p = 0; p < pairs; p++) if (isMostlyMonotonic(numericCols[p * 2])) monoEven++;
        const b0 = (colNames[0] || '').split(' · ').pop(), b2 = (colNames[2] || '').split(' · ').pop();
        if (monoEven >= Math.ceil(pairs * 0.5) || (b0 && b0 === b2)) return 'xyxy';
      }
      return 'xyyy';
    }
    function makeIndexArray(n) { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = i; return a; }

    function rebuildSeriesList() {
      const colCount = AppState.colNames.length, n = getRowCount();
      const prevVis = new Map(AppState.series.map(s => [s.yCol, s.visible]));
      const list = [];
      const mk = (id, name, xCol, yCol, ci) => {
        const origX = xCol === -1 ? makeIndexArray(n) : AppState.numericCols[xCol], origY = AppState.numericCols[yCol];
        return { id, name, xCol, yCol, color: PALETTE[ci % PALETTE.length], visible: prevVis.has(yCol) ? prevVis.get(yCol) : true, origX, origY, curX: new Float64Array(origX), curY: new Float64Array(origY) };
      };
      if (colCount > 0) {
        if (AppState.layoutMode === 'xyxy' && colCount >= 2) {
          for (let p = 0; p < Math.floor(colCount / 2); p++) {
            const xCol = p * 2, yCol = p * 2 + 1;
            list.push(mk(p, AppState.colGroups[yCol] || AppState.colGroups[xCol] || AppState.colNames[yCol] || `曲线 ${p + 1}`, xCol, yCol, p));
          }
        } else if (AppState.layoutMode === 'xyyy') {
          if (colCount === 1) list.push(mk(0, AppState.colNames[0] || 'Y', -1, 0, 0));
          else for (let c = 1; c < colCount; c++) list.push(mk(c - 1, AppState.colGroups[c] || AppState.colNames[c] || `Y${c}`, 0, c, c - 1));
        } else {
          const xCol = Math.max(-1, Math.min(colCount - 1, AppState.manualXCol)), yCol = Math.max(0, Math.min(colCount - 1, AppState.manualYCol));
          list.push(mk(0, AppState.colNames[yCol] || `Col_${yCol + 1}`, xCol, yCol, 0));
        }
      }
      AppState.series = list; AppState.activeSeriesIdx = 0; AppState.peakSelection = null; AppState.peakSelections = []; AppState.moveSelection = null; AppState.movePickingRefY = false;
      AppState.peakStats = []; AppState.peakGroupCounter = 1; AppState.editingStatUid = null;
      AppState.sigmaPoints = []; AppState.selectedTableCols.clear();
      AppState.history = []; AppState.redoStack = [];
      dom.selLayoutMode.value = AppState.layoutMode;
      dom.manualColBox.style.display = AppState.layoutMode === 'manual' ? '' : 'none';
      dom.seriesListBox.style.display = AppState.layoutMode === 'manual' ? 'none' : '';
    }

    function parseDelimitedText(text, fileName = '粘贴数据') {
      const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const rawLines = cleaned.split('\n').filter(l => l.trim().length > 0);
      if (rawLines.length < 2) { alert('有效数据行数不足（至少需要 2 行）。'); return false; }

      const sep = detectDelimiter(rawLines);
      const tokenized = rawLines.map(l => splitLinePreserveEmpty(l, sep));
      // 升级 CHI660E 等仪器参数头兼容：优先找连续 3 行列数一致且数值占比 >= 60% 的数据区起点
      const isDataRow = row => {
        const nonEmpty = row.filter(t => t !== '');
        return nonEmpty.length > 0 && nonEmpty.filter(isNumericToken).length >= Math.max(1, Math.ceil(nonEmpty.length * 0.6));
      };
      let dataStartIdx = -1;
      for (let i = 0; i < tokenized.length - 2; i++) {
        const l0 = tokenized[i].filter(t => t !== '').length;
        const l1 = tokenized[i + 1].filter(t => t !== '').length;
        const l2 = tokenized[i + 2].filter(t => t !== '').length;
        if (l0 > 0 && l0 === l1 && l1 === l2 && isDataRow(tokenized[i]) && isDataRow(tokenized[i + 1]) && isDataRow(tokenized[i + 2])) {
          dataStartIdx = i; break;
        }
      }
      if (dataStartIdx === -1) {
        for (let i = 0; i < tokenized.length; i++) { if (isDataRow(tokenized[i])) { dataStartIdx = i; break; } }
      }
      if (dataStartIdx === -1) { alert('未检测到数值行。'); return false; }

      const headerRows = tokenized.slice(0, dataStartIdx), rawRows = [];
      let colCount = 0;
      for (const row of tokenized.slice(dataStartIdx)) { if (!row.some(isNumericToken)) continue; colCount = Math.max(colCount, row.length); rawRows.push(row); }
      if (rawRows.length < 2) { alert('有效数值行不足 2 行。'); return false; }

      for (const hr of headerRows) colCount = Math.max(colCount, hr.length);
      const normHeaders = headerRows.map(hr => Array.from({ length: colCount }, (_, c) => hr[c] ?? ''));
      const numericCols = Array.from({ length: colCount }, () => new Float64Array(rawRows.length));
      for (let r = 0; r < rawRows.length; r++) {
        for (let c = 0; c < colCount; c++) {
          const val = rawRows[r][c] ?? ''; rawRows[r][c] = val;
          numericCols[c][r] = isNumericToken(val) ? Number(val) : NaN;
        }
      }

      const { colNames, colGroups } = buildColumnMetadata(normHeaders, colCount);
      AppState.fileName = fileName; AppState.headerRows = normHeaders; AppState.colNames = colNames; AppState.colGroups = colGroups;
      AppState.colFormats = Array.from({ length: colCount }, (_, c) => inferColumnFormat(rawRows, c));
      AppState.rawRows = rawRows; AppState.numericCols = numericCols;
      AppState.manualXCol = colCount === 1 ? -1 : 0; AppState.manualYCol = colCount === 1 ? 0 : 1;

      AppState.layoutMode = autoDetectLayoutMode(colCount, numericCols, colNames);
      populateManualColumnSelectors(); rebuildSeriesList(); fitViewToData();
      const curDs = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
      if (curDs) curDs.name = fileName.replace(/\.[^.]+$/, '') || curDs.name;
      saveCurrentDatasetState();
      renderDatasetTabs();
      refreshAll();
      dom.fileInfo.textContent = `${fileName} · ${rawRows.length} 行 × ${colCount} 列 · ${AppState.series.length} 条曲线`;
      setStatus(`已导入 ${rawRows.length} 行 × ${colCount} 列（已保留其他数据集）。`);
      return true;
    }

    function buildExportMatrix(scope = 'edited') {
      const origN = getRowCount();
      const maxN = getMaxRowCount();
      const styleMap = new Map(); // "r,c" -> 1(寻峰最高点金黄高亮) | 2(空白σ点淡紫高亮)
      const markCell = (r, c, styleId, limitN = maxN) => {
        if (r < 0 || r >= limitN || c < 0) return;
        const key = `${r},${c}`;
        if (!styleMap.has(key) || styleId === 1) styleMap.set(key, styleId);
      };

      if (scope === 'original') {
        for (const p of AppState.sigmaPoints) {
          const s = AppState.series[p.seriesIdx]; if (!s) continue;
          const rOrig = p.rowIdx < origN ? p.rowIdx : -1;
          if (s.xCol >= 0) markCell(rOrig, s.xCol, 2, origN);
          markCell(rOrig, s.yCol, 2, origN);
        }
        for (const st of AppState.peakStats) {
          const s = AppState.series[st.seriesIdx]; if (!s) continue;
          const rOrig = st.rowIdx < origN ? st.rowIdx : -1;
          if (s.xCol >= 0) markCell(rOrig, s.xCol, 1, origN);
          markCell(rOrig, s.yCol, 1, origN);
        }
        return { headerMatrix: AppState.headerRows.map(hr => [...hr]), strMatrix: AppState.rawRows.map(r => [...r]), numMatrix: AppState.rawRows.map((_, r) => AppState.numericCols.map(col => col[r])), styleMap };
      }

      if (scope === 'both') {
        const gRow = [], subRow = [], colOffsets = [];
        let colCursor = 0;
        AppState.series.forEach(s => {
          colOffsets.push({ start: colCursor, span: s.isSimulated ? 2 : 4 });
          if (s.isSimulated) { gRow.push(s.name, ''); subRow.push('平行X', '平行Y'); colCursor += 2; }
          else { gRow.push(s.name, '', '', ''); subRow.push('原X', '原Y', '副X', '副Y'); colCursor += 4; }
        });
        const strMatrix = [], numMatrix = [];
        for (let r = 0; r < maxN; r++) {
          const sRow = [], nRow = [];
          for (const s of AppState.series) {
            const hasC = r < s.curX.length;
            if (s.isSimulated) {
              sRow.push(hasC ? getFormattedSeriesVal(s, r, 'x') : '', hasC ? getFormattedSeriesVal(s, r, 'y') : '');
              nRow.push(hasC ? s.curX[r] : NaN, hasC ? s.curY[r] : NaN);
            } else {
              const hasO = r < s.origX.length && r < origN;
              sRow.push(
                hasO ? getFormattedOrigVal(s, r, 'x') : '',
                hasO ? getFormattedOrigVal(s, r, 'y') : '',
                hasC ? getFormattedSeriesVal(s, r, 'x') : '',
                hasC ? getFormattedSeriesVal(s, r, 'y') : ''
              );
              nRow.push(hasO ? s.origX[r] : NaN, hasO ? s.origY[r] : NaN, hasC ? s.curX[r] : NaN, hasC ? s.curY[r] : NaN);
            }
          }
          strMatrix.push(sRow); numMatrix.push(nRow);
        }
        for (const p of AppState.sigmaPoints) {
          const off = colOffsets[p.seriesIdx]; if (!off) continue;
          for (let k = 0; k < off.span; k++) markCell(p.rowIdx, off.start + k, 2);
        }
        for (const st of AppState.peakStats) {
          const off = colOffsets[st.seriesIdx]; if (!off) continue;
          for (let k = 0; k < off.span; k++) markCell(st.rowIdx, off.start + k, 1);
        }
        return { headerMatrix: [gRow, subRow], strMatrix, numMatrix, styleMap };
      }

      const hasSimSeries = AppState.series.some(s => s.isSimulated);
      if (!hasSimSeries && AppState.layoutMode === 'xyxy' && AppState.series.length * 2 <= AppState.colNames.length) {
        const colCount = AppState.colNames.length, headerMatrix = AppState.headerRows.map(hr => [...hr]), strMatrix = [], numMatrix = [];
        for (let r = 0; r < maxN; r++) {
          const sRow = r < origN ? [...AppState.rawRows[r]] : Array(colCount).fill('');
          const nRow = r < origN ? Array.from({ length: colCount }, (_, c) => AppState.numericCols[c][r]) : Array(colCount).fill(NaN);
          for (const s of AppState.series) {
            if (r < s.curX.length) {
              if (s.xCol >= 0) { sRow[s.xCol] = getFormattedSeriesVal(s, r, 'x'); nRow[s.xCol] = s.curX[r]; }
              sRow[s.yCol] = getFormattedSeriesVal(s, r, 'y'); nRow[s.yCol] = s.curY[r];
            } else {
              if (s.xCol >= 0) { sRow[s.xCol] = ''; nRow[s.xCol] = NaN; }
              sRow[s.yCol] = ''; nRow[s.yCol] = NaN;
            }
          }
          strMatrix.push(sRow); numMatrix.push(nRow);
        }
        for (const p of AppState.sigmaPoints) {
          const s = AppState.series[p.seriesIdx]; if (!s) continue;
          if (s.xCol >= 0) markCell(p.rowIdx, s.xCol, 2);
          markCell(p.rowIdx, s.yCol, 2);
        }
        for (const st of AppState.peakStats) {
          const s = AppState.series[st.seriesIdx]; if (!s) continue;
          if (s.xCol >= 0) markCell(st.rowIdx, s.xCol, 1);
          markCell(st.rowIdx, s.yCol, 1);
        }
        return { headerMatrix, strMatrix, numMatrix, styleMap };
      }

      const headerMatrix = [AppState.series.flatMap(s => [s.name, '']), AppState.series.flatMap(s => [s.xCol >= 0 ? AppState.colNames[s.xCol] : 'Index', AppState.colNames[s.yCol]])];
      const strMatrix = [], numMatrix = [];
      for (let r = 0; r < maxN; r++) {
        const sRow = [], nRow = [];
        for (const s of AppState.series) {
          if (r < s.curX.length) { sRow.push(getFormattedSeriesVal(s, r, 'x'), getFormattedSeriesVal(s, r, 'y')); nRow.push(s.curX[r], s.curY[r]); }
          else { sRow.push('', ''); nRow.push(NaN, NaN); }
        }
        strMatrix.push(sRow); numMatrix.push(nRow);
      }
      for (const p of AppState.sigmaPoints) { markCell(p.rowIdx, p.seriesIdx * 2, 2); markCell(p.rowIdx, p.seriesIdx * 2 + 1, 2); }
      for (const st of AppState.peakStats) { markCell(st.rowIdx, st.seriesIdx * 2, 1); markCell(st.rowIdx, st.seriesIdx * 2 + 1, 1); }
      return { headerMatrix, strMatrix, numMatrix, styleMap };
    }

    function buildStatsMatrix() {
      const sorted = getSortedPeakStats();
      const headerMatrix = [['峰组', '曲线名称', '峰位 X', '峰高 Y', '数据行号']];
      const strMatrix = [], numMatrix = [];
      for (const st of sorted) {
        const s = AppState.series[st.seriesIdx];
        strMatrix.push([st.groupName, s ? s.name : `曲线${st.seriesIdx + 1}`, st.xStr, st.yStr, String(st.rowIdx + 1)]);
        numMatrix.push([NaN, NaN, st.xVal, st.yVal, st.rowIdx + 1]);
      }
      return { headerMatrix, strMatrix, numMatrix };
    }

    function buildSigmaMatrix() {
      const headerMatrix = [['序号', '来源曲线', '电位/X', `响应值 Y (${AppState.sigmaUnit})`, '行号#']];
      const strMatrix = [], numMatrix = [];
      AppState.sigmaPoints.forEach((p, idx) => {
        strMatrix.push([String(idx + 1), p.seriesName, p.xStr, p.yStr, String(p.rowIdx + 1)]);
        numMatrix.push([idx + 1, NaN, p.xVal, p.yVal, p.rowIdx + 1]);
      });
      const stats = computeSampleStats(AppState.sigmaPoints.map(p => p.yVal));
      if (stats) {
        strMatrix.push(['汇总', `N=${stats.n}`, `均值=${formatScientificNice(stats.mean)}`, `σ=${formatScientificNice(stats.sigma)}`, `RSD=${stats.rsd.toFixed(2)}%`]);
        numMatrix.push([NaN, NaN, NaN, NaN, NaN]);
      }
      if (AppState.savedSigmas.length > 0) {
        strMatrix.push(['', '', '', '', ''], ['已保存 σ 库', '名称', 'σ 值', '均值 ȳ', '样本数/单位']);
        numMatrix.push([NaN, NaN, NaN, NaN, NaN], [NaN, NaN, NaN, NaN, NaN]);
        AppState.savedSigmas.forEach((sv, i) => {
          strMatrix.push([String(i + 1), sv.name, formatScientificNice(sv.sigma), formatScientificNice(sv.mean), `N=${sv.n} (${sv.unit})`]);
          numMatrix.push([i + 1, NaN, sv.sigma, sv.mean, NaN]);
        });
      }
      return { headerMatrix, strMatrix, numMatrix };
    }

    function buildLodMatrix() {
      const headerMatrix = [['序号', '参与拟合', `浓度 C (${AppState.lodConcUnit})`, '响应值 Y', '拟合预测 Ŷ', '来源']];
      const strMatrix = [], numMatrix = [];
      const fit = AppState.lodFitResult;
      AppState.lodRows.forEach((row, idx) => {
        const yHat = (fit && !Number.isNaN(row.conc)) ? (fit.slope * row.conc + fit.intercept) : NaN;
        const cStr = Number.isNaN(row.conc) ? '' : String(row.conc);
        const yHatStr = Number.isNaN(yHat) ? '' : formatScientificNice(yHat);
        strMatrix.push([String(idx + 1), row.enabled ? '是' : '否', cStr, row.yStr || (Number.isNaN(row.yVal) ? '' : String(row.yVal)), yHatStr, row.source || '']);
        numMatrix.push([idx + 1, NaN, row.conc, row.yVal, yHat, NaN]);
      });
      if (fit) {
        strMatrix.push(
          ['拟合汇总', `N=${fit.n}`, `斜率S=${formatScientificNice(Math.abs(fit.slope))}`, `截距b=${formatScientificNice(fit.intercept)}`, `R²=${fit.r2.toFixed(6)}`, ''],
          ['LOD结果', `系数=${AppState.lodFactor}`, `σ=${Number.isFinite(fit.sigmaUsed) ? formatScientificNice(fit.sigmaUsed) : '--'}`, `LOD=${Number.isFinite(fit.lod) ? formatScientificNice(fit.lod) + ' ' + AppState.lodConcUnit : '--'}`, `LOQ=${Number.isFinite(fit.loq) ? formatScientificNice(fit.loq) + ' ' + AppState.lodConcUnit : '--'}`, '']
        );
        numMatrix.push([NaN, NaN, NaN, NaN, NaN, NaN], [NaN, NaN, NaN, NaN, NaN, NaN]);
      }
      return { headerMatrix, strMatrix, numMatrix };
    }

    function triggerDownload(blob, filename, msg) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url); setStatus(msg);
    }
    function getBaseFileName() { return (AppState.fileName || 'WK_DataProc').replace(/\.[^.]+$/, ''); }

    function sanitizeSheetName(name, used) {
      let base = String(name || 'Sheet').replace(/[\\\/\?\*\[\]:]/g, '_').slice(0, 28) || 'Sheet';
      let finalName = base, idx = 2;
      while (used.has(finalName)) { finalName = `${base.slice(0, 25)}_${idx++}`; }
      used.add(finalName);
      return finalName;
    }

    function executeExport(format, scope, opts) {
      saveCurrentDatasetState();
      const scopeSuffix = scope === 'original' ? 'orig' : (scope === 'both' ? 'all' : 'edited');
      const extras = [];
      if (opts.includeStats && AppState.peakStats.length > 0) extras.push({ name: 'PeakStats', ...buildStatsMatrix() });
      if (opts.includeSigma && (AppState.sigmaPoints.length > 0 || AppState.savedSigmas.length > 0)) extras.push({ name: 'SigmaCalc', ...buildSigmaMatrix() });
      if (opts.includeLod && AppState.lodRows.length > 0) extras.push({ name: 'LODCalc', ...buildLodMatrix() });
      if (opts.includeErrBar && AppState.errBarRows.length > 0) extras.push({ name: 'ErrorBar', ...buildErrBarMatrix() });

      if (format === 'csv' || format === 'txt') {
        const mainM = buildExportMatrix(scope);
        const sep = format === 'csv' ? ',' : '\t';
        const lines = [...mainM.headerMatrix.map(r => r.join(sep)), ...mainM.strMatrix.map(r => r.join(sep))];
        for (const ex of extras) lines.push('', `--- ${ex.name} ---`, ...ex.headerMatrix.map(r => r.join(sep)), ...ex.strMatrix.map(r => r.join(sep)));
        const content = (format === 'csv' ? '\uFEFF' : '') + lines.join('\r\n');
        const fname = `${getBaseFileName()}_${scopeSuffix}.${format}`;
        triggerDownload(new Blob([content], { type: 'text/plain;charset=utf-8;' }), fname, `已导出 ${fname}。`);
        return;
      }

      const usedNames = new Set();
      const sheets = [];
      const origActiveId = AppState.activeDatasetId;
      if (opts.includeAllDatasets && AppState.datasets.length > 1) {
        for (const ds of AppState.datasets) {
          if (!ds.state.rawRows || ds.state.rawRows.length === 0) continue;
          applyDatasetState(ds);
          sheets.push({ name: sanitizeSheetName(ds.name, usedNames), ...buildExportMatrix(scope) });
        }
        const backDs = AppState.datasets.find(d => d.id === origActiveId);
        if (backDs) applyDatasetState(backDs);
      } else if (getRowCount() > 0) {
        sheets.push({ name: sanitizeSheetName(getBaseFileName() || 'CurveData', usedNames), ...buildExportMatrix(scope) });
      }
      for (const ex of extras) sheets.push({ ...ex, name: sanitizeSheetName(ex.name, usedNames) });
      if (sheets.length === 0) { alert('当前没有可导出的数据。'); return; }

      const fname = `${getBaseFileName()}_${scopeSuffix}.xlsx`;
      triggerDownload(buildMultiSheetXlsxBlob(sheets), fname, `已导出原生 Excel ${fname}（共 ${sheets.length} 个工作表）。`);
    }

    /** 导出当前画布为高清 2x PNG 科研图 */
    function exportPlotPng() {
      const pr = getPlotRect();
      const scale = 2;
      const off = document.createElement('canvas');
      off.width = Math.round(pr.w * scale);
      off.height = Math.round(pr.h * scale);
      const octx = off.getContext('2d');
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, off.width, off.height);
      octx.drawImage(dom.canvas, 0, 0, off.width, off.height);
      off.toBlob(blob => {
        if (!blob) return;
        const tag = AppState.plotView === 'lod' ? 'LOD_fit' : (AppState.plotView === 'errbar' ? 'ErrorBar' : 'curve');
        triggerDownload(blob, `${getBaseFileName()}_${tag}.png`, '已导出高清 PNG 图片。');
      }, 'image/png');
    }

    function xmlEscape(s) {
      return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    }
    function colIndexToExcelLetter(idx) {
      let n = idx + 1, out = '';
      while (n > 0) { const rem = (n - 1) % 26; out = String.fromCharCode(65 + rem) + out; n = Math.floor((n - 1) / 26); }
      return out;
    }
    function buildSheetXml(headerMatrix, strMatrix, numMatrix, styleMap = null) {
      const rowsXml = []; let rowNum = 1;
      for (const hr of headerMatrix) {
        const cells = [];
        hr.forEach((val, c) => { if (val !== '') cells.push(`<c r="${colIndexToExcelLetter(c)}${rowNum}" t="inlineStr"><is><t>${xmlEscape(val)}</t></is></c>`); });
        rowsXml.push(`<row r="${rowNum}">${cells.join('')}</row>`); rowNum++;
      }
      for (let r = 0; r < strMatrix.length; r++) {
        const cells = [];
        for (let c = 0; c < strMatrix[r].length; c++) {
          const ref = `${colIndexToExcelLetter(c)}${rowNum}`;
          const styleId = styleMap ? styleMap.get(`${r},${c}`) : undefined;
          const sAttr = styleId ? ` s="${styleId}"` : '';
          const nv = numMatrix[r] ? numMatrix[r][c] : NaN;
          if (!Number.isNaN(nv) && Number.isFinite(nv) && !Number.isNaN(Number(strMatrix[r][c])) && strMatrix[r][c] !== '') {
            cells.push(`<c r="${ref}"${sAttr}><v>${Number(strMatrix[r][c])}</v></c>`);
          } else if (strMatrix[r][c] !== '' || sAttr) {
            cells.push(`<c r="${ref}"${sAttr} t="inlineStr"><is><t>${xmlEscape(strMatrix[r][c])}</t></is></c>`);
          }
        }
        rowsXml.push(`<row r="${rowNum}">${cells.join('')}</row>`); rowNum++;
      }
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml.join('')}</sheetData></worksheet>`;
    }
    function buildMinimalZip(files) {
      const enc = new TextEncoder(), crcTable = new Uint32Array(256);
      for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); crcTable[i] = c >>> 0; }
      const crc32 = bytes => { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
      const localParts = [], centralParts = []; let offset = 0;
      for (const f of files) {
        const nameBytes = enc.encode(f.name), dataBytes = enc.encode(f.content), crc = crc32(dataBytes), size = dataBytes.length;
        const lh = new ArrayBuffer(30 + nameBytes.length), lv = new DataView(lh);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
        lv.setUint32(14, crc, true); lv.setUint32(18, size, true); lv.setUint32(22, size, true); lv.setUint16(26, nameBytes.length, true);
        new Uint8Array(lh, 30).set(nameBytes); localParts.push(new Uint8Array(lh), dataBytes);
        const ch = new ArrayBuffer(46 + nameBytes.length), cv = new DataView(ch);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
        cv.setUint32(16, crc, true); cv.setUint32(20, size, true); cv.setUint32(24, size, true); cv.setUint16(28, nameBytes.length, true); cv.setUint32(42, offset, true);
        new Uint8Array(ch, 46).set(nameBytes); centralParts.push(new Uint8Array(ch));
        offset += 30 + nameBytes.length + size;
      }
      let centralSize = 0; for (const p of centralParts) centralSize += p.length;
      const eocd = new ArrayBuffer(22), ev = new DataView(eocd);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
      ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
      return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }
    function buildXlsxStylesXml() {
      // 标准 OOXML styles.xml：s="0"普通；s="1"寻峰最高点金黄底+深棕加粗；s="2"空白σ点淡紫底+深紫加粗
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF9A3412"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF5B21B6"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF59D"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FE"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;
    }

    function buildMultiSheetXlsxBlob(sheets) {
      const overrides = sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
      const sheetTags = sheets.map((sh, i) => `<sheet name="${xmlEscape(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');
      const relTags = sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('');
      const stylesRelId = `rId${sheets.length + 1}`;
      const files = [
        { name: '[Content_Types].xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>` },
        { name: '_rels/.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
        { name: 'xl/workbook.xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetTags}</sheets></workbook>` },
        { name: 'xl/_rels/workbook.xml.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relTags}<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
        { name: 'xl/styles.xml', content: buildXlsxStylesXml() }
      ];
      sheets.forEach((sh, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, content: buildSheetXml(sh.headerMatrix, sh.strMatrix, sh.numMatrix, sh.styleMap) }));
      return buildMinimalZip(files);
    }

    async function copyToClipboard(text, msg) {
      try { await navigator.clipboard.writeText(text); setStatus(msg); }
      catch {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
        setStatus(msg);
      }
    }

