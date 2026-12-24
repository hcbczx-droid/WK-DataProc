
    /* =========================================================================
       MODULE 06b: 全项目一键自动计算 LOD & 全局跨项目 LOD 对比库
       （从 06-ui-tables.js 拆出以降低单文件体量与维护读码开销）
       ========================================================================= */
    function bindLodLibraryEvents() {
      /* =========================================================================
         SECTION 8.5: 全项目一键自动计算 LOD & 全局跨项目 LOD 对比库 (v6.14.0)
         ========================================================================= */
      const AutoLodState = { items: [], skipped: [], pool: [], factor: 3 };
      const LodLibUIState = {
        view: 'matrix',
        selectedIds: new Set(),
        previewScope: 'cell',     // 'cell' | 'analyte' | 'all'
        selectedCellKey: '',      // `${elecKey}::${anKey}`
        selectedCellLabel: '',
        cellMuls: {},             // { [`${elecKey}::${anKey}`]: number }
        globalMul: 1.0,
        targetGrade: 'WHO',       // 'WHO' | 'A' | 'S'
        showBlankDrawer: false
      };

      function showAutoLodFeedback(msg, isError = false) {
        const el = document.getElementById('autoLodFooterHint');
        if (el) {
          el.textContent = msg;
          el.style.color = isError ? '#b91c1c' : '#15803d';
          el.style.fontWeight = '600';
        }
        setStatus(msg);
      }

      function autoExtractLodRowsForDataset(ds) {
        const st = ds.id === AppState.activeDatasetId ? AppState : ds.state;
        if (!st) return { lodRows: [], errBarRows: null, rowSource: '空数据集' };
        const scale = Number(st.errBarScale ?? AppState.errBarScale) || 1;
        // 1) 已有 lodRows
        if (Array.isArray(st.lodRows) && st.lodRows.length >= 2) {
          return {
            lodRows: st.lodRows.map(r => ({ ...r })),
            errBarRows: null,
            rowSource: '已有LOD表'
          };
        }
        // 2) 已有 errBarRows → 自动聚合成 lodRows
        if (Array.isArray(st.errBarRows) && st.errBarRows.length >= 2) {
          let uid = Number(st.lodUidCounter) || 1;
          const rows = st.errBarRows.map(er => {
            const stat = computeSampleStats((er.values || []).map(v => Number(v) * scale));
            const info = inferGroupAndCondFromRow(er);
            const guessC = Number.isFinite(info.concNum) ? info.concNum : parseConcNumber(er.label);
            const mean = stat ? stat.mean : NaN;
            const sd = (stat && stat.n >= 2) ? stat.sigma : NaN;
            return {
              uid: uid++, enabled: true, conc: guessC,
              group: info.group || '', condLabel: info.cond || er.label,
              yVal: mean, yStr: Number.isFinite(mean) ? formatScientificNice(mean) : '',
              sd, n: stat ? stat.n : 0, errBarUid: er.uid,
              source: `误差棒-${er.label}(n=${stat ? stat.n : 0})`
            };
          });
          return { lodRows: rows, errBarRows: null, rowSource: '由误差棒自动构建' };
        }
        // 3) 已有 peakStats → 按目标峰与浓度聚合
        if (Array.isArray(st.peakStats) && st.peakStats.length >= 2) {
          const stats = st.peakStats.slice().sort((a, b) => (a.groupOrder - b.groupOrder) || (a.seriesIdx - b.seriesIdx));
          const seriesArr = Array.isArray(st.series) ? st.series : [];
          // 尝试将未命名的 峰1~峰N 按 sigmaTargetEps 自动识别目标物
          const eps = (AppState.sigmaTargetEps || []).filter(t => t && Number.isFinite(Number(t.ep)));
          const groupRename = new Map();
          const rawGroups = [...new Set(stats.map(x => x.groupName || `峰${x.groupOrder}`))];
          for (const g of rawGroups) {
            if (/^峰\d+$/.test(g) && eps.length > 0) {
              const xs = stats.filter(x => (x.groupName || `峰${x.groupOrder}`) === g && Number.isFinite(x.xVal)).map(x => x.xVal);
              if (xs.length > 0) {
                const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
                let bestT = null, bestD = Infinity;
                for (const t of eps) {
                  const d = Math.abs(meanX - Number(t.ep));
                  if (d <= 0.08 && d < bestD) { bestD = d; bestT = t; }
                }
                if (bestT) groupRename.set(g, bestT.label || bestT.analyte);
              }
            }
          }
          const distinctG = new Set(stats.map(x => groupRename.get(x.groupName || `峰${x.groupOrder}`) || x.groupName || `峰${x.groupOrder}`));
          const multiG = distinctG.size > 1;
          const bucket = new Map();
          for (const ps of stats) {
            const ser = seriesArr[ps.seriesIdx];
            const sName = ser ? ser.name : '';
            const cond = ser ? extractConditionNameFromSeries(sName) : (ps.groupName || `峰${ps.groupOrder}`);
            const origG = ps.groupName || `峰${ps.groupOrder}`;
            const pGroup = groupRename.get(origG) || origG;
            const key = multiG ? `${pGroup}__${cond}` : cond;
            if (!bucket.has(key)) bucket.set(key, { vals: [], uids: [], group: pGroup, cond, concNum: parseConcNumber(cond), label: multiG ? `${cond} (${pGroup})` : cond });
            bucket.get(key).vals.push(ps.yVal);
            bucket.get(key).uids.push(ps.uid);
          }
          let eUid = Number(st.errBarUidCounter) || 1;
          let lUid = Number(st.lodUidCounter) || 1;
          const errRows = Array.from(bucket.values()).map(g => ({
            uid: eUid++, label: g.label, group: g.group, condLabel: g.cond, concNum: g.concNum,
            values: g.vals, statUids: g.uids, source: '峰统计自动归类'
          }));
          const lodRows = errRows.map(er => {
            const stat = computeSampleStats(er.values.map(v => Number(v) * scale));
            return {
              uid: lUid++, enabled: true, conc: er.concNum,
              group: er.group, condLabel: er.condLabel,
              yVal: stat ? stat.mean : NaN, yStr: stat ? formatScientificNice(stat.mean) : '',
              sd: (stat && stat.n >= 2) ? stat.sigma : NaN, n: stat ? stat.n : 0,
              errBarUid: er.uid, source: `自动汇总-${er.label}(n=${stat ? stat.n : 0})`
            };
          });
          return { lodRows, errBarRows: errRows, rowSource: '由峰统计自动构建' };
        }
        return { lodRows: [], errBarRows: null, rowSource: '未寻峰' };
      }

      function computeAutoLodItemMetrics(item) {
        const factor = Number(AutoLodState.factor) || 3;
        const slopeAbs = item.fit ? Math.abs(item.fit.slope) : NaN;
        const sigRec = item.selectedPoolId ? AutoLodState.pool.find(p => p.poolId === item.selectedPoolId) : null;
        const sigmaVal = sigRec ? Number(sigRec.sigma) : NaN;
        item.sigmaRec = sigRec || null;
        item.sigmaVal = sigmaVal;
        item.lod = (Number.isFinite(sigmaVal) && sigmaVal > 0 && Number.isFinite(slopeAbs) && slopeAbs > 1e-24)
          ? (factor * sigmaVal / slopeAbs) : NaN;
        item.loq = (Number.isFinite(sigmaVal) && sigmaVal > 0 && Number.isFinite(slopeAbs) && slopeAbs > 1e-24)
          ? (10 * sigmaVal / slopeAbs) : NaN;
        const anKey = item.analyteCanon.known ? item.analyteCanon.key : 'Pb2+';
        item.lodNm = Number.isFinite(item.lod) ? convertConcToNm(item.lod, item.concUnit, anKey) : NaN;
        item.benchEval = Number.isFinite(item.lod) ? evaluateLodBenchmark(item.lod, item.concUnit, anKey) : null;
      }

      function runAutoProjectLodScan() {
        saveCurrentDatasetState();
        const includeRef = Boolean(dom.chkAutoLodIncludeRef && dom.chkAutoLodIncludeRef.checked);
        const factor = Number(dom.selAutoLodFactor ? dom.selAutoLodFactor.value : AppState.lodFactor) || 3;
        AutoLodState.factor = factor;
        const pool = buildSigmaCandidatePool();
        AutoLodState.pool = pool;
        const items = [];
        const skipped = [];

        for (const ds of (AppState.datasets || [])) {
          if (!ds) continue;
          const dsName = ds.name || '未命名子项目';
          if (/空白|blank|sigma|σ/i.test(dsName)) {
            skipped.push({ name: dsName, reason: '空白子项目（用于提供 σ 基准）' });
            continue;
          }
          const isRef = isDatasetReference(ds) || /^(\[参考\]|\[参照\]|\[复制\]|REF_)/i.test(dsName.trim());
          if (isRef && !includeRef) {
            skipped.push({ name: dsName, reason: '外部复制/参考子项目（默认跳过，可勾选上方包含）' });
            continue;
          }
          if (NON_CALIBRATION_DS_RE.test(dsName)) {
            skipped.push({ name: dsName, reason: '条件优化 / 非校准曲线类子项目（无需计算 LOD，自动跳过）' });
            continue;
          }
          const extracted = autoExtractLodRowsForDataset(ds);
          if (!extracted.lodRows || extracted.lodRows.length < 2) {
            skipped.push({ name: dsName, reason: '尚未寻峰或导入有效浓度点（需 ≥2 个浓度）' });
            continue;
          }
          const st = ds.id === AppState.activeDatasetId ? AppState : ds.state;
          const concUnit = (st && st.lodConcUnit) || AppState.lodConcUnit || 'μM';
          const dsElec = (ds.meta && ds.meta.boundElectrode) ? ds.meta.boundElectrode : extractElectrodeInfo(dsName).display;

          // 按目标物分组拆分
          const gSeen = [], gSet = new Set();
          for (const r of extracted.lodRows) {
            const info = inferGroupAndCondFromRow(r);
            const g = info.group || '默认';
            if (!gSet.has(g)) { gSet.add(g); gSeen.push(g); }
          }
          let dsAdded = 0;
          for (const g of gSeen) {
            const gRows = extracted.lodRows.filter(r => (inferGroupAndCondFromRow(r).group || '默认') === g);
            const pts = gRows.filter(r => r.enabled !== false && Number.isFinite(Number(r.conc)) && Number.isFinite(Number(r.yVal)))
              .map(r => ({ c: Number(r.conc), y: Number(r.yVal) }));
            if (pts.length < 2) continue;
            const reg = computeLinearRegression(pts);
            if (!reg || !Number.isFinite(reg.slope) || Math.abs(reg.slope) <= 1e-24) continue;

            // 识别目标物名称
            let targetLabel = g;
            let epHint = NaN;
            if (st && Array.isArray(st.peakStats)) {
              const pStats = st.peakStats.filter(ps => (ps.groupName || `峰${ps.groupOrder}`) === g && Number.isFinite(ps.xVal));
              if (pStats.length > 0) epHint = pStats.reduce((a, b) => a + b.xVal, 0) / pStats.length;
            }
            if (g === '默认' || /^峰\d+$/.test(g)) {
              if (Number.isFinite(epHint)) {
                const eps = (AppState.sigmaTargetEps || []).filter(t => t && Number.isFinite(Number(t.ep)));
                let bestT = null, bestD = Infinity;
                for (const t of eps) { const d = Math.abs(epHint - Number(t.ep)); if (d <= 0.08 && d < bestD) { bestD = d; bestT = t; } }
                if (bestT) targetLabel = bestT.label || bestT.analyte;
              }
              if (targetLabel === '默认' || /^峰\d+$/.test(targetLabel)) {
                const fromName = inferAnalyteFromText(dsName);
                if (fromName) targetLabel = fromName.label;
              }
            }
            const analyteCanon = normalizeAnalyteCanonical(targetLabel);
            if (!Number.isFinite(epHint)) {
              const epHit = (AppState.sigmaTargetEps || []).find(t => normalizeAnalyteCanonical(t.label || t.analyte).clean === analyteCanon.clean);
              if (epHit && Number.isFinite(Number(epHit.ep))) epHint = Number(epHit.ep);
            }

            const matched = matchSigmaForDatasetTarget(dsName, ds.meta || {}, analyteCanon.label, epHint, pool);
            const cs = pts.map(p => p.c);
            const linearRange = `${Math.min(...cs)}–${Math.max(...cs)} ${concUnit}`;
            const item = {
              rowId: `${ds.id}::${g}`,
              checked: Boolean(matched.rec),
              datasetId: ds.id,
              datasetName: dsName,
              electrode: dsElec,
              rawGroup: g,
              analyteCanon,
              epHint,
              concUnit,
              linearRange,
              rowSource: extracted.rowSource,
              autoBuiltLodRows: extracted.lodRows,
              autoBuiltErrRows: extracted.errBarRows,
              rows: gRows,
              fit: reg,
              matchLevel: matched.level,
              matchNote: matched.note,
              selectedPoolId: matched.rec ? matched.rec.poolId : ''
            };
            computeAutoLodItemMetrics(item);
            items.push(item);
            dsAdded++;
          }
          if (dsAdded === 0) {
            skipped.push({ name: dsName, reason: '浓度点不足 2 个或浓度数值未填，无法线性拟合' });
          }
        }
        AutoLodState.items = items;
        AutoLodState.skipped = skipped;
      }

      function renderAutoLodModal() {
        const items = AutoLodState.items;
        const skipped = AutoLodState.skipped;
        const matchedCnt = items.filter(it => Number.isFinite(it.lod)).length;
        const missingCnt = items.length - matchedCnt;
        const dsTotal = new Set(items.map(it => it.datasetId)).size;
        if (dom.autoLodKpiStrip) {
          dom.autoLodKpiStrip.innerHTML = `
            <span class="kpi-pill">当前大项目: <strong>${escapeHtml(getCurrentProjectDisplayName())}</strong></span>
            <span class="kpi-pill">可算子项目: <strong>${dsTotal}</strong> 个</span>
            <span class="kpi-pill">目标物曲线: <strong>${items.length}</strong> 条</span>
            <span class="kpi-pill" style="border-color:#86efac;background:#f0fdf4;color:#15803d;">已自动匹配 σ: <strong>${matchedCnt}</strong> 条</span>
            <span class="kpi-pill" style="${missingCnt > 0 ? 'border-color:#fca5a5;background:#fef2f2;color:#b91c1c;' : ''}">缺 σ / 待指定: <strong>${missingCnt}</strong> 条</span>
            <span class="kpi-pill">可用 σ 池: <strong>${AutoLodState.pool.length}</strong> 条（含工程空白）</span>
          `;
        }
        if (dom.autoLodSkippedBox && dom.autoLodSkippedList) {
          dom.autoLodSkippedBox.querySelector('summary').textContent = `查看跳过的子项目与原因（${skipped.length} 个）`;
          dom.autoLodSkippedList.innerHTML = skipped.length === 0
            ? '<div style="color:#94a3b8;">无跳过子项目</div>'
            : skipped.map(s => `<div>• <strong>${escapeHtml(s.name)}</strong>：${escapeHtml(s.reason)}</div>`).join('');
        }
        if (!dom.autoLodTableWrap) return;
        if (items.length === 0) {
          dom.autoLodTableWrap.innerHTML = '<div style="padding:28px;text-align:center;color:#64748b;font-size:12.5px;">当前大项目中暂无可直接拟合 LOD 的子项目。<br/>请先在目标子项目中完成「框选寻峰」或导入 LOD 数据点后再点击重新扫描。</div>';
          return;
        }
        const poolOptions = (selectedId) => {
          const opts = [`<option value="">-- 未匹配（仅算线性方程）--</option>`];
          for (const p of AutoLodState.pool) {
            const sel = p.poolId === selectedId ? ' selected' : '';
            opts.push(`<option value="${escapeHtml(p.poolId)}"${sel}>${escapeHtml(p.name)} (σ=${formatScientificNice(p.sigma)})</option>`);
          }
          return opts.join('');
        };
        const badgeCls = lv => lv === 'bound' ? 'match-bound' : (lv === 'exact' ? 'match-exact' : (lv === 'fuzzy' ? 'match-fuzzy' : 'match-missing'));
        const rowsHtml = items.map((it, idx) => {
          const sign = it.fit.intercept >= 0 ? '+' : '-';
          const eqStr = `I=${formatScientificNice(it.fit.slope)}C${sign}${formatScientificNice(Math.abs(it.fit.intercept))}`;
          const lodTxt = Number.isFinite(it.lod)
            ? `<strong>${formatScientificNice(it.lod)} ${escapeHtml(it.concUnit)}</strong><div style="font-size:10.5px;color:#6d28d9;">${escapeHtml(formatNmNice(it.lodNm))}</div>`
            : `<span style="color:#94a3b8;">缺 σ</span>`;
          const loqTxt = Number.isFinite(it.loq) ? `${formatScientificNice(it.loq)} ${escapeHtml(it.concUnit)}` : '--';
          const gradeTxt = it.benchEval && it.benchEval.grade !== 'none'
            ? `<span class="lod-grade-badge grade-${it.benchEval.grade}">${it.benchEval.grade}级</span>`
            : `<span style="color:#94a3b8;font-size:11px;">--</span>`;
          return `
            <tr data-auto-idx="${idx}">
              <td style="text-align:center;"><input type="checkbox" data-auto-chk="${idx}" ${it.checked ? 'checked' : ''} /></td>
              <td><div style="font-weight:600;color:#1e293b;">${escapeHtml(it.datasetName)}</div><div style="font-size:10.5px;color:#64748b;">${escapeHtml(it.rowSource)}</div></td>
              <td><input type="text" data-auto-elec="${idx}" value="${escapeHtml(it.electrode)}" style="width:128px;padding:2px 5px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;" title="修改电极名后自动重新匹配 σ 并记忆到该子项目" /></td>
              <td><strong>${escapeHtml(it.analyteCanon.label)}</strong></td>
              <td style="white-space:nowrap;">${escapeHtml(it.linearRange)}<div style="font-size:10.5px;color:#64748b;">N=${it.fit.n}</div></td>
              <td style="font-family:Consolas,monospace;font-size:11px;"><div>${escapeHtml(eqStr)}</div><div style="color:${it.fit.r2 >= 0.99 ? '#15803d' : '#b45309'};font-weight:600;">R²=${it.fit.r2.toFixed(5)}</div></td>
              <td>
                <div style="display:flex;flex-direction:column;gap:3px;">
                  <select data-auto-sig="${idx}" style="max-width:255px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px;">${poolOptions(it.selectedPoolId)}</select>
                  <div><span class="match-badge ${badgeCls(it.matchLevel)}">${escapeHtml(it.matchNote)}</span></div>
                </div>
              </td>
              <td style="white-space:nowrap;">${lodTxt}</td>
              <td style="white-space:nowrap;font-size:11px;color:#475569;">${loqTxt}</td>
              <td style="text-align:center;">${gradeTxt}</td>
            </tr>
          `;
        }).join('');

        dom.autoLodTableWrap.innerHTML = `
          <table class="bench-table">
            <thead>
              <tr>
                <th style="width:30px;text-align:center;">选</th>
                <th>子项目</th>
                <th>识别电极 (可编辑)</th>
                <th>目标物</th>
                <th>线性范围 / N</th>
                <th>拟合方程 & R²</th>
                <th>匹配 σ（支持改选并记忆）</th>
                <th>LOD (${AutoLodState.factor}σ/S)</th>
                <th>LOQ (10σ/S)</th>
                <th style="text-align:center;">分级</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        `;

        dom.autoLodTableWrap.querySelectorAll('[data-auto-chk]').forEach(chk => {
          chk.addEventListener('change', () => {
            const idx = Number(chk.dataset.autoChk);
            if (items[idx]) items[idx].checked = chk.checked;
          });
        });
        dom.autoLodTableWrap.querySelectorAll('[data-auto-sig]').forEach(sel => {
          sel.addEventListener('change', () => {
            const idx = Number(sel.dataset.autoSig);
            const it = items[idx];
            if (!it) return;
            it.selectedPoolId = sel.value;
            it.matchLevel = sel.value ? 'bound' : 'missing';
            it.matchNote = sel.value ? '手动指定(已记忆)' : '未选择σ';
            if (sel.value) it.checked = true;
            computeAutoLodItemMetrics(it);
            // 持久化记忆到该子项目 meta
            const ds = (AppState.datasets || []).find(d => d.id === it.datasetId);
            if (ds) {
              ds.meta = ds.meta ? { ...ds.meta } : {};
              ds.meta.boundSigmaMap = ds.meta.boundSigmaMap ? { ...ds.meta.boundSigmaMap } : {};
              if (sel.value) ds.meta.boundSigmaMap[it.analyteCanon.key] = sel.value;
              else delete ds.meta.boundSigmaMap[it.analyteCanon.key];
            }
            renderAutoLodModal();
          });
        });
        dom.autoLodTableWrap.querySelectorAll('[data-auto-elec]').forEach(inp => {
          inp.addEventListener('change', () => {
            const idx = Number(inp.dataset.autoElec);
            const it = items[idx];
            if (!it) return;
            const newElec = inp.value.trim() || extractElectrodeInfo(it.datasetName).display;
            const ds = (AppState.datasets || []).find(d => d.id === it.datasetId);
            if (ds) {
              ds.meta = ds.meta ? { ...ds.meta } : {};
              ds.meta.boundElectrode = newElec;
            }
            // 同子项目所有目标物一起更新电极并重新匹配 σ
            for (const sib of items) {
              if (sib.datasetId !== it.datasetId) continue;
              sib.electrode = newElec;
              const reMatch = matchSigmaForDatasetTarget(sib.datasetName, ds ? ds.meta : { boundElectrode: newElec }, sib.analyteCanon.label, sib.epHint, AutoLodState.pool);
              sib.matchLevel = reMatch.level;
              sib.matchNote = reMatch.note;
              sib.selectedPoolId = reMatch.rec ? reMatch.rec.poolId : '';
              if (reMatch.rec) sib.checked = true;
              computeAutoLodItemMetrics(sib);
            }
            renderAutoLodModal();
          });
        });
      }

      function openAutoLodModal() {
        if (dom.selAutoLodFactor) dom.selAutoLodFactor.value = String(AppState.lodFactor || 3);
        if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.textContent = `打开 LOD 对比库 (${AppState.savedLods.length})`;
        const hintEl = document.getElementById('autoLodFooterHint');
        if (hintEl) {
          hintEl.textContent = '提示：下拉修改某行匹配的 σ 后会自动记忆到该子项目，下次一键计算直接沿用。';
          hintEl.style.color = '#64748b';
          hintEl.style.fontWeight = '400';
        }
        runAutoProjectLodScan();
        renderAutoLodModal();
        if (dom.autoLodModal) dom.autoLodModal.classList.add('open');
      }

      function writeBackAutoLodToDatasets() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { showAutoLodFeedback('请先勾选至少 1 条记录。', true); return; }
        const byDs = new Map();
        for (const it of chosen) {
          if (!byDs.has(it.datasetId)) byDs.set(it.datasetId, []);
          byDs.get(it.datasetId).push(it);
        }
        let updatedDs = 0;
        for (const [dsId, list] of byDs.entries()) {
          const ds = (AppState.datasets || []).find(d => d.id === dsId);
          if (!ds) continue;
          ds.meta = ds.meta ? { ...ds.meta } : {};
          ds.meta.boundElectrode = list[0].electrode;
          ds.meta.boundSigmaMap = ds.meta.boundSigmaMap ? { ...ds.meta.boundSigmaMap } : {};
          for (const it of list) {
            if (it.selectedPoolId) ds.meta.boundSigmaMap[it.analyteCanon.key] = it.selectedPoolId;
          }
          const isCur = ds.id === AppState.activeDatasetId;
          const st = isCur ? AppState : ds.state;
          if (!st) continue;
          const firstWithBuilt = list.find(x => x.autoBuiltLodRows && x.autoBuiltLodRows.length >= 2);
          if ((!Array.isArray(st.lodRows) || st.lodRows.length < 2) && firstWithBuilt) {
            st.lodRows = firstWithBuilt.autoBuiltLodRows.map(r => ({ ...r }));
            if ((!Array.isArray(st.errBarRows) || st.errBarRows.length === 0) && firstWithBuilt.autoBuiltErrRows) {
              st.errBarRows = firstWithBuilt.autoBuiltErrRows.map(r => ({ ...r }));
            }
          }
          const firstSig = list.find(x => x.sigmaRec);
          if (firstSig && firstSig.sigmaRec) {
            st.lodSelectedSigmaId = firstSig.sigmaRec.sigmaId || '';
            st.lodManualSigma = Number(firstSig.sigmaRec.sigma);
            if (isCur) {
              if (dom.selLodSigma) dom.selLodSigma.value = st.lodSelectedSigmaId;
              if (dom.numLodManualSigma) dom.numLodManualSigma.value = st.lodManualSigma;
            }
          }
          st.lodFactor = Number(AutoLodState.factor) || 3;
          if (isCur && dom.selLodFactor) dom.selLodFactor.value = String(st.lodFactor);
          updatedDs++;
        }
        saveCurrentDatasetState();
        refreshAll();
        showAutoLodFeedback(`✓ 已写回 ${updatedDs} 个子项目（共 ${chosen.length} 条目标物 LOD 与 σ 绑定），切至对应子项目即可查看拟合图。`);
        if (dom.btnAutoLodWriteBack) {
          const origTxt = '写回各子项目 LOD';
          dom.btnAutoLodWriteBack.textContent = `✓ 已写回 (${updatedDs}个)`;
          setTimeout(() => { if (dom.btnAutoLodWriteBack) dom.btnAutoLodWriteBack.textContent = origTxt; }, 2200);
        }
      }

      function exportAutoLodProcessXlsx() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { alert('请先勾选至少 1 条要导出的 LOD 记录。'); return; }
        const projName = getCurrentProjectDisplayName();
        const factor = Number(AutoLodState.factor) || 3;
        const usedNames = new Set();

        // Sheet 1: LOD汇总对比
        const s1Head = [['序号', '来源大项目', '子项目', '电极材料', '目标物', '线性范围', '点数 N', '拟合方程', '斜率 S', '截距 b', 'R²', '匹配 σ 名称', 'σ 值', '判据系数 k', 'LOD (原单位)', 'LOD 单位', 'LOD (nM)', 'LOQ (原单位)', 'WHO 对比', '评级', '匹配状态']];
        const s1Str = [], s1Num = [];
        chosen.forEach((it, idx) => {
          const sign = it.fit.intercept >= 0 ? '+' : '-';
          const eqStr = `Y = ${formatScientificNice(it.fit.slope)} C ${sign} ${formatScientificNice(Math.abs(it.fit.intercept))}`;
          const whoStr = it.benchEval && Number.isFinite(it.benchEval.whoRatio)
            ? (it.benchEval.whoRatio >= 1 ? `优于WHO ${it.benchEval.whoRatio.toFixed(1)}×` : `高于WHO ${(1 / it.benchEval.whoRatio).toFixed(1)}×`)
            : '--';
          const gradeStr = it.benchEval && it.benchEval.grade !== 'none' ? `${it.benchEval.grade}级` : '--';
          s1Str.push([
            String(idx + 1), projName, it.datasetName, it.electrode, it.analyteCanon.label, it.linearRange, String(it.fit.n),
            eqStr, String(it.fit.slope), String(it.fit.intercept), it.fit.r2.toFixed(6),
            it.sigmaRec ? it.sigmaRec.name : '未匹配',
            Number.isFinite(it.sigmaVal) ? String(it.sigmaVal) : '',
            String(factor),
            Number.isFinite(it.lod) ? String(it.lod) : '',
            it.concUnit,
            Number.isFinite(it.lodNm) ? String(Number(it.lodNm.toPrecision(6))) : '',
            Number.isFinite(it.loq) ? String(it.loq) : '',
            whoStr, gradeStr, it.matchNote
          ]);
          s1Num.push([
            idx + 1, NaN, NaN, NaN, NaN, NaN, it.fit.n,
            NaN, it.fit.slope, it.fit.intercept, it.fit.r2,
            NaN, it.sigmaVal, factor, it.lod, NaN, it.lodNm, it.loq, NaN, NaN, NaN
          ]);
        });

        // Sheet 2: 拟合计算明细（每个浓度点 + 残差 + 代入公式行）
        const s2Head = [['子项目', '电极材料', '目标物', '参与拟合', '浓度 C', '浓度单位', '实测均值 Y', '误差棒 ±SD', '拟合预测 Ŷ', '残差 (Y-Ŷ)', '平行数 n', '来源 / 计算过程']];
        const s2Str = [], s2Num = [];
        for (const it of chosen) {
          for (const r of it.rows) {
            const cVal = Number(r.conc), yVal = Number(r.yVal), sdVal = Number(r.sd);
            const yHat = Number.isFinite(cVal) ? (it.fit.slope * cVal + it.fit.intercept) : NaN;
            const resid = (Number.isFinite(yVal) && Number.isFinite(yHat)) ? (yVal - yHat) : NaN;
            s2Str.push([
              it.datasetName, it.electrode, it.analyteCanon.label, r.enabled !== false ? '是' : '否',
              Number.isFinite(cVal) ? String(cVal) : '', it.concUnit,
              Number.isFinite(yVal) ? String(yVal) : '', Number.isFinite(sdVal) ? String(sdVal) : '',
              Number.isFinite(yHat) ? String(yHat) : '', Number.isFinite(resid) ? String(resid) : '',
              r.n ? String(r.n) : '', r.source || ''
            ]);
            s2Num.push([NaN, NaN, NaN, NaN, cVal, NaN, yVal, sdVal, yHat, resid, r.n || NaN, NaN]);
          }
          const formulaDesc = Number.isFinite(it.lod)
            ? `S=${formatScientificNice(Math.abs(it.fit.slope))}, R²=${it.fit.r2.toFixed(6)}, σ=${formatScientificNice(it.sigmaVal)}, LOD=${factor}×σ/S=${formatScientificNice(it.lod)} ${it.concUnit} (${formatNmNice(it.lodNm)})`
            : `S=${formatScientificNice(Math.abs(it.fit.slope))}, R²=${it.fit.r2.toFixed(6)}（缺 σ 未算 LOD）`;
          s2Str.push([it.datasetName, it.electrode, it.analyteCanon.label, '【计算结论】', '', it.concUnit, '', '', '', '', String(it.fit.n), formulaDesc]);
          s2Num.push([NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, it.fit.n, NaN]);
          s2Str.push(['', '', '', '', '', '', '', '', '', '', '', '']);
          s2Num.push([NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN]);
        }

        // Sheet 3: 引用Sigma溯源
        const s3Head = [['序号', 'σ 记录名称', '来源类型', '对应电极', '目标物', '取样电位 Ep (V)', '空白均值 ȳ', '标准偏差 σ', '单位', '样本数 N']];
        const s3Str = [], s3Num = [];
        const seenSig = new Set();
        let sIdx = 1;
        for (const it of chosen) {
          if (!it.sigmaRec || seenSig.has(it.sigmaRec.poolId)) continue;
          seenSig.add(it.sigmaRec.poolId);
          const sv = it.sigmaRec;
          s3Str.push([
            String(sIdx), sv.name, sv.sourceType === 'saved' ? '已保存 σ 库' : '工程空白实时提取',
            sv.electrode ? sv.electrode.display : '--', sv.analyte ? sv.analyte.label : '--',
            Number.isFinite(sv.targetX) ? String(sv.targetX) : '',
            Number.isFinite(sv.mean) ? String(sv.mean) : '',
            String(sv.sigma), sv.unit || 'A', sv.n ? String(sv.n) : ''
          ]);
          s3Num.push([sIdx, NaN, NaN, NaN, NaN, sv.targetX, sv.mean, sv.sigma, NaN, sv.n || NaN]);
          sIdx++;
        }

        const sheets = [
          { name: sanitizeSheetName('LOD汇总对比', usedNames), headerMatrix: s1Head, strMatrix: s1Str, numMatrix: s1Num },
          { name: sanitizeSheetName('拟合计算明细', usedNames), headerMatrix: s2Head, strMatrix: s2Str, numMatrix: s2Num },
          { name: sanitizeSheetName('引用Sigma溯源', usedNames), headerMatrix: s3Head, strMatrix: s3Str, numMatrix: s3Num }
        ];
        const fname = `${projName}_全项目LOD计算全过程_${getTodayDateStr()}.xlsx`;
        triggerDownload(buildMultiSheetXlsxBlob(sheets), fname, `已导出全项目 LOD 计算过程 Excel：${fname}（3 张工作表，共 ${chosen.length} 条记录）。`);
      }

      function saveAutoLodToGlobalLibrary() {
        const chosen = AutoLodState.items.filter(it => it.checked);
        if (chosen.length === 0) { alert('请先勾选至少 1 条要存入 LOD 库的记录。'); return; }
        const projName = getCurrentProjectDisplayName();
        const factor = Number(AutoLodState.factor) || 3;
        const nowStr = new Date().toLocaleString();
        let added = 0, updated = 0;

        for (const it of chosen) {
          const anKey = it.analyteCanon.known ? it.analyteCanon.key : it.analyteCanon.label;
          const elecDisp = canonicalizeElectrodeDisplay(it.electrode);
          const elecKey = getElectrodeCanonicalKey(elecDisp);
          const uniqueKey = `${projName}::${elecKey || it.datasetName}::${anKey}`;
          const existIdx = AppState.savedLods.findIndex(r => {
            if (!r) return false;
            return r.uniqueKey === uniqueKey || (
              r.projectName === projName && r.analyte === anKey && (
                (r.datasetId && r.datasetId === it.datasetId) ||
                getElectrodeCanonicalKey(r.electrode || r.datasetName || '') === elecKey
              )
            );
          });
          const rec = {
            id: existIdx >= 0 ? AppState.savedLods[existIdx].id : `lod_${Date.now()}_${added}_${Math.random().toString(36).slice(2, 5)}`,
            origin: 'auto_lod',
            uniqueKey,
            name: `${elecDisp}_${it.analyteCanon.label}`,
            projectName: projName,
            datasetId: it.datasetId,
            datasetName: it.datasetName,
            electrode: elecDisp,
            analyte: anKey,
            analyteLabel: it.analyteCanon.label,
            linearRange: it.linearRange,
            concUnit: it.concUnit,
            factor,
            sigmaName: it.sigmaRec ? it.sigmaRec.name : '',
            sigmaUsed: Number.isFinite(it.sigmaVal) ? it.sigmaVal : null,
            slope: it.fit.slope,
            intercept: it.fit.intercept,
            r2: it.fit.r2,
            n: it.fit.n,
            lod: Number.isFinite(it.lod) ? it.lod : null,
            lodNm: Number.isFinite(it.lodNm) ? it.lodNm : null,
            loq: Number.isFinite(it.loq) ? it.loq : null,
            grade: it.benchEval ? it.benchEval.grade : 'none',
            rows: it.rows.map(r => ({ enabled: r.enabled !== false, conc: Number(r.conc), group: it.analyteCanon.label, yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: Number.isFinite(Number(r.sd)) ? Number(r.sd) : null, n: r.n || 0, source: r.source || '' })),
            createdAt: existIdx >= 0 ? (AppState.savedLods[existIdx].createdAt || nowStr) : nowStr,
            updatedAt: nowStr
          };
          if (existIdx >= 0) { AppState.savedLods[existIdx] = rec; updated++; }
          else { AppState.savedLods.unshift(rec); added++; }
        }
        persistSavedLods(false);
        renderSavedLodLibrary();
        if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.textContent = `打开 LOD 对比库 (${AppState.savedLods.length})`;
        showAutoLodFeedback(`✓ 已存入全局 LOD 库：新增 ${added} 条、更新 ${updated} 条（库内共 ${AppState.savedLods.length} 条），点右上角「打开 LOD 对比库」可跨项目对比。`);
        if (dom.btnAutoLodSaveToLib) {
          const origTxt = '一键存入全局 LOD 库';
          dom.btnAutoLodSaveToLib.textContent = `✓ 已入库 (共${AppState.savedLods.length}条)`;
          setTimeout(() => { if (dom.btnAutoLodSaveToLib) dom.btnAutoLodSaveToLib.textContent = origTxt; }, 2400);
        }
      }

      function getFilteredLodLibRecords() {
        const norm = (AppState.savedLods || []).map(normalizeSavedLodRecord).filter(Boolean);
        const fAn = dom.selLodLibAnalyte ? dom.selLodLibAnalyte.value : 'ALL';
        const fProj = dom.selLodLibProject ? dom.selLodLibProject.value : 'ALL';
        const kw = (dom.inpLodLibSearch ? dom.inpLodLibSearch.value : '').trim().toLowerCase();
        const sortBy = dom.selLodLibSort ? dom.selLodLibSort.value : 'lod_asc';
        let out = norm.filter(r => {
          if (fAn !== 'ALL' && r.analyte !== fAn && r.analyteLabel !== fAn) return false;
          if (fProj !== 'ALL' && r.projectName !== fProj) return false;
          if (kw) {
            const hay = `${r.electrode} ${r.datasetName} ${r.projectName} ${r.analyteLabel} ${r.name}`.toLowerCase();
            if (!hay.includes(kw)) return false;
          }
          return true;
        });
        out.sort((a, b) => {
          if (sortBy === 'lod_asc') return (Number.isFinite(a.lodNm) ? a.lodNm : Infinity) - (Number.isFinite(b.lodNm) ? b.lodNm : Infinity);
          if (sortBy === 'lod_desc') return (Number.isFinite(b.lodNm) ? b.lodNm : -Infinity) - (Number.isFinite(a.lodNm) ? a.lodNm : -Infinity);
          if (sortBy === 'slope_desc') return Math.abs(b.slope || 0) - Math.abs(a.slope || 0);
          if (sortBy === 'r2_desc') return (b.r2 || 0) - (a.r2 || 0);
          return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
        });
        return out;
      }

      function refreshLodLibFilterOptions() {
        const norm = (AppState.savedLods || []).map(normalizeSavedLodRecord).filter(Boolean);
        if (dom.selLodLibAnalyte) {
          const prev = dom.selLodLibAnalyte.value || 'ALL';
          const ans = [...new Set(norm.map(r => r.analyteLabel))];
          dom.selLodLibAnalyte.innerHTML = `<option value="ALL">全部目标物 (${ans.length})</option>` + ans.map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
          if ([...dom.selLodLibAnalyte.options].some(o => o.value === prev)) dom.selLodLibAnalyte.value = prev;
        }
        if (dom.selLodLibProject) {
          const prev = dom.selLodLibProject.value || 'ALL';
          const projs = [...new Set(norm.map(r => r.projectName))];
          dom.selLodLibProject.innerHTML = `<option value="ALL">全部大项目 (${projs.length})</option>` + projs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
          if ([...dom.selLodLibProject.options].some(o => o.value === prev)) dom.selLodLibProject.value = prev;
        }
      }

      function renameElectrodeInLodLib(projectName, oldElectrode) {
        const input = prompt(`将「${projectName}」中的电极「${oldElectrode}」重命名为（若输入已有电极名将自动合并为同一行）：`, oldElectrode);
        if (!input || !input.trim()) return;
        const targetDisp = canonicalizeElectrodeDisplay(input.trim());
        const oldKey = getElectrodeCanonicalKey(oldElectrode);
        const newKey = getElectrodeCanonicalKey(targetDisp);
        let touched = 0;
        for (const r of (AppState.savedLods || [])) {
          if (!r || r.projectName !== projectName) continue;
          if (getElectrodeCanonicalKey(r.electrode || r.datasetName || '') === oldKey || r.electrode === oldElectrode) {
            const anCanon = normalizeAnalyteCanonical(r.analyteLabel || r.analyte || '');
            const anKey = anCanon.known ? anCanon.key : (r.analyte || '');
            r.electrode = targetDisp;
            r.name = `${targetDisp}_${anCanon.label}`;
            r.uniqueKey = `${projectName}::${newKey || r.datasetName}::${anKey}`;
            touched++;
          }
        }
        if (touched > 0) {
          persistSavedLods(true);
          renderSavedLodLibrary();
          renderLodLibModal();
          setStatus(`已将「${oldElectrode}」归并/重命名为「${targetDisp}」（共更新 ${touched} 条记录并同步云端）。`);
        }
      }

      function showLodLibFeedback(msg, isWarn = false) {
        if (!dom.lodLibFeedbackBar) return;
        dom.lodLibFeedbackBar.textContent = msg;
        dom.lodLibFeedbackBar.style.display = msg ? '' : 'none';
        dom.lodLibFeedbackBar.style.background = isWarn ? '#fef3c7' : '#ecfdf5';
        dom.lodLibFeedbackBar.style.borderColor = isWarn ? '#fcd34d' : '#86efac';
        dom.lodLibFeedbackBar.style.color = isWarn ? '#92400e' : '#166534';
        if (msg) setStatus(msg);
      }

      function getLodCellKey(r) {
        const eKey = r.electrodeKey || getElectrodeCanonicalKey(r.electrode || '');
        const anC = normalizeAnalyteCanonical(r.analyte || r.analyteLabel || '');
        const anKey = anC.known ? anC.key : (r.analyte || r.analyteLabel || '');
        return `${eKey}::${anKey}`;
      }

      function getEffectiveMulForRecord(r) {
        if (LodLibUIState.previewScope === 'all') return Number(LodLibUIState.globalMul) || 1.0;
        const ck = getLodCellKey(r);
        const v = Number(LodLibUIState.cellMuls[ck]);
        return (Number.isFinite(v) && v > 0) ? v : 1.0;
      }

      function enrichLodLibRecordWithPreview(r) {
        const mul = getEffectiveMulForRecord(r);
        const isPreviewing = Math.abs(mul - 1.0) > 1e-3;
        const anC = normalizeAnalyteCanonical(r.analyte || r.analyteLabel || '');
        const anKey = anC.known ? anC.key : (r.analyte || 'Pb2+');
        const origSigma = (r.sigmaUsed !== null && r.sigmaUsed !== undefined && Number.isFinite(Number(r.sigmaUsed))) ? Number(r.sigmaUsed) : NaN;
        const effSigma = Number.isFinite(origSigma) ? origSigma * mul : NaN;
        const effLodVal = Number.isFinite(r.lodVal) ? r.lodVal * mul : NaN;
        const effLodNm = Number.isFinite(r.lodNm) ? r.lodNm * mul : NaN;
        const origLoq = (r.loq !== null && r.loq !== undefined && Number.isFinite(Number(r.loq))) ? Number(r.loq) : NaN;
        const effLoq = Number.isFinite(origLoq) ? origLoq * mul : NaN;
        const bench = evaluateLodBenchmark(effLodVal, r.concUnit || 'μM', anKey);
        const origBench = evaluateLodBenchmark(r.lodVal, r.concUnit || 'μM', anKey);
        const blankInfo = findSourceBlankDatasetForElectrode(r.electrode);
        const activeBlankMeta = blankInfo.activeDs ? getBlankRunMeta(blankInfo.activeDs) : null;
        return {
          ...r,
          cellKey: getLodCellKey(r),
          anKey,
          mul,
          isPreviewing,
          origSigma,
          effSigma,
          effLodVal,
          effLodNm,
          effLoq,
          bench,
          origBench,
          hasBlankInProject: Boolean(blankInfo.activeDs),
          activeBlankMeta
        };
      }

      function syncLodLibPreviewControls(enrichedRecs) {
        const list = Array.isArray(enrichedRecs) ? enrichedRecs : [];
        // 若未锁定单元格或已不在筛选中，默认自动选中第一条有效记录
        if (list.length > 0 && (!LodLibUIState.selectedCellKey || !list.some(x => x.cellKey === LodLibUIState.selectedCellKey))) {
          const first = list.find(x => Number.isFinite(x.lodVal)) || list[0];
          LodLibUIState.selectedCellKey = first.cellKey;
          LodLibUIState.selectedCellLabel = `${first.electrode} · ${first.analyteLabel}`;
        }
        if (dom.selLodLibPreviewScope) dom.selLodLibPreviewScope.value = LodLibUIState.previewScope;
        if (dom.selLodLibTargetGrade) dom.selLodLibTargetGrade.value = LodLibUIState.targetGrade;

        let curMul = 1.0;
        if (LodLibUIState.previewScope === 'all') {
          curMul = LodLibUIState.globalMul;
          if (dom.lblLodLibPreviewTarget) dom.lblLodLibPreviewTarget.textContent = `全库统一 (${list.length} 条)`;
        } else if (LodLibUIState.previewScope === 'analyte') {
          const selRec = list.find(x => x.cellKey === LodLibUIState.selectedCellKey) || list[0];
          const anLabel = selRec ? selRec.analyteLabel : '--';
          curMul = selRec ? getEffectiveMulForRecord(selRec) : 1.0;
          if (dom.lblLodLibPreviewTarget) dom.lblLodLibPreviewTarget.textContent = `全部 ${anLabel}`;
        } else {
          const selRec = list.find(x => x.cellKey === LodLibUIState.selectedCellKey);
          curMul = selRec ? getEffectiveMulForRecord(selRec) : 1.0;
          if (dom.lblLodLibPreviewTarget) {
            const bTag = selRec ? (selRec.hasBlankInProject ? ' · 空白就绪' : ' · 需打开空白工程') : '';
            dom.lblLodLibPreviewTarget.textContent = selRec ? `${selRec.electrode} · ${selRec.analyteLabel}${bTag}` : '点击下方格选中';
          }
        }
        const clampedSlider = Math.max(0.01, Math.min(3.00, curMul));
        if (dom.rngLodLibPreviewMul) dom.rngLodLibPreviewMul.value = clampedSlider.toFixed(2);
        if (dom.numLodLibPreviewMul) dom.numLodLibPreviewMul.value = formatPreviewMulNum(curMul);

        // 统计全库达标汇总
        let validCnt = 0, whoPass = 0, gS = 0, gA = 0, gB = 0, gC = 0;
        const previewKeys = new Set();
        for (const r of list) {
          if (r.isPreviewing) previewKeys.add(r.cellKey);
          if (r.bench && r.bench.valid) {
            validCnt++;
            if (r.bench.whoRatio >= 1) whoPass++;
            if (r.bench.grade === 'S') gS++;
            else if (r.bench.grade === 'A') gA++;
            else if (r.bench.grade === 'B') gB++;
            else if (r.bench.grade === 'C') gC++;
          }
        }
        if (dom.lodLibReachSummary) {
          const preTxt = previewKeys.size > 0
            ? ` · <strong style="color:#d97706;">预演中 ${previewKeys.size} 项</strong>`
            : '';
          dom.lodLibReachSummary.innerHTML = validCnt > 0
            ? `WHO 达标 <strong style="color:${whoPass === validCnt ? '#15803d' : '#b45309'};">${whoPass}/${validCnt}</strong> · <span class="lod-mini-grade g-S">S:${gS}</span><span class="lod-mini-grade g-A">A:${gA}</span><span class="lod-mini-grade g-B">B:${gB}</span><span class="lod-mini-grade g-C">C:${gC}</span>${preTxt}`
            : '暂无可评估 LOD 记录';
        }

        // 更新空白实验管理按钮计数与抽屉
        const blankGroups = listBlankRunsByElectrode();
        let totalRuns = 0, extraRuns = 0;
        for (const g of blankGroups.values()) {
          totalRuns += g.runs.length;
          extraRuns += g.runs.filter(r => !r.isOriginal).length;
        }
        if (dom.btnLodLibBlankRuns) {
          dom.btnLodLibBlankRuns.textContent = extraRuns > 0
            ? `空白实验管理 (${totalRuns}·含${extraRuns}次校准)`
            : `空白实验管理 (${totalRuns})`;
        }
        renderLodLibBlankRunsDrawer(blankGroups);
        renderLodLibPendingPlanBanner();
      }

      function renderLodLibPendingPlanBanner() {
        if (!dom.lodLibPendingPlanBanner) return;
        const plan = loadPendingBlankPlan();
        if (!plan || !Array.isArray(plan.items) || plan.items.length === 0) {
          dom.lodLibPendingPlanBanner.style.display = 'none';
          return;
        }
        const readyCnt = plan.items.filter(it => Boolean(findSourceBlankDatasetForElectrode(it.electrodeDisp || it.electrodeRaw).activeDs)).length;
        dom.lodLibPendingPlanBanner.style.display = 'flex';
        dom.lodLibPendingPlanBanner.innerHTML = `
          <span>检测到已暂存的跨工程空白校准预演方案（共 <strong>${plan.items.length}</strong> 项，当前工程已匹配空白曲线 <strong>${readyCnt}</strong> 项 · 暂存于 ${escapeHtml(plan.savedAt || '')}）</span>
          <span style="display:flex;gap:6px;">
            <button class="btn btn-xs btn-calc" id="btnLoadPendingBlankPlan">载入预演倍率${readyCnt > 0 ? '并预览' : ''}</button>
            <button class="btn btn-xs" id="btnClearPendingBlankPlan">清除暂存</button>
          </span>
        `;
        const btnLoad = document.getElementById('btnLoadPendingBlankPlan');
        const btnClr = document.getElementById('btnClearPendingBlankPlan');
        if (btnLoad) {
          btnLoad.addEventListener('click', () => {
            LodLibUIState.previewScope = 'cell';
            LodLibUIState.cellMuls = {};
            for (const it of plan.items) {
              const ck = `${it.electrodeKey || getElectrodeCanonicalKey(it.electrodeDisp)}::${it.analyteKey}`;
              LodLibUIState.cellMuls[ck] = Number(it.mul) || 1.0;
            }
            if (plan.items[0]) {
              const f0 = plan.items[0];
              LodLibUIState.selectedCellKey = `${f0.electrodeKey || getElectrodeCanonicalKey(f0.electrodeDisp)}::${f0.analyteKey}`;
              LodLibUIState.selectedCellLabel = `${f0.electrodeDisp} · ${f0.analyteLabel}`;
            }
            if (dom.selLodLibBlankScope && plan.scope) dom.selLodLibBlankScope.value = plan.scope;
            renderLodLibModal();
            showLodLibFeedback(`已载入 ${plan.items.length} 项暂存预演倍率（当前工程已匹配 ${readyCnt} 项空白曲线，确认后点「按预演倍率同步校准空白曲线」即可落地）。`, readyCnt === 0);
          });
        }
        if (btnClr) {
          btnClr.addEventListener('click', () => {
            savePendingBlankPlan(null);
            renderLodLibPendingPlanBanner();
            showLodLibFeedback('已清除暂存的跨工程空白校准方案。');
          });
        }
      }

      function renderLodLibBlankRunsDrawer(blankGroupsInput) {
        if (!dom.lodLibBlankRunsDrawer) return;
        dom.lodLibBlankRunsDrawer.style.display = LodLibUIState.showBlankDrawer ? '' : 'none';
        if (!LodLibUIState.showBlankDrawer) return;
        const groups = blankGroupsInput || listBlankRunsByElectrode();
        if (groups.size === 0) {
          dom.lodLibBlankRunsDrawer.innerHTML = '<div style="color:#64748b;text-align:center;padding:8px;">当前打开的 .wkdp 工程中暂无空白实验数据集。打开含空白曲线的工程（如 <code>2026.12.16_混合离子与空白.wkdp</code>）后即可管理并同步校准。</div>';
          return;
        }
        const blocks = [];
        for (const g of groups.values()) {
          const runRows = g.runs.map(r => {
            const st = r.ds.id === AppState.activeDatasetId ? AppState : r.ds.state;
            const sigSummary = (st && Array.isArray(st.sigmaMultiResults) && st.sigmaMultiResults.length > 0)
              ? st.sigmaMultiResults.slice(0, 4).map(x => `${escapeHtml(x.label || x.analyte)}:${formatScientificNice(x.sigma)}`).join(' · ')
              : '点击设为生效自动提取各离子 σ';
            const tagHtml = r.isOriginal
              ? '<span class="match-badge match-bound">原始空白(第1次)</span>'
              : `<span class="match-badge match-fuzzy">第${r.runNo}次空白</span>`;
            const actHtml = r.isActive
              ? '<span class="match-badge match-exact">当前生效</span>'
              : `<button class="btn btn-xs" data-blank-activate="${escapeHtml(r.id)}">设为生效</button>`;
            const delHtml = r.isOriginal
              ? '<span style="color:#94a3b8;font-size:10.5px;">原始保留</span>'
              : `<button class="btn btn-xs btn-danger" data-blank-del="${escapeHtml(r.id)}" title="删除此次空白实验（若当前生效将自动回退并刷新跨项目 LOD 库）">删除</button>`;
            return `
              <div class="lod-blank-run-item">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  ${tagHtml}
                  <strong>${escapeHtml(r.name)}</strong>
                  ${r.createdAt ? `<span style="color:#94a3b8;font-size:10.5px;">(${escapeHtml(r.createdAt)})</span>` : ''}
                  <span style="color:#64748b;font-size:10.5px;font-family:Consolas,monospace;">${sigSummary}</span>
                </div>
                <div style="display:flex;align-items:center;gap:5px;">
                  ${actHtml}
                  ${delHtml}
                </div>
              </div>
            `;
          }).join('');
          blocks.push(`
            <div style="margin-bottom:6px;border:1px solid #e2e8f0;border-radius:5px;background:#fff;padding:4px 8px;">
              <div style="font-weight:700;color:#334155;font-size:11.5px;padding-bottom:3px;border-bottom:1px solid #f1f5f9;">电极：${escapeHtml(g.electrodeDisplay)}（共 ${g.runs.length} 次空白实验）</div>
              ${runRows}
            </div>
          `);
        }
        dom.lodLibBlankRunsDrawer.innerHTML = blocks.join('');
        dom.lodLibBlankRunsDrawer.querySelectorAll('[data-blank-activate]').forEach(btn => {
          btn.addEventListener('click', () => {
            const res = setActiveBlankRun(btn.dataset.blankActivate);
            renderLodLibModal();
            if (res) showLodLibFeedback(`✓ 已切换生效空白为「${res.blankDsName}」，并联动刷新全局 LOD 库 ${res.updatedLods} 条跨项目记录。`);
          });
        });
        dom.lodLibBlankRunsDrawer.querySelectorAll('[data-blank-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (deleteBlankRunDataset(btn.dataset.blankDel, false)) {
              renderLodLibModal();
              showLodLibFeedback('✓ 已删除指定空白实验并完成自动回退与跨项目 LOD 联动刷新。');
            }
          });
        });
      }

      function formatPreviewMulNum(mul) {
        const v = Number(mul);
        if (!Number.isFinite(v) || v <= 0) return '1.00';
        if (v < 0.01) return v.toFixed(4);
        if (v < 0.1) return v.toFixed(3);
        return v.toFixed(2);
      }

      function applyLodLibPreviewMulInput(rawVal) {
        let mul = Number(rawVal);
        if (!Number.isFinite(mul) || mul <= 0) mul = 1.0;
        mul = Math.max(0.0001, Math.min(10.0, mul));
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        if (LodLibUIState.previewScope === 'all') {
          LodLibUIState.globalMul = mul;
        } else if (LodLibUIState.previewScope === 'analyte') {
          const selRec = recs.find(x => x.cellKey === LodLibUIState.selectedCellKey) || recs[0];
          if (selRec) {
            for (const r of recs) {
              if (r.anKey === selRec.anKey) LodLibUIState.cellMuls[r.cellKey] = mul;
            }
          }
        } else {
          if (!LodLibUIState.selectedCellKey && recs.length > 0) {
            LodLibUIState.selectedCellKey = recs[0].cellKey;
            LodLibUIState.selectedCellLabel = `${recs[0].electrode} · ${recs[0].analyteLabel}`;
          }
          if (LodLibUIState.selectedCellKey) LodLibUIState.cellMuls[LodLibUIState.selectedCellKey] = mul;
        }
        renderLodLibModal();
      }

      function autoReverseLodLibPreviewMul() {
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        if (recs.length === 0) return;
        const tgt = LodLibUIState.targetGrade || 'WHO';
        const tgtName = tgt === 'S' ? '文献 S 级' : (tgt === 'A' ? '文献 A 级' : 'WHO 限值');
        const calcTargetMul = (r) => {
          if (!r.origBench || !r.origBench.valid) return null;
          const cutNm = tgt === 'S' ? r.origBench.sCutNm : (tgt === 'A' ? r.origBench.aCutNm : r.origBench.whoNm);
          if (!Number.isFinite(cutNm) || cutNm <= 0 || !Number.isFinite(r.origBench.userNm) || r.origBench.userNm <= 0) return null;
          if (r.origBench.userNm <= cutNm) return { alreadyPass: true, ratio: cutNm / r.origBench.userNm, mul: 1.0 };
          // 留 2% 余量确保严格达标，支持下探至 0.0001×（适配高 LOD 项反推 A/S 级）
          const rawNeed = (cutNm / r.origBench.userNm) * 0.98;
          const need = Math.max(0.0001, Math.min(3.0, Number(rawNeed.toPrecision(4))));
          return { alreadyPass: false, mul: need };
        };

        // 按 (电极 × 目标物) 聚合跨大项目记录，取所有关联大项目中「最严（最小）」倍率，确保跨项目全部达标 (v6.15.1)
        const computeStrictestByKey = (list) => {
          const map = new Map(); // cellKey -> { mul, allPass, minRatio, count, sample }
          for (const r of list) {
            const info = calcTargetMul(r);
            if (!info) continue;
            const prev = map.get(r.cellKey);
            if (!prev) {
              map.set(r.cellKey, {
                mul: info.alreadyPass ? 1.0 : info.mul,
                allPass: info.alreadyPass,
                minRatio: info.alreadyPass ? info.ratio : 0,
                count: 1,
                sample: r
              });
            } else {
              prev.count++;
              if (!info.alreadyPass) {
                prev.allPass = false;
                prev.mul = Math.min(prev.mul, info.mul);
              } else if (prev.allPass) {
                prev.minRatio = Math.min(prev.minRatio, info.ratio);
              }
            }
          }
          return map;
        };

        if (LodLibUIState.previewScope === 'cell') {
          const selKey = LodLibUIState.selectedCellKey || (recs[0] ? recs[0].cellKey : '');
          const matched = recs.filter(x => x.cellKey === selKey);
          if (matched.length === 0) return;
          const strictMap = computeStrictestByKey(matched);
          const agg = strictMap.get(selKey);
          const sel = matched[0];
          if (!agg) { showLodLibFeedback(`「${sel.electrode} · ${sel.analyteLabel}」暂无有效 LOD，无法反推。`, true); return; }
          if (agg.allPass) {
            LodLibUIState.cellMuls[selKey] = 1.0;
            renderLodLibModal();
            showLodLibFeedback(`「${sel.electrode} · ${sel.analyteLabel}」${agg.count > 1 ? `（跨 ${agg.count} 个大项目）` : ''}当前均已达到 ${tgtName}（最严项优于阈值 ${agg.minRatio.toFixed(2)}×），无需缩小 σ。`);
            return;
          }
          LodLibUIState.cellMuls[selKey] = agg.mul;
          renderLodLibModal();
          showLodLibFeedback(`已反推「${sel.electrode} · ${sel.analyteLabel}」${agg.count > 1 ? `（兼顾 ${agg.count} 个大项目取最严）` : ''}达到 ${tgtName} 所需倍率：${formatPreviewMulNum(agg.mul)}×（仅预演，点右侧按钮可同步校准空白曲线）。`);
          return;
        }

        // 按目标物 / 全库批量反推未达标项（跨大项目同电极同目标取最严倍率，确保一次全部达标）
        const selRec = recs.find(x => x.cellKey === LodLibUIState.selectedCellKey) || recs[0];
        const scopeList = (LodLibUIState.previewScope === 'analyte' && selRec)
          ? recs.filter(r => r.anKey === selRec.anKey)
          : recs;
        const strictMap = computeStrictestByKey(scopeList);
        LodLibUIState.previewScope = 'cell';
        let touched = 0;
        for (const [ck, agg] of strictMap.entries()) {
          if (!agg.allPass) {
            LodLibUIState.cellMuls[ck] = agg.mul;
            touched++;
          } else {
            delete LodLibUIState.cellMuls[ck];
          }
        }
        renderLodLibModal();
        showLodLibFeedback(touched > 0
          ? `已按跨项目最严口径为 ${touched} 组未达 ${tgtName} 的（电极 × 目标物）反推并填入达标倍率，当前范围内所有记录均已达标。`
          : `当前范围内全部记录已达到 ${tgtName}，无需额外缩小 σ。`);
      }

      function executeLodLibApplyBlank() {
        const recs = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        const taskMap = new Map();
        for (const r of recs) {
          if (!r.isPreviewing) continue;
          if (taskMap.has(r.cellKey)) continue;
          const ep = getDefaultEpForAnalyte(r.anKey);
          taskMap.set(r.cellKey, {
            cellKey: r.cellKey,
            electrodeRaw: r.electrode,
            electrodeDisp: r.electrode,
            electrodeKey: r.electrodeKey || getElectrodeCanonicalKey(r.electrode),
            analyteKey: r.anKey,
            analyteLabel: r.analyteLabel,
            targetEp: ep,
            mul: r.mul,
            hasBlank: r.hasBlankInProject
          });
        }
        const tasks = Array.from(taskMap.values());
        if (tasks.length === 0) {
          showLodLibFeedback('当前所有项预演倍率均为 1.00×，请先拖滑块或点「反推达标倍率」后再执行空白校准。', true);
          return;
        }
        const scope = dom.selLodLibBlankScope ? dom.selLodLibBlankScope.value : 'local';
        const readyTasks = tasks.filter(t => t.hasBlank);
        const missingTasks = tasks.filter(t => !t.hasBlank);

        if (readyTasks.length === 0) {
          const elecList = [...new Set(missingTasks.map(t => t.electrodeDisp))].join('、');
          const okSave = confirm(
            `当前打开的工程中未找到电极【${elecList}】的空白曲线，无法直接校准空白数据（系统绝不脱离真实空白单独修改 LOD）。\n\n` +
            `是否将这 ${missingTasks.length} 项预演倍率方案暂存？\n打开含对应空白的 .wkdp 工程后进入本弹窗即可一键载入并同步校准空白曲线。`
          );
          if (okSave) {
            savePendingBlankPlan({ savedAt: new Date().toLocaleString(), scope, items: missingTasks });
            renderLodLibPendingPlanBanner();
            showLodLibFeedback(`已暂存 ${missingTasks.length} 项空白校准预演方案；打开含【${elecList}】空白的 .wkdp 后可一键落地。`, true);
          }
          return;
        }

        // 构造清晰的变更确认摘要
        const elecSummaryLines = [];
        const byElecPreview = new Map();
        for (const t of readyTasks) {
          if (!byElecPreview.has(t.electrodeKey)) byElecPreview.set(t.electrodeKey, []);
          byElecPreview.get(t.electrodeKey).push(t);
        }
        for (const [, list] of byElecPreview.entries()) {
          const f = findSourceBlankDatasetForElectrode(list[0].electrodeDisp);
          const runAction = f.sessionDs
            ? `复用本次会话空白「${f.sessionDs.name}」`
            : `保留原空白不变，新建「${getBlankRunMeta(f.activeDs).baseName}_第${f.runs.reduce((m, r) => Math.max(m, r.runNo), 1) + 1}次」`;
          const detail = list.map(x => `${x.analyteLabel} (${formatPreviewMulNum(x.mul)}×)`).join('、');
          elecSummaryLines.push(`• ${list[0].electrodeDisp} [${detail}] → ${runAction}`);
        }
        const missNote = missingTasks.length > 0
          ? `\n\n注：另有 ${missingTasks.length} 项（${[...new Set(missingTasks.map(t => t.electrodeDisp))].join('、')}）当前工程无空白曲线，将自动暂存待打开对应工程后应用。`
          : '';
        const scopeLabel = scope === 'local' ? '仅调对应目标电位区 (±0.08V，互不干扰其他离子)' : '整条空白曲线';
        if (!confirm(
          `确认执行「按预演倍率同步校准空白曲线」？\n校准范围：${scopeLabel}\n\n${elecSummaryLines.join('\n')}\n\n` +
          `联动效果：重算真实 σ → 更新 σ 库 → 一起刷新当前工程及全局 LOD 库中所有跨大项目的同电极记录。${missNote}`
        )) return;

        const res = applyBlankTuningBatch(readyTasks, scope);
        // 清理已应用项的预演倍率
        if (LodLibUIState.previewScope === 'all') {
          LodLibUIState.globalMul = 1.0;
        } else {
          for (const t of readyTasks) delete LodLibUIState.cellMuls[t.cellKey];
        }
        // 更新或清空暂存方案
        if (missingTasks.length > 0) {
          savePendingBlankPlan({ savedAt: new Date().toLocaleString(), scope, items: missingTasks });
        } else {
          const oldPlan = loadPendingBlankPlan();
          if (oldPlan && Array.isArray(oldPlan.items)) {
            const doneKeys = new Set(readyTasks.map(t => t.cellKey));
            const left = oldPlan.items.filter(it => !doneKeys.has(`${it.electrodeKey || getElectrodeCanonicalKey(it.electrodeDisp)}::${it.analyteKey}`));
            savePendingBlankPlan(left.length > 0 ? { ...oldPlan, items: left } : null);
          }
        }
        renderLodLibModal();
        const runNames = res.appliedRuns.map(r => r.blankDsName).join('、');
        showLodLibFeedback(`✓ 已保留原空白不变，同步校准写入「${runNames}」（本次会话合并为同一次空白实验），并联动刷新 ${res.totalUpdatedLods} 条跨项目 LOD 记录${missingTasks.length > 0 ? `；另暂存 ${missingTasks.length} 项待打开空白工程后执行` : ''}。`);
      }

      function renderLodLibModal() {
        refreshLodLibFilterOptions();
        const rawRecs = getFilteredLodLibRecords();
        const recs = rawRecs.map(enrichLodLibRecordWithPreview);
        const sortBy = dom.selLodLibSort ? dom.selLodLibSort.value : 'lod_asc';
        if (sortBy === 'lod_asc') recs.sort((a, b) => (Number.isFinite(a.effLodNm) ? a.effLodNm : Infinity) - (Number.isFinite(b.effLodNm) ? b.effLodNm : Infinity));
        else if (sortBy === 'lod_desc') recs.sort((a, b) => (Number.isFinite(b.effLodNm) ? b.effLodNm : -Infinity) - (Number.isFinite(a.effLodNm) ? a.effLodNm : -Infinity));

        if (dom.lodLibStatsBadge) dom.lodLibStatsBadge.textContent = `显示 ${recs.length} / 总计 ${AppState.savedLods.length} 条`;
        if (dom.btnLodLibViewList) dom.btnLodLibViewList.classList.toggle('active', LodLibUIState.view === 'list');
        if (dom.btnLodLibViewMatrix) dom.btnLodLibViewMatrix.classList.toggle('active', LodLibUIState.view === 'matrix');
        syncLodLibPreviewControls(recs);
        if (!dom.lodLibTableWrap) return;

        if (recs.length === 0) {
          dom.lodLibTableWrap.innerHTML = '<div style="padding:32px;text-align:center;color:#64748b;font-size:12.5px;">当前筛选条件下暂无已保存 LOD 记录。<br/>可点击「一键算全项目 LOD」批量算出全项目结果并一键存入全局 LOD 库。</div>';
          return;
        }

        if (LodLibUIState.view === 'matrix') {
          const analytes = [...new Set(recs.map(r => r.analyteLabel))];
          const rowMap = new Map();
          for (const r of recs) {
            const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
            if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
            const cur = rowMap.get(rk).cells.get(r.analyteLabel);
            if (!cur || (Number.isFinite(r.effLodNm) && (!Number.isFinite(cur.effLodNm) || r.effLodNm < cur.effLodNm))) {
              rowMap.get(rk).cells.set(r.analyteLabel, r);
            }
          }
          const bestByAnalyte = new Map();
          for (const an of analytes) {
            let best = Infinity;
            for (const row of rowMap.values()) {
              const cell = row.cells.get(an);
              if (cell && Number.isFinite(cell.effLodNm) && cell.effLodNm < best) best = cell.effLodNm;
            }
            if (Number.isFinite(best)) bestByAnalyte.set(an, best);
          }
          const headCols = analytes.map(a => `<th style="text-align:center;">${escapeHtml(a)}</th>`).join('');
          const bodyRows = Array.from(rowMap.values()).map(row => {
            const tds = analytes.map(an => {
              const c = row.cells.get(an);
              if (!c) return '<td style="text-align:center;color:#cbd5e1;">--</td>';
              const isBest = Number.isFinite(c.effLodNm) && Math.abs(c.effLodNm - bestByAnalyte.get(an)) <= 1e-12 && rowMap.size > 1;
              const isSelected = c.cellKey === LodLibUIState.selectedCellKey && LodLibUIState.previewScope !== 'all';
              const origDisp = Number.isFinite(c.lodNm) ? formatNmNice(c.lodNm) : (Number.isFinite(c.lodVal) ? `${formatScientificNice(c.lodVal)} ${c.concUnit}` : '缺σ');
              const effDisp = Number.isFinite(c.effLodNm) ? formatNmNice(c.effLodNm) : (Number.isFinite(c.effLodVal) ? `${formatScientificNice(c.effLodVal)} ${c.concUnit}` : '缺σ');
              const mainLine = c.isPreviewing
                ? `<span class="lod-orig-strike">${escapeHtml(origDisp)}</span>→ <strong style="color:#d97706;">${escapeHtml(effDisp)}</strong><span class="lod-mul-tag">${formatPreviewMulNum(c.mul)}×</span>`
                : `<span>${escapeHtml(effDisp)}</span>`;
              const bestTag = isBest ? ' <span style="font-size:10px;background:#16a34a;color:#fff;padding:0 4px;border-radius:3px;">最优</span>' : '';
              let benchHtml = '';
              if (c.bench && c.bench.valid) {
                const whoTxt = c.bench.whoRatio >= 1
                  ? `<span class="lod-who-pass">优WHO ${c.bench.whoRatio.toFixed(1)}×</span>`
                  : `<span class="lod-who-fail">超WHO ${(1 / c.bench.whoRatio).toFixed(1)}×</span>`;
                benchHtml = `<div style="margin-top:2px;"><span class="lod-mini-grade g-${c.bench.grade}">${c.bench.grade}级</span>${whoTxt}</div>`;
              }
              const tdCls = [isBest ? 'lod-matrix-best' : '', 'lod-cell-clickable', isSelected ? 'lod-cell-selected' : ''].filter(Boolean).join(' ');
              return `<td class="${tdCls}" data-lib-select-cell="${escapeHtml(c.cellKey)}" data-lib-select-label="${escapeHtml(`${c.electrode} · ${c.analyteLabel}`)}" style="text-align:center;" title="单击选中此格调整 σ 预演倍率${c.hasBlankInProject ? '（当前工程空白就绪）' : '（当前工程无此电极空白，仅预演）'}">
                <div>${mainLine}${bestTag}</div>
                <div style="font-size:10px;color:#475569;font-weight:400;">R²=${Number(c.r2 || 0).toFixed(4)} · S=${formatScientificNice(Math.abs(c.slope || 0))}</div>
                ${benchHtml}
              </td>`;
            }).join('');
            return `<tr><td data-lib-rename-proj="${escapeHtml(row.projectName)}" data-lib-rename-elec="${escapeHtml(row.electrode)}" style="cursor:pointer;" title="双击可改名或合并到已有电极"><strong>${escapeHtml(row.electrode)}</strong></td><td style="font-size:11px;color:#64748b;">${escapeHtml(row.projectName)}</td>${tds}</tr>`;
          }).join('');
          dom.lodLibTableWrap.innerHTML = `
            <table class="bench-table">
              <thead><tr><th>电极材料 <span style="font-weight:400;font-size:10.5px;color:#94a3b8;">(双击合并/改名)</span></th><th>来源大项目</th>${headCols}</tr></thead>
              <tbody>${bodyRows}</tbody>
            </table>
          `;
          dom.lodLibTableWrap.querySelectorAll('[data-lib-rename-elec]').forEach(td => {
            td.addEventListener('dblclick', () => renameElectrodeInLodLib(td.dataset.libRenameProj, td.dataset.libRenameElec));
          });
          dom.lodLibTableWrap.querySelectorAll('[data-lib-select-cell]').forEach(td => {
            td.addEventListener('click', () => {
              LodLibUIState.selectedCellKey = td.dataset.libSelectCell;
              LodLibUIState.selectedCellLabel = td.dataset.libSelectLabel || '';
              if (LodLibUIState.previewScope === 'all') LodLibUIState.previewScope = 'cell';
              renderLodLibModal();
            });
          });
          return;
        }

        // 明细列表视图
        const allSel = recs.length > 0 && recs.every(r => LodLibUIState.selectedIds.has(r.id));
        const rowsHtml = recs.map((r, i) => {
          const checked = LodLibUIState.selectedIds.has(r.id) ? 'checked' : '';
          const isSelected = r.cellKey === LodLibUIState.selectedCellKey && LodLibUIState.previewScope !== 'all';
          const sigDisp = Number.isFinite(r.effSigma)
            ? (r.isPreviewing ? `<span class="lod-orig-strike">${formatScientificNice(r.origSigma)}</span><strong style="color:#d97706;">${formatScientificNice(r.effSigma)}</strong>` : formatScientificNice(r.effSigma))
            : '--';
          const lodNmStr = Number.isFinite(r.effLodNm)
            ? (r.isPreviewing
              ? `<span class="lod-orig-strike">${escapeHtml(formatNmNice(r.lodNm))}</span><strong style="color:#d97706;">${escapeHtml(formatNmNice(r.effLodNm))}</strong><span class="lod-mul-tag">${formatPreviewMulNum(r.mul)}×</span>`
              : `<strong>${escapeHtml(formatNmNice(r.effLodNm))}</strong>`)
            : '<span style="color:#94a3b8;">--</span>';
          const loqStr = Number.isFinite(r.effLoq) ? `${formatScientificNice(r.effLoq)} ${escapeHtml(r.concUnit)}` : '--';
          let benchCol = '<span style="color:#94a3b8;">--</span>';
          if (r.bench && r.bench.valid) {
            const whoS = r.bench.whoRatio >= 1
              ? `<span class="lod-who-pass">优WHO ${r.bench.whoRatio.toFixed(1)}×</span>`
              : `<span class="lod-who-fail">超WHO ${(1 / r.bench.whoRatio).toFixed(1)}×</span>`;
            const rankS = r.bench.nLit > 0 ? `<span style="font-size:10px;color:#64748b;"> #${r.bench.rank}/${r.bench.nLit + 1}</span>` : '';
            benchCol = `<span class="lod-mini-grade g-${r.bench.grade}">${r.bench.grade}级</span>${whoS}${rankS}`;
          }
          const blankCol = r.hasBlankInProject
            ? `<span class="match-badge match-exact" title="当前工程已找到该电极空白曲线：${escapeHtml(r.activeBlankMeta.name)}">空白就绪(${r.activeBlankMeta.isOriginal ? '第1次' : `第${r.activeBlankMeta.runNo}次`})</span>`
            : '<span class="match-badge" style="background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1;" title="当前打开的工程不含该电极空白曲线，仅可预演">无当前空白</span>';
          return `
            <tr class="${isSelected ? 'lod-cell-selected' : ''}" data-lib-row-select="${escapeHtml(r.cellKey)}" data-lib-row-label="${escapeHtml(`${r.electrode} · ${r.analyteLabel}`)}" style="cursor:pointer;">
              <td style="text-align:center;"><input type="checkbox" data-lib-chk="${escapeHtml(r.id)}" ${checked} /></td>
              <td>${i + 1}</td>
              <td style="font-size:11px;color:#475569;">${escapeHtml(r.projectName)}</td>
              <td data-lib-rename-proj="${escapeHtml(r.projectName)}" data-lib-rename-elec="${escapeHtml(r.electrode)}" style="cursor:pointer;" title="双击可改名或合并到已有电极"><strong>${escapeHtml(r.electrode)}</strong></td>
              <td><span class="match-badge match-bound">${escapeHtml(r.analyteLabel)}</span></td>
              <td style="font-size:11px;">${escapeHtml(r.datasetName)}</td>
              <td style="white-space:nowrap;">${escapeHtml(r.linearRange)}</td>
              <td style="font-family:Consolas,monospace;font-size:11px;">${formatScientificNice(Math.abs(r.slope || 0))}</td>
              <td style="font-family:Consolas,monospace;font-size:11px;color:${(r.r2 || 0) >= 0.99 ? '#15803d' : '#b45309'};">${Number(r.r2 || 0).toFixed(5)}</td>
              <td style="font-size:10.5px;color:#475569;white-space:nowrap;" title="${escapeHtml(r.sigmaName || '')}">${sigDisp}</td>
              <td style="white-space:nowrap;color:#6d28d9;">${lodNmStr}</td>
              <td style="white-space:nowrap;">${benchCol}</td>
              <td style="white-space:nowrap;">${blankCol}</td>
              <td style="white-space:nowrap;font-size:11px;">${loqStr}</td>
              <td style="white-space:nowrap;text-align:center;">
                <button class="btn btn-xs" data-lib-load="${escapeHtml(r.id)}" title="载入此记录到当前 LOD 画布">载入</button>
                <button class="btn btn-xs btn-danger" data-lib-del="${escapeHtml(r.id)}">删</button>
              </td>
            </tr>
          `;
        }).join('');
        dom.lodLibTableWrap.innerHTML = `
          <table class="bench-table">
            <thead>
              <tr>
                <th style="width:28px;text-align:center;"><input type="checkbox" id="chkLodLibAll" ${allSel ? 'checked' : ''} /></th>
                <th>#</th><th>来源大项目</th><th>电极材料</th><th>目标物</th><th>子项目</th><th>线性范围</th><th>斜率 S</th><th>R²</th><th>σ</th><th>LOD (nM)</th><th>分级 & WHO</th><th>空白源</th><th>LOQ</th><th style="text-align:center;">操作</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        `;
        const chkAll = document.getElementById('chkLodLibAll');
        if (chkAll) {
          chkAll.addEventListener('change', () => {
            recs.forEach(r => { if (chkAll.checked) LodLibUIState.selectedIds.add(r.id); else LodLibUIState.selectedIds.delete(r.id); });
            renderLodLibModal();
          });
        }
        dom.lodLibTableWrap.querySelectorAll('[data-lib-chk]').forEach(chk => {
          chk.addEventListener('click', e => e.stopPropagation());
          chk.addEventListener('change', () => {
            const id = chk.dataset.libChk;
            if (chk.checked) LodLibUIState.selectedIds.add(id); else LodLibUIState.selectedIds.delete(id);
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-row-select]').forEach(tr => {
          tr.addEventListener('click', e => {
            if (e.target.closest('button, input')) return;
            LodLibUIState.selectedCellKey = tr.dataset.libRowSelect;
            LodLibUIState.selectedCellLabel = tr.dataset.libRowLabel || '';
            if (LodLibUIState.previewScope === 'all') LodLibUIState.previewScope = 'cell';
            renderLodLibModal();
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-load]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            const rec = AppState.savedLods.find(x => x.id === btn.dataset.libLoad);
            if (!rec) return;
            AppState.lodRows = (rec.rows || []).map(r => ({ uid: AppState.lodUidCounter++, enabled: r.enabled !== false, conc: Number(r.conc), group: r.group || rec.analyteLabel || '', yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: (r.sd !== null && r.sd !== undefined) ? Number(r.sd) : NaN, n: r.n || 0, source: r.source || rec.name }));
            AppState.lodConcUnit = rec.concUnit || 'μM';
            AppState.lodFactor = Number(rec.factor) || 3;
            AppState.lodManualSigma = (rec.sigmaUsed !== null && rec.sigmaUsed !== undefined) ? Number(rec.sigmaUsed) : NaN;
            if (dom.txtConcUnit) dom.txtConcUnit.value = AppState.lodConcUnit;
            if (dom.selLodFactor) dom.selLodFactor.value = String(AppState.lodFactor);
            if (dom.numLodManualSigma) dom.numLodManualSigma.value = Number.isFinite(AppState.lodManualSigma) ? AppState.lodManualSigma : '';
            if (dom.lodLibModal) dom.lodLibModal.classList.remove('open');
            setWorkGroup('calc'); setMode('calc_lod'); switchRightTab('lod');
            refreshAll();
            setStatus(`已从全局 LOD 库载入「${rec.name}」（来源：${rec.projectName || '历史记录'}）。`);
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-del]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            const id = btn.dataset.libDel;
            AppState.savedLods = AppState.savedLods.filter(x => x.id !== id);
            LodLibUIState.selectedIds.delete(id);
            persistSavedLods(true);
            renderSavedLodLibrary();
            renderLodLibModal();
          });
        });
        dom.lodLibTableWrap.querySelectorAll('[data-lib-rename-elec]').forEach(td => {
          td.addEventListener('dblclick', e => {
            e.stopPropagation();
            renameElectrodeInLodLib(td.dataset.libRenameProj, td.dataset.libRenameElec);
          });
        });
      }

      function openLodLibModal() {
        // 清理可能被浏览器自动填充的筛选框，确保打开即显示全部记录
        if (dom.inpLodLibSearch) dom.inpLodLibSearch.value = '';
        if (dom.lodLibFeedbackBar) dom.lodLibFeedbackBar.style.display = 'none';
        AppState.savedLods = sanitizeAndDedupeSavedLods(AppState.savedLods);
        renderLodLibModal();
        if (dom.lodLibModal) dom.lodLibModal.classList.add('open');
      }

      function exportLodLibCompareXlsx() {
        const allFiltered = getFilteredLodLibRecords().map(enrichLodLibRecordWithPreview);
        const chosen = LodLibUIState.selectedIds.size > 0
          ? allFiltered.filter(r => LodLibUIState.selectedIds.has(r.id))
          : allFiltered;
        if (chosen.length === 0) { alert('当前没有可导出的 LOD 记录。'); return; }
        const hasPreview = chosen.some(r => r.isPreviewing);
        const includePreviewCols = hasPreview ? confirm('当前存在未落地的 σ 预演倍率。\n• 点「确定」：在 Excel 中同时附带预演对比列（预演倍率 / 预演LOD / 预演分级）\n• 点「取消」：仅导出已落盘的真实 LOD 数值') : false;
        const usedNames = new Set();

        // Sheet 1: 跨项目LOD明细对比（含文献分级、WHO 限值与来源空白批次）
        const s1Head = [[
          '序号', '来源大项目', '电极材料', '目标物', '子项目', '线性范围', '点数 N', '斜率 S', '截距 b', 'R²',
          '引用 σ 名称', '来源空白批次', 'σ 值', 'LOD (原单位)', '单位', 'LOD (nM)', 'LOQ', '文献分级', 'WHO 限值 (nM)', 'WHO 达标状态',
          ...(includePreviewCols ? ['预演倍率', '预演 LOD (nM)', '预演分级'] : []),
          '保存时间'
        ]];
        const s1Str = [], s1Num = [];
        chosen.forEach((r, idx) => {
          const sigN = Number.isFinite(r.origSigma) ? r.origSigma : NaN;
          const loqN = (r.loq !== null && r.loq !== undefined) ? Number(r.loq) : NaN;
          const ob = r.origBench;
          const gradeStr = (ob && ob.valid) ? `${ob.grade}级` : '--';
          const whoNm = (ob && Number.isFinite(ob.whoNm)) ? ob.whoNm : NaN;
          const whoStatus = (ob && ob.valid) ? (ob.whoRatio >= 1 ? `达标(优${ob.whoRatio.toFixed(1)}×)` : `超标(${(1 / ob.whoRatio).toFixed(1)}×)`) : '--';
          const blankTag = r.blankRunLabel || (r.activeBlankMeta ? (r.activeBlankMeta.isOriginal ? '原始空白(第1次)' : `第${r.activeBlankMeta.runNo}次空白`) : '');
          const preStr = includePreviewCols
            ? [formatPreviewMulNum(r.mul) + '×', Number.isFinite(r.effLodNm) ? String(Number(r.effLodNm.toPrecision(6))) : '', (r.bench && r.bench.valid) ? `${r.bench.grade}级` : '--']
            : [];
          const preNum = includePreviewCols ? [r.mul, r.effLodNm, NaN] : [];
          s1Str.push([
            String(idx + 1), r.projectName, r.electrode, r.analyteLabel, r.datasetName, r.linearRange, String(r.n || ''),
            String(r.slope ?? ''), String(r.intercept ?? ''), Number(r.r2 || 0).toFixed(6),
            r.sigmaName || '', blankTag, Number.isFinite(sigN) ? String(sigN) : '',
            Number.isFinite(r.lodVal) ? String(r.lodVal) : '', r.concUnit,
            Number.isFinite(r.lodNm) ? String(Number(r.lodNm.toPrecision(6))) : '',
            Number.isFinite(loqN) ? String(loqN) : '', gradeStr,
            Number.isFinite(whoNm) ? String(Number(whoNm.toPrecision(5))) : '', whoStatus,
            ...preStr,
            r.updatedAt || r.createdAt || ''
          ]);
          s1Num.push([
            idx + 1, NaN, NaN, NaN, NaN, NaN, Number(r.n) || NaN, Number(r.slope), Number(r.intercept), Number(r.r2),
            NaN, NaN, sigN, r.lodVal, NaN, r.lodNm, loqN, NaN, whoNm, NaN,
            ...preNum,
            NaN
          ]);
        });

        // Sheet 2: 电极×目标物矩阵透视
        const analytes = [...new Set(chosen.map(r => r.analyteLabel))];
        const rowMap = new Map();
        for (const r of chosen) {
          const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
          if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
          const cur = rowMap.get(rk).cells.get(r.analyteLabel);
          if (!cur || (Number.isFinite(r.lodNm) && (!Number.isFinite(cur.lodNm) || r.lodNm < cur.lodNm))) rowMap.get(rk).cells.set(r.analyteLabel, r);
        }
        const s2Head = [['电极材料', '来源大项目', ...analytes.map(a => `${a} LOD (nM)`)]];
        const s2Str = [], s2Num = [];
        for (const row of rowMap.values()) {
          const sr = [row.electrode, row.projectName], nr = [NaN, NaN];
          for (const an of analytes) {
            const c = row.cells.get(an);
            if (c && Number.isFinite(c.lodNm)) { sr.push(String(Number(c.lodNm.toPrecision(6)))); nr.push(c.lodNm); }
            else { sr.push(''); nr.push(NaN); }
          }
          s2Str.push(sr); s2Num.push(nr);
        }

        // Sheet 3: 各记录原始校准散点明细
        const s3Head = [['来源大项目', '电极材料', '目标物', '子项目', '参与拟合', '浓度 C', '单位', '响应均值 Y', '误差棒 ±SD', '来源']];
        const s3Str = [], s3Num = [];
        for (const r of chosen) {
          for (const pt of (r.rows || [])) {
            const cV = Number(pt.conc), yV = Number(pt.yVal), sdV = (pt.sd !== null && pt.sd !== undefined) ? Number(pt.sd) : NaN;
            s3Str.push([r.projectName, r.electrode, r.analyteLabel, r.datasetName, pt.enabled !== false ? '是' : '否', Number.isFinite(cV) ? String(cV) : '', r.concUnit, Number.isFinite(yV) ? String(yV) : '', Number.isFinite(sdV) ? String(sdV) : '', pt.source || '']);
            s3Num.push([NaN, NaN, NaN, NaN, NaN, cV, NaN, yV, sdV, NaN]);
          }
        }

        const sheets = [
          { name: sanitizeSheetName('跨项目LOD对比', usedNames), headerMatrix: s1Head, strMatrix: s1Str, numMatrix: s1Num },
          { name: sanitizeSheetName('电极目标矩阵(nM)', usedNames), headerMatrix: s2Head, strMatrix: s2Str, numMatrix: s2Num },
          { name: sanitizeSheetName('校准点原始明细', usedNames), headerMatrix: s3Head, strMatrix: s3Str, numMatrix: s3Num }
        ];
        const fname = `WK-DataProc_跨项目LOD对比库_${getTodayDateStr()}.xlsx`;
        triggerDownload(buildMultiSheetXlsxBlob(sheets), fname, `已导出跨项目 LOD 对比 Excel：${fname}（共 ${chosen.length} 条记录）。`);
      }

      function copyLodLibTable() {
        const allFiltered = getFilteredLodLibRecords();
        const chosen = LodLibUIState.selectedIds.size > 0
          ? allFiltered.filter(r => LodLibUIState.selectedIds.has(r.id))
          : allFiltered;
        if (chosen.length === 0) { alert('当前没有可复制的 LOD 记录。'); return; }
        let lines = [];
        if (LodLibUIState.view === 'matrix') {
          const analytes = [...new Set(chosen.map(r => r.analyteLabel))];
          const rowMap = new Map();
          for (const r of chosen) {
            const rk = `${r.electrodeKey || getElectrodeCanonicalKey(r.electrode)}@@${r.projectName}`;
            if (!rowMap.has(rk)) rowMap.set(rk, { electrode: r.electrode, projectName: r.projectName, cells: new Map() });
            rowMap.get(rk).cells.set(r.analyteLabel, r);
          }
          lines.push(['电极材料', '来源大项目', ...analytes.map(a => `${a} LOD (nM)`)].join('\t'));
          for (const row of rowMap.values()) {
            lines.push([row.electrode, row.projectName, ...analytes.map(a => {
              const c = row.cells.get(a);
              return (c && Number.isFinite(c.lodNm)) ? Number(c.lodNm.toPrecision(4)) : '--';
            })].join('\t'));
          }
        } else {
          lines.push(['来源大项目', '电极材料', '目标物', '线性范围', '斜率 S', 'R²', 'LOD (原单位)', 'LOD (nM)', 'LOQ'].join('\t'));
          for (const r of chosen) {
            lines.push([
              r.projectName, r.electrode, r.analyteLabel, r.linearRange,
              formatScientificNice(Math.abs(r.slope || 0)), Number(r.r2 || 0).toFixed(5),
              Number.isFinite(r.lodVal) ? `${formatScientificNice(r.lodVal)} ${r.concUnit}` : '--',
              Number.isFinite(r.lodNm) ? formatNmNice(r.lodNm) : '--',
              (r.loq !== null && Number.isFinite(Number(r.loq))) ? `${formatScientificNice(Number(r.loq))} ${r.concUnit}` : '--'
            ].join('\t'));
          }
        }
        copyToClipboard(lines.join('\r\n'), `已复制 ${chosen.length} 条 LOD 对比表（制表符分隔，可直接粘贴到 Excel / Word / Origin）。`);
      }

      // 绑定一键自动计算 LOD 与跨项目对比库弹窗事件
      if (dom.btnAutoCalcProjectLod) dom.btnAutoCalcProjectLod.addEventListener('click', openAutoLodModal);
      if (dom.btnTopLodLib) dom.btnTopLodLib.addEventListener('click', openLodLibModal);
      if (dom.btnOpenLodLibModal) dom.btnOpenLodLibModal.addEventListener('click', openLodLibModal);
      if (dom.btnAutoLodOpenLib) dom.btnAutoLodOpenLib.addEventListener('click', () => { if (dom.autoLodModal) dom.autoLodModal.classList.remove('open'); openLodLibModal(); });
      if (dom.btnCloseAutoLodModal) dom.btnCloseAutoLodModal.addEventListener('click', () => dom.autoLodModal.classList.remove('open'));
      if (dom.autoLodModal) dom.autoLodModal.addEventListener('click', e => { if (e.target === dom.autoLodModal) dom.autoLodModal.classList.remove('open'); });
      if (dom.btnCloseLodLibModal) dom.btnCloseLodLibModal.addEventListener('click', () => dom.lodLibModal.classList.remove('open'));
      if (dom.lodLibModal) dom.lodLibModal.addEventListener('click', e => { if (e.target === dom.lodLibModal) dom.lodLibModal.classList.remove('open'); });
      if (dom.chkAutoLodSelectAll) {
        dom.chkAutoLodSelectAll.addEventListener('change', () => {
          AutoLodState.items.forEach(it => { it.checked = dom.chkAutoLodSelectAll.checked; });
          renderAutoLodModal();
        });
      }
      if (dom.chkAutoLodIncludeRef) dom.chkAutoLodIncludeRef.addEventListener('change', () => { runAutoProjectLodScan(); renderAutoLodModal(); });
      if (dom.selAutoLodFactor) {
        dom.selAutoLodFactor.addEventListener('change', () => {
          AutoLodState.factor = Number(dom.selAutoLodFactor.value) || 3;
          AutoLodState.items.forEach(computeAutoLodItemMetrics);
          renderAutoLodModal();
        });
      }
      if (dom.btnRescanAutoLod) dom.btnRescanAutoLod.addEventListener('click', () => { runAutoProjectLodScan(); renderAutoLodModal(); setStatus('已重新扫描当前大项目全部子项目与 σ 库。'); });
      if (dom.btnAutoLodWriteBack) dom.btnAutoLodWriteBack.addEventListener('click', writeBackAutoLodToDatasets);
      if (dom.btnAutoLodExportXlsx) dom.btnAutoLodExportXlsx.addEventListener('click', exportAutoLodProcessXlsx);
      if (dom.btnAutoLodSaveToLib) dom.btnAutoLodSaveToLib.addEventListener('click', saveAutoLodToGlobalLibrary);

      if (dom.btnLodLibViewList) dom.btnLodLibViewList.addEventListener('click', () => { LodLibUIState.view = 'list'; renderLodLibModal(); });
      if (dom.btnLodLibViewMatrix) dom.btnLodLibViewMatrix.addEventListener('click', () => { LodLibUIState.view = 'matrix'; renderLodLibModal(); });
      if (dom.selLodLibAnalyte) dom.selLodLibAnalyte.addEventListener('change', renderLodLibModal);
      if (dom.selLodLibProject) dom.selLodLibProject.addEventListener('change', renderLodLibModal);
      if (dom.inpLodLibSearch) dom.inpLodLibSearch.addEventListener('input', renderLodLibModal);
      if (dom.btnLodLibResetFilter) {
        dom.btnLodLibResetFilter.addEventListener('click', () => {
          if (dom.selLodLibAnalyte) dom.selLodLibAnalyte.value = 'ALL';
          if (dom.selLodLibProject) dom.selLodLibProject.value = 'ALL';
          if (dom.inpLodLibSearch) dom.inpLodLibSearch.value = '';
          renderLodLibModal();
        });
      }
      if (dom.selLodLibSort) dom.selLodLibSort.addEventListener('change', renderLodLibModal);
      if (dom.selLodLibPreviewScope) {
        dom.selLodLibPreviewScope.addEventListener('change', () => {
          LodLibUIState.previewScope = dom.selLodLibPreviewScope.value || 'cell';
          renderLodLibModal();
        });
      }
      if (dom.rngLodLibPreviewMul) {
        dom.rngLodLibPreviewMul.addEventListener('input', () => applyLodLibPreviewMulInput(dom.rngLodLibPreviewMul.value));
      }
      if (dom.numLodLibPreviewMul) {
        dom.numLodLibPreviewMul.addEventListener('change', () => applyLodLibPreviewMulInput(dom.numLodLibPreviewMul.value));
        dom.numLodLibPreviewMul.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); applyLodLibPreviewMulInput(dom.numLodLibPreviewMul.value); }
        });
      }
      if (dom.btnLodLibResetMul) {
        dom.btnLodLibResetMul.addEventListener('click', () => {
          LodLibUIState.cellMuls = {};
          LodLibUIState.globalMul = 1.0;
          renderLodLibModal();
          showLodLibFeedback('已将全部预演倍率重置为 1.00×。');
        });
      }
      if (dom.selLodLibTargetGrade) {
        dom.selLodLibTargetGrade.addEventListener('change', () => {
          LodLibUIState.targetGrade = dom.selLodLibTargetGrade.value || 'WHO';
          renderLodLibModal();
        });
      }
      if (dom.btnLodLibAutoMul) dom.btnLodLibAutoMul.addEventListener('click', autoReverseLodLibPreviewMul);
      if (dom.btnLodLibApplyBlank) dom.btnLodLibApplyBlank.addEventListener('click', executeLodLibApplyBlank);
      if (dom.btnLodLibBlankRuns) {
        dom.btnLodLibBlankRuns.addEventListener('click', () => {
          LodLibUIState.showBlankDrawer = !LodLibUIState.showBlankDrawer;
          renderLodLibBlankRunsDrawer();
        });
      }
      if (dom.btnLodLibCopyTable) dom.btnLodLibCopyTable.addEventListener('click', copyLodLibTable);
      if (dom.btnLodLibExportXlsx) dom.btnLodLibExportXlsx.addEventListener('click', exportLodLibCompareXlsx);
      if (dom.btnLodLibDeleteSelected) {
        dom.btnLodLibDeleteSelected.addEventListener('click', () => {
          if (LodLibUIState.selectedIds.size === 0) { alert('请先勾选要删除的记录。'); return; }
          if (!confirm(`确定删除选中的 ${LodLibUIState.selectedIds.size} 条 LOD 记录并同步云端吗？`)) return;
          AppState.savedLods = AppState.savedLods.filter(r => !LodLibUIState.selectedIds.has(r.id));
          LodLibUIState.selectedIds.clear();
          persistSavedLods(true);
          renderSavedLodLibrary();
          renderLodLibModal();
          setStatus('已删除选中的 LOD 库记录并推送云端同步。');
        });
      }
      if (dom.btnLodLibExportJson) {
        dom.btnLodLibExportJson.addEventListener('click', () => {
          triggerDownload(new Blob([JSON.stringify(AppState.savedLods, null, 2)], { type: 'application/json' }), `WK-DataProc_LOD_library_${getTodayDateStr()}.json`, '已导出全局 LOD 库 JSON 备份。');
        });
      }
      if (dom.btnLodLibImportJson && dom.lodLibJsonInput) {
        dom.btnLodLibImportJson.addEventListener('click', () => dom.lodLibJsonInput.click());
        dom.lodLibJsonInput.addEventListener('change', e => {
          const f = e.target.files[0]; e.target.value = ''; if (!f) return;
          readFileSmartText(f, text => {
            try {
              const arr = JSON.parse(text);
              if (!Array.isArray(arr)) throw new Error('格式非数组');
              const exist = new Set(AppState.savedLods.map(x => x.id));
              let added = 0;
              for (const it of arr) {
                if (it && it.name && !exist.has(it.id)) {
                  if (!it.id) it.id = `lod_imp_${Date.now()}_${added}`;
                  AppState.savedLods.push(it);
                  exist.add(it.id);
                  added++;
                }
              }
              persistSavedLods(false);
              renderSavedLodLibrary();
              renderLodLibModal();
              setStatus(`已导入 ${added} 条 LOD 库记录（库内共 ${AppState.savedLods.length} 条）。`);
            } catch (err) { alert(`导入 LOD 库失败：${err.message}`); }
          });
        });
      }
    }
