    /* =========================================================================
       SECTION 5: MATH & ALGORITHMS (抹峰 / 2D平滑 / 单峰挪位 / σ / 线性拟合与LOD)
       ========================================================================= */
    function formatScientificNice(v) {
      if (Number.isNaN(v) || !Number.isFinite(v)) return '--';
      if (v === 0) return '0';
      if (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3) {
        const [m, e] = v.toExponential(4).split('e');
        const en = Number(e);
        return `${m}E${en < 0 ? '-' : '+'}${String(Math.abs(en)).padStart(2, '0')}`;
      }
      return Number(v.toPrecision(6)).toString();
    }

    /** 样本标准偏差 σ = sqrt(sum((y - mean)^2) / (N - 1)) */
    function computeSampleStats(values) {
      const valid = values.filter(v => !Number.isNaN(v) && Number.isFinite(v));
      const n = valid.length;
      if (n === 0) return null;
      const mean = valid.reduce((a, b) => a + b, 0) / n;
      if (n < 2) return { n, mean, sigma: 0, rsd: 0 };
      const ss = valid.reduce((acc, v) => acc + (v - mean) ** 2, 0);
      const sigma = Math.sqrt(ss / (n - 1));
      const rsd = Math.abs(mean) > 1e-18 ? (sigma / Math.abs(mean)) * 100 : 0;
      return { n, mean, sigma, rsd };
    }

    /** 普通最小二乘线性回归 Y = slope * C + intercept，返回 slope, intercept, r2 */
    function computeLinearRegression(points) {
      const valid = points.filter(p => !Number.isNaN(p.c) && !Number.isNaN(p.y) && Number.isFinite(p.c) && Number.isFinite(p.y));
      const n = valid.length;
      if (n < 2) return null;
      let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
      for (const p of valid) { sx += p.c; sy += p.y; sxx += p.c * p.c; sxy += p.c * p.y; syy += p.y * p.y; }
      const denom = n * sxx - sx * sx;
      if (Math.abs(denom) < 1e-24) return null;
      const slope = (n * sxy - sx * sy) / denom;
      const intercept = (sy - slope * sx) / n;
      const meanY = sy / n;
      let ssTot = 0, ssRes = 0;
      for (const p of valid) {
        const yHat = slope * p.c + intercept;
        ssTot += (p.y - meanY) ** 2;
        ssRes += (p.y - yHat) ** 2;
      }
      const r2 = ssTot > 1e-30 ? Math.max(0, 1 - ssRes / ssTot) : 1;
      return { n, slope, intercept, r2 };
    }

    function evalLodYHat(fit, conc) {
      if (!fit || !Number.isFinite(conc)) return NaN;
      if (fit.piecewise && fit.seg1 && fit.seg2) {
        const seg = conc <= fit.splitConc ? fit.seg1 : fit.seg2;
        return seg.slope * conc + seg.intercept;
      }
      return fit.slope * conc + fit.intercept;
    }

    function evaluateLodBenchmark(lodVal, concUnit, analyteKey) {
      const meta = ANALYTE_META[analyteKey] || ANALYTE_META['Pb2+'];
      const whoNm = getAnalyteWhoNm(analyteKey);
      const userNm = convertConcToNm(lodVal, concUnit, analyteKey);
      const litItems = AppState.lodBenchmarks
        .filter(b => b && b.analyte === analyteKey && Number.isFinite(b.lodVal))
        .map(b => ({ ...b, lodNm: convertConcToNm(Number(b.lodVal), b.unit, analyteKey) }))
        .filter(b => Number.isFinite(b.lodNm) && b.lodNm > 0)
        .sort((a, b) => a.lodNm - b.lodNm);
      const nLit = litItems.length;
      const medianNm = nLit > 0 ? litItems[Math.floor(nLit / 2)].lodNm : whoNm * 0.5;
      const sCutNm = nLit >= 3 ? litItems[Math.max(0, Math.floor(nLit * 0.15))].lodNm : whoNm * 0.1;
      const aCutNm = nLit >= 3 ? litItems[Math.max(0, Math.floor(nLit * 0.40))].lodNm : whoNm * 0.5;
      const bCutNm = nLit >= 3 ? litItems[Math.max(0, Math.floor(nLit * 0.70))].lodNm : whoNm;
      if (!Number.isFinite(userNm) || userNm <= 0) {
        return { valid: false, meta, whoNm, litItems, sCutNm, aCutNm, bCutNm, medianNm, grade: 'none', gradeLabel: '待算LOD' };
      }
      let rank = 1;
      for (const it of litItems) if (it.lodNm < userNm) rank++;
      const pct = nLit > 0 ? Math.round((rank / (nLit + 1)) * 100) : null;
      let grade = 'C';
      if (userNm <= sCutNm) grade = 'S';
      else if (userNm <= aCutNm) grade = 'A';
      else if (userNm <= bCutNm) grade = 'B';
      const whoRatio = whoNm / userNm;
      const gradeLabel = grade === 'S' ? 'S级(顶尖)' : (grade === 'A' ? 'A级(优秀)' : (grade === 'B' ? 'B级(良好)' : 'C级(偏弱)'));
      return { valid: true, meta, whoNm, userNm, litItems, nLit, rank, pct, sCutNm, aCutNm, bCutNm, medianNm, grade, gradeLabel, whoRatio };
    }

    function renderLodBenchmarkUI() {
      const fit = AppState.lodFitResult;
      const effLod = (fit && Number.isFinite(fit.lod)) ? fit.lod : NaN;
      const ev = evaluateLodBenchmark(effLod, AppState.lodConcUnit, AppState.lodAnalyte);

      // 1) 更新左侧分级徽章与卡片
      if (dom.lodBenchGradeBadge) {
        dom.lodBenchGradeBadge.className = `lod-grade-badge grade-${ev.grade}`;
        dom.lodBenchGradeBadge.textContent = ev.valid ? `${ev.grade}级${ev.pct !== null ? ` Top${ev.pct}%` : ''}` : '待算LOD';
      }
      if (dom.lodBenchCard) {
        if (!ev.valid) {
          dom.lodBenchCard.innerHTML = `
            <div><strong>${ev.meta.label}</strong> 权威限值: <code>${ev.meta.whoLabel}</code> (≈ ${formatNmNice(ev.whoNm)})</div>
            <div>已录入同类文献: <strong>${ev.litItems.length}</strong> 条 · 填好或绑定 σ 后即实时分级</div>
          `;
        } else {
          const whoCmp = ev.whoRatio >= 1
            ? `<span style="color:#15803d;font-weight:700;">优于 WHO 限值 ${ev.whoRatio.toFixed(1)}×</span>`
            : `<span style="color:#dc2626;font-weight:700;">高于 WHO 限值 ${(1 / ev.whoRatio).toFixed(1)}×</span>`;
          const rankTxt = ev.nLit > 0
            ? `文献库排名: <strong>#${ev.rank} / ${ev.nLit + 1}</strong> (Top ${ev.pct}%)`
            : `文献库暂空（当前按 WHO 限值倍比自动分级，可点下方「管理对标库」导入文献）`;
          const preTag = Math.abs((AppState.sigmaPreviewMul || 1) - 1) > 1e-3 ? ` <span style="color:#d97706;">[σ预演 ${AppState.sigmaPreviewMul.toFixed(2)}×]</span>` : '';
          dom.lodBenchCard.innerHTML = `
            <div>换算 LOD: <strong>${formatNmNice(ev.userNm)}</strong>${preTag} · ${whoCmp}</div>
            <div>${rankTxt}</div>
            <div>评级: <strong>${ev.gradeLabel}</strong> (S≤${formatNmNice(ev.sCutNm)} | A≤${formatNmNice(ev.aCutNm)})</div>
          `;
        }
      }

      // 2) 更新达标反推卡片
      if (dom.lodWhatIfBox) {
        const tgt = AppState.lodTargetGrade || 'WHO';
        const targetNm = tgt === 'S' ? ev.sCutNm : (tgt === 'A' ? ev.aCutNm : ev.whoNm);
        const tgtName = tgt === 'S' ? 'S 级' : (tgt === 'A' ? 'A 级' : 'WHO 限值');
        if (!fit || !Number.isFinite(fit.slope) || Math.abs(fit.slope) <= 1e-24) {
          dom.lodWhatIfBox.textContent = '需先有有效线性拟合曲线才可反推达标缺口。';
        } else if (!ev.valid) {
          const S = Math.abs(fit.slope);
          const targetInConcUnit = targetNm / convertConcToNm(1, AppState.lodConcUnit, AppState.lodAnalyte);
          const reqSigma = (targetInConcUnit * S) / (AppState.lodFactor || 3);
          dom.lodWhatIfBox.innerHTML = `尚未输入 σ：按当前斜率 S，若想达到 <strong>${tgtName}</strong> (≤${formatNmNice(targetNm)})，空白 σ 需 ≤ <strong>${formatScientificNice(reqSigma)}</strong>。`;
        } else if (ev.userNm <= targetNm) {
          dom.lodWhatIfBox.innerHTML = `<span style="color:#15803d;font-weight:600;">已达到 ${tgtName} 目标（优于阈值 ${(targetNm / ev.userNm).toFixed(2)}×）。</span>`;
        } else {
          const needFactor = ev.userNm / targetNm;
          const curSig = fit.sigmaUsed;
          const reqSig = curSig / needFactor;
          const reqSlope = Math.abs(fit.slope) * needFactor;
          dom.lodWhatIfBox.innerHTML = `距 <strong>${tgtName}</strong> 还需降低 <strong>${((1 - 1 / needFactor) * 100).toFixed(1)}%</strong>：<br>• 降空白 σ 至 ≤ <strong>${formatScientificNice(reqSig)}</strong>，或<br>• 切「保R²调斜率」将 S 提至 ≥ <strong>${formatScientificNice(reqSlope)}</strong> (${needFactor.toFixed(2)}×)`;
        }
      }

      // 3) 更新分屏右侧 LOD 徽章 + 底部实时排名尺
      if (dom.splitLodBadge) {
        dom.splitLodBadge.className = `lod-grade-badge grade-${ev.grade}`;
        dom.splitLodBadge.textContent = ev.valid ? `LOD ${formatNmNice(ev.userNm)} · ${ev.grade}级` : 'LOD 待选σ';
      }
      if (dom.splitRankSummary && dom.splitRankTrack) {
        if (!ev.valid) {
          dom.splitRankSummary.textContent = `${ev.meta.label} 对标尺：请绑定空白 σ 或输入 σ`;
          if (dom.splitRankGap) dom.splitRankGap.textContent = `WHO=${formatNmNice(ev.whoNm)}`;
          dom.splitRankTrack.innerHTML = '';
        } else {
          const hiNm = Math.max(ev.whoNm * 2.5, ev.bCutNm * 1.8, ev.userNm * 1.15);
          const loNm = Math.max(1e-4, Math.min(ev.sCutNm * 0.25, ev.userNm * 0.5));
          const toPct = (v) => {
            const lv = Math.log10(Math.max(loNm, Math.min(hiNm, v)));
            const l0 = Math.log10(loNm), l1 = Math.log10(hiNm);
            return Math.max(2, Math.min(98, ((lv - l0) / ((l1 - l0) || 1)) * 100));
          };
          const pS = toPct(ev.sCutNm), pWho = toPct(ev.whoNm), pCur = toPct(ev.userNm);
          dom.splitRankSummary.textContent = `${ev.meta.label} · ${ev.gradeLabel} (${formatNmNice(ev.userNm)})${ev.nLit > 0 ? ` · #${ev.rank}/${ev.nLit + 1}` : ''}`;
          if (dom.splitRankGap) {
            const nextCut = ev.grade === 'C' ? ev.bCutNm : (ev.grade === 'B' ? ev.aCutNm : (ev.grade === 'A' ? ev.sCutNm : null));
            const nextName = ev.grade === 'C' ? 'B级' : (ev.grade === 'B' ? 'A级' : (ev.grade === 'A' ? 'S级' : ''));
            dom.splitRankGap.textContent = nextCut ? `距${nextName}还需降 ${((1 - nextCut / ev.userNm) * 100).toFixed(0)}%` : '已达 S 级顶尖';
          }
          dom.splitRankTrack.innerHTML = `
            <div class="rank-marker" style="left:${pS}%;"><span class="rank-marker-lbl">S线</span></div>
            <div class="rank-marker" style="left:${pWho}%;background:#dc2626;"><span class="rank-marker-lbl" style="color:#dc2626;">WHO</span></div>
            <div class="rank-cursor" style="left:${pCur}%;" title="This work: ${formatNmNice(ev.userNm)}"></div>
          `;
        }
      }
    }

    function syncLiveSigmaFromBoundDataset() {
      if (!AppState.liveSigmaDatasetId) return;
      let pts = null;
      if (AppState.liveSigmaDatasetId === AppState.activeDatasetId) {
        pts = AppState.sigmaPoints;
      } else {
        const ds = AppState.datasets.find(d => d.id === AppState.liveSigmaDatasetId);
        if (ds && ds.state && Array.isArray(ds.state.sigmaPoints)) pts = ds.state.sigmaPoints;
      }
      if (!pts || pts.length < 2) return;
      const st = computeSampleStats(pts.map(p => p.yVal));
      if (st && Number.isFinite(st.sigma) && st.sigma > 0) {
        AppState.lodManualSigma = st.sigma;
        if (dom.numLodManualSigma) dom.numLodManualSigma.value = Number(st.sigma.toPrecision(6));
      }
    }

    function updateSplitR2Badge() {
      if (!dom.splitR2Badge) return;
      const fit = AppState.lodFitResult;
      if (!fit) {
        dom.splitR2Badge.className = 'r2-badge r2-none';
        dom.splitR2Badge.textContent = 'R² = --';
      } else if (fit.piecewise && fit.seg1 && fit.seg2) {
        const minR2 = Math.min(fit.seg1.r2, fit.seg2.r2);
        const cls = minR2 >= 0.995 ? 'r2-good' : (minR2 >= 0.99 ? 'r2-mid' : 'r2-low');
        dom.splitR2Badge.className = `r2-badge ${cls}`;
        dom.splitR2Badge.textContent = `R₁²=${fit.seg1.r2.toFixed(4)} · R₂²=${fit.seg2.r2.toFixed(4)}`;
      } else {
        const cls = fit.r2 >= 0.995 ? 'r2-good' : (fit.r2 >= 0.99 ? 'r2-mid' : 'r2-low');
        dom.splitR2Badge.className = `r2-badge ${cls}`;
        dom.splitR2Badge.textContent = `R² = ${fit.r2.toFixed(5)}`;
      }
      if (dom.btnSplitTogglePiecewise) {
        dom.btnSplitTogglePiecewise.textContent = AppState.lodPiecewise ? '双段' : '单段';
        dom.btnSplitTogglePiecewise.classList.toggle('btn-calc', AppState.lodPiecewise);
      }
      renderLodBenchmarkUI();
    }

    function refreshLodSplitConcOptions(uniqueCs) {
      if (!dom.selLodSplitConc) return;
      const curVal = Number.isFinite(AppState.lodSplitConc) ? String(AppState.lodSplitConc) : 'auto';
      const opts = ['<option value="auto">自动最优分界</option>'];
      if (uniqueCs.length >= 3) {
        for (let i = 1; i < uniqueCs.length - 1; i++) {
          const c = uniqueCs[i];
          opts.push(`<option value="${c}">C = ${c} ${AppState.lodConcUnit}</option>`);
        }
      }
      dom.selLodSplitConc.innerHTML = opts.join('');
      if ([...dom.selLodSplitConc.options].some(o => o.value === curVal)) dom.selLodSplitConc.value = curVal;
      else dom.selLodSplitConc.value = 'auto';
    }

    function computePiecewiseLinearFit(enabledPts, forcedSplitConc) {
      const valid = enabledPts.filter(p => Number.isFinite(p.c) && Number.isFinite(p.y)).sort((a, b) => a.c - b.c);
      const uniqueCs = [...new Set(valid.map(p => p.c))];
      if (uniqueCs.length < 3 || valid.length < 4) return null;
      const candidates = uniqueCs.slice(1, uniqueCs.length - 1);
      const evalSplit = (splitC) => {
        const p1 = valid.filter(p => p.c <= splitC);
        const p2 = valid.filter(p => p.c >= splitC);
        if (p1.length < 2 || p2.length < 2) return null;
        const r1 = computeLinearRegression(p1), r2 = computeLinearRegression(p2);
        if (!r1 || !r2) return null;
        let ssRes = 0;
        for (const p of p1) ssRes += (p.y - (r1.slope * p.c + r1.intercept)) ** 2;
        for (const p of p2) ssRes += (p.y - (r2.slope * p.c + r2.intercept)) ** 2;
        return {
          splitConc: splitC, ssRes,
          seg1: { ...r1, cMin: p1[0].c, cMax: p1[p1.length - 1].c },
          seg2: { ...r2, cMin: p2[0].c, cMax: p2[p2.length - 1].c }
        };
      };
      if (Number.isFinite(forcedSplitConc) && candidates.includes(forcedSplitConc)) {
        const res = evalSplit(forcedSplitConc);
        if (res) return { ...res, uniqueCs };
      }
      let best = null;
      for (const sc of candidates) {
        const res = evalSplit(sc);
        if (res && (!best || res.ssRes < best.ssRes)) best = res;
      }
      return best ? { ...best, uniqueCs } : null;
    }

    const MULTI_TARGET_PALETTE = ['#e11d48', '#0284c7', '#7c3aed', '#d97706', '#059669', '#0891b2', '#db2777', '#4f46e5'];

    function parseConcNumber(text) {
      const m = String(text || '').match(/([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
      return m ? Number(m[1]) : NaN;
    }

    function inferGroupAndCondFromRow(row) {
      if (!row) return { group: '', cond: '', concNum: NaN };
      let group = String(row.group || '').trim();
      let cond = String(row.condLabel || row.label || '').trim();
      if (!group) {
        const mLabel = String(row.label || '').match(/^(.*?)\s*[\(（]([^()（）]+)[\)）]\s*$/);
        if (mLabel) {
          cond = mLabel[1].trim() || cond;
          group = mLabel[2].trim();
        } else if (row.source) {
          const mSrc = String(row.source).match(/^误差棒-.*[\(（]([^()（）]+)[\)）]\(n=\d+\)$/);
          if (mSrc) group = mSrc[1].trim();
        }
      }
      const concNum = Number.isFinite(Number(row.concNum)) ? Number(row.concNum)
        : (Number.isFinite(Number(row.conc)) ? Number(row.conc) : parseConcNumber(cond));
      return { group, cond: cond || String(row.label || ''), concNum };
    }

    function getDistinctCalcGroups(source = 'auto') {
      const useLod = source === 'lod' || (source === 'auto' && (AppState.plotView === 'lod' || AppState.plotView === 'split' || AppState.rightTab === 'lod'));
      const list = useLod ? (AppState.lodRows || []) : (AppState.errBarRows || []);
      const seen = [], set = new Set();
      for (const r of list) {
        const { group } = inferGroupAndCondFromRow(r);
        if (group && !set.has(group)) { set.add(group); seen.push(group); }
      }
      return seen;
    }

    /** 电极材料 × 目标物双键归一化与智能匹配引擎 (v6.14.0) */
    function normalizeUnicodeSci(str) {
      const subMap = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-','：':':','—':'-','–':'-','－':'-','（':'(','）':')','【':'[','】':']','　':' ' };
      return String(str || '').replace(/[₀-₉₊₋：—–－（）【】　]/g, ch => subMap[ch] || ch);
    }

    function normalizeAnalyteCanonical(raw) {
      const s = normalizeUnicodeSci(raw).trim();
      const clean = s.replace(/[²³⁴⁵⁶⁺⁻+\-\s()（）]/g, '').toLowerCase();
      const table = [
        { re: /^(cd|cd2|镉|镉离子)$/, key: 'Cd2+', label: 'Cd²⁺', clean: 'cd' },
        { re: /^(pb|pb2|铅|铅离子)$/, key: 'Pb2+', label: 'Pb²⁺', clean: 'pb' },
        { re: /^(cu|cu2|铜|铜离子)$/, key: 'Cu2+', label: 'Cu²⁺', clean: 'cu' },
        { re: /^(hg|hg2|汞|汞离子)$/, key: 'Hg2+', label: 'Hg²⁺', clean: 'hg' },
        { re: /^(as|as3|砷|砷离子)$/, key: 'As3+', label: 'As³⁺', clean: 'as' },
        { re: /^(cr|cr6|铬|铬离子)$/, key: 'Cr6+', label: 'Cr⁶⁺', clean: 'cr' },
        { re: /^(zn|zn2|锌|锌离子)$/, key: 'Zn2+', label: 'Zn²⁺', clean: 'zn' },
        { re: /^(rhb|罗丹明b|罗丹明)$/, key: 'RhB', label: 'RhB', clean: 'rhb' },
        { re: /^(4np|对硝基酚)$/, key: '4-NP', label: '4-NP', clean: '4np' },
        { re: /^(bpa|双酚a)$/, key: 'BPA', label: 'BPA', clean: 'bpa' }
      ];
      for (const item of table) {
        if (item.re.test(clean)) return { key: item.key, label: item.label, clean: item.clean, known: true };
      }
      return { key: s || '默认', label: s || '默认', clean, known: false };
    }

    function inferAnalyteFromText(text) {
      const s = normalizeUnicodeSci(text);
      const patterns = [
        { re: /(?:^|[^a-z])cd(?:2\+|²⁺)?(?:[^a-z]|$)/i, key: 'Cd2+', label: 'Cd²⁺', clean: 'cd' },
        { re: /(?:^|[^a-z])pb(?:2\+|²⁺)?(?:[^a-z]|$)/i, key: 'Pb2+', label: 'Pb²⁺', clean: 'pb' },
        { re: /(?:^|[^a-z])cu(?:2\+|²⁺)?(?:[^a-z]|$)/i, key: 'Cu2+', label: 'Cu²⁺', clean: 'cu' },
        { re: /(?:^|[^a-z])hg(?:2\+|²⁺)?(?:[^a-z]|$)/i, key: 'Hg2+', label: 'Hg²⁺', clean: 'hg' },
        { re: /(?:^|[^a-z])rhb(?:[^a-z]|$)/i, key: 'RhB', label: 'RhB', clean: 'rhb' },
        { re: /(?:^|[^a-z])as(?:3\+|³⁺)?(?:[^a-z]|$)/i, key: 'As3+', label: 'As³⁺', clean: 'as' },
        { re: /(?:^|[^a-z])cr(?:6\+|⁶⁺)?(?:[^a-z]|$)/i, key: 'Cr6+', label: 'Cr⁶⁺', clean: 'cr' },
        { re: /(?:^|[^a-z])zn(?:2\+|²⁺)?(?:[^a-z]|$)/i, key: 'Zn2+', label: 'Zn²⁺', clean: 'zn' },
        { re: /4-?np/i, key: '4-NP', label: '4-NP', clean: '4np' },
        { re: /(?:^|[^a-z])bpa(?:[^a-z]|$)/i, key: 'BPA', label: 'BPA', clean: 'bpa' }
      ];
      for (const p of patterns) {
        if (p.re.test(s)) return { key: p.key, label: p.label, clean: p.clean, known: true };
      }
      return null;
    }

    /** 电极名称标准化与指纹归一 (v6.14.4 + v6.15.0 剥离空白实验批次尾缀 _第N次) */
    function stripBlankRunSuffix(raw) {
      return String(raw || '').replace(/(?:[_\-\s]*[（(]?第\s*\d+\s*次(?:空白(?:实验)?)?[）)]?)+$/i, '').trim();
    }

    function canonicalizeElectrodeDisplay(raw) {
      let s = stripBlankRunSuffix(normalizeUnicodeSci(raw).trim());
      if (!s) return '未命名电极';
      // 纯 S 配比写法统一标准化为 S-1:<num>（如 S2.17 / S-2.17 / S1:2.17 / S_1:2.17 → S-1:2.17）
      const pureSRatio = s.match(/^s[-_: ]?(?:1[-_: ])?(\d+(?:\.\d+)?)$/i);
      if (pureSRatio) return `S-1:${pureSRatio[1]}`;
      // 含废料前缀的同配比写法保留统一格式
      const wasteSRatio = s.match(/^(废料[-_ ]?)s[-_: ]?(?:1[-_: ])?(\d+(?:\.\d+)?)$/i);
      if (wasteSRatio) return `S-1:${wasteSRatio[2]}`;
      return s;
    }

    function getElectrodeCanonicalKey(raw) {
      const disp = canonicalizeElectrodeDisplay(raw);
      const lower = disp.toLowerCase();
      const sRatioM = lower.match(/^s[-_: ]?(?:1[-_: ])?(\d+(?:\.\d+)?)$/i);
      if (sRatioM) return `s1:${sRatioM[1]}`;
      return lower.replace(/[\s_\-:\/\\()[\]{}]+/g, '');
    }

    function extractElectrodeInfo(rawName) {
      let s = stripBlankRunSuffix(normalizeUnicodeSci(rawName).trim());
      if (!s) return { display: '未命名电极', exactKey: '', aliasKeys: new Set() };
      // 剥离尾部电位标注 (@-0.55V) 及常见标签前缀
      s = s.replace(/\(@[^)]*\)/g, ' ');
      s = s.replace(/@[+-]?\d+(?:\.\d+)?\s*v?/gi, ' ');
      s = s.replace(/\[(参考|参照|复制|平行[^\]]*|模拟[^\]]*)\]/gi, ' ');
      s = s.replace(/^REF[_\-\s]+/i, ' ');
      s = stripBlankRunSuffix(s);
      // 去掉常见业务词与目标物独立词
      const rawTokens = s.split(/__+|[_\s,;|]+/).map(t => t.trim()).filter(Boolean);
      const noiseRe = /^(混合|混测|同时检测|多离子|单离子|空白|blank|sigma|σ|检测|标曲|校准|线性|曲线|副本|复制|参考|参照|第\d+次|swv|swasv|dpv|cv|eis|lod|cd|cd2\+|cd²⁺|pb|pb2\+|pb²⁺|cu|cu2\+|cu²⁺|hg|hg2\+|hg²⁺|as|as3\+|cr|cr6\+|zn|zn2\+|rhb|4-?np|bpa|峰\d+)$/i;
      const kept = [];
      for (let tok of rawTokens) {
        // 去掉词尾黏连的「_副本」「副本2」等
        tok = tok.replace(/(?:副本|复制)\d*$/i, '').trim();
        if (!tok || noiseRe.test(tok)) continue;
        kept.push(tok);
      }
      const rawDisplay = (kept.length > 0 ? kept.join('_') : s.replace(/^[\s_\-]+|[\s_\-]+$/g, '')) || '未命名电极';
      const display = canonicalizeElectrodeDisplay(rawDisplay);
      const lower = display.toLowerCase();
      const exactKey = lower.replace(/[\s_\-:\/\\()[\]{}]+/g, '');
      const aliasKeys = new Set();
      if (exactKey) aliasKeys.add(exactKey);
      // 适配课题常见 S-1:2.17 / S2.17 / S-2.17 / 废料-S-1:2.17 互认指纹，严格保留数字防串号
      const sRatioM = lower.match(/(?:^|[^a-z])s[-_: ]?(?:1[-_: ])?(\d+(?:\.\d+)?)(?:$|[^0-9.])/i);
      if (sRatioM) {
        const numStr = sRatioM[1];
        aliasKeys.add(`s${numStr}`);
        aliasKeys.add(`s1:${numStr}`);
        aliasKeys.add(`s1${numStr}`);
      }
      // 提取化学式指纹（如 bi2w0.32mo0.68o6 / bi2wo6 / bi2moo6 / ag2w0.5mo0.5o4）
      const chemM = lower.match(/[a-z]{1,2}\d*(?:\.\d+)?(?:[a-z]{1,2}\d*(?:\.\d+)?){2,}/g);
      if (chemM) {
        chemM.forEach(c => { if (c.length >= 4) aliasKeys.add(c); });
      }
      return { display, exactKey, aliasKeys };
    }

    /* =========================================================================
       非破坏性空白实验版本化调优与跨项目 LOD 联动引擎 (v6.15.0)
       规则：保留原始空白曲线不变；关闭当前 .wkdp 前的所有同步调优合并为同一次空白实验
       （与原空白同级并列，如 空白__S-1:2.17_第2次）；支持按次切换/删除与跨项目同步刷新
       ========================================================================= */
    function isBlankDataset(ds) {
      if (!ds) return false;
      if (ds.meta && ds.meta.isBlankRun) return true;
      return /空白|blank|sigma|σ/i.test(ds.name || '');
    }

    function getBlankRunMeta(ds) {
      const meta = (ds && ds.meta) ? ds.meta : {};
      const name = String((ds && ds.name) || '');
      const baseName = meta.blankBaseName || stripBlankRunSuffix(name) || name;
      const elecInfo = extractElectrodeInfo(meta.boundElectrode || baseName);
      const elecDisp = canonicalizeElectrodeDisplay(elecInfo.display);
      const elecKey = meta.blankElectrodeKey || getElectrodeCanonicalKey(elecDisp);
      const mRun = name.match(/第\s*(\d+)\s*次/);
      const runNo = Number(meta.blankRunNo) || (mRun ? Number(mRun[1]) : 1);
      const isOriginal = !meta.isBlankRun && runNo <= 1;
      return {
        ds,
        id: ds ? ds.id : '',
        name,
        baseName,
        electrodeDisplay: elecDisp,
        electrodeKey: elecKey,
        runNo,
        isOriginal,
        sessionId: meta.blankSessionId || '',
        createdAt: meta.createdAt || '',
        isExplicitActive: meta.isActiveBlank === true
      };
    }

    function listBlankRunsByElectrode() {
      const groups = new Map(); // elecKey -> { electrodeDisplay, electrodeKey, runs: [] }
      for (const ds of (AppState.datasets || [])) {
        if (!isBlankDataset(ds)) continue;
        const info = getBlankRunMeta(ds);
        if (!info.electrodeKey) continue;
        if (!groups.has(info.electrodeKey)) {
          groups.set(info.electrodeKey, { electrodeDisplay: info.electrodeDisplay, electrodeKey: info.electrodeKey, runs: [] });
        }
        groups.get(info.electrodeKey).runs.push(info);
      }
      for (const g of groups.values()) {
        g.runs.sort((a, b) => a.runNo - b.runNo);
        // 确定该电极当前生效空白：优先显式 isActiveBlank，否则取 runNo 最大者
        let activeInfo = g.runs.find(r => r.isExplicitActive);
        if (!activeInfo && g.runs.length > 0) activeInfo = g.runs[g.runs.length - 1];
        for (const r of g.runs) r.isActive = Boolean(activeInfo && r.id === activeInfo.id);
        g.activeRun = activeInfo || null;
        g.origRun = g.runs.find(r => r.isOriginal) || g.runs[0] || null;
      }
      return groups;
    }

    function findSourceBlankDatasetForElectrode(elecRaw) {
      const elecKey = getElectrodeCanonicalKey(elecRaw);
      if (!elecKey) return { origDs: null, activeDs: null, sessionDs: null, runs: [] };
      const groups = listBlankRunsByElectrode();
      let g = groups.get(elecKey);
      if (!g) {
        const qInfo = extractElectrodeInfo(elecRaw);
        for (const cand of groups.values()) {
          const cInfo = extractElectrodeInfo(cand.electrodeDisplay);
          if (cInfo.exactKey && qInfo.exactKey && cInfo.exactKey === qInfo.exactKey) { g = cand; break; }
          let aliasHit = false;
          for (const k of qInfo.aliasKeys) { if (cInfo.aliasKeys.has(k)) { aliasHit = true; break; } }
          if (aliasHit) { g = cand; break; }
        }
      }
      if (!g) return { origDs: null, activeDs: null, sessionDs: null, runs: [] };
      const sessionInfo = g.runs.find(r => !r.isOriginal && r.sessionId && r.sessionId === AppState.projectSessionId) || null;
      return {
        origDs: g.origRun ? g.origRun.ds : null,
        activeDs: g.activeRun ? g.activeRun.ds : null,
        sessionDs: sessionInfo ? sessionInfo.ds : null,
        runs: g.runs
      };
    }

    function getDefaultEpForAnalyte(anKey) {
      const canon = normalizeAnalyteCanonical(anKey);
      const hit = (AppState.sigmaTargetEps || []).find(t => {
        const tc = normalizeAnalyteCanonical(t.analyte || t.label || '');
        return (tc.clean && canon.clean && tc.clean === canon.clean) || t.analyte === anKey;
      });
      if (hit && Number.isFinite(Number(hit.ep))) return Number(hit.ep);
      const fallbackMap = { 'Cd2+': -0.80, 'Pb2+': -0.55, 'Cu2+': 0.05, 'Hg2+': 0.30, 'RhB': 0.95 };
      return fallbackMap[canon.key] !== undefined ? fallbackMap[canon.key] : NaN;
    }

    function loadPendingBlankPlan() {
      try {
        const raw = localStorage.getItem(PENDING_BLANK_PLAN_KEY);
        const obj = raw ? JSON.parse(raw) : null;
        return (obj && Array.isArray(obj.items)) ? obj : null;
      } catch { return null; }
    }

    function savePendingBlankPlan(plan) {
      try {
        if (!plan || !Array.isArray(plan.items) || plan.items.length === 0) localStorage.removeItem(PENDING_BLANK_PLAN_KEY);
        else localStorage.setItem(PENDING_BLANK_PLAN_KEY, JSON.stringify(plan));
      } catch {}
    }

    function recomputeBlankDatasetSigmasAndSyncAll(blankDs, targetAnKeysOrAll = 'ALL') {
      if (!blankDs) return { updatedSigmas: 0, updatedLods: 0, updatedDatasets: 0, computedMap: new Map() };
      const isAct = blankDs.id === AppState.activeDatasetId;
      const st = isAct ? AppState : blankDs.state;
      if (!st || !Array.isArray(st.series)) return { updatedSigmas: 0, updatedLods: 0, updatedDatasets: 0, computedMap: new Map() };
      const vis = st.series.filter(s => s && s.visible && s.curX && s.curY && s.curX.length >= 2);
      if (vis.length < 2) return { updatedSigmas: 0, updatedLods: 0, updatedDatasets: 0, computedMap: new Map() };

      const runMeta = getBlankRunMeta(blankDs);
      const elecDisp = runMeta.electrodeDisplay;
      const elecKey = runMeta.electrodeKey;
      const runTag = runMeta.isOriginal ? '原始空白(第1次)' : `第${runMeta.runNo}次空白`;
      const nowStr = new Date().toLocaleString();
      const targetFilter = Array.isArray(targetAnKeysOrAll)
        ? new Set(targetAnKeysOrAll.map(k => normalizeAnalyteCanonical(k).key || String(k)))
        : null;

      // 1) 同步空白数据集自身的 sigmaPoints
      if (Array.isArray(st.sigmaPoints)) {
        for (const p of st.sigmaPoints) {
          const ser = st.series[p.seriesIdx];
          if (ser && p.rowIdx >= 0 && p.rowIdx < ser.curY.length) {
            p.yVal = ser.curY[p.rowIdx];
            p.yStr = formatScientificNice(p.yVal);
          }
        }
      }

      // 2) 按目标电位表重算该空白数据集的各目标物 σ，并更新 sigmaMultiResults
      const epsList = (AppState.sigmaTargetEps || []).filter(t => t && Number.isFinite(Number(t.ep)));
      const computedMap = new Map(); // anKey -> { anKey, anLabel, ep, sigma, mean, n, rsdPct, sigmaId, sigmaName }
      const newMulti = [];
      for (const t of epsList) {
        const anCanon = normalizeAnalyteCanonical(t.analyte || t.label || '');
        const anKey = anCanon.known ? anCanon.key : (t.analyte || t.label);
        const epVal = Number(t.ep);
        const vals = vis.map(s => interpolateYAtX(s.curX, s.curY, epVal)).filter(Number.isFinite);
        const stat = computeSampleStats(vals);
        if (!stat || stat.n < 2 || !Number.isFinite(stat.sigma) || stat.sigma <= 0) continue;
        const rsdPct = (Math.abs(stat.mean) > 1e-18) ? (stat.sigma / Math.abs(stat.mean)) * 100 : 0;
        newMulti.push({ label: t.label || anCanon.label, analyte: anKey, ep: epVal, n: stat.n, mean: stat.mean, sigma: stat.sigma, rsdPct, values: vals });
        if (!targetFilter || targetFilter.has(anKey)) {
          computedMap.set(anKey, {
            anKey,
            anLabel: anCanon.label,
            ep: epVal,
            sigma: stat.sigma,
            mean: stat.mean,
            n: stat.n,
            rsdPct,
            sigmaId: '',
            sigmaName: `${blankDs.name}_${anCanon.label}(@${epVal >= 0 ? '+' : ''}${epVal.toFixed(2)}V)`
          });
        }
      }
      if (newMulti.length > 0) st.sigmaMultiResults = newMulti;

      // 3) 回写全局 savedSigmas（按 电极指纹 × 目标物 原地更新或新增）
      let updatedSigmas = 0;
      for (const info of computedMap.values()) {
        let hit = (AppState.savedSigmas || []).find(sv => {
          if (!sv) return false;
          const svElecKey = getElectrodeCanonicalKey(extractElectrodeInfo(sv.name || '').display);
          const svAn = sv.analyte ? normalizeAnalyteCanonical(sv.analyte) : (inferAnalyteFromText(sv.name || '') || { key: '' });
          return svElecKey === elecKey && svAn.key === info.anKey;
        });
        if (hit) {
          hit.name = info.sigmaName;
          hit.sigma = info.sigma;
          hit.mean = info.mean;
          hit.n = info.n;
          hit.targetX = info.ep;
          hit.datasetId = blankDs.id;
          hit.blankRunNo = runMeta.runNo;
          hit.updatedAt = nowStr;
          info.sigmaId = hit.id;
        } else {
          const newId = `sig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          AppState.savedSigmas.push({
            id: newId,
            name: info.sigmaName,
            sigma: info.sigma,
            mean: info.mean,
            n: info.n,
            unit: st.sigmaUnit || AppState.sigmaUnit || 'A',
            analyte: info.anKey,
            targetX: info.ep,
            datasetId: blankDs.id,
            blankRunNo: runMeta.runNo,
            createdAt: nowStr
          });
          info.sigmaId = newId;
        }
        updatedSigmas++;
      }
      if (updatedSigmas > 0) persistSavedSigmas(true);

      // 4) 同步当前工程所有同电极非空白子项目
      let updatedDatasets = 0;
      for (const ds of (AppState.datasets || [])) {
        if (!ds || isBlankDataset(ds)) continue;
        const dsElecRaw = (ds.meta && ds.meta.boundElectrode) ? ds.meta.boundElectrode : extractElectrodeInfo(ds.name || '').display;
        if (getElectrodeCanonicalKey(dsElecRaw) !== elecKey) continue;
        const dSt = ds.id === AppState.activeDatasetId ? AppState : ds.state;
        if (!dSt) continue;
        if (!ds.meta) ds.meta = {};
        if (!ds.meta.boundSigmaMap) ds.meta.boundSigmaMap = {};
        for (const info of computedMap.values()) {
          if (info.sigmaId) ds.meta.boundSigmaMap[info.anKey] = `saved:${info.sigmaId}`;
        }
        // 若当前子项目已有单目标/选中目标匹配，同步其 lodManualSigma 与 lodSelectedSigmaId
        const curSelAn = ds.id === AppState.activeDatasetId
          ? (normalizeAnalyteCanonical(AppState.lodAnalyte || '').key)
          : ((inferAnalyteFromText(ds.name || '') || {}).key || '');
        const hitInfo = curSelAn ? computedMap.get(curSelAn) : null;
        if (hitInfo) {
          dSt.lodManualSigma = hitInfo.sigma;
          if (hitInfo.sigmaId) dSt.lodSelectedSigmaId = hitInfo.sigmaId;
          if (ds.id === AppState.activeDatasetId) {
            if (dom.numLodManualSigma) dom.numLodManualSigma.value = Number(hitInfo.sigma.toPrecision(6));
            if (dom.selLodSigma && hitInfo.sigmaId) dom.selLodSigma.value = hitInfo.sigmaId;
          }
          updatedDatasets++;
        }
      }

      // 5) 跨所有大项目一起刷新全局 LOD 对比库（凡同电极 × 同目标物全部按新 σ 原地重算）
      let updatedLods = 0;
      for (const rec of (AppState.savedLods || [])) {
        if (!rec) continue;
        const rElecKey = getElectrodeCanonicalKey(rec.electrode || extractElectrodeInfo(rec.datasetName || rec.name || '').display);
        if (rElecKey !== elecKey) continue;
        const rAn = normalizeAnalyteCanonical(rec.analyte || rec.analyteLabel || '');
        const rAnKey = rAn.known ? rAn.key : (rec.analyte || '');
        const info = computedMap.get(rAnKey);
        if (!info) continue;
        const S = Math.abs(Number(rec.slope));
        const factor = Number(rec.factor) || 3;
        rec.sigmaUsed = info.sigma;
        rec.sigmaName = info.sigmaName;
        rec.blankRunLabel = runTag;
        if (Number.isFinite(S) && S > 1e-24) {
          const newLod = (factor * info.sigma) / S;
          const newLoq = (10 * info.sigma) / S;
          rec.lod = newLod;
          rec.loq = newLoq;
          rec.lodNm = convertConcToNm(newLod, rec.concUnit || 'μM', rAnKey);
        }
        rec.updatedAt = nowStr;
        updatedLods++;
      }
      if (updatedLods > 0) persistSavedLods(true);

      return { updatedSigmas, updatedLods, updatedDatasets, computedMap, blankDsName: blankDs.name, runTag };
    }

    function applyBlankTuningBatch(tasks, scope = 'local') {
      if (!Array.isArray(tasks) || tasks.length === 0) return { appliedRuns: [], missingElectrodes: [], totalUpdatedLods: 0 };
      saveCurrentDatasetState();
      const byElec = new Map();
      for (const t of tasks) {
        if (!t || !Number.isFinite(Number(t.mul)) || Math.abs(Number(t.mul) - 1) < 1e-3) continue;
        const eKey = t.electrodeKey || getElectrodeCanonicalKey(t.electrodeDisp || t.electrodeRaw || '');
        if (!eKey) continue;
        if (!byElec.has(eKey)) byElec.set(eKey, { electrodeDisp: canonicalizeElectrodeDisplay(t.electrodeDisp || t.electrodeRaw || ''), electrodeKey: eKey, items: [] });
        byElec.get(eKey).items.push(t);
      }

      const appliedRuns = [];
      const missingElectrodes = [];
      let totalUpdatedLods = 0;
      const smooth5 = u => { const c = Math.max(0, Math.min(1, u)); return c * c * c * (c * (6 * c - 15) + 10); };

      for (const [eKey, group] of byElec.entries()) {
        const found = findSourceBlankDatasetForElectrode(group.electrodeDisp);
        if (!found.activeDs) {
          missingElectrodes.push(group.electrodeDisp);
          continue;
        }
        // 核心非破坏规则：原空白不动；本次会话已新建则直接累加，否则克隆当前生效空白生成 _第N次 并列展示
        let targetBlankDs = found.sessionDs;
        let createdNew = false;
        if (!targetBlankDs) {
          const srcDs = found.activeDs;
          const srcMeta = getBlankRunMeta(srcDs);
          const maxRunNo = found.runs.reduce((m, r) => Math.max(m, r.runNo), 1);
          const nextRunNo = maxRunNo + 1;
          const newName = `${srcMeta.baseName}_第${nextRunNo}次`;
          const srcState = srcDs.id === AppState.activeDatasetId ? AppState : srcDs.state;
          const clonedState = cloneDatasetState(srcState);
          clonedState.fileName = newName;
          const newId = `ds_${AppState.datasetUidCounter++}`;
          targetBlankDs = {
            id: newId,
            name: newName,
            meta: {
              isBlankRun: true,
              isActiveBlank: true,
              blankBaseDatasetId: (found.origDs ? found.origDs.id : srcDs.id),
              blankBaseName: srcMeta.baseName,
              blankElectrodeKey: eKey,
              blankRunNo: nextRunNo,
              blankSessionId: AppState.projectSessionId,
              createdAt: new Date().toLocaleString()
            },
            state: clonedState
          };
          // 将同电极其余空白标记为非当前生效
          for (const r of found.runs) {
            if (r.ds) {
              if (!r.ds.meta) r.ds.meta = {};
              r.ds.meta.isActiveBlank = false;
            }
          }
          // 同级并列插入到该电极最后一个空白数据集右侧
          let insertIdx = AppState.datasets.length;
          for (let i = AppState.datasets.length - 1; i >= 0; i--) {
            if (found.runs.some(r => r.id === AppState.datasets[i].id)) { insertIdx = i + 1; break; }
          }
          AppState.datasets.splice(insertIdx, 0, targetBlankDs);
          createdNew = true;
        } else {
          // 复用本次会话已创建的空白实验，同时确保它处于当前生效状态
          for (const r of found.runs) {
            if (r.ds) {
              if (!r.ds.meta) r.ds.meta = {};
              r.ds.meta.isActiveBlank = (r.ds.id === targetBlankDs.id);
            }
          }
        }

        const isAct = targetBlankDs.id === AppState.activeDatasetId;
        const seriesArr = isAct ? AppState.series : (targetBlankDs.state ? targetBlankDs.state.series : null);
        if (!Array.isArray(seriesArr)) continue;
        const visIdxs = [];
        seriesArr.forEach((s, i) => { if (s && s.visible && s.curX && s.curY && s.curY.length >= 2) visIdxs.push(i); });
        if (visIdxs.length < 2) continue;

        if (isAct) pushHistoryBatch(`空白实验调优 (${targetBlankDs.name})`, visIdxs);
        const minLen = Math.min(...visIdxs.map(i => seriesArr[i].curY.length));
        const refX = seriesArr[visIdxs[0]].curX;

        const touchedAnKeys = [];
        const itemsToRun = (scope === 'full') ? [group.items[0]] : group.items;
        for (const it of itemsToRun) {
          const mul = Number(it.mul) || 1.0;
          const targetEp = Number.isFinite(Number(it.targetEp)) ? Number(it.targetEp) : getDefaultEpForAnalyte(it.analyteKey || it.analyteLabel);
          if (it.analyteKey) touchedAnKeys.push(it.analyteKey);
          for (let r = 0; r < minLen; r++) {
            let w = 1;
            if (scope === 'local' && Number.isFinite(targetEp)) {
              const dist = Math.abs(refX[r] - targetEp);
              if (dist >= 0.12) continue;
              w = dist <= 0.05 ? 1 : smooth5(1 - (dist - 0.05) / 0.07);
            }
            let sum = 0, cntV = 0;
            for (const i of visIdxs) { const y = seriesArr[i].curY[r]; if (Number.isFinite(y)) { sum += y; cntV++; } }
            if (cntV < 2) continue;
            const mean = sum / cntV;
            const effScale = 1 + w * (mul - 1);
            for (const i of visIdxs) {
              const y = seriesArr[i].curY[r];
              if (Number.isFinite(y)) seriesArr[i].curY[r] = mean + effScale * (y - mean);
            }
          }
        }

        const syncRes = recomputeBlankDatasetSigmasAndSyncAll(targetBlankDs, scope === 'full' ? 'ALL' : (touchedAnKeys.length > 0 ? touchedAnKeys : 'ALL'));
        totalUpdatedLods += syncRes.updatedLods;
        appliedRuns.push({
          electrodeDisplay: group.electrodeDisp,
          blankDsName: targetBlankDs.name,
          blankDsId: targetBlankDs.id,
          runNo: getBlankRunMeta(targetBlankDs).runNo,
          createdNew,
          updatedSigmas: syncRes.updatedSigmas,
          updatedLods: syncRes.updatedLods,
          computedMap: syncRes.computedMap
        });
      }

      if (appliedRuns.length > 0) {
        recomputeLodFit();
        renderDatasetTabs();
        renderSavedSigmaList();
        renderSavedLodLibrary();
        refreshAll();
      }
      return { appliedRuns, missingElectrodes, totalUpdatedLods };
    }

    function setActiveBlankRun(blankDsId) {
      saveCurrentDatasetState();
      const targetDs = AppState.datasets.find(d => d.id === blankDsId);
      if (!targetDs) return null;
      const meta = getBlankRunMeta(targetDs);
      const found = findSourceBlankDatasetForElectrode(meta.electrodeDisplay);
      for (const r of found.runs) {
        if (r.ds) {
          if (!r.ds.meta) r.ds.meta = {};
          r.ds.meta.isActiveBlank = (r.ds.id === blankDsId);
        }
      }
      const syncRes = recomputeBlankDatasetSigmasAndSyncAll(targetDs, 'ALL');
      recomputeLodFit();
      renderDatasetTabs();
      renderSavedSigmaList();
      renderSavedLodLibrary();
      refreshAll();
      setStatus(`已将「${targetDs.name}」设为 ${meta.electrodeDisplay} 当前生效空白源，联动刷新 ${syncRes.updatedLods} 条跨项目 LOD 记录。`);
      return syncRes;
    }

    function deleteBlankRunDataset(blankDsId, skipConfirm = false) {
      saveCurrentDatasetState();
      const idx = AppState.datasets.findIndex(d => d.id === blankDsId);
      if (idx < 0) return false;
      const ds = AppState.datasets[idx];
      const meta = getBlankRunMeta(ds);
      const found = findSourceBlankDatasetForElectrode(meta.electrodeDisplay);
      const remaining = found.runs.filter(r => r.id !== blankDsId);
      const wasActive = Boolean(found.activeDs && found.activeDs.id === blankDsId);
      const fallbackRun = remaining.length > 0 ? remaining[remaining.length - 1] : null;

      if (!skipConfirm) {
        const msg = meta.isOriginal
          ? `「${ds.name}」是原始空白实验（第1次），确定要删除吗？${remaining.length > 0 ? '（建议保留原始空白以便对照回退）' : ''}`
          : (wasActive && fallbackRun
            ? `确定删除空白实验「${ds.name}」吗？\n删除后将自动回退至「${fallbackRun.name}」重算 σ，并联动刷新全局 LOD 库中 ${meta.electrodeDisplay} 的所有跨项目记录。`
            : `确定删除空白实验「${ds.name}」吗？（非当前生效批次，不影响当前 LOD 数值）`);
        if (!confirm(msg)) return false;
      }

      if (AppState.datasets.length <= 1) { alert('至少需保留 1 个数据集。'); return false; }
      AppState.datasets.splice(idx, 1);
      if (AppState.activeDatasetId === blankDsId) {
        const next = AppState.datasets[Math.max(0, idx - 1)];
        applyDatasetState(next);
      }

      let syncRes = null;
      if (wasActive && fallbackRun && fallbackRun.ds) {
        for (const r of remaining) {
          if (r.ds) {
            if (!r.ds.meta) r.ds.meta = {};
            r.ds.meta.isActiveBlank = (r.ds.id === fallbackRun.id);
          }
        }
        syncRes = recomputeBlankDatasetSigmasAndSyncAll(fallbackRun.ds, 'ALL');
      }

      recomputeLodFit();
      renderDatasetTabs();
      renderSavedSigmaList();
      renderSavedLodLibrary();
      refreshAll();
      setStatus(syncRes
        ? `已删除空白实验「${ds.name}」，并自动回退至「${fallbackRun.name}」（联动刷新 ${syncRes.updatedLods} 条跨项目 LOD 记录）。`
        : `已删除空白实验「${ds.name}」。`);
      return true;
    }

    function buildSigmaCandidatePool() {
      const pool = [];
      const seenKey = new Set();
      // 1) 已保存 σ 库（优先级最高）
      for (const sv of (AppState.savedSigmas || [])) {
        if (!sv || !Number.isFinite(Number(sv.sigma)) || Number(sv.sigma) <= 0) continue;
        const elec = extractElectrodeInfo(sv.name || '');
        const an = sv.analyte ? normalizeAnalyteCanonical(sv.analyte) : (inferAnalyteFromText(sv.name || '') || { key: '', label: '', clean: '', known: false });
        pool.push({
          poolId: `saved:${sv.id}`,
          sourceType: 'saved',
          sigmaId: sv.id,
          name: sv.name || '未命名σ',
          sigma: Number(sv.sigma),
          mean: Number(sv.mean),
          n: Number(sv.n) || 0,
          unit: sv.unit || 'A',
          targetX: Number.isFinite(Number(sv.targetX)) ? Number(sv.targetX) : NaN,
          datasetId: sv.datasetId || '',
          datasetName: '',
          electrode: elec,
          analyte: an
        });
        if (elec.exactKey && an.clean) seenKey.add(`${elec.exactKey}::${an.clean}`);
      }
      // 2) 当前工程内空白子项目实时提取（同一电极有多个空白实验批次时，仅采纳当前生效批次）
      const eps = (AppState.sigmaTargetEps || []).filter(t => t && t.enabled && Number.isFinite(Number(t.ep)));
      const blankGroups = listBlankRunsByElectrode();
      const activeBlankDsList = [];
      for (const g of blankGroups.values()) {
        if (g.activeRun && g.activeRun.ds) activeBlankDsList.push(g.activeRun.ds);
      }
      for (const ds of activeBlankDsList) {
        if (!ds) continue;
        const st = ds.id === AppState.activeDatasetId ? AppState : ds.state;
        if (!st) continue;
        const elec = extractElectrodeInfo(ds.name || '');
        // 2a) 已有 sigmaMultiResults
        if (Array.isArray(st.sigmaMultiResults) && st.sigmaMultiResults.length > 0) {
          for (const r of st.sigmaMultiResults) {
            if (!r || !Number.isFinite(Number(r.sigma)) || Number(r.sigma) <= 0) continue;
            const an = normalizeAnalyteCanonical(r.analyte || r.label || '');
            const k = `${elec.exactKey}::${an.clean}`;
            if (elec.exactKey && an.clean && seenKey.has(k)) continue;
            pool.push({
              poolId: `live:${ds.id}:${an.key || r.ep}`,
              sourceType: 'live_blank',
              sigmaId: '',
              name: `[实时空白] ${ds.name}_${r.label || an.label}(@${Number(r.ep) >= 0 ? '+' : ''}${Number(r.ep).toFixed(2)}V)`,
              sigma: Number(r.sigma),
              mean: Number(r.mean),
              n: Number(r.n) || 0,
              unit: st.sigmaUnit || AppState.sigmaUnit || 'A',
              targetX: Number(r.ep),
              datasetId: ds.id,
              datasetName: ds.name,
              electrode: elec,
              analyte: an
            });
            if (elec.exactKey && an.clean) seenKey.add(k);
          }
        } else if (Array.isArray(st.series) && eps.length > 0) {
          // 2b) 尚未点批量提取，但空白子项目内已有 >=2 条可见平行曲线，按目标电位表实时插值算 σ
          const vis = st.series.filter(s => s && s.visible && s.curX && s.curY && s.curX.length >= 2);
          if (vis.length >= 2) {
            for (const t of eps) {
              const epVal = Number(t.ep);
              const vals = vis.map(s => interpolateYAtX(s.curX, s.curY, epVal)).filter(Number.isFinite);
              const stat = computeSampleStats(vals);
              if (!stat || stat.n < 2 || !Number.isFinite(stat.sigma) || stat.sigma <= 0) continue;
              const an = normalizeAnalyteCanonical(t.analyte || t.label || '');
              const k = `${elec.exactKey}::${an.clean}`;
              if (elec.exactKey && an.clean && seenKey.has(k)) continue;
              pool.push({
                poolId: `live:${ds.id}:${an.key || epVal}`,
                sourceType: 'live_blank',
                sigmaId: '',
                name: `[实时空白] ${ds.name}_${t.label || an.label}(@${epVal >= 0 ? '+' : ''}${epVal.toFixed(2)}V)`,
                sigma: stat.sigma,
                mean: stat.mean,
                n: stat.n,
                unit: st.sigmaUnit || AppState.sigmaUnit || 'A',
                targetX: epVal,
                datasetId: ds.id,
                datasetName: ds.name,
                electrode: elec,
                analyte: an
              });
              if (elec.exactKey && an.clean) seenKey.add(k);
            }
          }
        }
      }
      return pool;
    }

    function matchSigmaForDatasetTarget(dsName, dsMeta, targetGroup, epHint, pool) {
      const candList = Array.isArray(pool) ? pool : buildSigmaCandidatePool();
      const targetCanon = normalizeAnalyteCanonical(targetGroup);
      const dsElecRaw = (dsMeta && dsMeta.boundElectrode) ? dsMeta.boundElectrode : dsName;
      const dsElec = extractElectrodeInfo(dsElecRaw);

      // 0) 已记忆绑定优先
      const boundId = dsMeta && dsMeta.boundSigmaMap && (dsMeta.boundSigmaMap[targetCanon.key] || dsMeta.boundSigmaMap[targetGroup]);
      if (boundId) {
        const hit = candList.find(c => c.poolId === boundId || c.sigmaId === boundId);
        if (hit) return { rec: hit, level: 'bound', note: '已记忆绑定' };
      }

      const analyteMatches = cand => {
        if (targetCanon.clean && cand.analyte && cand.analyte.clean) {
          if (cand.analyte.clean === targetCanon.clean) return true;
        }
        if (Number.isFinite(epHint) && Number.isFinite(cand.targetX) && Math.abs(cand.targetX - epHint) <= 0.08) return true;
        if (targetCanon.clean) {
          const nm = normalizeUnicodeSci(cand.name).replace(/[²³⁺⁻+\-\s]/g, '').toLowerCase();
          if (nm.includes(targetCanon.clean)) return true;
        }
        return false;
      };

      const targetCands = candList.filter(analyteMatches);
      if (targetCands.length === 0) return { rec: null, level: 'missing', note: '缺该目标物σ' };

      // 优先已存 σ 库，其次工程内实时空白
      const sortPref = arr => arr.slice().sort((a, b) => (a.sourceType === 'saved' ? 0 : 1) - (b.sourceType === 'saved' ? 0 : 1));

      // 1) 精确匹配：电极 exactKey 完全一致
      if (dsElec.exactKey) {
        const exactHits = sortPref(targetCands.filter(c => c.electrode.exactKey && c.electrode.exactKey === dsElec.exactKey));
        if (exactHits.length > 0) return { rec: exactHits[0], level: 'exact', note: exactHits[0].sourceType === 'saved' ? '电极+目标精确匹配' : '工程空白精确匹配' };

        // 2) 别名指纹匹配（如 S2.17 ↔ S-1:2.17）
        const aliasHits = sortPref(targetCands.filter(c => {
          for (const k of dsElec.aliasKeys) {
            if (c.electrode.aliasKeys.has(k)) return true;
          }
          return false;
        }));
        if (aliasHits.length > 0) return { rec: aliasHits[0], level: 'fuzzy', note: '电极别名匹配(请核对)' };

        // 3) 安全包含匹配（仅在无数值冲突且长度 >= 4 时触发）
        const dsNums = (dsElec.exactKey.match(/\d+(?:\.\d+)?/g) || []).join(',');
        const subHits = sortPref(targetCands.filter(c => {
          const ck = c.electrode.exactKey;
          if (!ck || ck.length < 4 || dsElec.exactKey.length < 4) return false;
          if (!(ck.includes(dsElec.exactKey) || dsElec.exactKey.includes(ck))) return false;
          const cNums = (ck.match(/\d+(?:\.\d+)?/g) || []).join(',');
          return !dsNums || !cNums || dsNums === cNums;
        }));
        if (subHits.length > 0) return { rec: subHits[0], level: 'fuzzy', note: '电极名称相似(请核对)' };

        // 绝不张冠李戴：不同电极的 σ 一律不强套
        return { rec: null, level: 'missing', note: `缺「${dsElec.display}」σ` };
      }

      // 4) 若当前子项目本身完全未命名电极，仅在目标候选只有唯一电极时兜底
      const uniqueElecs = new Set(targetCands.map(c => c.electrode.exactKey).filter(Boolean));
      if (uniqueElecs.size <= 1) {
        const h = sortPref(targetCands)[0];
        return { rec: h, level: 'fuzzy', note: '单电极兜底(请核对)' };
      }
      return { rec: null, level: 'missing', note: '多电极请手动指定σ' };
    }

    function getCurrentProjectDisplayName() {
      const pfn = String(AppState.projectFileName || '').trim().replace(/\.wkdp$/i, '').trim();
      if (pfn) return pfn;
      const meta = AppState.projectExtraMeta || {};
      if (meta.sourceDir) {
        const parts = String(meta.sourceDir).replace(/\\/g, '/').split('/').filter(Boolean);
        if (parts.length > 0) return parts[parts.length - 1];
      }
      if (meta.batchDate) return `工程_${meta.batchDate}`;
      return '未保存大项目';
    }

    let _lodAutoPersistTimer = null;
    function scheduleLodLibAutoPersist() {
      if (_lodAutoPersistTimer) clearTimeout(_lodAutoPersistTimer);
      _lodAutoPersistTimer = setTimeout(() => {
        _lodAutoPersistTimer = null;
        persistSavedLods(false);
      }, 800);
    }

    /** 实时联动更新全局 LOD 库 (v6.14.3)：当前子项目 LOD 变动时，原地更新库内已入库记录，不新增重复项 */
    function syncActiveDatasetToSavedLods() {
      if (!Array.isArray(AppState.savedLods) || AppState.savedLods.length === 0) return;
      // 临时 σ 预演滑块拖动期间不污染已保存库
      if (Math.abs((AppState.sigmaPreviewMul || 1) - 1) > 1e-3) return;
      const curDs = (AppState.datasets || []).find(d => d.id === AppState.activeDatasetId);
      if (!curDs) return;
      const curProj = getCurrentProjectDisplayName();
      if (!curProj || curProj === curDs.name) return;
      const matchedRecs = AppState.savedLods.filter(r => r && r.projectName === curProj && (r.datasetId === curDs.id || r.datasetName === curDs.name));
      if (matchedRecs.length === 0) return;

      const elecDisplay = canonicalizeElectrodeDisplay((curDs.meta && curDs.meta.boundElectrode) || extractElectrodeInfo(curDs.name).display);
      const elecKey = getElectrodeCanonicalKey(elecDisplay);
      const nowStr = new Date().toLocaleString();
      let changed = false;

      const applyPatchToRec = (rec, fitObj, rowsArr, sigUsed, sigName, anCanon) => {
        if (!fitObj || !Number.isFinite(fitObj.slope) || Math.abs(fitObj.slope) <= 1e-24) return;
        const unit = AppState.lodConcUnit || rec.concUnit || 'μM';
        const factor = Number(AppState.lodFactor) || 3;
        const S = Math.abs(fitObj.slope);
        const effSig = (Number.isFinite(sigUsed) && sigUsed > 0) ? sigUsed : (Number.isFinite(Number(rec.sigmaUsed)) && Number(rec.sigmaUsed) > 0 ? Number(rec.sigmaUsed) : NaN);
        const newLod = Number.isFinite(effSig) ? (factor * effSig / S) : null;
        const newLoq = Number.isFinite(effSig) ? (10 * effSig / S) : null;
        const anKey = anCanon.known ? anCanon.key : (rec.analyte || 'Pb2+');
        const newLodNm = (newLod !== null && Number.isFinite(newLod)) ? convertConcToNm(newLod, unit, anKey) : null;
        const ev = (newLod !== null && Number.isFinite(newLod)) ? evaluateLodBenchmark(newLod, unit, anKey) : null;
        const enCs = (rowsArr || []).filter(r => r.enabled !== false && Number.isFinite(Number(r.conc))).map(r => Number(r.conc));
        const newRange = enCs.length >= 2 ? `${Math.min(...enCs)}–${Math.max(...enCs)} ${unit}` : (rec.linearRange || '--');

        const diff = (a, b) => (a === null || a === undefined || Number.isNaN(a)) !== (b === null || b === undefined || Number.isNaN(b)) || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) > 1e-12 * Math.max(1, Math.abs(a), Math.abs(b)));
        if (diff(rec.slope, fitObj.slope) || diff(rec.intercept, fitObj.intercept) || diff(rec.r2, fitObj.r2) || diff(rec.lod, newLod) || diff(rec.sigmaUsed, Number.isFinite(effSig) ? effSig : null) || rec.linearRange !== newRange || rec.electrode !== elecDisplay || rec.datasetName !== curDs.name) {
          rec.datasetId = curDs.id;
          rec.datasetName = curDs.name;
          rec.electrode = elecDisplay;
          rec.name = `${elecDisplay}_${anCanon.label}`;
          rec.uniqueKey = `${curProj}::${elecKey || curDs.name}::${anKey}`;
          rec.linearRange = newRange;
          rec.concUnit = unit;
          rec.factor = factor;
          if (sigName) rec.sigmaName = sigName;
          rec.sigmaUsed = Number.isFinite(effSig) ? effSig : null;
          rec.slope = fitObj.slope;
          rec.intercept = fitObj.intercept;
          rec.r2 = fitObj.r2;
          rec.n = fitObj.n;
          rec.lod = newLod;
          rec.lodNm = newLodNm;
          rec.loq = newLoq;
          rec.grade = ev ? ev.grade : 'none';
          rec.rows = (rowsArr || []).map(r => ({ enabled: r.enabled !== false, conc: Number(r.conc), group: anCanon.label, yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: Number.isFinite(Number(r.sd)) ? Number(r.sd) : null, n: r.n || 0, source: r.source || '' }));
          rec.updatedAt = nowStr;
          changed = true;
        }
      };

      if (Array.isArray(AppState.lodMultiFitResults) && AppState.lodMultiFitResults.length >= 2) {
        for (const mf of AppState.lodMultiFitResults) {
          if (!mf.fit) continue;
          const anCanon = normalizeAnalyteCanonical(mf.group);
          const rec = matchedRecs.find(r => normalizeAnalyteCanonical(r.analyteLabel || r.analyte).clean === anCanon.clean);
          if (rec) applyPatchToRec(rec, mf.fit, mf.rows, mf.sigmaUsed, mf.sigmaName, anCanon);
        }
      } else if (AppState.lodFitResult) {
        const groups = getDistinctCalcGroups('lod');
        const gLabel = groups[0] || AppState.lodAnalyte || (matchedRecs[0] && matchedRecs[0].analyteLabel) || 'Pb²⁺';
        const anCanon = normalizeAnalyteCanonical(gLabel);
        const rec = matchedRecs.find(r => normalizeAnalyteCanonical(r.analyteLabel || r.analyte).clean === anCanon.clean) || (matchedRecs.length === 1 ? matchedRecs[0] : null);
        if (rec) {
          const selSigObj = (AppState.savedSigmas || []).find(x => x.id === AppState.lodSelectedSigmaId);
          applyPatchToRec(rec, AppState.lodFitResult, AppState.lodRows, AppState.lodFitResult.sigmaUsed, selSigObj ? selSigObj.name : rec.sigmaName, normalizeAnalyteCanonical(rec.analyteLabel || anCanon.label));
        }
      }

      if (changed) {
        renderSavedLodLibrary();
        scheduleLodLibAutoPersist();
      }
    }

    /** 统一标准化全局 LOD 库单条记录（顶层作用域，供侧边栏与跨项目对比台共用，v6.14.2） */
    function normalizeSavedLodRecord(rec) {
      if (!rec) return null;
      const elec = canonicalizeElectrodeDisplay(rec.electrode || extractElectrodeInfo(rec.datasetName || rec.name || '').display);
      const elecKey = getElectrodeCanonicalKey(elec);
      const anRaw = rec.analyteLabel || rec.analyte || (inferAnalyteFromText(rec.name || '')?.label) || 'Pb²⁺';
      const canon = normalizeAnalyteCanonical(anRaw);
      const unit = rec.concUnit || 'μM';
      const lodVal = (rec.lod !== null && rec.lod !== undefined && Number.isFinite(Number(rec.lod))) ? Number(rec.lod) : NaN;
      const lodNm = (rec.lodNm !== null && rec.lodNm !== undefined && Number.isFinite(Number(rec.lodNm)))
        ? Number(rec.lodNm)
        : (Number.isFinite(lodVal) ? convertConcToNm(lodVal, unit, canon.known ? canon.key : 'Pb2+') : NaN);
      const rows = Array.isArray(rec.rows) ? rec.rows : [];
      let linearRange = rec.linearRange || '';
      if (!linearRange) {
        const cs = rows.filter(r => r && r.enabled !== false && Number.isFinite(Number(r.conc))).map(r => Number(r.conc));
        linearRange = cs.length >= 2 ? `${Math.min(...cs)}–${Math.max(...cs)} ${unit}` : '--';
      }
      return {
        ...rec,
        projectName: rec.projectName || '历史记录',
        datasetName: rec.datasetName || rec.name || '--',
        electrode: elec || '未命名电极',
        electrodeKey: elecKey || elec,
        analyte: canon.known ? canon.key : (rec.analyte || canon.key),
        analyteLabel: canon.label,
        linearRange,
        concUnit: unit,
        lodVal,
        lodNm
      };
    }

    /** 识别条件优化 / 干扰 / 稳定性 / CV / EIS 等非校准曲线类子项目（自动计算 LOD 时默认跳过） */
    const NON_CALIBRATION_DS_RE = /条件优化|参数优化|优化[-_ ]|富集时间|沉积时间|富集电位|沉积电位|扫速|扫描速率|振幅|频率|步长|抗干扰|干扰|选择性|稳定性|重现性|重复性|实际水样|真实水样|加标回收|回收率|配比|比例优化|电极对比|材料对比|预处理|活化|循环伏安|交流阻抗|(?:^|[^a-z])(pH|CV|EIS|LSV|CA|OCP|i-t|RDE)(?:$|[^a-z])/i;

    function autoMatchSigmaForTarget(groupName) {
      if (!groupName || groupName === 'ALL') return;
      const curDs = (AppState.datasets || []).find(d => d.id === AppState.activeDatasetId);
      const dsName = curDs ? curDs.name : (AppState.fileName || '');
      const dsMeta = curDs ? (curDs.meta || {}) : {};
      const pool = buildSigmaCandidatePool();
      const epObj = (AppState.sigmaTargetEps || []).find(t => normalizeAnalyteCanonical(t.label || t.analyte).clean === normalizeAnalyteCanonical(groupName).clean);
      const epHint = epObj ? Number(epObj.ep) : NaN;
      const matched = matchSigmaForDatasetTarget(dsName, dsMeta, groupName, epHint, pool);
      if (matched && matched.rec) {
        AppState.lodSelectedSigmaId = matched.rec.sigmaId || '';
        AppState.lodManualSigma = Number(matched.rec.sigma);
        if (dom.selLodSigma) dom.selLodSigma.value = matched.rec.sigmaId || '';
        if (dom.numLodManualSigma) dom.numLodManualSigma.value = matched.rec.sigma;
      }
      const canon = normalizeAnalyteCanonical(groupName);
      if (canon.known && ANALYTE_META[canon.key] && dom.selLodAnalyte && AppState.lodAnalyte !== canon.key) {
        AppState.lodAnalyte = canon.key;
        dom.selLodAnalyte.value = canon.key;
      }
    }

    function renameCalcGroup(oldName, newName) {
      const clean = String(newName || '').trim();
      if (!oldName || !clean || clean === oldName) return;
      for (const st of (AppState.peakStats || [])) {
        if (st.groupName === oldName) st.groupName = clean;
      }
      for (const r of (AppState.errBarRows || [])) {
        const info = inferGroupAndCondFromRow(r);
        if (info.group === oldName) {
          r.group = clean;
          r.condLabel = info.cond;
          r.label = `${info.cond} (${clean})`;
        }
      }
      for (const r of (AppState.lodRows || [])) {
        const info = inferGroupAndCondFromRow(r);
        if (info.group === oldName) {
          r.group = clean;
          r.condLabel = info.cond;
          if (r.source) r.source = r.source.replace(oldName, clean);
        }
      }
      if (AppState.activeCalcGroup === oldName) AppState.activeCalcGroup = clean;
      refreshAll();
      setStatus(`已将目标物分组「${oldName}」重命名为「${clean}」（峰统计 / 误差棒 / LOD 已同步更新）。`);
    }

    function autoIdentifyAllPeakGroupTargets() {
      const eps = Array.isArray(AppState.sigmaTargetEps) ? AppState.sigmaTargetEps : [];
      if (eps.length === 0) { alert('「计算 σ → 多目标电位批量」中暂无目标电位清单，请先添加目标电位。'); return; }
      const groups = getDistinctCalcGroups(AppState.plotView === 'errbar' ? 'errbar' : 'lod');
      if (groups.length === 0) return;
      let renamedCnt = 0;
      const usedNames = new Set();
      for (const g of groups) {
        const statsOfG = (AppState.peakStats || []).filter(st => (st.groupName || `峰${st.groupOrder}`) === g && Number.isFinite(st.xVal));
        if (statsOfG.length === 0) continue;
        const meanEp = statsOfG.reduce((a, b) => a + b.xVal, 0) / statsOfG.length;
        let bestLbl = '', bestDist = 0.12;
        for (const t of eps) {
          const ep = Number(t && t.ep);
          const lbl = String(t && t.label || '').trim();
          if (lbl && Number.isFinite(ep) && Math.abs(ep - meanEp) <= bestDist && !usedNames.has(lbl)) {
            bestDist = Math.abs(ep - meanEp);
            bestLbl = lbl;
          }
        }
        if (bestLbl && bestLbl !== g) {
          usedNames.add(bestLbl);
          for (const st of (AppState.peakStats || [])) {
            if ((st.groupName || `峰${st.groupOrder}`) === g) st.groupName = bestLbl;
          }
          for (const r of (AppState.errBarRows || [])) {
            const info = inferGroupAndCondFromRow(r);
            if (info.group === g) { r.group = bestLbl; r.condLabel = info.cond; r.label = `${info.cond} (${bestLbl})`; }
          }
          for (const r of (AppState.lodRows || [])) {
            const info = inferGroupAndCondFromRow(r);
            if (info.group === g) { r.group = bestLbl; r.condLabel = info.cond; if (r.source) r.source = r.source.replace(g, bestLbl); }
          }
          if (AppState.activeCalcGroup === g) AppState.activeCalcGroup = bestLbl;
          renamedCnt++;
        }
      }
      refreshAll();
      setStatus(renamedCnt > 0
        ? `已按峰位电位自动识别并重命名 ${renamedCnt} 个目标物（并同步匹配 σ 库计算各目标 LOD）。`
        : '当前所有分组已匹配目标物名（或峰位超出目标电位 ±0.12 V 范围，可双击分组标签手动改名）。');
    }

    function drawNonOverlappingCurveLabels(ctx, labels, pr) {
      if (!labels || labels.length === 0) return;
      const sorted = labels.slice().sort((a, b) => a.y - b.y);
      const minGap = 15;
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].y - sorted[i - 1].y < minGap) sorted[i].y = sorted[i - 1].y + minGap;
      }
      for (let i = sorted.length - 1; i >= 0; i--) {
        if (sorted[i].y > pr.y + pr.ph - 8) sorted[i].y = pr.y + pr.ph - 8;
        if (i > 0 && sorted[i].y - sorted[i - 1].y < minGap) sorted[i - 1].y = sorted[i].y - minGap;
      }
      ctx.save();
      ctx.font = '700 11.5px "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'middle';
      for (const item of sorted) {
        const tw = ctx.measureText(item.text).width;
        const fitsRight = item.x + 8 + tw <= pr.x + pr.pw - 4;
        const tx = fitsRight ? (item.x + 8) : Math.max(pr.x + 6, item.x - tw - 10);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(tx - 3, item.y - 7.5, tw + 6, 15);
        ctx.strokeStyle = item.color; ctx.lineWidth = 1;
        ctx.strokeRect(tx - 3, item.y - 7.5, tw + 6, 15);
        ctx.fillStyle = item.color;
        ctx.textAlign = 'left';
        ctx.fillText(item.text, tx, item.y);
      }
      ctx.restore();
    }

    function renderPlotGroupFilterBar() {
      const bar = document.getElementById('plotGroupFilterBar');
      if (!bar) return;
      const inCalcPlot = AppState.plotView === 'errbar' || AppState.plotView === 'lod' || AppState.plotView === 'split';
      const groups = getDistinctCalcGroups(AppState.plotView === 'errbar' ? 'errbar' : 'lod');
      if (!inCalcPlot || groups.length < 2) {
        bar.style.display = 'none';
        if (groups.length < 2) AppState.activeCalcGroup = 'ALL';
        return;
      }
      if (AppState.activeCalcGroup !== 'ALL' && !groups.includes(AppState.activeCalcGroup)) {
        AppState.activeCalcGroup = 'ALL';
      }
      bar.style.display = 'flex';
      bar.innerHTML = '<span style="color:#475569;font-weight:600;">目标物分组：</span>';
      const mkBtn = (text, val, col) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-xs';
        const isAct = AppState.activeCalcGroup === val;
        b.style.cssText = isAct
          ? `padding:2px 8px;border-color:${col};background:${col};color:#fff;font-weight:600;`
          : `padding:2px 8px;border-color:#cbd5e1;background:#fff;color:#334155;`;
        b.textContent = text;
        b.title = val === 'ALL'
          ? '同框对比全部目标物误差棒 / 校准曲线'
          : `单击切换至「${text}」单独精调并自动匹配对应 σ；双击可重命名该目标物`;
        b.addEventListener('click', () => {
          AppState.activeCalcGroup = val;
          if (val !== 'ALL') autoMatchSigmaForTarget(val);
          recomputeLodFit();
          renderPlotGroupFilterBar();
          renderPlot();
          if (AppState.rightTab === 'lod' || AppState.rightTab === 'errbar') renderDataTable();
          setStatus(val === 'ALL' ? `已切换至「全部 ${groups.length} 个目标物同框对比」视图。` : `已聚焦目标物「${val}」（已自动尝试匹配 σ 库中对应空白 σ）。`);
        });
        if (val !== 'ALL') {
          b.addEventListener('dblclick', e => {
            e.stopPropagation();
            const nn = prompt(`重命名目标物分组「${val}」（例如 Cd²⁺ / Pb²⁺ / Cu²⁺ / Hg²⁺）：`, val);
            if (nn && nn.trim()) renameCalcGroup(val, nn.trim());
          });
        }
        return b;
      };
      bar.appendChild(mkBtn(`全部对比 (${groups.length})`, 'ALL', '#334155'));
      groups.forEach((g, idx) => {
        bar.appendChild(mkBtn(g, g, MULTI_TARGET_PALETTE[idx % MULTI_TARGET_PALETTE.length]));
      });
      const btnAutoId = document.createElement('button');
      btnAutoId.type = 'button';
      btnAutoId.className = 'btn btn-xs';
      btnAutoId.style.cssText = 'padding:2px 7px;margin-left:4px;border-color:#0d9488;color:#0f766e;background:#f0fdfa;font-weight:600;';
      btnAutoId.textContent = '一键识别目标物';
      btnAutoId.title = '根据各峰组的实测峰位电位自动匹配目标物名称（如 峰1→Cd²⁺、峰2→Pb²⁺、峰3→Cu²⁺、峰4→Hg²⁺）';
      btnAutoId.addEventListener('click', autoIdentifyAllPeakGroupTargets);
      bar.appendChild(btnAutoId);
      const tip = document.createElement('span');
      tip.style.cssText = 'margin-left:auto;font-size:11px;color:#94a3b8;';
      tip.textContent = '双击分组标签可手动改名';
      bar.appendChild(tip);
    }

    function recomputeLodFit() {
      const groups = getDistinctCalcGroups('lod');
      const isMultiGroup = groups.length >= 2;
      const activeG = (isMultiGroup && AppState.activeCalcGroup !== 'ALL' && groups.includes(AppState.activeCalcGroup)) ? AppState.activeCalcGroup : 'ALL';
      AppState.lodMultiFitResults = [];
      if (isMultiGroup) {
        const curDs = (AppState.datasets || []).find(d => d.id === AppState.activeDatasetId);
        const curDsName = curDs ? curDs.name : (AppState.fileName || '');
        const curDsMeta = curDs ? (curDs.meta || {}) : {};
        const sigmaPool = buildSigmaCandidatePool();
        groups.forEach((g, gIdx) => {
          const gRows = AppState.lodRows.filter(r => inferGroupAndCondFromRow(r).group === g);
          const gPts = gRows.filter(r => r.enabled).map(r => ({ c: r.conc, y: r.yVal }));
          const gReg = computeLinearRegression(gPts);
          const epObj = (AppState.sigmaTargetEps || []).find(t => normalizeAnalyteCanonical(t.label || t.analyte).clean === normalizeAnalyteCanonical(g).clean);
          const epHint = epObj ? Number(epObj.ep) : NaN;
          const mSig = matchSigmaForDatasetTarget(curDsName, curDsMeta, g, epHint, sigmaPool);
          const sigVal = (mSig && mSig.rec) ? Number(mSig.rec.sigma) * (AppState.sigmaPreviewMul || 1.0) : NaN;
          const lodVal = (gReg && Number.isFinite(sigVal) && sigVal > 0 && Math.abs(gReg.slope) > 1e-24)
            ? (AppState.lodFactor * sigVal / Math.abs(gReg.slope)) : NaN;
          AppState.lodMultiFitResults.push({
            group: g,
            color: MULTI_TARGET_PALETTE[gIdx % MULTI_TARGET_PALETTE.length],
            rows: gRows,
            fit: gReg,
            sigmaUsed: sigVal,
            sigmaName: (mSig && mSig.rec) ? mSig.rec.name : '',
            lod: lodVal
          });
        });
      }
      const targetRows = (isMultiGroup && activeG !== 'ALL')
        ? AppState.lodRows.filter(r => inferGroupAndCondFromRow(r).group === activeG)
        : (isMultiGroup ? (AppState.lodMultiFitResults[0] ? AppState.lodMultiFitResults[0].rows : AppState.lodRows) : AppState.lodRows);
      const enabledPts = targetRows.filter(r => r.enabled).map(r => ({ c: r.conc, y: r.yVal }));
      const uniqueCs = [...new Set(enabledPts.filter(p => Number.isFinite(p.c) && Number.isFinite(p.y)).map(p => p.c))].sort((a, b) => a - b);
      refreshLodSplitConcOptions(uniqueCs);
      const reg = computeLinearRegression(enabledPts);
      if (!reg) {
        AppState.lodFitResult = null;
        renderLodLiveCard();
        updateSplitR2Badge();
        if (dom.btnSaveLod) dom.btnSaveLod.disabled = true;
        return;
      }
      const sigmaBase = AppState.lodManualSigma;
      const sigmaUsed = Number.isFinite(sigmaBase) && sigmaBase > 0 ? sigmaBase * (AppState.sigmaPreviewMul || 1.0) : NaN;
      if (AppState.lodPiecewise) {
        const pw = computePiecewiseLinearFit(enabledPts, AppState.lodSplitConc);
        if (pw) {
          const S1 = Math.abs(pw.seg1.slope);
          const lod = (Number.isFinite(sigmaUsed) && sigmaUsed > 0 && S1 > 1e-24) ? (AppState.lodFactor * sigmaUsed / S1) : NaN;
          const loq = (Number.isFinite(sigmaUsed) && sigmaUsed > 0 && S1 > 1e-24) ? (10 * sigmaUsed / S1) : NaN;
          AppState.lodFitResult = {
            ...pw.seg1, n: reg.n, piecewise: true,
            splitConc: pw.splitConc, seg1: pw.seg1, seg2: pw.seg2,
            sigmaUsed, lod, loq
          };
          renderLodLiveCard();
          updateSplitR2Badge();
          if (dom.btnSaveLod) dom.btnSaveLod.disabled = false;
          syncActiveDatasetToSavedLods();
          return;
        }
      }
      const S = Math.abs(reg.slope);
      const lod = (Number.isFinite(sigmaUsed) && sigmaUsed > 0 && S > 1e-24) ? (AppState.lodFactor * sigmaUsed / S) : NaN;
      const loq = (Number.isFinite(sigmaUsed) && sigmaUsed > 0 && S > 1e-24) ? (10 * sigmaUsed / S) : NaN;
      AppState.lodFitResult = { ...reg, piecewise: false, sigmaUsed, lod, loq };
      renderLodLiveCard();
      updateSplitR2Badge();
      if (dom.btnSaveLod) dom.btnSaveLod.disabled = false;
      syncActiveDatasetToSavedLods();
    }

    /** 定位某条 LOD 行关联的所有曲线与峰区快照，供右图直拖散点时反向保形缩放曲线峰高 */
    function captureLodRowCurveSnapshots(lodRow) {
      const seriesMap = new Map();
      const registerSeries = (sIdx, xMinSel, xMaxSel, peakRowIdx) => {
        if (sIdx < 0 || sIdx >= AppState.series.length) return;
        const ser = AppState.series[sIdx];
        if (!ser || !ser.curX || ser.curX.length < 3) return;
        if (seriesMap.has(sIdx)) return;
        const n = ser.curX.length;
        let idxStart = 0, idxEnd = n - 1, bestRow = peakRowIdx;
        if (Number.isFinite(xMinSel) && Number.isFinite(xMaxSel)) {
          const rg = findIndexRangeByX(ser.curX, xMinSel, xMaxSel);
          if (rg.idxStart >= 0 && rg.idxEnd > rg.idxStart + 1) { idxStart = rg.idxStart; idxEnd = rg.idxEnd; }
        }
        if (!(bestRow >= idxStart && bestRow <= idxEnd)) {
          let maxY = -Infinity; bestRow = idxStart;
          for (let i = idxStart; i <= idxEnd; i++) {
            if (!Number.isNaN(ser.curY[i]) && ser.curY[i] > maxY) { maxY = ser.curY[i]; bestRow = i; }
          }
        }
        // 若未记录精确峰区，围绕峰顶左右寻找局部峰脚
        if (!(Number.isFinite(xMinSel) && Number.isFinite(xMaxSel))) {
          const halfSpan = Math.max(6, Math.round(n * 0.14));
          idxStart = Math.max(0, bestRow - halfSpan);
          idxEnd = Math.min(n - 1, bestRow + halfSpan);
        }
        const yL = ser.curY[idxStart], yR = ser.curY[idxEnd];
        const baseY = (Number.isFinite(yL) && Number.isFinite(yR)) ? 0.5 * (yL + yR) : (Number.isFinite(yL) ? yL : (Number.isFinite(yR) ? yR : 0));
        const peakY = Number.isFinite(ser.curY[bestRow]) ? ser.curY[bestRow] : baseY;
        seriesMap.set(sIdx, {
          seriesIdx: sIdx, idxStart, idxEnd, peakIdx: bestRow, baseY, peakY,
          baseYArr: new Float64Array(ser.curY)
        });
      };

      // 1) 优先经由 errBarRow -> statUids -> peakStats 精准匹配
      const ebRow = lodRow.errBarUid ? AppState.errBarRows.find(r => r.uid === lodRow.errBarUid) : null;
      if (ebRow && Array.isArray(ebRow.statUids) && ebRow.statUids.length > 0) {
        for (const suid of ebRow.statUids) {
          const st = AppState.peakStats.find(p => p.uid === suid);
          if (st) registerSeries(st.seriesIdx, st.xMinSel, st.xMaxSel, st.rowIdx);
        }
      }
      // 2) 若通过单点 statUid 关联
      if (seriesMap.size === 0 && lodRow.statUid) {
        const st = AppState.peakStats.find(p => p.uid === lodRow.statUid);
        if (st) registerSeries(st.seriesIdx, st.xMinSel, st.xMaxSel, st.rowIdx);
      }
      // 3) 兜底按条件名 / 浓度数值匹配所有同名主曲线与 [模拟_k] 平行曲线
      if (seriesMap.size === 0 && Number.isFinite(lodRow.conc)) {
        for (let i = 0; i < AppState.series.length; i++) {
          const ser = AppState.series[i];
          const cond = extractConditionNameFromSeries(ser.name);
          const cVal = extractNumericConcentration(cond);
          if (Number.isFinite(cVal) && Math.abs(cVal - lodRow.conc) <= Math.max(1e-9, Math.abs(lodRow.conc) * 1e-6)) {
            const st = AppState.peakStats.find(p => p.seriesIdx === i);
            registerSeries(i, st ? st.xMinSel : NaN, st ? st.xMaxSel : NaN, st ? st.rowIdx : -1);
          }
        }
      }
      return Array.from(seriesMap.values());
    }

    function captureErrBarRowCurveSnapshots(ebRow) {
      if (!ebRow) return [];
      const seriesMap = new Map();
      const registerSeries = (sIdx, xMinSel, xMaxSel, peakRowIdx) => {
        if (sIdx < 0 || sIdx >= AppState.series.length) return;
        const ser = AppState.series[sIdx];
        if (!ser || !ser.curX || ser.curX.length < 3 || seriesMap.has(sIdx)) return;
        const n = ser.curX.length;
        let idxStart = 0, idxEnd = n - 1, bestRow = peakRowIdx;
        if (Number.isFinite(xMinSel) && Number.isFinite(xMaxSel)) {
          const rg = findIndexRangeByX(ser.curX, xMinSel, xMaxSel);
          if (rg.idxStart >= 0 && rg.idxEnd > rg.idxStart + 1) { idxStart = rg.idxStart; idxEnd = rg.idxEnd; }
        }
        if (!(bestRow >= idxStart && bestRow <= idxEnd)) {
          let maxY = -Infinity; bestRow = idxStart;
          for (let i = idxStart; i <= idxEnd; i++) {
            if (!Number.isNaN(ser.curY[i]) && ser.curY[i] > maxY) { maxY = ser.curY[i]; bestRow = i; }
          }
        }
        if (!(Number.isFinite(xMinSel) && Number.isFinite(xMaxSel))) {
          const halfSpan = Math.max(6, Math.round(n * 0.14));
          idxStart = Math.max(0, bestRow - halfSpan);
          idxEnd = Math.min(n - 1, bestRow + halfSpan);
        }
        const yL = ser.curY[idxStart], yR = ser.curY[idxEnd];
        const baseY = (Number.isFinite(yL) && Number.isFinite(yR)) ? 0.5 * (yL + yR) : (Number.isFinite(yL) ? yL : (Number.isFinite(yR) ? yR : 0));
        const peakY = Number.isFinite(ser.curY[bestRow]) ? ser.curY[bestRow] : baseY;
        seriesMap.set(sIdx, {
          seriesIdx: sIdx, idxStart, idxEnd, peakIdx: bestRow, baseY, peakY,
          baseYArr: new Float64Array(ser.curY)
        });
      };
      if (Array.isArray(ebRow.statUids) && ebRow.statUids.length > 0) {
        for (const suid of ebRow.statUids) {
          const st = AppState.peakStats.find(p => p.uid === suid);
          if (st) registerSeries(st.seriesIdx, st.xMinSel, st.xMaxSel, st.rowIdx);
        }
      }
      if (seriesMap.size === 0 && ebRow.label != null) {
        const targetCond = String(ebRow.label).trim();
        for (let i = 0; i < AppState.series.length; i++) {
          const ser = AppState.series[i];
          const cond = extractConditionNameFromSeries(ser.name);
          if (cond === targetCond || ser.name === targetCond) {
            const st = AppState.peakStats.find(p => p.seriesIdx === i);
            registerSeries(i, st ? st.xMinSel : NaN, st ? st.xMaxSel : NaN, st ? st.rowIdx : -1);
          }
        }
      }
      return Array.from(seriesMap.values());
    }

    function applyLodRowPeakScale(snapshots, deltaY) {
      const errScale = Number(AppState.errBarScale) || 1;
      const rawDelta = deltaY / errScale;
      for (const snap of snapshots) {
        const ser = AppState.series[snap.seriesIdx];
        if (!ser || !ser.curY || ser.curY.length !== snap.baseYArr.length) continue;
        const out = new Float64Array(snap.baseYArr);
        const h0 = snap.peakY - snap.baseY;
        const len = Math.max(1, snap.idxEnd - snap.idxStart);
        // 防拉穿基线保护 (v6.12.1)：有明显峰高时始终走保形缩放并夹紧 scale >= 0.05，绝不允许把正峰拉穿基线倒扣成负峰
        const hasPeak = Math.abs(h0) > 1e-15;
        const scale = hasPeak ? Math.max(0.05, (h0 + rawDelta) / h0) : 1;
        for (let i = snap.idxStart; i <= snap.idxEnd; i++) {
          const orig = snap.baseYArr[i];
          if (Number.isNaN(orig)) continue;
          const u = (i - snap.idxStart) / len;
          // 边界为 0、峰区内部平滑为 1 的 C1 窗函数，确保基线端点零台阶
          const w = Math.sin(Math.PI * u);
          const wSmooth = w * w;
          if (hasPeak) {
            out[i] = snap.baseY + (orig - snap.baseY) * ((1 - wSmooth) + wSmooth * scale);
          } else {
            out[i] = orig + rawDelta * wSmooth;
          }
        }
        ser.curY = out;
      }
    }

    function focusCurveByLodRow(lodRow) {
      const snaps = captureLodRowCurveSnapshots(lodRow);
      if (snaps.length === 0) return false;
      const primaryIdx = snaps.find(s => !AppState.series[s.seriesIdx].isSimulated)?.seriesIdx ?? snaps[0].seriesIdx;
      AppState.activeSeriesIdx = primaryIdx;
      AppState.selectedSeriesIds = new Set(snaps.map(s => AppState.series[s.seriesIdx].id));
      AppState.lastSeriesAnchorIdx = primaryIdx;
      renderSeriesList();
      renderPlot();
      setStatus(`已定位到浓度 C = ${lodRow.conc} ${AppState.lodConcUnit} 对应的 ${snaps.length} 条曲线（${AppState.series[primaryIdx].name}）。`);
      return true;
    }

    function computePeakErase(xArr, yArr, idxStart, idxEnd, method, anchorSpan, keepNoise) {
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
        const xMid = 0.5 * (x0 + x1), xScale = Math.abs(x1 - x0) || 1;
        const coeffs = fitQuadratic(xs.map(x => (x - xMid) / xScale), ys);
        if (coeffs) for (let k = 0; k < len; k++) { const u = (xArr[idxStart + k] - xMid) / xScale; out[k] = coeffs[0] + coeffs[1] * u + coeffs[2] * u * u; }
        else for (let k = 0; k < len; k++) out[k] = y0 + (y1 - y0) * ((xArr[idxStart + k] - x0) / dx);
      }
      if (keepNoise && len > 2) {
        const sigma = estimateLocalNoise(yArr, leftIdx, rightIdx, Math.max(5, anchorSpan));
        if (sigma > 0) for (let k = 0; k < len; k++) {
          const w = Math.sin(Math.PI * (k + 1) / (len + 1));
          const pseudo = Math.sin((idxStart + k) * 12.9898 + 78.233) * 43758.5453;
          out[k] += ((pseudo - Math.floor(pseudo)) * 2 - 1) * sigma * 0.85 * w;
        }
      }
      return out;
    }

    /** 防加密指数暴增护栏 (v6.13.1)：曲线已超 1500 点或局部步长已极密 (<0.0015 V) 时自动跳过重复加密 */
    function shouldSkipDensify(xArr, s0, s1) {
      const n = xArr.length;
      if (n >= 1500) return true;
      const segLen = s1 - s0;
      if (segLen >= 20) {
        const avgStep = Math.abs(xArr[s1] - xArr[s0]) / segLen;
        if (avgStep > 0 && avgStep <= 0.0015) return true;
      }
      return false;
    }

    /** 保峰抽稀减负 (v6.13.1)：按物理 X 分桶同时保留每桶最大/最小 Y 真实点，严守峰顶零削峰并大幅降点数提速 */
    function decimateCurvePeakPreserving(xArr, yArr, targetPts = 360) {
      const n = xArr.length;
      if (n <= targetPts || n < 10) return { curX: new Float64Array(xArr), curY: new Float64Array(yArr) };
      const buckets = Math.max(40, Math.floor((targetPts - 2) / 2));
      let xMin = Infinity, xMax = -Infinity;
      for (let i = 0; i < n; i++) {
        if (Number.isFinite(xArr[i])) { if (xArr[i] < xMin) xMin = xArr[i]; if (xArr[i] > xMax) xMax = xArr[i]; }
      }
      const span = Math.max(xMax - xMin, 1e-12);
      const keep = new Uint8Array(n);
      keep[0] = 1; keep[n - 1] = 1;
      const bMinIdx = new Int32Array(buckets).fill(-1);
      const bMaxIdx = new Int32Array(buckets).fill(-1);
      for (let i = 1; i < n - 1; i++) {
        if (!Number.isFinite(xArr[i]) || !Number.isFinite(yArr[i])) continue;
        const b = Math.min(buckets - 1, Math.max(0, Math.floor(((xArr[i] - xMin) / span) * buckets)));
        if (bMinIdx[b] < 0 || yArr[i] < yArr[bMinIdx[b]]) bMinIdx[b] = i;
        if (bMaxIdx[b] < 0 || yArr[i] > yArr[bMaxIdx[b]]) bMaxIdx[b] = i;
      }
      for (let b = 0; b < buckets; b++) {
        if (bMinIdx[b] >= 0) keep[bMinIdx[b]] = 1;
        if (bMaxIdx[b] >= 0) keep[bMaxIdx[b]] = 1;
      }
      const outX = [], outY = [];
      for (let i = 0; i < n; i++) if (keep[i]) { outX.push(xArr[i]); outY.push(yArr[i]); }
      return { curX: Float64Array.from(outX), curY: Float64Array.from(outY) };
    }

    /** 保形分段三次 Hermite 插值 (PCHIP) 局部加密，兼容升序/降序 X，无过冲震荡 */
    function densifySegmentPCHIP(xArr, yArr, idxStart, idxEnd, factor) {
      const n = xArr.length;
      const f = Math.max(1, Math.min(8, Math.round(factor || 1)));
      const s0 = Math.max(0, Math.min(n - 1, idxStart));
      const s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      if (f <= 1 || s1 <= s0 || shouldSkipDensify(xArr, s0, s1)) {
        return { curX: new Float64Array(xArr), curY: new Float64Array(yArr), added: 0, newStart: s0, newEnd: s1 };
      }

      const ctxL = Math.max(0, s0 - 1), ctxR = Math.min(n - 1, s1 + 1);
      const m = ctxR - ctxL + 1;
      const h = new Float64Array(m - 1), delta = new Float64Array(m - 1), d = new Float64Array(m);
      for (let k = 0; k < m - 1; k++) {
        const dx = xArr[ctxL + k + 1] - xArr[ctxL + k];
        h[k] = dx;
        delta[k] = Math.abs(dx) > 1e-15 ? (yArr[ctxL + k + 1] - yArr[ctxL + k]) / dx : 0;
      }
      if (m === 2) {
        d[0] = delta[0]; d[1] = delta[0];
      } else {
        for (let k = 1; k < m - 1; k++) {
          if (delta[k - 1] * delta[k] <= 0 || Math.abs(h[k - 1]) < 1e-15 || Math.abs(h[k]) < 1e-15) {
            d[k] = 0;
          } else {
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
            const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t;
            const h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
            outX.push(xArr[i] + hk * t);
            outY.push(h00 * y0 + h10 * hk * d0 + h01 * y1 + h11 * hk * d1);
            added++;
          }
        }
      }
      for (let i = s1; i < n; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
      return { curX: Float64Array.from(outX), curY: Float64Array.from(outY), added, newStart: s0, newEnd: s1 + added };
    }

    /** Modified Akima (makima) 保峰三次样条加密：严格穿过每一个原始实测点（零削峰），峰顶自然圆拱、基线脚无波浪震荡 */
    function densifySegmentMakima(xArr, yArr, idxStart, idxEnd, factor = 4) {
      const n = xArr.length;
      const f = Math.max(2, Math.min(8, Math.round(factor || 4)));
      const s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      if (s1 <= s0 || shouldSkipDensify(xArr, s0, s1)) return { curX: new Float64Array(xArr), curY: new Float64Array(yArr), added: 0, newStart: s0, newEnd: s1 };

      const ctxL = Math.max(0, s0 - 2), ctxR = Math.min(n - 1, s1 + 2), m = ctxR - ctxL + 1;
      if (m < 3) return densifySegmentPCHIP(xArr, yArr, s0, s1, f);

      const h = new Float64Array(m - 1);
      const sl = new Array(m + 3).fill(0);
      for (let k = 0; k < m - 1; k++) {
        const dx = xArr[ctxL + k + 1] - xArr[ctxL + k];
        h[k] = dx;
        sl[k + 2] = Math.abs(dx) > 1e-15 ? (yArr[ctxL + k + 1] - yArr[ctxL + k]) / dx : 0;
      }
      sl[1] = 2 * sl[2] - sl[3];
      sl[0] = 2 * sl[1] - sl[2];
      sl[m + 1] = 2 * sl[m] - sl[m - 1];
      sl[m + 2] = 2 * sl[m + 1] - sl[m];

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
            const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t;
            const h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
            outX.push(xArr[i] + hk * t);
            outY.push(h00 * y0 + h10 * hk * d0 + h01 * y1 + h11 * hk * d1);
            added++;
          }
        }
      }
      for (let i = s1; i < n; i++) { outX.push(xArr[i]); outY.push(yArr[i]); }
      return { curX: Float64Array.from(outX), curY: Float64Array.from(outY), added, newStart: s0, newEnd: s1 + added };
    }

    /** C1 无缝边界框选平滑（支持保峰样条加密 akima：零削峰圆润尖顶；及常规平滑 + 可选 PCHIP 加密） */
    function computeSeamlessBoxSmooth(xArr, yArr, idxStart, idxEnd, method, windowSize, iterations, densifyFactor = 1) {
      const n = yArr.length;
      const s0 = Math.max(0, Math.min(n - 1, idxStart));
      const s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      const len = s1 - s0 + 1;
      if (len <= 0) return null;

      if (method === 'akima') {
        const f = Math.max(2, Math.min(8, Number(densifyFactor) > 1 ? Number(densifyFactor) : 4));
        const dens = densifySegmentMakima(xArr, yArr, s0, s1, f);
        const prevL = Math.max(0, dens.newStart - 1), prevR = Math.min(dens.curX.length - 1, dens.newEnd + 1);
        return {
          curX: dens.curX, curY: dens.curY,
          segX: dens.curX.slice(prevL, prevR + 1), segY: dens.curY.slice(prevL, prevR + 1),
          added: dens.added, origCount: len, newCount: dens.newEnd - dens.newStart + 1, maxDelta: 0
        };
      }

      // 拐角倒圆：固定两端锚点的弦长加权迭代拉普拉斯松弛（满足极值原理，100% 无下凹反翘）
      if (method === 'fillet') {
        const strength = Math.max(0.1, Math.min(1.0, (Number(AppState.smoothFillet) || 75) / 100));
        const anchorL = Math.max(0, s0 - 1);
        const anchorR = Math.min(n - 1, s1 + 1);
        const outY = new Float64Array(yArr);
        if (anchorR - anchorL >= 2) {
          let work = new Float64Array(yArr);
          const spanLen = anchorR - anchorL;
          const steps = Math.max(4, Math.min(420, Math.round(spanLen * spanLen * 0.42 * strength * strength)));
          for (let iter = 0; iter < steps; iter++) {
            const next = new Float64Array(work);
            for (let i = anchorL + 1; i < anchorR; i++) {
              if (Number.isNaN(work[i - 1]) || Number.isNaN(work[i + 1])) continue;
              const dxL = Math.abs(xArr[i] - xArr[i - 1]);
              const dxR = Math.abs(xArr[i + 1] - xArr[i]);
              const dxSum = dxL + dxR;
              next[i] = dxSum > 1e-15 ? ((dxR * work[i - 1] + dxL * work[i + 1]) / dxSum) : (0.5 * (work[i - 1] + work[i + 1]));
            }
            work = next;
          }
          for (let i = anchorL + 1; i < anchorR; i++) outY[i] = work[i];
        }
        let maxDelta = 0;
        for (let i = s0; i <= s1; i++) maxDelta = Math.max(maxDelta, Math.abs(outY[i] - yArr[i]));
        let curX = new Float64Array(xArr), curY = outY, added = 0, newS0 = s0, newS1 = s1;
        if (densifyFactor > 1 && len >= 2) {
          const dens = densifySegmentPCHIP(curX, curY, Math.max(0, s0 - 1), Math.min(n - 1, s1 + 1), densifyFactor);
          curX = dens.curX; curY = dens.curY; added = dens.added; newS0 = dens.newStart; newS1 = dens.newEnd;
        }
        const prevL = Math.max(0, newS0 - 1), prevR = Math.min(curX.length - 1, newS1 + 1);
        return {
          curX, curY,
          segX: curX.slice(prevL, prevR + 1), segY: curY.slice(prevL, prevR + 1),
          added, origCount: len, newCount: newS1 - newS0 + 1, maxDelta
        };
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
      const anchorLIdx = hasL ? s0 - 1 : s0;
      const anchorRIdx = hasR ? s1 + 1 : s1;
      const xL = xArr[anchorLIdx], yL = yArr[anchorLIdx];
      const xR = xArr[anchorRIdx], yR = yArr[anchorRIdx];
      const dxSpan = xR - xL;
      const mL = hasL ? estimateSlope(xArr, yArr, Math.max(0, anchorLIdx - 4), anchorLIdx) : 0;
      const mR = hasR ? estimateSlope(xArr, yArr, anchorRIdx, Math.min(n - 1, anchorRIdx + 4)) : 0;

      const taper = len >= 6 ? Math.min(6, Math.max(2, Math.floor(len * 0.25))) : Math.max(1, Math.floor(len * 0.4));
      for (let i = s0; i <= s1; i++) {
        const k = i - s0;
        let baseH = work[i];
        if (Math.abs(dxSpan) > 1e-15 && (hasL || hasR)) {
          const t = Math.max(0, Math.min(1, (xArr[i] - xL) / dxSpan));
          const t2 = t * t, t3 = t2 * t;
          baseH = (2 * t3 - 3 * t2 + 1) * yL + (t3 - 2 * t2 + t) * dxSpan * mL + (-2 * t3 + 3 * t2) * yR + (t3 - t2) * dxSpan * mR;
        }
        let wL = 1, wR = 1;
        if (hasL && k < taper) {
          const u = (k + 0.5) / (taper + 0.5);
          wL = u * u * (3 - 2 * u);
        }
        if (hasR && (len - 1 - k) < taper) {
          const u = ((len - 1 - k) + 0.5) / (taper + 0.5);
          wR = u * u * (3 - 2 * u);
        }
        const w = Math.min(wL, wR);
        outY[i] = baseH * (1 - w) + work[i] * w;
      }

      const dens = densifySegmentPCHIP(xArr, outY, s0, s1, densifyFactor);
      const prevL = Math.max(0, dens.newStart - 1), prevR = Math.min(dens.curX.length - 1, dens.newEnd + 1);
      const segX = dens.curX.slice(prevL, prevR + 1), segY = dens.curY.slice(prevL, prevR + 1);
      let maxDelta = 0;
      for (let i = s0; i <= s1; i++) maxDelta = Math.max(maxDelta, Math.abs(outY[i] - yArr[i]));
      return { curX: dens.curX, curY: dens.curY, segX, segY, added: dens.added, origCount: len, newCount: dens.newEnd - dens.newStart + 1, maxDelta };
    }

    /** 局部区域平滑平移 / 基线对齐拉平（两端 Quintic Smoothstep C2 羽化过渡，绝不断连，可选 PCHIP 加密） */
    function computeLocalRegionMove(xArr, yArr, idxStart, idxEnd, dx, dy, featherPts = 8, flattenToY = null, densifyFactor = 1) {
      const n = yArr.length;
      const s0 = Math.max(0, Math.min(n - 1, idxStart));
      const s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      const f = Math.max(0, Math.min(40, Math.round(featherPts || 0)));
      const outX = new Float64Array(xArr), outY = new Float64Array(yArr);
      const leftBound = Math.max(0, s0 - f), rightBound = Math.min(n - 1, s1 + f);
      const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };

      for (let i = leftBound; i <= rightBound; i++) {
        let w = 1;
        if (i < s0) w = f > 0 ? smooth5((i - leftBound) / Math.max(1, s0 - leftBound)) : 0;
        else if (i > s1) w = f > 0 ? smooth5((rightBound - i) / Math.max(1, rightBound - s1)) : 0;
        if (flattenToY !== null && !Number.isNaN(flattenToY)) {
          // 保形压向目标基线 Y：按 85% 权重靠向目标 Y，保留 15% 原始高低起伏，绝不压成相同数值
          outY[i] = yArr[i] + w * 0.85 * (flattenToY - yArr[i]);
        } else {
          outX[i] = xArr[i] + dx * w;
          outY[i] = yArr[i] + dy * w;
        }
      }
      const dens = densifySegmentPCHIP(outX, outY, leftBound, rightBound, densifyFactor);
      return { curX: dens.curX, curY: dens.curY, added: dens.added, leftBound, rightBound, newStart: dens.newStart, newEnd: dens.newEnd };
    }

    /** 估算框选局部的参考水平基线 Y（优先使用目标基线 Y，否则取选区外侧邻近基线均值） */
    function estimateLocalRefBaseY(yArr, idxStart, idxEnd, targetBaseY) {
      if (targetBaseY !== undefined && targetBaseY !== null && !Number.isNaN(targetBaseY)) return targetBaseY;
      const n = yArr.length;
      const s0 = Math.max(0, Math.min(n - 1, idxStart)), s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      let sum = 0, cnt = 0;
      for (let i = Math.max(0, s0 - 4); i < s0; i++) if (!Number.isNaN(yArr[i])) { sum += yArr[i]; cnt++; }
      for (let i = s1 + 1; i <= Math.min(n - 1, s1 + 4); i++) if (!Number.isNaN(yArr[i])) { sum += yArr[i]; cnt++; }
      if (cnt > 0) return sum / cnt;
      for (let i = s0; i <= s1; i++) if (!Number.isNaN(yArr[i])) { sum += yArr[i]; cnt++; }
      return cnt > 0 ? sum / cnt : 0;
    }

    /** 框选局部 Y 向压缩至基线附近（不保留原大形状，选区内全部点可调，保留微起伏绝不压成相同数值，外侧羽化不断连） */
    function computeLocalYCompress(xArr, yArr, idxStart, idxEnd, compressRatio, featherPts = 8, targetBaseY = NaN, densifyFactor = 1) {
      const n = yArr.length;
      const s0 = Math.max(0, Math.min(n - 1, idxStart));
      const s1 = Math.max(s0, Math.min(n - 1, idxEnd));
      const outX = new Float64Array(xArr), outY = new Float64Array(yArr);
      const p = Math.max(0, Math.min(1, Number(compressRatio) || 0));
      if (s1 <= s0 || p <= 0) return { curX: outX, curY: outY, added: 0, ratio: p, baseY: estimateLocalRefBaseY(yArr, s0, s1, targetBaseY) };

      const baseY = estimateLocalRefBaseY(yArr, s0, s1, targetBaseY);
      const f = Math.max(0, Math.min(40, Math.round(featherPts || 0)));
      const leftBound = Math.max(0, s0 - f), rightBound = Math.min(n - 1, s1 + f);
      const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };

      // 计算选区最大偏离与局部微起伏幅度
      let maxDev = 0;
      for (let i = s0; i <= s1; i++) if (!Number.isNaN(yArr[i])) maxDev = Math.max(maxDev, Math.abs(yArr[i] - baseY));
      const microAmp = Math.max(maxDev * 0.012, Math.abs(baseY) * 0.0015, 1e-10);

      for (let i = leftBound; i <= rightBound; i++) {
        if (Number.isNaN(yArr[i])) continue;
        let w = 1;
        if (i < s0) w = f > 0 ? smooth5((i - leftBound) / Math.max(1, s0 - leftBound)) : 0;
        else if (i > s1) w = f > 0 ? smooth5((rightBound - i) / Math.max(1, rightBound - s1)) : 0;
        const effP = p * w;
        if (effP <= 0) continue;

        // 5 点局部平滑趋势用于剥离大形状，保留原始高频微差 + 确定性极小微起伏，确保压平后各点仍略有不同
        let lSum = 0, lCnt = 0;
        for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) if (!Number.isNaN(yArr[j])) { lSum += yArr[j]; lCnt++; }
        const localTrend = lCnt > 0 ? lSum / lCnt : yArr[i];
        const rawHf = yArr[i] - localTrend;
        const hfCap = Math.max(-microAmp * 2.5, Math.min(microAmp * 2.5, rawHf));
        const jitter = (Math.sin(i * 12.9898 + 1.37) * 0.55 + Math.cos(i * 7.233 + 0.61) * 0.45) * microAmp;
        const targetVal = baseY + (1 - effP) * (yArr[i] - baseY) + (hfCap * 0.45 + jitter) * effP;
        outY[i] = targetVal;
      }

      const dens = densifySegmentPCHIP(outX, outY, leftBound, rightBound, densifyFactor);
      return { curX: dens.curX, curY: dens.curY, added: dens.added, ratio: p, baseY };
    }

    /** 通用 k×k 线性方程组高斯主元消元求解（用于 1~3 次多项式基线拟合） */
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

    /** 峰位倾斜（v5.8）：峰底两端严格锚定不动、峰值高度 100% 保持，使用 C∞ 单调幂次映射平滑调整峰顶倾斜位置 */
    function computeLocalPeakTilt(xArr, yArr, idxStart, idxEnd, targetNormPeak = 0.5, densifyFactor = 1) {
      let workX = new Float64Array(xArr), workY = new Float64Array(yArr);
      let s0 = Math.max(0, Math.min(workY.length - 1, idxStart));
      let s1 = Math.max(s0, Math.min(workY.length - 1, idxEnd));
      let added = 0;
      const df = Math.max(1, Math.min(4, Math.round(densifyFactor || 1)));
      if (df > 1 && workX.length >= 3 && s1 > s0) {
        const dens = densifySegmentPCHIP(workX, workY, s0, s1, df);
        workX = dens.curX; workY = dens.curY; added = dens.added;
        s0 = dens.newStart; s1 = dens.newEnd;
      }
      const n = workY.length;
      const outY = new Float64Array(workY);
      const len = s1 - s0 + 1;
      if (n < 3 || len < 4) return { curX: workX, curY: outY, added, tOld: 0.5, tNew: 0.5 };

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const x0 = workX[s0], x1 = workX[s1], dxSpan = (x1 - x0) || 1;
      const y0 = workY[s0], y1 = workY[s1];
      const tGrid = new Float64Array(len);
      const rel = new Float64Array(len);
      let kPeak = Math.floor(len / 2), peakAbs = -1;
      for (let k = 0; k < len; k++) {
        const i = s0 + k;
        const t = clamp((workX[i] - x0) / dxSpan, 0, 1);
        tGrid[k] = t;
        const r = Number.isFinite(workY[i]) ? (workY[i] - (y0 + (y1 - y0) * t)) : 0;
        rel[k] = r;
        if (Math.abs(r) > peakAbs) { peakAbs = Math.abs(r); kPeak = k; }
      }
      const tOld = clamp(tGrid[kPeak], 0.06, 0.94);
      const tNew = clamp(Number(targetNormPeak), 0.08, 0.92);
      if (Math.abs(tNew - tOld) < 1e-4) return { curX: workX, curY: outY, added, tOld, tNew };

      const gamma = Math.log(tOld) / Math.log(tNew);
      let j = 0;
      for (let k = 1; k < len - 1; k++) {
        const t = tGrid[k];
        const ts = clamp(Math.pow(t, gamma), 0, 1);
        while (j < len - 2 && tGrid[j + 1] < ts) j++;
        while (j > 0 && tGrid[j] > ts) j--;
        const denom = tGrid[j + 1] - tGrid[j];
        const frac = denom > 1e-12 ? clamp((ts - tGrid[j]) / denom, 0, 1) : 0;
        const relVal = rel[j] + (rel[j + 1] - rel[j]) * frac;
        outY[s0 + k] = (y0 + (y1 - y0) * t) + relVal;
      }
      outY[s0] = y0;
      outY[s1] = y1;
      return { curX: workX, curY: outY, added, tOld, tNew };
    }

    /** 峰体剪切倾斜（v5.8.1）：峰底边界严格锚定不动、峰值高度不变，按相对峰高施加平滑水平剪切（正值向右掰正/右倾，负值向左倾） */
    function computeLocalPeakShear(xArr, yArr, idxStart, idxEnd, shearAmount = 0, densifyFactor = 1) {
      let workX = new Float64Array(xArr), workY = new Float64Array(yArr);
      let s0 = Math.max(0, Math.min(workY.length - 1, idxStart));
      let s1 = Math.max(s0, Math.min(workY.length - 1, idxEnd));
      let added = 0;
      const df = Math.max(1, Math.min(4, Math.round(densifyFactor || 1)));
      if (df > 1 && workX.length >= 3 && s1 > s0) {
        const dens = densifySegmentPCHIP(workX, workY, s0, s1, df);
        workX = dens.curX; workY = dens.curY; added = dens.added;
        s0 = dens.newStart; s1 = dens.newEnd;
      }
      const n = workY.length, outY = new Float64Array(workY), len = s1 - s0 + 1;
      const shear = Math.max(-0.85, Math.min(0.85, Number(shearAmount) || 0));
      if (n < 3 || len < 4 || Math.abs(shear) < 1e-4) return { curX: workX, curY: outY, added };

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const x0 = workX[s0], x1 = workX[s1], dxSpan = (x1 - x0) || 1;
      const y0 = workY[s0], y1 = workY[s1];
      const tGrid = new Float64Array(len), rel = new Float64Array(len);
      let peakAbs = 0;
      for (let k = 0; k < len; k++) {
        const i = s0 + k, t = clamp((workX[i] - x0) / dxSpan, 0, 1);
        tGrid[k] = t;
        const r = Number.isFinite(workY[i]) ? (workY[i] - (y0 + (y1 - y0) * t)) : 0;
        rel[k] = r;
        if (Math.abs(r) > peakAbs) peakAbs = Math.abs(r);
      }
      if (peakAbs <= 1e-15) return { curX: workX, curY: outY, added };

      // 对每个采样点按相对高度施加平滑水平剪切（两端 sin(πt)=0 严格锚定）
      const tSheared = new Float64Array(len);
      for (let k = 0; k < len; k++) {
        const t = tGrid[k];
        const hNorm = clamp(Math.abs(rel[k]) / peakAbs, 0, 1);
        const shift = shear * 0.52 * Math.pow(hNorm, 0.85) * Math.sin(Math.PI * t);
        tSheared[k] = clamp(t + shift, 0, 1);
      }
      tSheared[0] = 0; tSheared[len - 1] = 1;
      // 单调保护（防止大倾斜角下自我折叠）
      const minGap = 1e-4 / len;
      for (let k = 1; k < len - 1; k++) {
        if (tSheared[k] <= tSheared[k - 1] + minGap) tSheared[k] = Math.min(1 - minGap * (len - 1 - k), tSheared[k - 1] + minGap);
      }
      for (let k = len - 2; k >= 1; k--) {
        if (tSheared[k] >= tSheared[k + 1] - minGap) tSheared[k] = Math.max(minGap * k, tSheared[k + 1] - minGap);
      }

      // 将剪切后的 (tSheared, rel) 重采样回原 tGrid
      let j = 0;
      for (let k = 1; k < len - 1; k++) {
        const t = tGrid[k];
        while (j < len - 2 && tSheared[j + 1] < t) j++;
        while (j > 0 && tSheared[j] > t) j--;
        const denom = tSheared[j + 1] - tSheared[j];
        const frac = denom > 1e-12 ? clamp((t - tSheared[j]) / denom, 0, 1) : 0;
        const relNew = rel[j] + (rel[j + 1] - rel[j]) * frac;
        outY[s0 + k] = (y0 + (y1 - y0) * t) + relNew;
      }
      outY[s0] = y0; outY[s1] = y1;
      return { curX: workX, curY: outY, added };
    }

    /** 峰型重塑（v5.8.1）：以指定顶点 X（默认选区居中）+ 选区内曲线最大 Y 为顶点重塑峰形，边界与区外按有界低频基线自然错开不重合 */
    function computeGlobalPeakSculpt(xArr, yArr, idxStart, idxEnd, targetY, steepness = 1.6, baseSepPct = 1.2, densifyFactor = 1, opts = {}) {
      let workX = new Float64Array(xArr), workY = new Float64Array(yArr);
      let s0 = Math.max(0, Math.min(workY.length - 1, idxStart));
      let s1 = Math.max(s0, Math.min(workY.length - 1, idxEnd));
      let added = 0;
      const df = Math.max(1, Math.min(5, Math.round(densifyFactor || 1)));
      if (df > 1 && workX.length >= 3 && s1 > s0) {
        const dStart = Math.max(0, s0 - 4), dEnd = Math.min(workX.length - 1, s1 + 4);
        const origS0Offset = s0 - dStart, origS1Offset = s1 - dStart;
        const dens = densifySegmentPCHIP(workX, workY, dStart, dEnd, df);
        workX = dens.curX; workY = dens.curY; added = dens.added;
        s0 = dStart + origS0Offset * df;
        s1 = Math.min(workX.length - 1, dStart + origS1Offset * df);
      }
      const n = workY.length;
      const outY = new Float64Array(workY);
      if (n < 3 || s1 <= s0) return { curX: workX, curY: outY, added };

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      let baseY = targetY;
      if (!Number.isFinite(baseY)) {
        const outerVals = [];
        for (let i = 0; i < n; i++) if ((i < s0 || i > s1) && Number.isFinite(workY[i])) outerVals.push(workY[i]);
        if (outerVals.length >= 3) {
          outerVals.sort((a, b) => a - b);
          const take = Math.max(1, Math.floor(outerVals.length * 0.3));
          baseY = outerVals.slice(0, take).reduce((a, b) => a + b, 0) / take;
        } else {
          baseY = (workY[s0] + workY[s1]) * 0.5;
        }
      }

      // 顶点 Y 取框选区内最大 Y；顶点 X 取用户指定 X（若未指定或越界则取框选区正中）
      let yPeak = -Infinity;
      for (let i = s0; i <= s1; i++) if (Number.isFinite(workY[i]) && workY[i] > yPeak) yPeak = workY[i];
      if (!Number.isFinite(yPeak)) return { curX: workX, curY: outY, added };
      const xLeft = workX[s0], xRight = workX[s1];
      const xMinB = Math.min(xLeft, xRight), xMaxB = Math.max(xLeft, xRight);
      const userPeakX = Number(opts?.peakX);
      const xPeak = (Number.isFinite(userPeakX) && userPeakX > xMinB && userPeakX < xMaxB)
        ? userPeakX
        : (xLeft + xRight) * 0.5;

      // 计算参考跨度与每条曲线专属平滑有界基线 B[i]（不再强迫所有曲线在边界交于一点，且带自然微起伏不僵直）
      let yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i < n; i++) if (Number.isFinite(workY[i])) { if (workY[i] < yMin) yMin = workY[i]; if (workY[i] > yMax) yMax = workY[i]; }
      const ownSpan = Math.max(yMax - yMin, Math.abs(yPeak - baseY), 1e-12);
      const refSpan = (Number.isFinite(opts?.refSpan) && opts.refSpan > 1e-12) ? opts.refSpan : ownSpan;
      const rawSep = Number(baseSepPct);
      const sepPct = (Number.isFinite(rawSep) && rawSep >= 0 && rawSep <= 10) ? rawSep : 2.5;
      const maxBand = refSpan * (sepPct / 100);

      // 提取原曲线局部细微起伏残差（让基线保留真实扫描微动质感，而非直尺画线）
      const winR = Math.max(2, Math.min(8, Math.round(n * 0.035)));
      const origTrend = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let sum = 0, cnt = 0;
        for (let j = Math.max(0, i - winR); j <= Math.min(n - 1, i + winR); j++) {
          if (Number.isFinite(workY[j])) { sum += workY[j]; cnt++; }
        }
        origTrend[i] = cnt > 0 ? sum / cnt : workY[i];
      }

      // 确定性伪随机（预览不闪烁、不同曲线自然各异）
      const seed = Number.isFinite(opts?.seed) ? opts.seed : 1.37;
      const prng = k => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
      const slotCount = Number(opts?.slotCount) || 0;
      const slotIndex = Number(opts?.slotIndex);
      let dcOff;
      if (slotCount > 1 && Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex < slotCount) {
        const slotCenter = -0.78 + ((slotIndex + 0.5) / slotCount) * 1.56;
        dcOff = slotCenter + (prng(1) * 2 - 1) * (0.42 / slotCount);
      } else {
        dcOff = (prng(1) * 2 - 1) * 0.35;
      }
      const slope = (prng(2) * 2 - 1) * 0.45;
      const bend1 = (prng(3) * 2 - 1) * 0.30, bend2 = (prng(4) * 2 - 1) * 0.18, bend3 = (prng(9) * 2 - 1) * 0.10;
      const f1 = 1.1 + prng(5) * 0.5, f2 = 2.3 + prng(6) * 0.8, f3 = 4.6 + prng(10) * 1.4;
      const ph1 = prng(7) * Math.PI * 2, ph2 = prng(8) * Math.PI * 2, ph3 = prng(11) * Math.PI * 2;

      // 生成轻柔平滑的确定性 AR(1) 背景微动（自然扫描微起伏）
      const microBand = Math.max(maxBand * 0.14, refSpan * 0.0018);
      let ar = 0;
      const B = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) : 0;
        const rawOff = dcOff + slope * (u - 0.5)
          + bend1 * Math.sin(Math.PI * f1 * u + ph1)
          + bend2 * Math.cos(Math.PI * f2 * u + ph2)
          + bend3 * Math.sin(Math.PI * f3 * u + ph3);
        const rnd = (prng(20 + i) * 2 - 1);
        ar = 0.78 * ar + 0.22 * rnd;
        const origDetail = clamp((workY[i] - origTrend[i]) * 0.35, -microBand, microBand);
        const baseShift = maxBand > 0 ? (maxBand * Math.tanh(rawOff)) : 0;
        B[i] = baseY + baseShift + ar * microBand + origDetail;
      }
      // 找最接近 xPeak 处的基线值，保证顶点 Y 精准等于 yPeak
      let idxAtPeak = s0, bestDx = Infinity;
      for (let i = s0; i <= s1; i++) { const d = Math.abs(workX[i] - xPeak); if (d < bestDx) { bestDx = d; idxAtPeak = i; } }
      const peakH = yPeak - B[idxAtPeak];
      const p = clamp(Number(steepness) || 1.6, 0.5, 4.0);

      for (let i = 0; i < n; i++) {
        if (!Number.isFinite(workY[i])) continue;
        if (i >= s0 && i <= s1) {
          let u;
          const isLeftSide = (xRight >= xLeft) ? (workX[i] <= xPeak) : (workX[i] >= xPeak);
          if (isLeftSide) {
            const dL = xPeak - xLeft;
            u = Math.abs(dL) > 1e-15 ? clamp((xPeak - workX[i]) / dL, 0, 1) : 0;
          } else {
            const dR = xRight - xPeak;
            u = Math.abs(dR) > 1e-15 ? clamp((workX[i] - xPeak) / dR, 0, 1) : 0;
          }
          const env = Math.pow(0.5 * (1 + Math.cos(Math.PI * u)), p);
          outY[i] = B[i] + peakH * env;
        } else {
          outY[i] = B[i];
        }
      }
      return { curX: workX, curY: outY, added, baseY, xPeak };
    }

    /** 框选区抹平对齐（v5.7.1）：将框选区内所有数据强制抹平至框选区外曲线处的 Y 高度，连成平滑横线且纵坐标略有微差（不完全相同），支持可选 PCHIP 加密 */
    function computeBoxBaselineLeveling(xArr, yArr, idxStart, idxEnd, ripplePct = 0.3, featherPts = 5, densifyFactor = 1) {
      let workX = new Float64Array(xArr), workY = new Float64Array(yArr);
      let s0 = Math.max(0, Math.min(workY.length - 1, idxStart));
      let s1 = Math.max(s0, Math.min(workY.length - 1, idxEnd));
      const baseFeather = Math.max(0, Math.min(20, Math.round(featherPts || 0)));
      let added = 0;
      const df = Math.max(1, Math.min(5, Math.round(densifyFactor || 1)));
      if (df > 1 && workX.length >= 3 && s1 >= s0) {
        const dStart = Math.max(0, s0 - Math.max(2, baseFeather));
        const dEnd = Math.min(workX.length - 1, s1 + Math.max(2, baseFeather));
        const s0Off = s0 - dStart, s1Off = s1 - dStart;
        const dens = densifySegmentPCHIP(workX, workY, dStart, dEnd, df);
        workX = dens.curX; workY = dens.curY; added = dens.added;
        s0 = dStart + s0Off * df;
        s1 = Math.min(workX.length - 1, dStart + s1Off * df);
      }
      const n = workY.length;
      const outY = new Float64Array(workY);
      if (n < 3 || s1 < s0) return { curX: workX, curY: outY, added };

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const smooth3 = t => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

      // 计算有效 Y 跨度用于微起伏尺度
      let yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i < n; i++) if (Number.isFinite(workY[i])) { if (workY[i] < yMin) yMin = workY[i]; if (workY[i] > yMax) yMax = workY[i]; }
      const ySpan = Math.max(yMax - yMin, 1e-12);
      const rippleAmp = ySpan * (clamp(Number(ripplePct) || 0.3, 0.05, 2.0) / 100);

      // 自动读取框选区外紧邻曲线的 Y 高度（框到左端取右外侧，框到右端取左外侧，中间段平滑桥接两侧）
      const hasLeft = s0 > 0 && Number.isFinite(workY[s0 - 1]);
      const hasRight = s1 < n - 1 && Number.isFinite(workY[s1 + 1]);
      let yL, yR;
      if (hasLeft && hasRight) {
        yL = workY[s0 - 1];
        yR = workY[s1 + 1];
      } else if (hasRight) {
        yL = workY[s1 + 1];
        yR = workY[s1 + 1];
      } else if (hasLeft) {
        yL = workY[s0 - 1];
        yR = workY[s0 - 1];
      } else {
        yL = yR = (workY[0] + workY[n - 1]) * 0.5;
      }

      const len = s1 - s0 + 1;
      const seed = ((s0 * 1.37 + s1 * 0.73) % (Math.PI * 2));
      const edgeFade = Math.max(2, Math.min(10, Math.round(len * 0.14)));

      for (let i = s0; i <= s1; i++) {
        if (!Number.isFinite(workY[i])) continue;
        const t = len > 1 ? (i - s0) / (len - 1) : 0.5;
        const baseLine = yL + (yR - yL) * smooth3(t);
        const envL = hasLeft ? smooth3((i - s0 + 1) / (edgeFade + 1)) : 1;
        const envR = hasRight ? smooth3((s1 - i + 1) / (edgeFade + 1)) : 1;
        const env = Math.min(envL, envR);
        // 平滑确定性低频微起伏 + 极微量局部差异，肉眼平直但纵坐标不完全相同
        const wave = 0.55 * Math.sin(t * Math.PI * 3.1 + seed)
          + 0.30 * Math.cos(t * Math.PI * 6.7 + seed * 1.7)
          + 0.15 * Math.sin(t * Math.PI * 11.3 + seed * 2.3);
        outY[i] = baseLine + rippleAmp * wave * env;
      }

      // 边界外侧轻微羽化润顺（保证接缝处一阶导数平滑过渡，羽化带外 100% 不动）
      const effFeather = baseFeather * df;
      if (effFeather >= 2) {
        if (hasLeft) {
          const fStart = Math.max(0, s0 - effFeather);
          for (let i = fStart; i < s0; i++) {
            if (!Number.isFinite(workY[i])) continue;
            const w = smooth3((i - fStart) / Math.max(1, s0 - fStart)) * 0.65;
            outY[i] = workY[i] * (1 - w) + yL * w;
          }
        }
        if (hasRight) {
          const fEnd = Math.min(n - 1, s1 + effFeather);
          for (let i = s1 + 1; i <= fEnd; i++) {
            if (!Number.isFinite(workY[i])) continue;
            const w = smooth3((fEnd - i) / Math.max(1, fEnd - s1)) * 0.65;
            outY[i] = workY[i] * (1 - w) + yR * w;
          }
        }
      }
      return { curX: workX, curY: outY, added, yL, yR };
    }

    /** 基线调平（排除指定保护峰区 + 保留每条曲线自身微起伏残差 + 按贴合强度拉向目标基线 Y） */
    function computeBaselineLeveling(xArr, yArr, excludeZones, targetY, model = 'smooth', strengthPct = 85, protectMode = 'shift', featherPts = 10) {
      const n = yArr.length;
      const outY = new Float64Array(yArr);
      if (n < 3 || Number.isNaN(targetY)) return outY;
      const alpha = Math.max(0, Math.min(1, (Number(strengthPct) || 0) / 100));
      if (alpha <= 0) return outY;

      const zones = Array.isArray(excludeZones) ? excludeZones : [];
      const isExcl = new Uint8Array(n);
      let baseCnt = 0, xMin = Infinity, xMax = -Infinity;
      for (let i = 0; i < n; i++) {
        const xv = xArr[i], yv = yArr[i];
        if (Number.isNaN(xv) || Number.isNaN(yv)) { isExcl[i] = 1; continue; }
        if (xv < xMin) xMin = xv;
        if (xv > xMax) xMax = xv;
        let hit = false;
        for (const z of zones) if (xv >= z.xMin && xv <= z.xMax) { hit = true; break; }
        if (hit) isExcl[i] = 1; else baseCnt++;
      }
      if (baseCnt < 2) return outY;

      // 估算缓慢漂移的背景基线 B[i]
      const B = new Float64Array(n);
      if (model === 'linear' || model === 'poly2' || model === 'poly3') {
        const deg = model === 'linear' ? 1 : (model === 'poly2' ? 2 : 3);
        const m = deg + 1;
        const xCenter = 0.5 * (xMin + xMax), halfSpan = Math.max(0.5 * (xMax - xMin), 1e-12);
        const A = Array.from({ length: m }, () => new Array(m).fill(0));
        const rhs = new Array(m).fill(0);
        for (let i = 0; i < n; i++) {
          if (isExcl[i]) continue;
          const u = (xArr[i] - xCenter) / halfSpan, y = yArr[i];
          const p = [1];
          for (let k = 1; k <= 2 * deg; k++) p.push(p[k - 1] * u);
          for (let r = 0; r < m; r++) {
            rhs[r] += p[r] * y;
            for (let c = 0; c < m; c++) A[r][c] += p[r + c];
          }
        }
        const coeffs = solveLinearSystem(A, rhs);
        if (!coeffs) {
          let sum = 0; for (let i = 0; i < n; i++) if (!isExcl[i]) sum += yArr[i];
          const avg = sum / baseCnt;
          for (let i = 0; i < n; i++) B[i] = avg;
        } else {
          for (let i = 0; i < n; i++) {
            const u = (xArr[i] - xCenter) / halfSpan;
            let val = 0, uk = 1;
            for (let k = 0; k < m; k++) { val += coeffs[k] * uk; uk *= u; }
            B[i] = val;
          }
        }
      } else {
        // 分段平滑趋势：大窗口高斯加权估算非峰区背景，再跨保护区线性桥接
        const half = Math.max(6, Math.min(45, Math.floor(n * 0.08)));
        const sigma = Math.max(3, half / 2.0);
        const hasVal = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          if (isExcl[i]) continue;
          const i0 = Math.max(0, i - half), i1 = Math.min(n - 1, i + half);
          let sum = 0, wSum = 0;
          for (let j = i0; j <= i1; j++) {
            if (isExcl[j]) continue;
            const w = Math.exp(-0.5 * ((j - i) / sigma) ** 2);
            sum += yArr[j] * w; wSum += w;
          }
          if (wSum > 0) { B[i] = sum / wSum; hasVal[i] = 1; }
        }
        // 对被排除的峰区做左右背景线性桥接
        let i = 0;
        while (i < n) {
          if (hasVal[i]) { i++; continue; }
          let j = i;
          while (j < n && !hasVal[j]) j++;
          const hasL = i > 0 && hasVal[i - 1], hasR = j < n && hasVal[j];
          for (let k = i; k < j; k++) {
            if (hasL && hasR) {
              const denom = (xArr[j] - xArr[i - 1]) || 1;
              const t = Math.max(0, Math.min(1, (xArr[k] - xArr[i - 1]) / denom));
              B[k] = B[i - 1] + (B[j] - B[i - 1]) * t;
            } else if (hasL) B[k] = B[i - 1];
            else if (hasR) B[k] = B[j];
            else B[k] = targetY;
          }
          i = j;
        }
      }

      const delta = new Float64Array(n);
      for (let i = 0; i < n; i++) delta[i] = alpha * (targetY - B[i]);

      if (protectMode === 'lock') {
        // 锁定保护区原绝对坐标，外侧用 Quintic Smoothstep 羽化过渡
        const f = Math.max(1, Math.min(40, Math.round(featherPts || 10)));
        const dist = new Int32Array(n).fill(f + 1);
        for (let i = 0; i < n; i++) if (isExcl[i]) dist[i] = 0;
        for (let i = 1; i < n; i++) dist[i] = Math.min(dist[i], dist[i - 1] + 1);
        for (let i = n - 2; i >= 0; i--) dist[i] = Math.min(dist[i], dist[i + 1] + 1);
        const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };
        for (let i = 0; i < n; i++) {
          if (isExcl[i]) { outY[i] = yArr[i]; continue; }
          const w = dist[i] >= f ? 1 : smooth5(dist[i] / f);
          outY[i] = yArr[i] + w * delta[i];
        }
      } else {
        // 随基线同步落位：非峰区加 delta[i]，保护峰区按左右边界校正量线性插值平移（保峰形/峰高、零台阶）
        let i = 0;
        while (i < n) {
          if (!isExcl[i]) { outY[i] = yArr[i] + delta[i]; i++; continue; }
          let j = i;
          while (j < n && isExcl[j]) j++;
          const hasL = i > 0 && !isExcl[i - 1], hasR = j < n && !isExcl[j];
          const dL = hasL ? delta[i - 1] : (hasR ? delta[j] : 0);
          const dR = hasR ? delta[j] : dL;
          const xL = hasL ? xArr[i - 1] : xArr[i], xR = hasR ? xArr[j] : xArr[j - 1];
          const span = (xR - xL) || 1;
          for (let k = i; k < j; k++) {
            const t = Math.max(0, Math.min(1, (xArr[k] - xL) / span));
            outY[k] = yArr[k] + (dL + (dR - dL) * t);
          }
          i = j;
        }
      }
      return outY;
    }

    /** 误差仿真测试曲线生成器（v5.5.4：框选区内平滑峰形微变 + 框选区外有界低频基线分离，强制 [模拟] 标识） */
    /** Möbius 分式平滑重映射 + PCHIP 三次保形插值 + 可选实测微起伏：
     *  围绕真实峰顶独立调整半峰宽（FWHM）、左右不对称拖尾与上升/下降沿实测微起伏（轻度斜率顿挫与采样微折感），
     *  严格锁死峰位/峰高与左右基线端点不变。 */
    function computePeakSymmetryWarp(xArr, yArr, idxStart, idxEnd, fwhmPct = 100, skewPct = 0, ripplePct = 0, rippleSeed = 1) {
      const outY = new Float64Array(yArr);
      const len = idxEnd - idxStart + 1;
      if (len < 4) return outY;
      const w = Math.max(0.5, Math.min(2.0, (Number(fwhmPct) || 100) / 100));
      const sk = Math.max(-0.6, Math.min(0.6, (Number(skewPct) || 0) / 100));
      const rp = Math.max(0, Math.min(2.0, (Number(ripplePct) || 0) / 100));
      if (Math.abs(w - 1) < 1e-4 && Math.abs(sk) < 1e-4 && rp < 1e-4) return outY;

      const x0 = xArr[idxStart], x1 = xArr[idxEnd];
      const y0 = yArr[idxStart], y1 = yArr[idxEnd];
      const dxSpan = x1 - x0;
      if (!Number.isFinite(dxSpan) || Math.abs(dxSpan) < 1e-15) return outY;
      const asc = dxSpan > 0;
      const xLeft = asc ? x0 : x1, xRight = asc ? x1 : x0;

      const rel = new Float64Array(len);
      const tGrid = new Float64Array(len);
      let kPeak = Math.floor(len / 2), peakAbs = -1;
      for (let k = 0; k < len; k++) {
        const i = idxStart + k;
        const t = Math.max(0, Math.min(1, (xArr[i] - x0) / dxSpan));
        tGrid[k] = t;
        const r = Number.isNaN(yArr[i]) ? 0 : (yArr[i] - (y0 + (y1 - y0) * t));
        rel[k] = r;
        if (Math.abs(r) > peakAbs) { peakAbs = Math.abs(r); kPeak = k; }
      }
      if (peakAbs < 1e-15 || kPeak <= 0 || kPeak >= len - 1) return outY;

      // 预计算 PCHIP 保形切线（无过冲、峰腰与峰顶插值丝滑无折线感）
      const mSlope = new Float64Array(len);
      const sec = new Float64Array(len - 1);
      for (let k = 0; k < len - 1; k++) {
        const h = tGrid[k + 1] - tGrid[k];
        sec[k] = h > 1e-12 ? (rel[k + 1] - rel[k]) / h : 0;
      }
      mSlope[0] = sec[0];
      mSlope[len - 1] = sec[len - 2];
      for (let k = 1; k < len - 1; k++) {
        if (sec[k - 1] * sec[k] <= 0) mSlope[k] = 0;
        else {
          const h0 = tGrid[k] - tGrid[k - 1], h1 = tGrid[k + 1] - tGrid[k];
          const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
          mSlope[k] = (w1 + w2) / (w1 / sec[k - 1] + w2 / sec[k]);
        }
      }

      const xPeak = xArr[idxStart + kPeak];
      const spanL = Math.max(xPeak - xLeft, 1e-15);
      const spanR = Math.max(xRight - xPeak, 1e-15);
      const kBase = Math.pow(w, 1.5);
      // sk > 0 右拖尾（左陡右缓）：左侧 kL < kBase 收紧，右侧 kR > kBase 展宽拖尾
      const kL = Math.max(0.22, Math.min(4.5, kBase * Math.pow(3.2, -sk)));
      const kR = Math.max(0.22, Math.min(4.5, kBase * Math.pow(3.2, sk)));
      const mobius = (d, k) => d / (k + (1 - k) * d);

      const sampleRelAtX = xQuery => {
        const tQ = Math.max(0, Math.min(1, (xQuery - x0) / dxSpan));
        let lo = 0, hi = len - 1;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (tGrid[mid] <= tQ) lo = mid; else hi = mid;
        }
        const h = tGrid[hi] - tGrid[lo];
        if (h <= 1e-12) return rel[lo];
        const s = Math.max(0, Math.min(1, (tQ - tGrid[lo]) / h));
        const s2 = s * s, s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * rel[lo] + (s3 - 2 * s2 + s) * h * mSlope[lo]
          + (-2 * s3 + 3 * s2) * rel[hi] + (s3 - s2) * h * mSlope[hi];
      };

      // 预备实测微起伏伪随机参数（同时作用于横向坡度微顿挫与纵向微起伏，确保陡峭下降沿与平缓上升沿同等自然生效）
      const seed = Number.isFinite(rippleSeed) ? rippleSeed : 1;
      const prng = s => {
        const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const phL1 = prng(seed + 1.1) * Math.PI * 2, phL2 = prng(seed + 2.3) * Math.PI * 2, phL3 = prng(seed + 3.7) * Math.PI * 2;
      const phR1 = prng(seed + 4.9) * Math.PI * 2, phR2 = prng(seed + 6.1) * Math.PI * 2, phR3 = prng(seed + 7.4) * Math.PI * 2;
      const fL1 = 1.6 + prng(seed + 8.2) * 0.7, fL2 = 3.1 + prng(seed + 9.5) * 1.1, fL3 = 5.2 + prng(seed + 10.8) * 1.5;
      const fR1 = 1.7 + prng(seed + 11.4) * 0.7, fR2 = 3.3 + prng(seed + 12.6) * 1.1, fR3 = 5.4 + prng(seed + 13.9) * 1.5;

      for (let k = 1; k < len - 1; k++) {
        const i = idxStart + k;
        if (Number.isNaN(yArr[i])) continue;
        const x = xArr[i];
        let xSrc = x;
        if (x < xPeak) {
          const d = Math.max(0, Math.min(1, (xPeak - x) / spanL));
          let dm = mobius(d, kL);
          if (rp > 1e-4) {
            const env = Math.pow(Math.sin(Math.PI * d), 1.25);
            const wX = 0.55 * Math.sin(Math.PI * fL1 * d + phL1) + 0.30 * Math.sin(Math.PI * fL2 * d + phL2) + 0.15 * Math.sin(Math.PI * fL3 * d + phL3);
            dm = Math.max(0, Math.min(1, dm + 0.022 * rp * wX * env));
          }
          xSrc = xPeak - spanL * dm;
        } else if (x > xPeak) {
          const d = Math.max(0, Math.min(1, (x - xPeak) / spanR));
          let dm = mobius(d, kR);
          if (rp > 1e-4) {
            const env = Math.pow(Math.sin(Math.PI * d), 1.25);
            const wX = 0.55 * Math.sin(Math.PI * fR1 * d + phR1) + 0.30 * Math.sin(Math.PI * fR2 * d + phR2) + 0.15 * Math.sin(Math.PI * fR3 * d + phR3);
            dm = Math.max(0, Math.min(1, dm + 0.022 * rp * wX * env));
          }
          xSrc = xPeak + spanR * dm;
        }
        const base = y0 + (y1 - y0) * tGrid[k];
        outY[i] = base + sampleRelAtX(xSrc);
      }

      // 实测微起伏纵向叠加 + 轻度离散折角感（峰顶与两端包络严格为 0，陡坡与缓坡均清晰自然）
      if (rp > 1e-4) {
        const warpedY = new Float64Array(len);
        for (let k = 0; k < len; k++) warpedY[k] = outY[idxStart + k];

        const chordStep = Math.max(2, Math.min(5, Math.round(len / 14)));
        const polyMix = Math.min(0.65, 0.28 * rp);
        for (let k = 1; k < len - 1; k++) {
          if (k === kPeak) continue;
          const i = idxStart + k;
          if (Number.isNaN(warpedY[k])) continue;
          const x = xArr[i];
          const isLeft = x < xPeak;
          const d = isLeft
            ? Math.max(0, Math.min(1, (xPeak - x) / spanL))
            : Math.max(0, Math.min(1, (x - xPeak) / spanR));
          const env = Math.pow(Math.sin(Math.PI * d), 1.25);
          if (env < 1e-5) continue;

          const base = y0 + (y1 - y0) * tGrid[k];
          const relCur = warpedY[k] - base;
          const normH = Math.max(0, Math.min(1, Math.abs(relCur) / peakAbs));
          // 混合幅值尺度：避免陡峭下降沿因 relCur 衰减过快而失去微起伏感
          const effAmp = (0.5 * Math.abs(relCur) + 0.5 * peakAbs * Math.sqrt(normH)) * (relCur >= 0 ? 1 : -1);
          const wave = isLeft
            ? (0.55 * Math.sin(Math.PI * fL1 * d + phL1 + 0.7) + 0.30 * Math.sin(Math.PI * fL2 * d + phL2 + 1.1) + 0.15 * Math.sin(Math.PI * fL3 * d + phL3))
            : (0.55 * Math.sin(Math.PI * fR1 * d + phR1 + 0.7) + 0.30 * Math.sin(Math.PI * fR2 * d + phR2 + 1.1) + 0.15 * Math.sin(Math.PI * fR3 * d + phR3));
          const microJitter = (prng(seed * 31.7 + k * 7.13) * 2 - 1) * 0.004 * peakAbs * rp * env;

          let yBase = warpedY[k];
          if (len >= 10 && chordStep >= 2) {
            const k0 = Math.max(0, Math.floor(k / chordStep) * chordStep);
            const k1 = Math.min(len - 1, k0 + chordStep);
            if (k1 > k0 && k0 !== kPeak && k1 !== kPeak && !(k0 < kPeak && k1 > kPeak)) {
              const frac = (k - k0) / (k1 - k0);
              const yChord = warpedY[k0] + (warpedY[k1] - warpedY[k0]) * frac;
              yBase = warpedY[k] * (1 - polyMix * env) + yChord * (polyMix * env);
            }
          }
          outY[i] = yBase + effAmp * (0.022 * rp * wave * env) + microJitter;
        }
      }
      return outY;
    }

    function generateSyntheticCurveData(xArr, yArr, zones, peakRsdPct = 2.0, shiftXMax = 0, baseNoisePct = 0.8, opts = {}) {
      const n = yArr.length;
      const outX = new Float64Array(xArr);
      let outY = new Float64Array(yArr);
      if (n < 3) return { curX: outX, curY: outY };

      const randn = () => {
        let u = 0, v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      };
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const smooth3 = t => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

      let yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i < n; i++) if (!Number.isNaN(yArr[i])) { if (yArr[i] < yMin) yMin = yArr[i]; if (yArr[i] > yMax) yMax = yArr[i]; }
      const ySpan = Math.max(yMax - yMin, 1e-12);
      const fwhmDeltaPct = Number.isFinite(opts?.fwhmDeltaPct) ? clamp(opts.fwhmDeltaPct, -40, 40) : 0;
      const skewDeltaPct = Number.isFinite(opts?.skewDeltaPct) ? clamp(opts.skewDeltaPct, -45, 45) : 0;
      const zList = Array.isArray(zones) ? zones : [];

      // 1) 框选峰区：互斥半峰宽/左右拖尾重映射 + 细微两翼曲率微差 + 峰高波动 + 可选峰位微漂
      for (const z of zList) {
        const { idxStart, idxEnd } = findIndexRangeByX(outX, z.xMin, z.xMax);
        if (idxStart < 0 || idxEnd <= idxStart + 1) continue;
        const len = idxEnd - idxStart + 1;

        // 1a) 半峰宽与左右拖尾分侧重映射（复用 computePeakSymmetryWarp，严格保峰位/峰高与基线两端）
        if (len >= 4 && (Math.abs(fwhmDeltaPct) > 1e-3 || Math.abs(skewDeltaPct) > 1e-3)) {
          outY = computePeakSymmetryWarp(outX, outY, idxStart, idxEnd, 100 + fwhmDeltaPct, skewDeltaPct);
        }

        const y0 = outY[idxStart], y1 = outY[idxEnd], x0 = outX[idxStart], dxSpan = (outX[idxEnd] - x0) || 1;
        const tGrid = new Float64Array(len);
        const rel = new Float64Array(len);
        let kPeak = Math.floor(len / 2), peakAbs = -1;
        for (let k = 0; k < len; k++) {
          const i = idxStart + k;
          const t = clamp((outX[i] - x0) / dxSpan, 0, 1);
          tGrid[k] = t;
          const r = Number.isNaN(outY[i]) ? 0 : (outY[i] - (y0 + (y1 - y0) * t));
          rel[k] = r;
          if (Math.abs(r) > peakAbs) { peakAbs = Math.abs(r); kPeak = k; }
        }
        const tPeak = clamp(tGrid[kPeak], 0.12, 0.88);
        const warpedRel = new Float64Array(rel);

        // 轻量两翼弧度微扰（消除多峰区单调感，峰顶与两端严格为 0）
        const flankScale = Math.min(0.06, (Math.abs(fwhmDeltaPct) + Math.abs(skewDeltaPct)) * 0.0012);
        if (flankScale > 1e-4 && len >= 5 && peakAbs > 1e-15) {
          const cLeft = clamp(randn(), -1.4, 1.4) * flankScale;
          const cRight = clamp(randn(), -1.4, 1.4) * flankScale;
          for (let k = 1; k < len - 1; k++) {
            const t = tGrid[k];
            const flankRaw = t < tPeak ? Math.sin(Math.PI * (t / tPeak)) : Math.sin(Math.PI * ((t - tPeak) / (1 - tPeak)));
            const flankEnv = Math.pow(Math.max(0, flankRaw), 1.6);
            warpedRel[k] = rel[k] * (1 + (t < tPeak ? cLeft : cRight) * flankEnv);
          }
        }

        // 1b) 峰高幅值波动（优先使用外部解耦槽位 ampUnit，保证同组高低分布并围绕原峰居中）
        const ampUnit = Number.isFinite(opts?.ampUnit) ? clamp(opts.ampUnit + clamp(randn(), -1, 1) * 0.06, -2.2, 2.2) : clamp(randn(), -2.2, 2.2);
        const ampFactor = ampUnit * (Math.max(0, peakRsdPct) / 100);
        const edge = Math.min(4, Math.max(1, Math.floor(len * 0.15)));
        for (let k = 0; k < len; k++) {
          const i = idxStart + k;
          if (Number.isNaN(outY[i])) continue;
          const base = y0 + (y1 - y0) * tGrid[k];
          const env = Math.min(k < edge ? smooth3(k / edge) : 1, (len - 1 - k) < edge ? smooth3((len - 1 - k) / edge) : 1);
          outY[i] = base + warpedRel[k] * (1 + ampFactor * env);
        }
        if (shiftXMax > 0) {
          const shiftX = (Number.isFinite(opts?.shiftUnit) ? clamp(opts.shiftUnit, -1, 1) : (Math.random() * 2 - 1)) * shiftXMax;
          if (Math.abs(shiftX) > 1e-15) outY = computeLocalPeakShift(outX, outY, idxStart, idxEnd, shiftX, 'linear');
        }
      }

      // 2) 全曲线平滑基线分离（支持跨度%与 nA/μA/A 绝对带宽；宽窗或无峰空白模式自动切换等幅平稳多频过程，避免边缘翘尾绑架）
      const baseUnit = opts?.baseUnit || 'pct';
      const rawSep = Math.max(0, Number(baseNoisePct) || 0);
      const unitScale = baseUnit === 'nA' ? 1e-9 : (baseUnit === 'uA' ? 1e-6 : (baseUnit === 'A' ? 1 : 0));
      let maxBand = 0;
      if (baseUnit === 'pct') {
        const sepPct = Math.min(5, rawSep);
        const refSpan = (Number.isFinite(opts?.refSpan) && opts.refSpan > 1e-12) ? opts.refSpan : ySpan;
        maxBand = refSpan * (sepPct / 100);
      } else {
        maxBand = rawSep * unitScale;
      }
      if (maxBand > 0) {
        const xSpanAbs = Math.abs((outX[n - 1] || 0) - (outX[0] || 0));
        const isWideOrBlank = (zList.length === 0) || (xSpanAbs > 1.5) || (baseUnit !== 'pct');
        const slotCount = Number(opts?.slotCount) || 0;
        const slotIndex = Number(opts?.slotIndex);
        let dcOff;
        if (slotCount > 1 && Number.isInteger(slotIndex) && slotIndex >= 0 && slotIndex < slotCount) {
          const slotCenter = -0.65 + ((slotIndex + 0.5) / slotCount) * 1.3;
          dcOff = slotCenter + (Math.random() * 2 - 1) * (0.55 / slotCount);
        } else {
          dcOff = clamp(randn(), -1.5, 1.5) * 0.45;
        }

        const waveFrac = clamp((Number.isFinite(opts?.baseWavePct) ? opts.baseWavePct : 45) / 100, 0, 1);
        let xMinPhys = Infinity, xMaxPhys = -Infinity;
        for (let i = 0; i < n; i++) {
          if (Number.isFinite(outX[i])) { if (outX[i] < xMinPhys) xMinPhys = outX[i]; if (outX[i] > xMaxPhys) xMaxPhys = outX[i]; }
        }
        const xSpanPhys = Math.max(xMaxPhys - xMinPhys, 1e-12);
        if (isWideOrBlank) {
          // 物理电位网格解耦采样 (v6.13.1)：无论曲线是 200 点还是加密到 5000+ 点，波浪与微噪均按物理电位 V 均匀平滑采样，彻底杜绝高频毛边
          const freqScale = Math.max(1, Math.min(1.8, Math.sqrt(Math.max(1, xSpanAbs / 0.8))));
          const f1 = 1.15 * freqScale * (0.88 + Math.random() * 0.24);
          const f2 = 2.35 * freqScale * (0.88 + Math.random() * 0.24);
          const f3 = 3.90 * freqScale * (0.88 + Math.random() * 0.24);
          const ph1 = Math.random() * Math.PI * 2;
          const ph2 = Math.random() * Math.PI * 2;
          const ph3 = Math.random() * Math.PI * 2;
          const gridNodes = Math.max(24, Math.min(260, Math.round(xSpanPhys / 0.012) + 1));
          const gridNoise = new Float64Array(gridNodes);
          for (let g = 0; g < gridNodes; g++) gridNoise[g] = clamp(randn(), -1.5, 1.5);
          const smoothGrid = new Float64Array(gridNodes);
          for (let g = 0; g < gridNodes; g++) {
            smoothGrid[g] = (g > 0 && g < gridNodes - 1) ? (0.25 * gridNoise[g - 1] + 0.5 * gridNoise[g] + 0.25 * gridNoise[g + 1]) : gridNoise[g];
          }
          const dcW = 0.85 - 0.55 * waveFrac;
          const waveW = 1.25 * waveFrac;
          const noiseW = 0.055 * (0.4 + 0.6 * waveFrac);
          for (let i = 0; i < n; i++) {
            if (Number.isNaN(outY[i])) continue;
            const u = Number.isFinite(outX[i]) ? clamp((outX[i] - xMinPhys) / xSpanPhys, 0, 1) : (i / Math.max(1, n - 1));
            const naturalWave = 0.48 * Math.cos(Math.PI * f1 * u + ph1)
              + 0.34 * Math.sin(Math.PI * f2 * u + ph2)
              + 0.18 * Math.cos(Math.PI * f3 * u + ph3);
            const gp = u * (gridNodes - 1);
            const g0 = Math.min(gridNodes - 1, Math.floor(gp));
            const g1 = Math.min(gridNodes - 1, g0 + 1);
            const frac = gp - g0;
            const cosT = 0.5 * (1 - Math.cos(Math.PI * frac));
            const fineNoise = smoothGrid[g0] * (1 - cosT) + smoothGrid[g1] * cosT;
            const rawOff = dcW * dcOff + waveW * naturalWave + noiseW * fineNoise;
            outY[i] += maxBand * Math.tanh(rawOff);
          }
        } else {
          const slope = clamp(randn(), -1.8, 1.8) * 0.42 * (0.3 + 0.9 * waveFrac);
          const bend1 = clamp(randn(), -1.6, 1.6) * 0.32 * (0.2 + 1.1 * waveFrac);
          const bend2 = clamp(randn(), -1.6, 1.6) * 0.18 * (0.2 + 1.1 * waveFrac);
          const f1 = 1.1 + Math.random() * 0.45, f2 = 2.1 + Math.random() * 0.65;
          const ph1 = Math.random() * Math.PI * 2, ph2 = Math.random() * Math.PI * 2;
          for (let i = 0; i < n; i++) {
            if (Number.isNaN(outY[i])) continue;
            const u = Number.isFinite(outX[i]) ? clamp((outX[i] - xMinPhys) / xSpanPhys, 0, 1) : (i / Math.max(1, n - 1));
            const rawOff = dcOff + slope * (u - 0.5)
              + bend1 * Math.sin(Math.PI * f1 * u + ph1)
              + bend2 * Math.cos(Math.PI * f2 * u + ph2);
            outY[i] += maxBand * Math.tanh(rawOff);
          }
        }
      }
      return { curX: outX, curY: outY };
    }

    /** 在曲线 (xArr, yArr) 上精确线性插值求指定电位 targetX 处的电流 Y 值（支持递增与递减电位轴） */
    function interpolateYAtX(xArr, yArr, targetX) {
      const n = xArr ? xArr.length : 0;
      if (n < 2 || !Number.isFinite(targetX)) return NaN;
      let bestLo = -1, bestHi = -1;
      for (let i = 0; i < n - 1; i++) {
        const x0 = xArr[i], x1 = xArr[i + 1];
        if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;
        if ((x0 <= targetX && targetX <= x1) || (x1 <= targetX && targetX <= x0)) {
          bestLo = i; bestHi = i + 1; break;
        }
      }
      if (bestLo < 0) return NaN;
      const x0 = xArr[bestLo], x1 = xArr[bestHi], y0 = yArr[bestLo], y1 = yArr[bestHi];
      if (!Number.isFinite(y0) || !Number.isFinite(y1)) return NaN;
      const dx = x1 - x0;
      if (Math.abs(dx) < 1e-15) return y0;
      const t = (targetX - x0) / dx;
      return y0 + (y1 - y0) * t;
    }

    /** 宽窗空白多目标平稳批次生成：多组候选筛优，确保所有关注目标电位处的 σ(Ep) 互不相同且稳定落在合理同量级窗口内 */
    function generateBoundedBlankBatch(baseS, cnt, baseSepVal, baseUnit, targetEps, refSpan, baseWavePct = 45) {
      const makeShuffled = n => { const a = Array.from({ length: n }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const validEps = (targetEps || []).filter(ep => Number.isFinite(interpolateYAtX(baseS.curX, baseS.curY, ep)));
      const trials = (validEps.length >= 2 && cnt >= 2 && baseSepVal > 0) ? 18 : 1;
      let bestBatch = null, bestScore = Infinity;
      for (let tr = 0; tr < trials; tr++) {
        const slots = makeShuffled(cnt);
        const batch = [];
        for (let k = 0; k < cnt; k++) {
          batch.push(generateSyntheticCurveData(baseS.curX, baseS.curY, [], 0, 0, baseSepVal, { baseUnit, baseWavePct, slotIndex: slots[k], slotCount: cnt, refSpan }));
        }
        if (trials === 1) return batch;
        const sigmas = [];
        for (const ep of validEps) {
          const vals = [interpolateYAtX(baseS.curX, baseS.curY, ep)];
          for (const g of batch) vals.push(interpolateYAtX(g.curX, g.curY, ep));
          const st = computeSampleStats(vals.filter(Number.isFinite));
          if (st && st.sigma > 0) sigmas.push(st.sigma);
        }
        if (sigmas.length < 2) return batch;
        const mn = Math.min(...sigmas), mx = Math.max(...sigmas);
        const ratio = mx / Math.max(mn, 1e-18);
        // 惩罚过大落差（希望不同目标电位有自然差异但 ratio 尽量贴近 1.15~1.55）
        const score = Math.abs(ratio - 1.32) + (ratio > 1.75 ? (ratio - 1.75) * 4 : 0) + (ratio < 1.05 ? 0.5 : 0);
        if (score < bestScore) { bestScore = score; bestBatch = batch; }
      }
      return bestBatch;
    }

    function computeLocalPeakShift(xArr, yArr, idxStart, idxEnd, shiftX, baseMethod) {
      const n = yArr.length, outY = new Float64Array(yArr);
      if (idxEnd <= idxStart || Math.abs(shiftX) < 1e-15) return outY;
      const base = computePeakErase(xArr, yArr, idxStart, idxEnd, baseMethod, 6, false);
      const len = idxEnd - idxStart + 1, peakX = new Float64Array(len), peakDelta = new Float64Array(len);
      for (let k = 0; k < len; k++) { peakX[k] = xArr[idxStart + k]; peakDelta[k] = yArr[idxStart + k] - base[k]; outY[idxStart + k] = base[k]; }
      // 边界 C1 五次平滑羽化（消除单峰挪位后新峰脚处出现硬折角）
      const smooth5 = u => { const c = Math.max(0, Math.min(1, u)); return c * c * c * (c * (6 * c - 15) + 10); };
      const fadeLen = Math.min(5, Math.max(2, Math.floor(len * 0.12)));
      peakDelta[0] = 0; peakDelta[len - 1] = 0;
      for (let k = 1; k < fadeLen && k < len - 1; k++) {
        const w = smooth5(k / fadeLen);
        peakDelta[k] *= w;
        if (len - 1 - k > k) peakDelta[len - 1 - k] *= w;
      }
      const xMinPeak = Math.min(peakX[0], peakX[len - 1]), xMaxPeak = Math.max(peakX[0], peakX[len - 1]), asc = peakX[len - 1] >= peakX[0];
      let peakMaxAbs = 0;
      for (let k = 0; k < len; k++) if (Math.abs(peakDelta[k]) > peakMaxAbs) peakMaxAbs = Math.abs(peakDelta[k]);
      const shiftedMask = new Uint8Array(n);
      const addedDelta = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const xSrc = xArr[i] - shiftX; if (xSrc < xMinPeak || xSrc > xMaxPeak) continue;
        let lo = 0, hi = len - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if ((asc && peakX[mid] <= xSrc) || (!asc && peakX[mid] >= xSrc)) lo = mid; else hi = mid; }
        const t = Math.max(0, Math.min(1, (xSrc - peakX[lo]) / ((peakX[hi] - peakX[lo]) || 1)));
        const dVal = peakDelta[lo] + (peakDelta[hi] - peakDelta[lo]) * t;
        outY[i] += dVal;
        addedDelta[i] = dVal;
        shiftedMask[i] = 1;
      }
      // 对新峰脚落位边缘（仅限高度 <12% 峰高的底部衔接点）做轻度 3 点圆角过渡，绝不碰峰顶与峰腰
      if (peakMaxAbs > 1e-15) {
        const edgeIdxs = [];
        for (let i = 1; i < n - 1; i++) {
          const isFootEdge = (shiftedMask[i] && (!shiftedMask[i - 1] || !shiftedMask[i + 1]))
            || (!shiftedMask[i] && (shiftedMask[i - 1] || shiftedMask[i + 1]));
          if (isFootEdge && Math.abs(addedDelta[i]) < peakMaxAbs * 0.12) edgeIdxs.push(i);
        }
        const snapY = new Float64Array(outY);
        for (const i of edgeIdxs) {
          if (!Number.isNaN(snapY[i - 1]) && !Number.isNaN(snapY[i]) && !Number.isNaN(snapY[i + 1])) {
            outY[i] = 0.22 * snapY[i - 1] + 0.56 * snapY[i] + 0.22 * snapY[i + 1];
          }
        }
      }
      return outY;
    }

    /** 多峰同步挪位：一次性提取所有不重叠峰区的原位基线与纯峰高，再同时平移叠加，避免多峰依次挪动互相干扰 */
    function computeMultiPeakShift(xArr, yArr, ranges, shiftX, baseMethod) {
      const n = yArr.length, outY = new Float64Array(yArr);
      if (!Array.isArray(ranges) || ranges.length === 0 || Math.abs(shiftX) < 1e-15) return outY;
      // 过滤并按索引升序合并重叠区间
      const sorted = ranges
        .filter(r => r && r.idxEnd > r.idxStart && r.idxStart >= 0 && r.idxEnd < n)
        .map(r => ({ idxStart: r.idxStart, idxEnd: r.idxEnd }))
        .sort((a, b) => a.idxStart - b.idxStart);
      if (sorted.length === 0) return outY;
      const merged = [sorted[0]];
      for (let i = 1; i < sorted.length; i++) {
        const prev = merged[merged.length - 1], cur = sorted[i];
        if (cur.idxStart <= prev.idxEnd) prev.idxEnd = Math.max(prev.idxEnd, cur.idxEnd);
        else merged.push(cur);
      }
      if (merged.length === 1) {
        return computeLocalPeakShift(xArr, yArr, merged[0].idxStart, merged[0].idxEnd, shiftX, baseMethod);
      }
      const smooth5 = u => { const c = Math.max(0, Math.min(1, u)); return c * c * c * (c * (6 * c - 15) + 10); };
      const extracted = [];
      let globalPeakMaxAbs = 0;
      for (const r of merged) {
        const base = computePeakErase(xArr, yArr, r.idxStart, r.idxEnd, baseMethod, 6, false);
        const len = r.idxEnd - r.idxStart + 1;
        const peakX = new Float64Array(len), peakDelta = new Float64Array(len);
        for (let k = 0; k < len; k++) {
          peakX[k] = xArr[r.idxStart + k];
          peakDelta[k] = yArr[r.idxStart + k] - base[k];
          outY[r.idxStart + k] = base[k];
        }
        const fadeLen = Math.min(5, Math.max(2, Math.floor(len * 0.12)));
        peakDelta[0] = 0; peakDelta[len - 1] = 0;
        for (let k = 1; k < fadeLen && k < len - 1; k++) {
          const w = smooth5(k / fadeLen);
          peakDelta[k] *= w;
          if (len - 1 - k > k) peakDelta[len - 1 - k] *= w;
        }
        let maxAbs = 0;
        for (let k = 0; k < len; k++) if (Math.abs(peakDelta[k]) > maxAbs) maxAbs = Math.abs(peakDelta[k]);
        if (maxAbs > globalPeakMaxAbs) globalPeakMaxAbs = maxAbs;
        extracted.push({
          peakX, peakDelta, len, maxAbs,
          xMinPeak: Math.min(peakX[0], peakX[len - 1]),
          xMaxPeak: Math.max(peakX[0], peakX[len - 1]),
          asc: peakX[len - 1] >= peakX[0]
        });
      }
      const shiftedMask = new Uint8Array(n);
      const addedDelta = new Float64Array(n);
      for (const pk of extracted) {
        for (let i = 0; i < n; i++) {
          const xSrc = xArr[i] - shiftX;
          if (xSrc < pk.xMinPeak || xSrc > pk.xMaxPeak) continue;
          let lo = 0, hi = pk.len - 1;
          while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if ((pk.asc && pk.peakX[mid] <= xSrc) || (!pk.asc && pk.peakX[mid] >= xSrc)) lo = mid; else hi = mid;
          }
          const t = Math.max(0, Math.min(1, (xSrc - pk.peakX[lo]) / ((pk.peakX[hi] - pk.peakX[lo]) || 1)));
          const dVal = pk.peakDelta[lo] + (pk.peakDelta[hi] - pk.peakDelta[lo]) * t;
          outY[i] += dVal;
          addedDelta[i] += dVal;
          shiftedMask[i] = 1;
        }
      }
      if (globalPeakMaxAbs > 1e-15) {
        const edgeIdxs = [];
        for (let i = 1; i < n - 1; i++) {
          const isFootEdge = (shiftedMask[i] && (!shiftedMask[i - 1] || !shiftedMask[i + 1]))
            || (!shiftedMask[i] && (shiftedMask[i - 1] || shiftedMask[i + 1]));
          if (isFootEdge && Math.abs(addedDelta[i]) < globalPeakMaxAbs * 0.12) edgeIdxs.push(i);
        }
        const snapY = new Float64Array(outY);
        for (const i of edgeIdxs) {
          if (!Number.isNaN(snapY[i - 1]) && !Number.isNaN(snapY[i]) && !Number.isNaN(snapY[i + 1])) {
            outY[i] = 0.22 * snapY[i - 1] + 0.56 * snapY[i] + 0.22 * snapY[i + 1];
          }
        }
      }
      return outY;
    }

    /** 斜基线保形峰高缩放（与 LOD 联动同源算法，升级支持左右不等高斜基线 + sin² C1 羽化零台阶） */
    function computeConformalPeakScale(xArr, yArr, idxStart, idxEnd, scaleFactor) {
      const n = yArr.length, outY = new Float64Array(yArr);
      if (idxStart < 0 || idxEnd >= n || idxEnd <= idxStart + 1) return outY;
      const k = Math.max(0.05, Math.min(6.0, Number(scaleFactor) || 1));
      if (Math.abs(k - 1) < 1e-12) return outY;
      const xL = xArr[idxStart], xR = xArr[idxEnd];
      const yL = yArr[idxStart], yR = yArr[idxEnd];
      const hasXSpan = Number.isFinite(xL) && Number.isFinite(xR) && Math.abs(xR - xL) > 1e-15;
      const len = idxEnd - idxStart;
      for (let i = idxStart; i <= idxEnd; i++) {
        const orig = yArr[i];
        if (Number.isNaN(orig)) continue;
        const u = (i - idxStart) / len;
        const t = hasXSpan ? ((xArr[i] - xL) / (xR - xL)) : u;
        const baseY = (Number.isFinite(yL) && Number.isFinite(yR)) ? (yL + (yR - yL) * t) : (Number.isFinite(yL) ? yL : (Number.isFinite(yR) ? yR : 0));
        const w = Math.sin(Math.PI * u);
        const wSmooth = w * w;
        outY[i] = baseY + (orig - baseY) * ((1 - wSmooth) + wSmooth * k);
      }
      return outY;
    }

    function computeSlopeBaselineAt(xArr, yArr, idxStart, idxEnd, idx) {
      const xL = xArr[idxStart], xR = xArr[idxEnd], yL = yArr[idxStart], yR = yArr[idxEnd];
      const len = Math.max(1, idxEnd - idxStart);
      const t = (Number.isFinite(xL) && Number.isFinite(xR) && Math.abs(xR - xL) > 1e-15)
        ? ((xArr[idx] - xL) / (xR - xL)) : ((idx - idxStart) / len);
      return (Number.isFinite(yL) && Number.isFinite(yR)) ? (yL + (yR - yL) * t) : (Number.isFinite(yL) ? yL : (Number.isFinite(yR) ? yR : 0));
    }

    function estimateSlope(xArr, yArr, i0, i1) {
      if (i1 <= i0) return 0; let sx = 0, sy = 0, sxx = 0, sxy = 0, cnt = 0;
      for (let i = i0; i <= i1; i++) { if (Number.isNaN(xArr[i]) || Number.isNaN(yArr[i])) continue; sx += xArr[i]; sy += yArr[i]; sxx += xArr[i] * xArr[i]; sxy += xArr[i] * yArr[i]; cnt++; }
      const d = cnt * sxx - sx * sx; return (cnt < 2 || Math.abs(d) < 1e-18) ? 0 : (cnt * sxy - sx * sy) / d;
    }
    function fitQuadratic(uArr, yArr) {
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
      for (let i = 0; i < uArr.length; i++) { const u = uArr[i], y = yArr[i]; if (Number.isNaN(u) || Number.isNaN(y)) continue; const u2 = u * u; s0++; s1 += u; s2 += u2; s3 += u2 * u; s4 += u2 * u2; t0 += y; t1 += u * y; t2 += u2 * y; }
      return s0 < 3 ? null : solve3x3([[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], [t0, t1, t2]);
    }
    function solve3x3(A, b) {
      const M = A.map((row, i) => [...row, b[i]]);
      for (let col = 0; col < 3; col++) {
        let p = col; for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[p][col])) p = r;
        if (Math.abs(M[p][col]) < 1e-14) return null;
        [M[col], M[p]] = [M[p], M[col]];
        const div = M[col][col]; for (let c = col; c < 4; c++) M[col][c] /= div;
        for (let r = 0; r < 3; r++) { if (r === col) continue; const f = M[r][col]; for (let c = col; c < 4; c++) M[r][c] -= f * M[col][c]; }
      }
      return [M[0][3], M[1][3], M[2][3]];
    }
    function estimateLocalNoise(yArr, leftIdx, rightIdx, span) {
      const diffs = [];
      const add = (a, b) => { for (let i = a; i < b; i++) if (!Number.isNaN(yArr[i]) && !Number.isNaN(yArr[i + 1])) diffs.push(yArr[i + 1] - yArr[i]); };
      add(Math.max(0, leftIdx - span), leftIdx); add(rightIdx, Math.min(yArr.length - 1, rightIdx + span));
      if (diffs.length < 2) return 0;
      const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      return Math.sqrt(diffs.reduce((a, b) => a + (b - mean) ** 2, 0) / diffs.length) / Math.SQRT2;
    }
    function brushWeight(dist, radius, kernel) {
      const r = Math.max(1e-12, radius);
      if (dist > r) return 0;
      const u = dist / r;
      if (kernel === 'gaussian') {
        const edge = Math.exp(-0.5 * 2.2 ** 2);
        return Math.max(0, (Math.exp(-0.5 * (u * 2.2) ** 2) - edge) / (1 - edge));
      }
      return kernel === 'cosine' ? 0.5 * (1 + Math.cos(Math.PI * u)) : (1 - u);
    }
    /** 区间 C1 平滑平台窗：两端各 22% 做五次 smoothstep 羽化，中间 56% 为 1.0，确保框外绝对不动且两端零折角 */
    function regionPlateauWeight(u) {
      if (u <= 0 || u >= 1) return 0;
      const smooth5 = t => { const c = Math.max(0, Math.min(1, t)); return c * c * c * (c * (6 * c - 15) + 10); };
      const edge = 0.22;
      if (u < edge) return smooth5(u / edge);
      if (u > 1 - edge) return smooth5((1 - u) / edge);
      return 1;
    }
    /** 局部区间推拉（框外严格锁死，框内 C1 平台窗平滑位移） */
    function computeRegionPushPull(yArr, idxStart, idxEnd, deltaY) {
      const n = yArr.length, outY = new Float64Array(yArr);
      if (idxStart < 0 || idxEnd >= n || idxEnd <= idxStart + 1 || Math.abs(deltaY) < 1e-18) return outY;
      const len = idxEnd - idxStart;
      for (let i = idxStart; i <= idxEnd; i++) {
        if (Number.isNaN(yArr[i])) continue;
        const w = regionPlateauWeight((i - idxStart) / len);
        outY[i] = yArr[i] + deltaY * w;
      }
      return outY;
    }
    /** 局部区间平滑贴合至参考曲线（框外严格锁死，框内按 strength × C1 窗向参考曲线插值高度靠拢） */
    function computeRegionFitToRef(xArr, yArr, refX, refY, idxStart, idxEnd, strength) {
      const n = yArr.length, outY = new Float64Array(yArr);
      const s = Math.max(0, Math.min(1, Number(strength) || 0));
      if (idxStart < 0 || idxEnd >= n || idxEnd <= idxStart + 1 || s <= 1e-9 || !refX || !refY) return outY;
      const len = idxEnd - idxStart;
      for (let i = idxStart; i <= idxEnd; i++) {
        if (Number.isNaN(yArr[i]) || Number.isNaN(xArr[i])) continue;
        const yRef = interpolateYAtX(refX, refY, xArr[i]);
        if (!Number.isFinite(yRef)) continue;
        const w = regionPlateauWeight((i - idxStart) / len);
        outY[i] = yArr[i] + s * w * (yRef - yArr[i]);
      }
      return outY;
    }

    /** 衔接合并核心算法 (v6.8.0)：单段偏移计算（整体上下移 / 保峰强移基线）+ 接缝状态检测 + 3 种合并引擎 */
    function getMergeSegmentShiftedXY(seg) {
      const n = seg.origX.length;
      const outX = new Float64Array(n), outY = new Float64Array(n);
      const dx = Number(seg.dx) || 0, dy = Number(seg.dy) || 0;
      for (let i = 0; i < n; i++) outX[i] = seg.origX[i] + dx;
      if (Math.abs(dy) < 1e-18 || n < 2) {
        for (let i = 0; i < n; i++) outY[i] = seg.origY[i] + dy;
        return { x: outX, y: outY };
      }
      if (seg.yMode === 'keep_peak' && n >= 3) {
        const xL = seg.origX[0], xR = seg.origX[n - 1], yL = seg.origY[0], yR = seg.origY[n - 1];
        const xSpan = xR - xL;
        const baseAt = i => {
          const t = Math.abs(xSpan) > 1e-15 ? ((seg.origX[i] - xL) / xSpan) : (i / (n - 1));
          return yL + (yR - yL) * t;
        };
        let peakIdx = 0, maxDev = -1;
        for (let i = 0; i < n; i++) {
          const dev = Math.abs(seg.origY[i] - baseAt(i));
          if (!Number.isNaN(dev) && dev > maxDev) { maxDev = dev; peakIdx = i; }
        }
        const hPeak = seg.origY[peakIdx] - baseAt(peakIdx);
        if (Math.abs(hPeak) > 1e-15) {
          for (let i = 0; i < n; i++) {
            const b = baseAt(i);
            const r = Math.max(0, Math.min(1, (seg.origY[i] - b) / hPeak));
            outY[i] = seg.origY[i] + (1 - r) * dy;
          }
          return { x: outX, y: outY };
        }
      }
      for (let i = 0; i < n; i++) outY[i] = seg.origY[i] + dy;
      return { x: outX, y: outY };
    }

    function evaluateMergeSeams(segments) {
      if (!Array.isArray(segments) || segments.length === 0) return { ordered: [], seams: [] };
      const ordered = segments.map(seg => {
        const shifted = getMergeSegmentShiftedXY(seg);
        const x0 = shifted.x[0], x1 = shifted.x[shifted.x.length - 1];
        const avgStep = shifted.x.length > 1 ? Math.abs(x1 - x0) / (shifted.x.length - 1) : 0.005;
        return { seg, x: shifted.x, y: shifted.y, xMin: Math.min(x0, x1), xMax: Math.max(x0, x1), avgStep };
      }).sort((a, b) => a.xMin - b.xMin);
      const seams = [];
      for (let k = 0; k < ordered.length - 1; k++) {
        const A = ordered[k], B = ordered[k + 1];
        const gap = B.xMin - A.xMax;
        const tol = Math.max(1e-6, Math.max(A.avgStep, B.avgStep) * 1.6);
        const status = Math.abs(gap) <= tol ? 'ok' : (gap < -tol ? 'overlap' : 'gap');
        seams.push({ idxA: k, idxB: k + 1, xAEnd: A.xMax, xBStart: B.xMin, gap, tol, status });
      }
      return { ordered, seams };
    }

    function pchipEvalSegment(x0, y0, m0, x1, y1, m1, x) {
      const h = x1 - x0;
      if (Math.abs(h) < 1e-18) return 0.5 * (y0 + y1);
      const t = Math.max(0, Math.min(1, (x - x0) / h));
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
    }

    function computeMergedCurve(segments, smoothMode = 'raw', blendWidth = 0.03) {
      const { ordered, seams } = evaluateMergeSeams(segments);
      if (ordered.length === 0) return { x: new Float64Array(0), y: new Float64Array(0), seams: [] };
      const smooth5 = u => { const c = Math.max(0, Math.min(1, u)); return c * c * c * (c * (6 * c - 15) + 10); };
      // 保证每段内部 X 单调递增
      const normSegs = ordered.map(item => {
        const n = item.x.length;
        if (n > 1 && item.x[n - 1] < item.x[0]) {
          const rx = new Float64Array(n), ry = new Float64Array(n);
          for (let i = 0; i < n; i++) { rx[i] = item.x[n - 1 - i]; ry[i] = item.y[n - 1 - i]; }
          return { ...item, x: rx, y: ry };
        }
        return item;
      });
      if (normSegs.length === 1) {
        return { x: Float64Array.from(normSegs[0].x), y: Float64Array.from(normSegs[0].y), seams: [] };
      }

      const outX = [], outY = [], seamCenters = [];
      for (let k = 0; k < normSegs.length; k++) {
        const cur = normSegs[k];
        const prev = k > 0 ? normSegs[k - 1] : null;
        const next = k < normSegs.length - 1 ? normSegs[k + 1] : null;
        const prevOverlapEnd = prev ? Math.min(prev.xMax, cur.xMax) : -Infinity;
        const nextOverlapStart = next ? Math.max(cur.xMin, next.xMin) : Infinity;

        // 1) 若与前段存在断层且启用了 smart/feather：用 PCHIP 保形样条补点桥接
        if (prev && smoothMode !== 'raw' && cur.xMin > prev.xMax + Math.max(prev.avgStep, cur.avgStep) * 1.2) {
          const step = Math.max(1e-6, 0.5 * (prev.avgStep + cur.avgStep));
          const gapW = cur.xMin - prev.xMax;
          const cnt = Math.min(200, Math.max(2, Math.round(gapW / step) - 1));
          const pN = prev.x.length, cN = cur.x.length;
          const m0 = pN >= 2 ? (prev.y[pN - 1] - prev.y[Math.max(0, pN - 3)]) / ((prev.x[pN - 1] - prev.x[Math.max(0, pN - 3)]) || 1) : 0;
          const m1 = cN >= 2 ? (cur.y[Math.min(cN - 1, 2)] - cur.y[0]) / ((cur.x[Math.min(cN - 1, 2)] - cur.x[0]) || 1) : 0;
          const secant = (cur.y[0] - prev.y[pN - 1]) / (gapW || 1);
          const clampM = m => (m * secant <= 0) ? 0 : Math.sign(m) * Math.min(Math.abs(m), 2.5 * Math.abs(secant));
          const cm0 = clampM(m0), cm1 = clampM(m1);
          for (let j = 1; j <= cnt; j++) {
            const xq = prev.xMax + (gapW * j) / (cnt + 1);
            outX.push(xq);
            outY.push(pchipEvalSegment(prev.xMax, prev.y[pN - 1], cm0, cur.xMin, cur.y[0], cm1, xq));
          }
          seamCenters.push(0.5 * (prev.xMax + cur.xMin));
        } else if (prev) {
          seamCenters.push(0.5 * (prev.xMax + cur.xMin));
        }

        // 2) 若与前段存在重叠区且启用了 smart/feather：在重叠区内用 C1 五次交叉淡化
        if (prev && smoothMode !== 'raw' && cur.xMin < prev.xMax) {
          const ovStart = cur.xMin, ovEnd = Math.min(prev.xMax, cur.xMax);
          const ovSpan = Math.max(1e-12, ovEnd - ovStart);
          // 先把 outX 尾部已落入重叠区的点弹出，统一由重叠淡化网格写入
          while (outX.length > 0 && outX[outX.length - 1] >= ovStart - 1e-12) { outX.pop(); outY.pop(); }
          const step = Math.max(1e-6, Math.min(prev.avgStep, cur.avgStep));
          const cnt = Math.min(300, Math.max(4, Math.round(ovSpan / step) + 1));
          for (let j = 0; j <= cnt; j++) {
            const xq = ovStart + (ovSpan * j) / cnt;
            const yA = interpolateYAtX(prev.x, prev.y, xq);
            const yB = interpolateYAtX(cur.x, cur.y, xq);
            const w = smooth5(j / cnt);
            if (Number.isFinite(yA) && Number.isFinite(yB)) {
              outX.push(xq);
              outY.push((1 - w) * yA + w * yB);
            }
          }
        }

        // 3) 写入本段非重叠主体点
        for (let i = 0; i < cur.x.length; i++) {
          const xi = cur.x[i], yi = cur.y[i];
          if (smoothMode !== 'raw' && prev && xi <= prevOverlapEnd + 1e-12) continue;
          if (smoothMode !== 'raw' && next && xi >= nextOverlapStart - 1e-12) continue;
          if (outX.length > 0 && xi <= outX[outX.length - 1] + 1e-12) continue;
          outX.push(xi); outY.push(yi);
        }
      }

      const resX = Float64Array.from(outX), resY = Float64Array.from(outY);
      // 4) 若为 feather 模式：在每个接缝中心 ±blendWidth 范围内做保峰轻度 C1 局部加权平滑
      if (smoothMode === 'feather' && resX.length >= 5) {
        const bw = Math.max(0.004, Number(blendWidth) || 0.03);
        for (const sc of seamCenters) {
          const snap = Float64Array.from(resY);
          const idxs = [];
          for (let i = 1; i < resX.length - 1; i++) {
            if (Math.abs(resX[i] - sc) <= bw) idxs.push(i);
          }
          if (idxs.length >= 3) {
            for (let pass = 0; pass < 3; pass++) {
              const curSnap = Float64Array.from(resY);
              for (const i of idxs) {
                const distRatio = Math.abs(resX[i] - sc) / bw;
                const w = smooth5(1 - distRatio) * 0.65;
                const avg = 0.25 * curSnap[i - 1] + 0.5 * curSnap[i] + 0.25 * curSnap[i + 1];
                resY[i] = curSnap[i] * (1 - w) + avg * w;
              }
            }
          }
        }
      }
      return { x: resX, y: resY, seams };
    }

    function getSortedPeakStats() {
      return [...AppState.peakStats].sort((a, b) => (a.groupOrder - b.groupOrder) || (a.seriesIdx - b.seriesIdx) || (a.uid - b.uid));
    }
    function addOrUpdateStatRecord(seriesIdx, rowIdx, groupName, groupOrder, xRange = null) {
      const s = AppState.series[seriesIdx]; if (!s || rowIdx < 0 || rowIdx >= s.curX.length) return;
      const rec = {
        uid: AppState.peakUidCounter++, groupName, groupOrder, seriesIdx, rowIdx,
        xVal: s.curX[rowIdx], yVal: s.curY[rowIdx],
        xStr: getFormattedSeriesVal(s, rowIdx, 'x'), yStr: getFormattedSeriesVal(s, rowIdx, 'y')
      };
      if (xRange && Number.isFinite(xRange.xMinSel) && Number.isFinite(xRange.xMaxSel)) {
        rec.xMinSel = xRange.xMinSel; rec.xMaxSel = xRange.xMaxSel;
      }
      AppState.peakStats.push(rec);
    }

