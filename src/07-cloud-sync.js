    /* =========================================================================
       SECTION 9: USER PREFERENCES, SAVED LOD LIBRARY & GITHUB PRIVATE GIST SYNC (v5.0)
       ========================================================================= */
    function renderSavedLodLibrary() {
      if (!dom.savedLodList) return;
      dom.lodSavedCountBadge.textContent = `${AppState.savedLods.length} 条`;
      dom.savedLodList.innerHTML = '';
      if (AppState.savedLods.length === 0) {
        dom.savedLodList.innerHTML = '<div style="font-size:11.5px;color:#64748b;padding:6px;text-align:center;">暂无已保存 LOD 记录</div>';
        return;
      }
      AppState.savedLods.forEach(rawRec => {
        const rec = normalizeSavedLodRecord(rawRec) || rawRec;
        const item = document.createElement('div');
        item.className = 'series-item';
        const lodTxt = Number.isFinite(rec.lodNm) ? formatNmNice(rec.lodNm) : ((rec.lod !== null && Number.isFinite(rec.lod)) ? `LOD=${formatScientificNice(rec.lod)} ${rec.concUnit}` : `S=${formatScientificNice(rec.slope)}`);
        const projTag = rec.projectName && rec.projectName !== '历史记录' ? ` · ${rec.projectName}` : '';
        item.innerHTML = `<span class="series-name" title="点击加载该 LOD 校准曲线 (${escapeHtml(rec.projectName || '')} / ${escapeHtml(rec.updatedAt || rec.createdAt || '')})">${escapeHtml(rec.name)}<div style="font-size:10.5px;color:#64748b;">${escapeHtml(lodTxt)} · R²=${Number(rec.r2 || 0).toFixed(4)}${escapeHtml(projTag)}</div></span><button class="btn btn-xs btn-danger" data-del-lod="${escapeHtml(rec.id)}" title="删除">删</button>`;
        item.addEventListener('click', e => {
          if (e.target.closest('[data-del-lod]')) return;
          AppState.lodRows = (rec.rows || []).map(r => ({ uid: AppState.lodUidCounter++, enabled: r.enabled !== false, conc: Number(r.conc), group: r.group || rec.analyteLabel || '', yVal: Number(r.yVal), yStr: r.yStr || String(r.yVal), sd: (r.sd !== null && r.sd !== undefined) ? Number(r.sd) : NaN, n: r.n || 0, source: r.source || rec.name }));
          AppState.lodConcUnit = rec.concUnit || 'μM';
          AppState.lodFactor = Number(rec.factor) || 3;
          AppState.lodManualSigma = (rec.sigmaUsed !== null && rec.sigmaUsed !== undefined) ? Number(rec.sigmaUsed) : NaN;
          dom.txtConcUnit.value = AppState.lodConcUnit;
          dom.selLodFactor.value = String(AppState.lodFactor);
          dom.numLodManualSigma.value = Number.isFinite(AppState.lodManualSigma) ? AppState.lodManualSigma : '';
          setWorkGroup('calc'); setMode('calc_lod');
          refreshAll();
          setStatus(`已加载 LOD 记录「${rec.name}」（共 ${AppState.lodRows.length} 点）。`);
        });
        item.querySelector('[data-del-lod]').addEventListener('click', () => {
          AppState.savedLods = AppState.savedLods.filter(x => x.id !== rec.id);
          persistSavedLods(true);
          renderSavedLodLibrary();
        });
        dom.savedLodList.appendChild(item);
      });
    }

    function collectUserPreferences() {
      const data = {};
      for (const k of USER_PREF_KEYS) data[k] = AppState[k];
      return { updatedAt: AppState.prefsUpdatedAt || Date.now(), data };
    }

    function saveUserPreferences(triggerCloud = true) {
      AppState.prefsUpdatedAt = Date.now();
      const payload = collectUserPreferences();
      try { localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload)); } catch {}
      if (triggerCloud) scheduleCloudAutoSync();
    }

    function applyUserPreferencesToUI(prefObj) {
      if (!prefObj || typeof prefObj !== 'object') return;
      const data = prefObj.data && typeof prefObj.data === 'object' ? prefObj.data : prefObj;
      if (prefObj.updatedAt) AppState.prefsUpdatedAt = Number(prefObj.updatedAt) || 0;
      for (const k of USER_PREF_KEYS) {
        if (data[k] !== undefined && data[k] !== null) AppState[k] = data[k];
      }
      // 同步回填所有 UI 控件，避免用户每次重调
      dom.interpMethodBtns.forEach(b => b.classList.toggle('active', b.dataset.interpMethod === AppState.interpMethod));
      dom.numAnchorSpan.value = String(AppState.anchorSpan);
      dom.chkKeepNoise.checked = Boolean(AppState.keepNoise);
      if (dom.selSmoothScope) dom.selSmoothScope.value = AppState.smoothScope || 'active';
      dom.rngSmoothWin.value = String(AppState.smoothWindow); dom.lblSmoothWin.textContent = String(AppState.smoothWindow);
      dom.numSmoothIter.value = String(AppState.smoothIter);
      if (dom.rngSmoothFillet) { dom.rngSmoothFillet.value = String(AppState.smoothFillet || 75); dom.lblSmoothFillet.textContent = `${AppState.smoothFillet || 75}%`; }
      dom.selSmoothDensify.value = String(AppState.smoothDensify);
      dom.peakBaseBtns.forEach(b => b.classList.toggle('active', b.dataset.peakBase === AppState.peakBaseMethod));
      if (dom.selPeakShiftScope) dom.selPeakShiftScope.value = AppState.peakShiftScope || 'active';
      if (dom.peakShiftMultiBtns) dom.peakShiftMultiBtns.forEach(b => b.classList.toggle('active', (b.dataset.peakShiftMulti === 'multi') === Boolean(AppState.peakShiftMulti)));
      dom.selPeakTiltScope.value = AppState.peakTiltScope;
      dom.selPeakTiltDensify.value = String(AppState.peakTiltDensify);
      dom.rngCompressScale.value = String(AppState.moveCompressScale); dom.lblCompressScale.textContent = `${AppState.moveCompressScale}%`;
      dom.moveAxisBtns.forEach(b => b.classList.toggle('active', b.dataset.moveAxis === AppState.moveAxis));
      if (dom.selMoveCurveScope) dom.selMoveCurveScope.value = AppState.moveCurveScope || 'active';
      if (dom.selBrushScaleScope) dom.selBrushScaleScope.value = AppState.brushScaleScope || 'active';
      updateBrushControls();
      const rPct = (AppState.brushRadiusPct >= 1 && AppState.brushRadiusPct <= 40) ? Number(AppState.brushRadiusPct) : 8;
      AppState.brushRadiusPct = rPct;
      dom.rngBrushRadius.value = String(rPct); dom.lblBrushRadius.textContent = `${rPct.toFixed(1)}%`;
      dom.brushKernelBtns.forEach(b => b.classList.toggle('active', b.dataset.brushKernel === AppState.brushKernel));
      dom.selGlobalBrushScope.value = AppState.globalBrushScope;
      dom.rngGlobalBrushSteep.value = String(AppState.globalBrushSteep); dom.lblGlobalBrushSteep.textContent = Number(AppState.globalBrushSteep).toFixed(1);
      if (!(AppState.globalBrushOuter >= 0 && AppState.globalBrushOuter <= 10)) AppState.globalBrushOuter = 2.5;
      dom.rngGlobalBrushOuter.value = String(AppState.globalBrushOuter); dom.lblGlobalBrushOuter.textContent = `${Number(AppState.globalBrushOuter).toFixed(1)}%`;
      dom.selGlobalBrushDensify.value = String(AppState.globalBrushDensify);
      dom.selBlScope.value = AppState.blScope;
      dom.blModelBtns.forEach(b => b.classList.toggle('active', b.dataset.blModel === AppState.blModel));
      dom.rngBlStrength.value = String(AppState.blStrength); dom.lblBlStrength.textContent = `${AppState.blStrength}%`;
      dom.blProtectBtns.forEach(b => b.classList.toggle('active', b.dataset.blProtect === AppState.blProtect));
      dom.blFeatherWrap.style.display = AppState.blProtect === 'lock' ? '' : 'none';
      dom.rngBlFeather.value = String(AppState.blFeather); dom.lblBlFeather.textContent = String(AppState.blFeather);
      dom.rngBlRegionRipple.value = String(AppState.blRegionRipple); dom.lblBlRegionRipple.textContent = `${Number(AppState.blRegionRipple).toFixed(2)}%`;
      dom.rngBlRegionFeather.value = String(AppState.blRegionFeather); dom.lblBlRegionFeather.textContent = String(AppState.blRegionFeather);
      dom.selBlRegionDensify.value = String(AppState.blRegionDensify);
      if (window.updateBlModeUI) window.updateBlModeUI();
      dom.chkStatAllVisible.checked = Boolean(AppState.statAllVisible);
      dom.chkShowPeakMarkers.checked = Boolean(AppState.showPeakMarkers);
      dom.numSimCount.value = String(AppState.simCount);
      dom.numSimPeakRsd.value = String(AppState.simPeakRsd);
      dom.numSimShiftX.value = String(AppState.simShiftX);
      dom.numSimFwhmSpread.value = String(AppState.simFwhmSpread);
      dom.numSimSkewSpread.value = String(AppState.simSkewSpread);
      dom.numSimBaseNoise.value = String(AppState.simBaseNoise);
      if (dom.selSimBaseUnit) dom.selSimBaseUnit.value = AppState.simBaseUnit || 'pct';
      if (dom.numSimBaseWave) dom.numSimBaseWave.value = String(AppState.simBaseWave ?? 45);
      if (dom.chkSimZoneOnlyResim) dom.chkSimZoneOnlyResim.checked = Boolean(AppState.simZoneOnlyResim);
      if (dom.numSimEpHalfWidth) dom.numSimEpHalfWidth.value = String(AppState.simAutoEpHalfWidth ?? 0.02);
      if (window.syncAutoTargetSimZones) window.syncAutoTargetSimZones(false);
      if (dom.selPeakSymScope) dom.selPeakSymScope.value = AppState.peakSymScope;
      if (dom.chkPeakSymGrad) dom.chkPeakSymGrad.checked = Boolean(AppState.peakSymGrad);
      updatePeakSymControls();
      dom.selSigmaPickMode.value = AppState.sigmaPickMode;
      dom.txtSigmaUnit.value = AppState.sigmaUnit;
      if (window.updateSigmaMultiUI) window.updateSigmaMultiUI();
      dom.selLodFactor.value = String(AppState.lodFactor);
      dom.txtConcUnit.value = AppState.lodConcUnit;
      if (dom.selLodAnalyte && AppState.lodAnalyte) dom.selLodAnalyte.value = AppState.lodAnalyte;
      if (dom.selLodTargetGrade && AppState.lodTargetGrade) dom.selLodTargetGrade.value = AppState.lodTargetGrade;
      if (dom.lodDragModeBtns) dom.lodDragModeBtns.forEach(b => b.classList.toggle('btn-primary', b.dataset.lodDragMode === AppState.lodDragMode));
      if (dom.lodFitModeBtns) dom.lodFitModeBtns.forEach(b => b.classList.toggle('active', b.dataset.lodFitMode === (AppState.lodPiecewise ? 'piecewise' : 'single')));
      if (dom.lodSplitConcWrap) dom.lodSplitConcWrap.style.display = AppState.lodPiecewise ? '' : 'none';
      if (dom.selErrScale && AppState.errBarScale != null) dom.selErrScale.value = String(AppState.errBarScale);
      if (dom.txtErrYUnit && AppState.errBarYUnit != null) dom.txtErrYUnit.value = String(AppState.errBarYUnit);
      if (typeof renderLodBenchmarkPanel === 'function') renderLodBenchmarkPanel();
      dom.chkShowOrig.checked = Boolean(AppState.showOrig);
      dom.chkShowPoints.checked = Boolean(AppState.showPoints);
      dom.chkHighlightMod.checked = Boolean(AppState.highlightMod);
      dom.chkZoomXOnly.checked = Boolean(AppState.zoomXOnly);
      if (dom.btnToggleAnnotations) {
        dom.btnToggleAnnotations.textContent = AppState.hideAnnotations ? '显示标注' : '隐藏标注';
        dom.btnToggleAnnotations.classList.toggle('btn-primary', Boolean(AppState.hideAnnotations));
      }
      if (window.updateCompareViewUI) window.updateCompareViewUI();
      dom.chkShowOrigCols.checked = Boolean(AppState.showOrigCols);
      dom.chkShowEditCols.checked = Boolean(AppState.showEditCols);
      dom.chkOnlyModified.checked = Boolean(AppState.onlyModifiedRows);
      updateMoveControls();
      if (window.updateSmoothMethodUI) window.updateSmoothMethodUI();
      if ([0, 1, 5, 10].includes(AppState.autoSaveMinutes)) setAutoSaveInterval(AppState.autoSaveMinutes, true);
    }

    /** 合并本地与云端记录（纯函数：σ/LOD 按 id 取并集不丢记录，偏好按时间戳或策略合并） */
    function mergeCloudPayload(localData, remoteData, strategy = 'merge') {
      const mergeById = (a = [], b = []) => {
        const map = new Map();
        const first = strategy === 'pull' ? b : a;
        const second = strategy === 'pull' ? a : b;
        for (const item of [...first, ...second]) {
          if (item && item.id && !map.has(item.id)) map.set(item.id, item);
        }
        return Array.from(map.values());
      };
      const localPrefs = localData.preferences || { updatedAt: 0, data: {} };
      const remotePrefs = remoteData.preferences || { updatedAt: 0, data: {} };
      let mergedPrefs;
      if (strategy === 'push') {
        mergedPrefs = { updatedAt: Math.max(localPrefs.updatedAt || 0, Date.now()), data: { ...localPrefs.data } };
      } else if (strategy === 'pull') {
        mergedPrefs = { updatedAt: remotePrefs.updatedAt || Date.now(), data: { ...(localPrefs.data || {}), ...(remotePrefs.data || {}) } };
      } else {
        const useRemote = (remotePrefs.updatedAt || 0) > (localPrefs.updatedAt || 0);
        mergedPrefs = useRemote
          ? { updatedAt: remotePrefs.updatedAt, data: { ...(localPrefs.data || {}), ...(remotePrefs.data || {}) } }
          : { updatedAt: localPrefs.updatedAt || Date.now(), data: { ...(remotePrefs.data || {}), ...(localPrefs.data || {}) } };
      }
      return {
        schema: 'wk-dataproc-cloud-v1',
        syncedAt: new Date().toISOString(),
        savedSigmas: dedupeSavedSigmas(strategy === 'push' ? [...(localData.savedSigmas || [])] : mergeById(localData.savedSigmas, remoteData.savedSigmas)),
        savedLods: sanitizeAndDedupeSavedLods(strategy === 'push' ? [...(localData.savedLods || [])] : mergeById(localData.savedLods, remoteData.savedLods)),
        lodBenchmarks: strategy === 'push' ? [...(localData.lodBenchmarks || [])] : mergeById(localData.lodBenchmarks, remoteData.lodBenchmarks),
        pendingBlankPlan: strategy === 'push' ? (localData.pendingBlankPlan || null) : (strategy === 'pull' ? (remoteData.pendingBlankPlan || localData.pendingBlankPlan || null) : (localData.pendingBlankPlan || remoteData.pendingBlankPlan || null)),
        preferences: mergedPrefs
      };
    }

    function updateCloudUI() {
      const auth = AppState.cloudAuth || {};
      const loggedIn = Boolean(auth.token && auth.user);
      dom.btnAccountMenu.textContent = loggedIn ? `● ${auth.user} ▾` : '云同步登录';
      dom.btnAccountMenu.style.color = loggedIn ? '#047857' : '';
      dom.btnAccountMenu.style.borderColor = loggedIn ? '#6ee7b7' : '';
      dom.miCloudSyncNow.style.display = loggedIn ? '' : 'none';
      dom.miCloudPush.style.display = loggedIn ? '' : 'none';
      dom.miCloudPull.style.display = loggedIn ? '' : 'none';
      dom.sepCloudLogout.style.display = loggedIn ? '' : 'none';
      dom.miCloudLogout.style.display = loggedIn ? '' : 'none';
      if (dom.btnCloudPullNow) dom.btnCloudPullNow.style.display = loggedIn ? '' : 'none';
      if (dom.btnConfirmCloudLogin) dom.btnConfirmCloudLogin.textContent = loggedIn ? '立即同步' : '验证并同步登录';
      if (dom.cloudStatusBox) {
        if (!loggedIn) {
          dom.cloudStatusBox.innerHTML = '当前状态：<strong>未登录</strong>（个人习惯参数、σ 库与 LOD 记录仅保存在本机浏览器）';
          return;
        }
        const gistLink = auth.gistId
          ? `<a href="https://gist.github.com/${encodeURIComponent(auth.user)}/${encodeURIComponent(auth.gistId)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:none;"><code>${auth.gistId.slice(0, 12)}...</code> ↗</a>`
          : '待创建';
        const sigmaHtml = AppState.savedSigmas.length === 0
          ? '<div style="color:#94a3b8;padding:2px 0;">暂无</div>'
          : AppState.savedSigmas.map(sv => `<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px dashed #e2e8f0;"><span>${sv.name}</span><span style="color:#475569;font-family:Consolas,monospace;">σ=${formatScientificNice(sv.sigma)} ${sv.unit || ''} (N=${sv.n})</span></div>`).join('');
        const lodHtml = AppState.savedLods.length === 0
          ? '<div style="color:#94a3b8;padding:2px 0;">暂无</div>'
          : AppState.savedLods.map(lv => {
              const lodStr = (lv.lod !== null && Number.isFinite(lv.lod)) ? `${formatScientificNice(lv.lod)} ${lv.concUnit || ''}` : '--';
              return `<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px dashed #e2e8f0;"><span>${lv.name}</span><span style="color:#475569;font-family:Consolas,monospace;">LOD=${lodStr} · R²=${Number(lv.r2 || 0).toFixed(4)}</span></div>`;
            }).join('');

        const labelMap = {
          hermite: '三次样条', linear: '线性', poly2: '2次多项式', poly3: '3次多项式',
          gaussian: '高斯圆润', fillet: '拐角倒圆', sg: '保峰SG', akima: '保峰样条加密', cosine: '余弦',
          whole: '整曲调平', region: '框选抹平', auto: '松手自动', align: '压平对齐',
          shift: '随基线落位', lock: '锁定原坐标', active: '当前曲线', visible: '全部可见', smooth: '分段平滑',
          both: 'XY自由', x: '仅X', y: '仅Y', box_max: '框选最高点', click_x: '定电位', click_pt: '手动点',
          single: '单点微调', lock_r2: '保R²调斜率'
        };
        const t = v => labelMap[v] || String(v);
        const onOff = b => b ? '开' : '关';
        const benchCount = Array.isArray(AppState.lodBenchmarks) ? AppState.lodBenchmarks.length : 0;

        dom.cloudStatusBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding-bottom:6px;border-bottom:1px solid var(--border);margin-bottom:6px;">
            <span>账号：<strong>${auth.user}</strong> · Gist：${gistLink}</span>
            <span style="color:#64748b;">上次同步：${auth.lastSyncAt || '尚未同步'}</span>
          </div>
          <div style="margin-bottom:6px;">
            <div style="font-weight:600;color:#1e293b;margin-bottom:2px;">① 已保存 σ 库（${AppState.savedSigmas.length} 条）</div>
            <div style="max-height:84px;overflow-y:auto;padding-left:6px;font-size:11.5px;">${sigmaHtml}</div>
          </div>
          <div style="margin-bottom:6px;">
            <div style="font-weight:600;color:#1e293b;margin-bottom:2px;">② 已保存 LOD 记录（${AppState.savedLods.length} 条） · 文献对标库（${benchCount} 条）</div>
            <div style="max-height:84px;overflow-y:auto;padding-left:6px;font-size:11.5px;">${lodHtml}</div>
          </div>
          <details style="background:#ffffff;border:1px solid var(--border);border-radius:6px;padding:5px 8px;">
            <summary style="cursor:pointer;font-weight:600;color:#1e293b;user-select:none;">③ 已同步个人习惯参数（${USER_PREF_KEYS.length} 项 · 点击展开查看）</summary>
            <div style="margin-top:6px;font-size:11.5px;color:#334155;line-height:1.65;display:flex;flex-direction:column;gap:4px;">
              <div><strong>峰型调整：</strong>重塑(${t(AppState.globalBrushScope)}/陡度${Number(AppState.globalBrushSteep).toFixed(1)}/分离${Number(AppState.globalBrushOuter).toFixed(1)}%/加密${AppState.globalBrushDensify}×) · 倾斜(${t(AppState.peakTiltScope)}/加密${AppState.peakTiltDensify}×) · 对称(${t(AppState.peakSymScope)}/宽${AppState.peakSymFwhm}%/拖尾${AppState.peakSymSkew > 0 ? '+' : ''}${AppState.peakSymSkew}%/微起伏${AppState.peakSymRipple}%/梯度${onOff(AppState.peakSymGrad)}) · 推拉(${AppState.brushMode === 'scale' ? `保形/${t(AppState.brushScaleScope)}` : (AppState.brushMode === 'fit' ? '区间贴合' : `自由笔刷/${Number(AppState.brushRadiusPct || 8).toFixed(1)}%/${t(AppState.brushKernel)}`)}) · 抹峰(${t(AppState.interpMethod)}/参考${AppState.anchorSpan}点/噪声${onOff(AppState.keepNoise)}) · 挪位(${AppState.peakShiftMulti ? '多峰同步' : '单峰'}/${t(AppState.peakShiftScope)}/${t(AppState.peakBaseMethod)})</div>
              <div><strong>基线与调整：</strong>基线(${t(AppState.blMode)}/${t(AppState.blScope)}/${t(AppState.blModel)}/强度${AppState.blStrength}%/${t(AppState.blProtect)} · 框选${t(AppState.blRegionSub)}/微幅${Number(AppState.blRegionRipple).toFixed(2)}%/羽化${AppState.blRegionFeather}/加密${AppState.blRegionDensify}×) · 平滑(${t(AppState.smoothScope)}/${t(AppState.smoothMethod)}/窗${AppState.smoothWindow}/${AppState.smoothIter}次/倒圆${AppState.smoothFillet}%/加密${AppState.smoothDensify}×) · 平移(${t(AppState.moveCurveScope)}/${t(AppState.moveAxis)})</div>
              <div><strong>统计与计算：</strong>寻峰(全可见${onOff(AppState.statAllVisible)}/标注${onOff(AppState.showPeakMarkers)}) · 平行测试(${AppState.simCount}组/波动${AppState.simPeakRsd}%/ΔX${AppState.simShiftX}/半峰宽±${AppState.simFwhmSpread}%/拖尾±${AppState.simSkewSpread}%/分离${AppState.simBaseNoise}%) · σ(${t(AppState.sigmaPickMode)}/单位${AppState.sigmaUnit}) · LOD(${AppState.lodFactor}σ/单位${AppState.lodConcUnit}/${AppState.lodAnalyte}/${AppState.lodPiecewise ? '双段' : '单段'}/${t(AppState.lodDragMode)})</div>
              <div><strong>视图与保存：</strong>自动保存(${AppState.autoSaveMinutes > 0 ? `每${AppState.autoSaveMinutes}分钟` : '关闭'}) · 原虚线(${onOff(AppState.showOrig)}) · 显示点(${onOff(AppState.showPoints)}) · 改点高亮(${onOff(AppState.highlightMod)}) · 仅缩X(${onOff(AppState.zoomXOnly)}) · 隐标注(${onOff(AppState.hideAnnotations)}) · 对比淡化(${AppState.compareFadeOpacity}%) · 表格(原${onOff(AppState.showOrigCols)}/副${onOff(AppState.showEditCols)}/仅改行${onOff(AppState.onlyModifiedRows)})</div>
            </div>
          </details>
        `;
      }
    }

    async function githubApiFetch(path, token, options = {}) {
      const res = await fetch(`https://api.github.com${path}`, {
        ...options,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers || {})
        }
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => '');
        throw new Error(`GitHub API ${res.status}: ${msg.slice(0, 120)}`);
      }
      return res.json();
    }

    async function findSyncGistId(token) {
      const list = await githubApiFetch('/gists?per_page=100', token);
      for (const g of list) {
        if (g && g.files && g.files[CLOUD_GIST_FILENAME]) return g.id;
      }
      return '';
    }

    async function loginWithGitHubToken(token) {
      dom.cloudSyncSpinner.textContent = '正在验证账号并查找私有云档案...';
      dom.btnConfirmCloudLogin.disabled = true;
      try {
        const user = await githubApiFetch('/user', token);
        const gistId = await findSyncGistId(token);
        AppState.cloudAuth = { token, user: user.login || 'GitHub用户', gistId, lastSyncAt: '' };
        persistCloudAuth();
        await syncCloudNow('merge', false);
        updateCloudUI();
        dom.cloudSyncSpinner.textContent = '登录并同步成功';
        setTimeout(() => dom.cloudAuthModal.classList.remove('open'), 600);
      } catch (err) {
        dom.cloudSyncSpinner.textContent = '';
        alert(`登录失败，请检查 Token 是否有效且已勾选 gist 权限：\n${err.message}`);
      } finally {
        dom.btnConfirmCloudLogin.disabled = false;
      }
    }

    async function syncCloudNow(strategy = 'merge', silent = false) {
      const auth = AppState.cloudAuth;
      if (!auth || !auth.token || AppState.cloudSyncBusy) return;
      AppState.cloudSyncBusy = true;
      if (!silent) setStatus('正在与 GitHub 私有云同步...');
      try {
        let gistId = auth.gistId || await findSyncGistId(auth.token);
        let remoteData = { savedSigmas: [], savedLods: [], preferences: { updatedAt: 0, data: {} } };
        if (gistId) {
          const gist = await githubApiFetch(`/gists/${gistId}`, auth.token);
          const fileObj = gist.files && gist.files[CLOUD_GIST_FILENAME];
          if (fileObj && fileObj.content) {
            try { remoteData = JSON.parse(fileObj.content); } catch {}
          }
        }
        const localData = {
          savedSigmas: AppState.savedSigmas,
          savedLods: AppState.savedLods,
          lodBenchmarks: AppState.lodBenchmarks,
          pendingBlankPlan: loadPendingBlankPlan(),
          preferences: collectUserPreferences()
        };
        const merged = mergeCloudPayload(localData, remoteData, strategy);

        // 回写合并结果到云端私有 Gist
        const body = JSON.stringify({
          description: 'WK-DataProc 个人习惯设置、σ 库与 LOD 记录私有云同步档案',
          public: false,
          files: { [CLOUD_GIST_FILENAME]: { content: JSON.stringify(merged, null, 2) } }
        });
        const savedGist = gistId
          ? await githubApiFetch(`/gists/${gistId}`, auth.token, { method: 'PATCH', body })
          : await githubApiFetch('/gists', auth.token, { method: 'POST', body });

        // 更新本地状态与 UI
        AppState.cloudAuth.gistId = savedGist.id;
        AppState.cloudAuth.lastSyncAt = new Date().toLocaleTimeString();
        persistCloudAuth();
        AppState.savedSigmas = merged.savedSigmas;
        AppState.savedLods = merged.savedLods;
        if (Array.isArray(merged.lodBenchmarks)) AppState.lodBenchmarks = merged.lodBenchmarks;
        savePendingBlankPlan(merged.pendingBlankPlan || null);
        try {
          localStorage.setItem(SIGMA_STORAGE_KEY, JSON.stringify(AppState.savedSigmas));
          localStorage.setItem(LOD_STORAGE_KEY, JSON.stringify(AppState.savedLods));
          localStorage.setItem(BENCH_STORAGE_KEY, JSON.stringify(AppState.lodBenchmarks));
          localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged.preferences));
        } catch {}
        applyUserPreferencesToUI(merged.preferences);
        updateCloudUI();
        refreshAll();
        if (!silent) setStatus(`云同步完成（${AppState.cloudAuth.user} · σ ${AppState.savedSigmas.length} 条 / LOD ${AppState.savedLods.length} 条 / 个人习惯已同步）。`);
      } catch (err) {
        if (!silent) setStatus(`云同步失败（本地数据安全保留）：${err.message}`);
      } finally {
        AppState.cloudSyncBusy = false;
      }
    }

    function scheduleCloudAutoSync(strategy = 'merge') {
      if (!AppState.cloudAuth || !AppState.cloudAuth.token) return;
      if (strategy === 'push' || AppState.cloudPendingStrategy !== 'push') {
        AppState.cloudPendingStrategy = strategy;
      }
      if (AppState.cloudSyncTimerId) clearTimeout(AppState.cloudSyncTimerId);
      AppState.cloudSyncTimerId = setTimeout(() => {
        const strat = AppState.cloudPendingStrategy || 'merge';
        AppState.cloudPendingStrategy = 'merge';
        syncCloudNow(strat, true);
      }, 2500);
    }

    /* 初始化（先恢复个人习惯设置，再建默认数据集并按需静默云同步） */
    setupCanvasEvents();
    setupPanelResizers();
    bindEvents();
    const savedPrefs = loadUserPrefsFromStorage();
    if (savedPrefs) applyUserPreferencesToUI(savedPrefs);
    updateCloudUI();
    renderSavedLodLibrary();
    setWorkGroup('edit');
    createAndSwitchDataset('示例_SWV', true);
    loadDemoData();
    setAutoSaveInterval([0, 1, 5, 10].includes(AppState.autoSaveMinutes) ? AppState.autoSaveMinutes : 5, true);
    if (AppState.cloudAuth && AppState.cloudAuth.token) {
      syncCloudNow(_lodLibPurgedOnBoot ? 'push' : 'merge', true);
    }
    const isNewWindowLaunch = new URLSearchParams(window.location.search).has('newwin');
    if (isNewWindowLaunch) {
      setStatus('已打开新独立窗口：请导入或拖入另一个 .wkdp 工程，两窗口支持右键跨工程复制/粘贴子项目。');
    } else {
      hasLocalAutoDraft().then(has => {
        if (has) setStatus('检测到上次本地自动草稿（IndexedDB 大容量缓存）：如需继续上次未完成工作，可点顶部「保存 ▾ → 恢复上次本地自动草稿」。');
      }).catch(() => {});
    }

    /* 防误关闭未保存编辑提示 */
    window.addEventListener('beforeunload', e => {
      const hasEdits = AppState.history.length > 0 || AppState.datasets.some(d => d.state.history && d.state.history.length > 0) || AppState.peakStats.length > 0;
      if (hasEdits) { e.preventDefault(); e.returnValue = ''; }
    });

    /* PWA Service Worker 注册与桌面安装引导（仅在 http/https 下启用，不影响本地 file:// 双击） */
    (function setupPwa() {
      if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
      if ('launchQueue' in window && typeof window.launchQueue.setConsumer === 'function') {
        window.launchQueue.setConsumer(async launchParams => {
          if (!launchParams || !Array.isArray(launchParams.files) || launchParams.files.length === 0) return;
          try {
            const handle = launchParams.files[0];
            const file = await handle.getFile();
            const text = await file.text();
            if (restoreProjectFromObject(JSON.parse(text), file.name)) {
              AppState.projectFileHandle = handle;
              AppState.projectFileName = file.name;
              persistProjectHandle(handle);
            }
          } catch (err) {
            alert('打开传入的 .wkdp 工程失败：' + (err && err.message ? err.message : err));
          }
        });
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
      let deferredPrompt = null;
      const btnInstall = document.getElementById('btnInstallPwa');
      window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        deferredPrompt = e;
        if (btnInstall) btnInstall.style.display = '';
      });
      if (btnInstall) {
        btnInstall.addEventListener('click', async () => {
          if (!deferredPrompt) return;
          deferredPrompt.prompt();
          await deferredPrompt.userChoice;
          deferredPrompt = null;
          btnInstall.style.display = 'none';
        });
      }
    })();
  