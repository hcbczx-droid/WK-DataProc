
    /* =========================================================================
       SECTION 3: STATE & HISTORY (WK-DataProc v4.0 + localStorage 持久化 σ 库)
       ========================================================================= */
    const MAX_HISTORY = 200;
    const SIGMA_STORAGE_KEY = 'WK_DataProc_SavedSigmas_v1';
    const LOD_STORAGE_KEY = 'WK_DataProc_SavedLods_v1';
    const BENCH_STORAGE_KEY = 'WK_DataProc_LodBenchmarks_v1';
    const PREFS_STORAGE_KEY = 'WK_DataProc_UserPrefs_v1';
    const PENDING_BLANK_PLAN_KEY = 'WK_DataProc_PendingBlankPlan_v1';

    /** 权威饮用水安全限值（WHO / 中国 GB 5749-2022 / US EPA）与摩尔质量，用于多单位统一换算为 nM */
    const ANALYTE_META = {
      'Pb2+': { label: 'Pb²⁺', molarMass: 207.2,  whoUgL: 10,   whoLabel: 'WHO / GB 5749 (10 μg/L)' },
      'Cd2+': { label: 'Cd²⁺', molarMass: 112.41, whoUgL: 3,    whoLabel: 'WHO (3 μg/L) / GB 5749 (5 μg/L)' },
      'Cu2+': { label: 'Cu²⁺', molarMass: 63.55,  whoUgL: 2000, whoLabel: 'WHO (2000 μg/L) / GB 5749 (1000 μg/L)' },
      'Hg2+': { label: 'Hg²⁺', molarMass: 200.59, whoUgL: 6,    whoLabel: 'WHO (6 μg/L) / GB 5749 (1 μg/L)' },
      'As3+': { label: 'As³⁺', molarMass: 74.92,  whoUgL: 10,   whoLabel: 'WHO / GB 5749 (10 μg/L)' },
      'Cr6+': { label: 'Cr⁶⁺', molarMass: 52.00,  whoUgL: 50,   whoLabel: 'WHO / GB 5749 (50 μg/L)' },
      'Zn2+': { label: 'Zn²⁺', molarMass: 65.38,  whoUgL: 1000, whoLabel: 'GB 5749 (1000 μg/L)' },
      'RhB':  { label: 'RhB',  molarMass: 479.01, whoUgL: 10,   whoLabel: '环境痕量参考 (10 μg/L)' },
      '4-NP': { label: '4-NP', molarMass: 139.11, whoUgL: 60,   whoLabel: 'US EPA 参考 (60 μg/L)' },
      'BPA':  { label: 'BPA',  molarMass: 228.29, whoUgL: 10,   whoLabel: 'GB 5749 参考 (10 μg/L)' }
    };
    function getAnalyteWhoNm(analyteKey) {
      const m = ANALYTE_META[analyteKey] || ANALYTE_META['Pb2+'];
      return (m.whoUgL / m.molarMass) * 1000;
    }
    function convertConcToNm(val, unit, analyteKey) {
      if (!Number.isFinite(val) || val < 0) return NaN;
      const u = String(unit || 'μM').trim().toLowerCase().replace(/\s+/g, '');
      const M = (ANALYTE_META[analyteKey] || ANALYTE_META['Pb2+']).molarMass;
      if (u === 'pm' || u === 'pmol/l') return val * 1e-3;
      if (u === 'nm' || u === 'nmol/l') return val;
      if (u === 'μm' || u === 'um' || u === 'μmol/l' || u === 'umol/l') return val * 1e3;
      if (u === 'mm' || u === 'mmol/l') return val * 1e6;
      if (u === 'm' || u === 'mol/l') return val * 1e9;
      if (u === 'ng/l' || u === 'ppt') return (val / M);
      if (u === 'μg/l' || u === 'ug/l' || u === 'ppb') return (val / M) * 1e3;
      if (u === 'mg/l' || u === 'ppm') return (val / M) * 1e6;
      return val * 1e3; // 默认按 μM 换算
    }
    function formatNmNice(nm) {
      if (!Number.isFinite(nm)) return '--';
      if (nm >= 1000) return `${(nm / 1000).toPrecision(3)} μM (${nm.toFixed(1)} nM)`;
      if (nm >= 1) return `${Number(nm.toPrecision(3))} nM`;
      if (nm >= 1e-3) return `${Number((nm * 1000).toPrecision(3))} pM`;
      return `${formatScientificNice(nm)} nM`;
    }
    /** 真实核验内置 LOD 文献对标基准库（源自本地钨钼课题文献档案库 + 2021–2026 公开期刊，48 条） */
    const DEFAULT_LOD_BENCHMARKS = [
      // Pb2+ (12 条)
      { id: 'def_pb_01', analyte: 'Pb2+', material: 'BSA/g-C3N4/Bi2WO6/Au', method: 'SWASV', linearRange: '0.05–10 μg/L', lodVal: 0.0917, unit: 'nM', source: 'Wang et al., Commun. Mater. 2025' },
      { id: 'def_pb_02', analyte: 'Pb2+', material: 'aGCE/BiF', method: 'SWASV', linearRange: '2–200 nM', lodVal: 0.18, unit: 'nM', source: 'MDPI Sensors (BiF)' },
      { id: 'def_pb_03', analyte: 'Pb2+', material: 'Fe2Co1-WMO/GCE', method: 'SWASV', linearRange: '1–20 nM', lodVal: 0.33, unit: 'nM', source: '白加乐, 北工大硕论 2026' },
      { id: 'def_pb_04', analyte: 'Pb2+', material: 'Nanocomposite/GCE', method: 'SWASV', linearRange: '5–50 nM', lodVal: 0.95, unit: 'nM', source: 'Shi et al., Food Chem. 2025' },
      { id: 'def_pb_05', analyte: 'Pb2+', material: 'CuWO4/GCE', method: 'DPASV', linearRange: '2–20 μg/L', lodVal: 1.93, unit: 'nM', source: 'Manami et al., J. Mater. Sci. Mater. Electron. 2025' },
      { id: 'def_pb_06', analyte: 'Pb2+', material: 'ePAD + 6% Bi citrate', method: 'SWASV', linearRange: '5–35 μg/L', lodVal: 2.90, unit: 'nM', source: 'Anal. Chem. 2025' },
      { id: 'def_pb_07', analyte: 'Pb2+', material: 'Bi-rGO/GCE', method: 'SWASV', linearRange: '0.01–8.0 μM', lodVal: 3.30, unit: 'nM', source: 'Liu et al., Electroanalysis 2025' },
      { id: 'def_pb_08', analyte: 'Pb2+', material: 'PAMAM/Ni-MOFs/GCE', method: 'SWASV', linearRange: '1–100 μg/L', lodVal: 5.84, unit: 'nM', source: 'Wang et al., Sens. Actuators B 2025' },
      { id: 'def_pb_09', analyte: 'Pb2+', material: 'W0.4Mo0.6O3/WO3/FTO', method: 'SWV', linearRange: '0.1–10 μM', lodVal: 10.95, unit: 'nM', source: 'Bai et al., Sens. Actuators B 2026' },
      { id: 'def_pb_10', analyte: 'Pb2+', material: 'Bi-modified GCE', method: 'SWASV', linearRange: '0.05–5.0 μM', lodVal: 14.0, unit: 'nM', source: 'Raoof et al., Surf. Interfaces 2026' },
      { id: 'def_pb_11', analyte: 'Pb2+', material: 'SCN/BiNSs/Bi2WO6/GCE', method: 'SWASV', linearRange: '0.1–4.5 μM', lodVal: 40.0, unit: 'nM', source: 'Wang et al., Langmuir 2025' },
      { id: 'def_pb_12', analyte: 'Pb2+', material: 'OL-MBene@GCE', method: 'SWASV', linearRange: '0.1–0.9 μM', lodVal: 48.1, unit: 'nM', source: 'Wei et al., Sens. Actuators B 2025' },
      // Cd2+ (10 条)
      { id: 'def_cd_01', analyte: 'Cd2+', material: 'WO3 nanocrystals/GCE', method: 'ASV', linearRange: '0.001–10 μM', lodVal: 0.029, unit: 'nM', source: 'Ahmad et al., Microchim. Acta 2026 (Rev.)' },
      { id: 'def_cd_02', analyte: 'Cd2+', material: 'aGCE/BiF', method: 'SWASV', linearRange: '5–100 nM', lodVal: 0.62, unit: 'nM', source: 'MDPI Sensors (BiF)' },
      { id: 'def_cd_03', analyte: 'Cd2+', material: 'Nanocomposite/GCE', method: 'SWASV', linearRange: '2–18 nM', lodVal: 0.69, unit: 'nM', source: 'Shi et al., Food Chem. 2025' },
      { id: 'def_cd_04', analyte: 'Cd2+', material: 'BSA/g-C3N4/Bi2WO6/Au', method: 'SWASV', linearRange: '0.05–10 μg/L', lodVal: 0.801, unit: 'nM', source: 'Wang et al., Commun. Mater. 2025' },
      { id: 'def_cd_05', analyte: 'Cd2+', material: 'Bi2O3/rGO/GCE', method: 'SWASV', linearRange: '0.03–35 μM', lodVal: 6.0, unit: 'nM', source: 'OICC Press (Bi2O3/rGO)' },
      { id: 'def_cd_06', analyte: 'Cd2+', material: 'ePAD + 6% Bi citrate', method: 'SWASV', linearRange: '5–35 μg/L', lodVal: 8.01, unit: 'nM', source: 'Anal. Chem. 2025' },
      { id: 'def_cd_07', analyte: 'Cd2+', material: 'Bi-modified GCE', method: 'SWASV', linearRange: '0.05–5.0 μM', lodVal: 16.0, unit: 'nM', source: 'Raoof et al., Surf. Interfaces 2026' },
      { id: 'def_cd_08', analyte: 'Cd2+', material: 'W0.4Mo0.6O3/WO3/FTO', method: 'SWV', linearRange: '0.1–10 μM', lodVal: 21.34, unit: 'nM', source: 'Bai et al., Sens. Actuators B 2026' },
      { id: 'def_cd_09', analyte: 'Cd2+', material: 'Fe3O4-CNF/BiF/SPE', method: 'SWASV', linearRange: '0.5–80 μM', lodVal: 61.5, unit: 'nM', source: 'Ye et al., Talanta 2026 (Rev.)' },
      { id: 'def_cd_10', analyte: 'Cd2+', material: 'OL-MBene@GCE', method: 'SWASV', linearRange: '0.5–1.9 μM', lodVal: 112.0, unit: 'nM', source: 'Wei et al., Sens. Actuators B 2025' },
      // Cu2+ (7 条)
      { id: 'def_cu_01', analyte: 'Cu2+', material: 'Fe2Co1-WMO/GCE', method: 'SWASV', linearRange: '0.1–10 nM', lodVal: 0.23, unit: 'nM', source: '白加乐, 北工大硕论 2026' },
      { id: 'def_cu_02', analyte: 'Cu2+', material: 'NiWO4/rGO/GCE', method: 'DPASV', linearRange: '1–20 μg/L', lodVal: 2.23, unit: 'nM', source: 'Manami et al., Diam. Relat. Mater. 2025' },
      { id: 'def_cu_03', analyte: 'Cu2+', material: 'PAMAM/Ni-MOFs/GCE', method: 'SWASV', linearRange: '1–100 μg/L', lodVal: 12.12, unit: 'nM', source: 'Wang et al., Sens. Actuators B 2025' },
      { id: 'def_cu_04', analyte: 'Cu2+', material: 'W0.4Mo0.6O3/WO3/FTO', method: 'SWV', linearRange: '0.1–10 μM', lodVal: 19.27, unit: 'nM', source: 'Bai et al., Sens. Actuators B 2026' },
      { id: 'def_cu_05', analyte: 'Cu2+', material: 'Fe3O4-CNF/BiF/SPE', method: 'SWASV', linearRange: '0.5–80 μM', lodVal: 32.0, unit: 'nM', source: 'Ye et al., Talanta 2026 (Rev.)' },
      { id: 'def_cu_06', analyte: 'Cu2+', material: 'RuO2-Biochar/GCE', method: 'DPASV', linearRange: '6.25–200 μM', lodVal: 39.0, unit: 'nM', source: 'Li et al., Biosensors 2025' },
      { id: 'def_cu_07', analyte: 'Cu2+', material: 'OL-MBene@GCE', method: 'SWASV', linearRange: '0.5–1.2 μM', lodVal: 49.5, unit: 'nM', source: 'Wei et al., Sens. Actuators B 2025' },
      // Hg2+ (6 条)
      { id: 'def_hg_01', analyte: 'Hg2+', material: 'BSA/g-C3N4/Bi2WO6/Au', method: 'SWASV', linearRange: '0.05–10 μg/L', lodVal: 0.15, unit: 'nM', source: 'Wang et al., Commun. Mater. 2025' },
      { id: 'def_hg_02', analyte: 'Hg2+', material: 'Bi2MoO6/Biochar/GCE', method: 'DPASV', linearRange: '0.001–1.0 μM', lodVal: 0.15, unit: 'nM', source: 'Chem. Eng. J. 2023 / Chemosensors 2025' },
      { id: 'def_hg_03', analyte: 'Hg2+', material: 'Nanocomposite/GCE', method: 'SWASV', linearRange: '1–35 nM', lodVal: 0.33, unit: 'nM', source: 'Shi et al., Food Chem. 2025' },
      { id: 'def_hg_04', analyte: 'Hg2+', material: 'NiWO4/rGO/GCE', method: 'DPASV', linearRange: '1–20 μg/L', lodVal: 0.598, unit: 'nM', source: 'Manami et al., Diam. Relat. Mater. 2025' },
      { id: 'def_hg_05', analyte: 'Hg2+', material: 'Fe-CoMoO4 (CFMO-2)/GCE', method: 'SWASV', linearRange: '0–5.0 μM', lodVal: 11.0, unit: 'nM', source: 'Zhang et al., Inorg. Chem. 2026' },
      { id: 'def_hg_06', analyte: 'Hg2+', material: 'Fe3O4-CNF/BiF/SPE', method: 'SWASV', linearRange: '0.5–80 μM', lodVal: 14.8, unit: 'nM', source: 'Ye et al., Talanta 2026 (Rev.)' },
      // Zn2+ / Cr6+ / As3+ (6 条)
      { id: 'def_zn_01', analyte: 'Zn2+', material: 'Bi-film/GCE', method: 'SWASV', linearRange: '0.1–10 μM', lodVal: 0.76, unit: 'nM', source: 'Xu et al., Nanophotonics 2021 (Table 1)' },
      { id: 'def_zn_02', analyte: 'Zn2+', material: 'ePAD + 6% Bi citrate', method: 'SWASV', linearRange: '5–35 μg/L', lodVal: 41.3, unit: 'nM', source: 'Anal. Chem. 2025' },
      { id: 'def_cr_01', analyte: 'Cr6+', material: 'Cd-POM/GCE', method: 'DPV', linearRange: '0.1–40 μM', lodVal: 210, unit: 'nM', source: 'Zhang et al., Microchim. Acta 2025' },
      { id: 'def_cr_02', analyte: 'Cr6+', material: 'Zn-POM/GCE', method: 'DPV', linearRange: '0.1–70 μM', lodVal: 300, unit: 'nM', source: 'Zhang et al., Microchim. Acta 2025' },
      { id: 'def_as_01', analyte: 'As3+', material: 'Fe-oxide IEF/GCE', method: 'SWASV', linearRange: '0.1–10 μg/L', lodVal: 0.021, unit: 'μg/L', source: 'Ye et al., Talanta 2026 (Rev.)' },
      { id: 'def_as_02', analyte: 'As3+', material: 'WO3 aptasensor/GCE', method: 'DPV', linearRange: '1–1000 nM', lodVal: 1.12, unit: 'nM', source: 'Ahmad et al., Microchim. Acta 2026 (Rev.)' },
      // RhB / 4-NP / BPA (7 条)
      { id: 'def_rhb_01', analyte: 'RhB', material: 'HOOC/NH2-fMWCNTs/GCE', method: 'SWV', linearRange: '0.1–50 nM', lodVal: 57.4, unit: 'pM', source: 'PMC / PubMed (fMWCNTs)' },
      { id: 'def_rhb_02', analyte: 'RhB', material: 'ZIF-67/rGO/GCE', method: 'DPV', linearRange: '2.0–92 nM', lodVal: 3.7, unit: 'nM', source: 'ZIF-67/rGO/GCE' },
      { id: 'def_rhb_03', analyte: 'RhB', material: 'Fe2Co1-WMO/GCE', method: 'SWV', linearRange: '1–20 nM', lodVal: 4.32, unit: 'nM', source: '白加乐, 北工大硕论 2026' },
      { id: 'def_4np_01', analyte: '4-NP', material: 'CoWO4-carbon/GCE', method: 'DPV', linearRange: '0.9–1653 μM', lodVal: 14.0, unit: 'nM', source: 'Murugesan et al., J. Alloys Compd. 2025' },
      { id: 'def_4np_02', analyte: '4-NP', material: 'Bi2MoO6/H2TPP/GCE', method: 'DPV', linearRange: '0.5–350 μM', lodVal: 94.0, unit: 'nM', source: 'ACS (Bi2MoO6/H2TPP)' },
      { id: 'def_bpa_01', analyte: 'BPA', material: 'WO3/CNTs/GCE', method: 'DPV', linearRange: '0.05–50 μM', lodVal: 16.3, unit: 'nM', source: 'Ahmad et al., Microchim. Acta 2026 (Rev.)' },
      { id: 'def_bpa_02', analyte: 'BPA', material: 'Bi2WO6-CPE', method: 'DPV', linearRange: '0.07–1.3 μM', lodVal: 20.0, unit: 'nM', source: 'Bi2WO6 nanoplates CPE' }
    ];
    function loadLodBenchmarksFromStorage() {
      try {
        const raw = localStorage.getItem(BENCH_STORAGE_KEY);
        const saved = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(saved) ? saved : [];
        const existIds = new Set(list.map(x => x && x.id));
        const merged = [...list];
        for (const item of DEFAULT_LOD_BENCHMARKS) {
          if (!existIds.has(item.id)) merged.push({ ...item });
        }
        return merged;
      } catch {
        return DEFAULT_LOD_BENCHMARKS.map(x => ({ ...x }));
      }
    }
    function persistLodBenchmarks() {
      try { localStorage.setItem(BENCH_STORAGE_KEY, JSON.stringify(AppState.lodBenchmarks)); } catch {}
      scheduleCloudAutoSync();
    }
    const CLOUD_AUTH_KEY = 'WK_DataProc_GitHubAuth_v1';
    const CLOUD_GIST_FILENAME = 'wk-dataproc-cloud-sync.json';
    const AUTODRAFT_STORAGE_KEY = 'WK_DataProc_AutoDraft_v1';
    const AUTOSAVE_PREF_KEY = 'WK_DataProc_AutoSaveMin_v1';
    const CROSS_TAB_DS_CLIP_KEY = 'WK_DataProc_CrossTabDataset_v1';
    const CROSS_TAB_SERIES_CLIP_KEY = 'WK_DataProc_CrossTabSeries_v1';
    const PALETTE = [
      '#2563eb', '#dc2626', '#059669', '#9333ea',
      '#d97706', '#0891b2', '#be185d', '#4f46e5',
      '#15803d', '#b45309', '#0f766e', '#7c2d12'
    ];

    const USER_PREF_KEYS = [
      'interpMethod', 'anchorSpan', 'keepNoise',
      'smoothMethod', 'smoothScope', 'smoothWindow', 'smoothIter', 'smoothFillet', 'smoothDensify',
      'peakBaseMethod', 'peakShiftScope', 'peakShiftMulti',
      'moveCompressScale', 'moveAxis', 'moveCurveScope',
      'peakSubMode', 'adjustSubMode', 'peakTiltScope', 'peakTiltDensify',
      'peakSymScope', 'peakSymFwhm', 'peakSymSkew', 'peakSymRipple', 'peakSymGrad',
      'brushMode', 'brushScaleScope', 'brushRadiusPct', 'brushKernel', 'globalBrushScope', 'globalBrushSteep', 'globalBrushOuter', 'globalBrushDensify',
      'blMode', 'blRegionSub', 'blScope', 'blModel', 'blStrength', 'blProtect', 'blFeather', 'blRegionRipple', 'blRegionFeather', 'blRegionDensify',
      'statAllVisible', 'showPeakMarkers',
      'simCount', 'simPeakRsd', 'simShiftX', 'simFwhmSpread', 'simSkewSpread', 'simBaseNoise', 'simBaseUnit', 'simBaseWave', 'simAutoEpHalfWidth', 'simAutoTargetLabels', 'simZoneOverrides', 'simZoneOnlyResim',
      'sigmaPickMode', 'sigmaUnit', 'sigmaTargetEps', 'lodFactor', 'lodConcUnit', 'lodAnalyte', 'lodPiecewise', 'lodDragMode', 'lodTargetGrade',
      'errBarScale', 'errBarYUnit',
      'showOrig', 'showPoints', 'highlightMod', 'zoomXOnly', 'hideAnnotations', 'compareFadeOpacity',
      'showOrigCols', 'showEditCols', 'onlyModifiedRows', 'autoSaveMinutes'
    ];

    function dedupeSavedSigmas(list) {
      const seenName = new Set(), seenId = new Set(), out = [];
      for (const item of (Array.isArray(list) ? list : [])) {
        if (!item || !Number.isFinite(Number(item.sigma))) continue;
        const nm = String(item.name || '').trim();
        const id = String(item.id || '').trim();
        if (nm && seenName.has(nm)) continue;
        if (id && seenId.has(id)) continue;
        if (nm) seenName.add(nm);
        if (id) seenId.add(id);
        out.push(item);
      }
      return out;
    }
    function loadSavedSigmasFromStorage() {
      try {
        const raw = localStorage.getItem(SIGMA_STORAGE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return dedupeSavedSigmas(Array.isArray(arr) ? arr : []);
      } catch { return []; }
    }
    function persistSavedSigmas(forcePush = false) {
      AppState.savedSigmas = dedupeSavedSigmas(AppState.savedSigmas);
      try { localStorage.setItem(SIGMA_STORAGE_KEY, JSON.stringify(AppState.savedSigmas)); } catch {}
      scheduleCloudAutoSync(forcePush ? 'push' : 'merge');
    }
    let _lodLibPurgedOnBoot = false;
    function sanitizeAndDedupeSavedLods(list) {
      const byUnique = new Map();
      const seenId = new Set();
      const out = [];
      for (const item of (Array.isArray(list) ? list : [])) {
        if (!item || !item.id) continue;
        const proj = String(item.projectName || '').trim();
        const ds = String(item.datasetName || '').trim();
        // 自动淘汰旧版手动记录、「历史记录」与把子项目误存为大项目名的脏重复项 (v6.14.3)
        if (!proj || proj === '历史记录' || proj === '未命名工程' || proj === '当前大项目') continue;
        if (ds && proj === ds) continue;
        if (!item.uniqueKey && item.origin !== 'auto_lod') continue;
        const anRaw = String(item.analyte || item.analyteLabel || '').trim();
        const anCanon = normalizeAnalyteCanonical(anRaw);
        const anKey = anCanon.known ? anCanon.key : anRaw;
        const rawElec = String(item.electrode || '').trim() || extractElectrodeInfo(ds || item.name || '').display;
        const elecDisp = canonicalizeElectrodeDisplay(rawElec);
        const elecKey = getElectrodeCanonicalKey(elecDisp);
        // 按「来源大项目 × 电极标准指纹 × 目标物」统一去重合并，彻底杜绝 S2.17 / S-1:2.17 分裂成两栏 (v6.14.4)
        const uk = `${proj}::${elecKey || ds}::${anKey}`;
        const normalizedItem = {
          ...item,
          origin: 'auto_lod',
          projectName: proj,
          datasetName: ds,
          electrode: elecDisp,
          name: `${elecDisp}_${anCanon.label}`,
          analyte: anKey,
          analyteLabel: anCanon.label,
          uniqueKey: uk
        };
        if (byUnique.has(uk)) {
          const prevIdx = byUnique.get(uk);
          const prevT = String(out[prevIdx].updatedAt || out[prevIdx].createdAt || '');
          const curT = String(normalizedItem.updatedAt || normalizedItem.createdAt || '');
          if (curT >= prevT) out[prevIdx] = normalizedItem;
          continue;
        }
        if (seenId.has(normalizedItem.id)) continue;
        seenId.add(normalizedItem.id);
        byUnique.set(uk, out.length);
        out.push(normalizedItem);
      }
      return out;
    }
    function dedupeSavedLods(list) {
      return sanitizeAndDedupeSavedLods(list);
    }
    function loadSavedLodsFromStorage() {
      try {
        const raw = localStorage.getItem(LOD_STORAGE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        const cleaned = sanitizeAndDedupeSavedLods(Array.isArray(arr) ? arr : []);
        const changed = Array.isArray(arr) && (
          cleaned.length !== arr.length ||
          cleaned.some((c, i) => !arr[i] || c.electrode !== arr[i].electrode || c.uniqueKey !== arr[i].uniqueKey)
        );
        if (changed) {
          _lodLibPurgedOnBoot = true;
          try { localStorage.setItem(LOD_STORAGE_KEY, JSON.stringify(cleaned)); } catch {}
        }
        return cleaned;
      } catch { return []; }
    }
    function persistSavedLods(forcePush = false) {
      AppState.savedLods = sanitizeAndDedupeSavedLods(AppState.savedLods);
      try { localStorage.setItem(LOD_STORAGE_KEY, JSON.stringify(AppState.savedLods)); } catch {}
      scheduleCloudAutoSync(forcePush ? 'push' : 'merge');
    }
    function loadUserPrefsFromStorage() {
      try {
        const raw = localStorage.getItem(PREFS_STORAGE_KEY);
        const obj = raw ? JSON.parse(raw) : null;
        return (obj && typeof obj === 'object') ? obj : null;
      } catch { return null; }
    }
    function loadCloudAuthFromStorage() {
      try {
        const raw = localStorage.getItem(CLOUD_AUTH_KEY);
        const obj = raw ? JSON.parse(raw) : null;
        return (obj && obj.token) ? obj : { token: '', user: '', gistId: '', lastSyncAt: '' };
      } catch { return { token: '', user: '', gistId: '', lastSyncAt: '' }; }
    }
    function persistCloudAuth() {
      try {
        if (AppState.cloudAuth && AppState.cloudAuth.token) localStorage.setItem(CLOUD_AUTH_KEY, JSON.stringify(AppState.cloudAuth));
        else localStorage.removeItem(CLOUD_AUTH_KEY);
      } catch {}
    }

    const AppState = {
      fileName: '',
      headerRows: [], colNames: [], colGroups: [], colFormats: [],
      rawRows: [], numericCols: [],

      layoutMode: 'xyxy',
      series: [],
      activeSeriesIdx: 0,
      manualXCol: 0, manualYCol: 1,

      // 顶层工作大类与子模式
      workGroup: 'edit',    // 'edit' | 'stat' | 'calc'
      mode: 'erase',        // edit: erase|smooth|peakshift|move|brush|point|pan
                            // stat: stat_box|stat_pick
                            // calc: calc_sigma|calc_lod

      // 编辑参数
      interpMethod: 'hermite', anchorSpan: 6, keepNoise: false,
      smoothMethod: 'gaussian', smoothScope: 'active', smoothWindow: 9, smoothIter: 3, smoothFillet: 75, smoothDensify: 1,
      peakBaseMethod: 'linear', peakShiftScope: 'active', peakShiftMulti: false,
      moveScope: 'whole', moveCurveScope: 'active', localMoveOp: 'compress', moveCompressScale: 70, moveAxis: 'both', moveFeather: 8, moveDensify: 1,
      moveSelection: null, movePickingRefY: false, moveTargetY: NaN,
      // 基线调平参数 (v4.5 / v5.7 支持框选抹平 / v6.2 整合压平对齐)
      blMode: 'whole', blRegionSub: 'auto', blScope: 'active', blTargetY: NaN, blModel: 'smooth', blStrength: 85,
      blProtect: 'shift', blFeather: 10, blRegionRipple: 0.30, blRegionFeather: 5, blRegionDensify: 1, blZones: [], blZoneUidCounter: 1, blPickingY: false,
      // 平行曲线测试参数 (v4.5 / v5.1 支持多曲线选择)
      simCount: 3, simPeakRsd: 2.0, simShiftX: 0, simFwhmSpread: 8, simSkewSpread: 15, simBaseNoise: 0.8, simBaseUnit: 'pct', simBaseWave: 45, simAutoEpHalfWidth: 0.02, simAutoTargetLabels: [], simZoneOverrides: {}, simZoneOnlyResim: false, hoverSimZoneUid: null, simZones: [], simZoneUidCounter: 1, simSelectedIds: new Set(),
      // 误差棒计算状态 (v5.1)
      errBarRows: [],           // Array<{ uid, label, values: number[], source }>
      errBarUidCounter: 1,
      errBarScale: 1,
      errBarYUnit: 'A',
      peakSubMode: 'peak_reshape', adjustSubMode: 'move', peakTiltScope: 'active', peakTiltDensify: 1, peakTiltSelection: null,
      peakSymScope: 'active', peakSymFwhm: 100, peakSymSkew: 0, peakSymRipple: 0, peakSymSeed: 1, peakSymGrad: false, peakSymSelection: null,
      selectedSeriesIds: new Set(), lastSeriesAnchorIdx: 0, simLastAnchorIdx: -1,
      lastLiveOp: null,
      brushMode: 'scale', brushScaleScope: 'active', brushScaleSelection: null, brushFitSelection: null, brushFitRefId: '',
      brushRadiusPct: 8, brushKernel: 'gaussian',
      // 跨子项目「衔接合并」全局状态 (v6.8.0)
      mergeSegments: [],        // Array<{ uid, datasetId, datasetName, seriesId, seriesName, color, origX, origY, xStart, xEnd, yMode, dx, dy }>
      mergeSegUidCounter: 1,
      mergeActiveUid: null,
      mergeAllowX: false,
      mergeSmoothMode: 'raw',   // 'raw' | 'smart' | 'feather'
      mergeBlendWidth: 0.03,
      mergeIsolateView: false,
      mergeTargetDsId: '',
      mergeOtherAction: 'keep', // 'keep' | 'hide' | 'archive'
      mergeOutCounter: 1,
      archivedSeries: [],       // 当前子项目已折叠删除、可恢复的曲线列表
      globalBrushScope: 'active', globalBrushPeakX: NaN, globalBrushPickingX: false, globalBrushBaseY: NaN, globalBrushPickingY: false,
      globalBrushSteep: 1.6, globalBrushOuter: 2.5, globalBrushDensify: 1,
      peakSelection: null, peakSelections: [],

      // 统计模式状态
      statAllVisible: true, showPeakMarkers: true,
      peakGroupCounter: 1, peakUidCounter: 1,
      peakStats: [],
      editingStatUid: null,

      // 计算模式 1：σ 空白标准偏差状态
      sigmaPickMode: 'box_max', // 'box_max' | 'click_x' | 'click_pt' | 'multi_ep'
      sigmaUnit: 'A',
      sigmaTargetEps: [
        { enabled: true, label: 'Cd²⁺', analyte: 'Cd2+', ep: -0.80 },
        { enabled: true, label: 'Pb²⁺', analyte: 'Pb2+', ep: -0.55 },
        { enabled: true, label: 'Cu²⁺', analyte: 'Cu2+', ep: 0.05 },
        { enabled: true, label: 'Hg²⁺', analyte: 'Hg2+', ep: 0.30 },
        { enabled: true, label: 'RhB',  analyte: 'RhB',  ep: 0.95 }
      ],
      sigmaMultiResults: [],    // Array<{ label, analyte, ep, n, mean, sigma, rsdPct, values }>
      sigmaPoints: [],          // Array<{ uid, seriesIdx, seriesName, rowIdx, xVal, yVal, xStr, yStr }>
      sigmaUidCounter: 1,
      savedSigmas: loadSavedSigmasFromStorage(), // Array<{ id, name, sigma, mean, n, unit, analyte?, targetX?, datasetId?, createdAt }>

      // 计算模式 2：LOD 校准曲线与拟合状态
      lodRows: [],              // Array<{ uid, enabled, conc, yVal, yStr, source }>
      lodUidCounter: 1,
      lodSelectedSigmaId: '',
      lodManualSigma: NaN,
      lodFactor: 3,
      lodConcUnit: 'μM',
      lodFitResult: null,       // { slope, intercept, r2, n, lod, loq, sigmaUsed, piecewise?, splitConc?, seg1?, seg2? }
      lodPiecewise: false,
      lodSplitConc: NaN,
      lodDragMode: 'single',    // 'single' | 'lock_r2'
      lodAnalyte: 'Pb2+',
      activeCalcGroup: 'ALL',   // 多目标误差棒/LOD分组视图：'ALL' 同框对比 | 具体目标物名（单目标精调）
      lodMultiFitResults: [],   // 多目标同框拟合结果列表 [{ group, color, fit, rows, sigmaUsed, lod }]
      lodTargetGrade: 'WHO',
      sigmaPreviewMul: 1.0,
      liveSigmaDatasetId: '',
      lodBenchmarks: loadLodBenchmarksFromStorage(),
      lodLastView: null,
      lodDragState: null,
      savedLods: loadSavedLodsFromStorage(),
      prefsUpdatedAt: 0,
      cloudAuth: loadCloudAuthFromStorage(),
      cloudSyncTimerId: null,
      cloudSyncBusy: false,

      // 视图与右侧表格状态
      showOrig: true, showPoints: false, highlightMod: true, zoomXOnly: false, hideAnnotations: false, compareViewMode: 'normal', compareFadeOpacity: 22,
      plotView: 'curve',        // 'curve' | 'lod' | 'errbar' (与右侧功能标签双向联动，可扩展)
      rightTab: 'data',         // 'data' | 'stats' | 'sigma' | 'lod' | 'errbar'
      showOrigCols: true, showEditCols: true, onlyModifiedRows: false,

      tableCols: [],
      selectedTableCols: new Set(),
      lastClickedTableCol: -1,
      ctxTargetTableCol: -1,
      pasteTarget: 'main',      // 'main' | 'lod'
      pendingExportFormat: 'xlsx',

      view: { xMin: 0, xMax: 1, yMin: 0, yMax: 1 },
      hoverIndex: -1, hoverSeriesIdx: -1,
      mouseData: null, mousePx: null,
      spaceDown: false, dragState: null, legendHitBoxes: [],

      history: [], redoStack: [],

      // 多数据集管理与画布联动状态 (v4.1)
      datasets: [],             // Array<{ id, name, state }>
      activeDatasetId: null,
      datasetUidCounter: 1,
      copiedDataset: null,      // 已复制的子项目深拷贝快照 { name, state }
      pendingImportDatasets: [], // 待从外部 .wkdp 勾选导入的子项目列表
      ctxTargetDatasetId: null,
      draggingDatasetId: null,
      selectedTableRow: -1,     // 点击表格行时在画布高亮定位
      lodScatterHitPoints: [],  // LOD 散点像素坐标（支持悬停提示与点击剔除/恢复）
      lodHoverUid: null,
      errBarHitPoints: [],      // 误差棒点像素坐标（支持悬停高亮与上下拖动联动调峰高）
      errBarHoverUid: null,
      errBarDragState: null,
      errBarLastView: null,

      // 工程保存与定时自动保存状态 (v4.3)
      projectSessionId: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, // 本次打开 .wkdp 会话ID：关闭前所有空白校准合并为一次空白实验 (v6.15.0)
      projectFileHandle: null,  // File System Access API 句柄（用于静默覆盖保存）
      projectFileName: '',
      projectExtraMeta: {},     // 透传工作流顶层元数据（sourceDir / batchDate 等）
      copiedSeriesList: [],     // 跨子项目/跨窗口复制的曲线剪贴板
      focusHighlightActive: false, // 是否处于「选中曲线高亮 + 其余淡化」聚焦态
      ctxTargetSeriesIdx: -1,
      selectedTableRows: new Set(),
      lastClickedTableRow: -1,
      tableCellSel: null,       // { r1, c1, r2, c2 } 单元格框选区域
      isDraggingTableCells: false,
      tableDragAnchor: null,
      autoSaveMinutes: Number(localStorage.getItem(AUTOSAVE_PREF_KEY) || 5),
      autoSaveTimerId: null,
      lastSavedAt: ''
    };

    const DATASET_KEYS = [
      'fileName', 'headerRows', 'colNames', 'colGroups', 'colFormats',
      'rawRows', 'numericCols', 'layoutMode', 'series', 'activeSeriesIdx',
      'manualXCol', 'manualYCol', 'peakStats', 'peakGroupCounter', 'sigmaPoints', 'sigmaMultiResults',
      'lodRows', 'lodUidCounter', 'lodSelectedSigmaId', 'lodManualSigma',
      'errBarRows', 'errBarUidCounter',
      'view', 'history', 'redoStack', 'peakSelection', 'peakSelections', 'moveSelection', 'editingStatUid', 'archivedSeries'
    ];

    function createEmptyDatasetState() {
      return {
        fileName: '', headerRows: [], colNames: [], colGroups: [], colFormats: [],
        rawRows: [], numericCols: [], layoutMode: 'xyxy', series: [], activeSeriesIdx: 0,
        manualXCol: 0, manualYCol: 1, peakStats: [], peakGroupCounter: 1, sigmaPoints: [], sigmaMultiResults: [],
        lodRows: [], lodUidCounter: 1, lodSelectedSigmaId: '', lodManualSigma: NaN,
        errBarRows: [], errBarUidCounter: 1,
        view: { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }, history: [], redoStack: [],
        peakSelection: null, peakSelections: [], moveSelection: null, editingStatUid: null, archivedSeries: []
      };
    }

    function saveCurrentDatasetState() {
      const ds = AppState.datasets.find(d => d.id === AppState.activeDatasetId);
      if (!ds) return;
      const snap = {};
      for (const k of DATASET_KEYS) snap[k] = AppState[k];
      ds.state = snap;
    }

    function applyDatasetState(ds) {
      AppState.activeDatasetId = ds.id;
      for (const k of DATASET_KEYS) AppState[k] = ds.state[k];
      if (!Array.isArray(AppState.peakSelections)) AppState.peakSelections = AppState.peakSelection ? [AppState.peakSelection] : [];
      if (!Array.isArray(AppState.archivedSeries)) AppState.archivedSeries = [];
      if (!Array.isArray(AppState.sigmaMultiResults)) AppState.sigmaMultiResults = [];
      if (!Array.isArray(AppState.lodRows)) AppState.lodRows = [];
      if (!Number.isFinite(Number(AppState.lodUidCounter))) AppState.lodUidCounter = AppState.lodRows.length + 1;
      if (typeof AppState.lodSelectedSigmaId !== 'string') AppState.lodSelectedSigmaId = '';
      if (typeof AppState.lodManualSigma !== 'number') AppState.lodManualSigma = NaN;
      if (!Array.isArray(AppState.errBarRows)) AppState.errBarRows = [];
      if (!Number.isFinite(Number(AppState.errBarUidCounter))) AppState.errBarUidCounter = AppState.errBarRows.length + 1;
      if (dom.selLodSigma) dom.selLodSigma.value = AppState.lodSelectedSigmaId || '';
      if (dom.numLodManualSigma) dom.numLodManualSigma.value = Number.isFinite(AppState.lodManualSigma) ? AppState.lodManualSigma : '';
      if (window.updateSigmaMultiUI) window.updateSigmaMultiUI();
      AppState.selectedTableCols.clear();
      AppState.selectedTableRows.clear();
      AppState.lastClickedTableRow = -1;
      AppState.tableCellSel = null;
      AppState.selectedTableRow = -1;
      AppState.focusHighlightActive = false;
      AppState.activeCalcGroup = 'ALL';
      AppState.bloatAlertDismissed = false;
      dom.selLayoutMode.value = AppState.layoutMode;
      dom.manualColBox.style.display = AppState.layoutMode === 'manual' ? '' : 'none';
      dom.seriesListBox.style.display = AppState.layoutMode === 'manual' ? 'none' : '';
      populateManualColumnSelectors();
      dom.fileInfo.textContent = AppState.rawRows.length > 0
        ? `${ds.name} · ${AppState.rawRows.length} 行 × ${AppState.colNames.length} 列 · ${AppState.series.length} 条曲线`
        : `${ds.name}（空白数据集）`;
    }

    function createAndSwitchDataset(name, initialEmpty = true) {
      saveCurrentDatasetState();
      const id = `ds_${AppState.datasetUidCounter++}`;
      const ds = { id, name: name || `数据集${AppState.datasets.length + 1}`, state: createEmptyDatasetState() };
      AppState.datasets.push(ds);
      if (initialEmpty) applyDatasetState(ds);
      else AppState.activeDatasetId = id;
      renderDatasetTabs();
      return ds;
    }

    function switchDataset(id) {
      if (id === AppState.activeDatasetId) return;
      saveCurrentDatasetState();
      const target = AppState.datasets.find(d => d.id === id);
      if (!target) return;
      applyDatasetState(target);
      renderDatasetTabs();
      if (AppState.mode === 'merge') renderMergePanel();
      refreshAll();
      setStatus(`已切换至数据集「${target.name}」。`);
    }

    function deleteDataset(id) {
      if (AppState.datasets.length <= 1) { alert('至少需保留 1 个数据集。'); return; }
      const targetDs = AppState.datasets.find(d => d.id === id);
      if (targetDs && targetDs.meta && targetDs.meta.isBlankRun) {
        deleteBlankRunDataset(id, false);
        return;
      }
      const idx = AppState.datasets.findIndex(d => d.id === id);
      if (idx < 0) return;
      const removed = AppState.datasets.splice(idx, 1)[0];
      if (AppState.activeDatasetId === id) {
        const next = AppState.datasets[Math.max(0, idx - 1)];
        applyDatasetState(next);
      }
      renderDatasetTabs();
      refreshAll();
      setStatus(`已关闭数据集「${removed.name}」。`);
    }

    function cloneDatasetState(src) {
      if (!src) return createEmptyDatasetState();
      const clonedSeries = (src.series || []).map((s, idx) => ({
        ...s,
        id: `s_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        origX: Float64Array.from(s.origX || []),
        origY: Float64Array.from(s.origY || []),
        curX: Float64Array.from(s.curX || []),
        curY: Float64Array.from(s.curY || [])
      }));
      return {
        fileName: src.fileName || '',
        headerRows: Array.isArray(src.headerRows) ? src.headerRows.map(r => Array.isArray(r) ? [...r] : r) : [],
        colNames: Array.isArray(src.colNames) ? [...src.colNames] : [],
        colGroups: Array.isArray(src.colGroups) ? [...src.colGroups] : [],
        colFormats: Array.isArray(src.colFormats) ? src.colFormats.map(f => f ? { ...f } : f) : [],
        rawRows: Array.isArray(src.rawRows) ? src.rawRows.map(r => Array.isArray(r) ? [...r] : r) : [],
        numericCols: Array.isArray(src.numericCols) ? [...src.numericCols] : [],
        layoutMode: src.layoutMode || 'xyxy',
        series: clonedSeries,
        activeSeriesIdx: Math.min(src.activeSeriesIdx || 0, Math.max(0, clonedSeries.length - 1)),
        manualXCol: src.manualXCol ?? 0,
        manualYCol: src.manualYCol ?? 1,
        peakStats: Array.isArray(src.peakStats) ? src.peakStats.map(p => ({ ...p, uid: AppState.peakUidCounter++ })) : [],
        peakGroupCounter: src.peakGroupCounter || 1,
        sigmaPoints: Array.isArray(src.sigmaPoints) ? src.sigmaPoints.map(p => ({ ...p, uid: AppState.sigmaUidCounter++ })) : [],
        sigmaMultiResults: Array.isArray(src.sigmaMultiResults) ? src.sigmaMultiResults.map(r => ({ ...r })) : [],
        lodRows: Array.isArray(src.lodRows) ? src.lodRows.map(r => ({ ...r })) : [],
        lodUidCounter: src.lodUidCounter || ((src.lodRows && src.lodRows.length) ? src.lodRows.length + 1 : 1),
        lodSelectedSigmaId: src.lodSelectedSigmaId || '',
        lodManualSigma: typeof src.lodManualSigma === 'number' ? src.lodManualSigma : NaN,
        errBarRows: Array.isArray(src.errBarRows) ? src.errBarRows.map(r => ({ ...r, vals: Array.isArray(r.vals) ? [...r.vals] : r.vals, seriesIds: Array.isArray(r.seriesIds) ? [...r.seriesIds] : r.seriesIds })) : [],
        errBarUidCounter: src.errBarUidCounter || ((src.errBarRows && src.errBarRows.length) ? src.errBarRows.length + 1 : 1),
        view: src.view ? { ...src.view } : { xMin: 0, xMax: 1, yMin: 0, yMax: 1 },
        history: [],
        redoStack: [],
        peakSelection: null,
        peakSelections: [],
        moveSelection: null,
        editingStatUid: null,
        archivedSeries: Array.isArray(src.archivedSeries) ? src.archivedSeries.map((s, idx) => ({
          ...s,
          id: `arch_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          origX: Float64Array.from(s.origX || []),
          origY: Float64Array.from(s.origY || []),
          curX: Float64Array.from(s.curX || []),
          curY: Float64Array.from(s.curY || [])
        })) : []
      };
    }

    function makeUniqueDatasetName(baseName) {
      const cleanBase = String(baseName || '数据集').replace(/_副本\d*$/, '').trim() || '数据集';
      const exist = new Set(AppState.datasets.map(d => d.name));
      let cand = `${cleanBase}_副本`;
      let idx = 2;
      while (exist.has(cand)) cand = `${cleanBase}_副本${idx++}`;
      return cand;
    }

    function updatePasteDatasetBtn() {
      if (!dom.btnPasteDataset) return;
      const has = Boolean(AppState.copiedDataset);
      dom.btnPasteDataset.style.display = has ? '' : 'none';
      if (has) dom.btnPasteDataset.title = `粘贴「${AppState.copiedDataset.name}」为新副本`;
    }

    function isDatasetReference(ds) {
      return Boolean(ds && ds.meta && (ds.meta.isCopiedRef || ds.meta.isReference));
    }

    function serializeSingleDatasetState(st) {
      const serList = list => (list || []).map(s => ({
        id: s.id, name: s.name, xCol: s.xCol, yCol: s.yCol, color: s.color, visible: s.visible, isSimulated: Boolean(s.isSimulated), simBaseId: s.simBaseId || '',
        ...(s.sourceDatRelPath ? { sourceDatRelPath: s.sourceDatRelPath } : {}),
        ...(s.meta ? { meta: s.meta } : {}),
        origX: Array.from(s.origX || []), origY: Array.from(s.origY || []),
        curX: Array.from(s.curX || []), curY: Array.from(s.curY || [])
      }));
      return {
        fileName: st.fileName || '',
        headerRows: st.headerRows || [],
        colNames: st.colNames || [],
        colGroups: st.colGroups || [],
        colFormats: st.colFormats || [],
        rawRows: st.rawRows || [],
        numericCols: (st.numericCols || []).map(col => Array.from(col)),
        layoutMode: st.layoutMode || 'xyxy',
        series: serList(st.series),
        archivedSeries: serList(st.archivedSeries),
        activeSeriesIdx: st.activeSeriesIdx || 0,
        manualXCol: st.manualXCol ?? 0,
        manualYCol: st.manualYCol ?? 1,
        peakStats: st.peakStats || [],
        peakGroupCounter: st.peakGroupCounter || 1,
        sigmaPoints: st.sigmaPoints || [],
        sigmaMultiResults: st.sigmaMultiResults || [],
        lodRows: st.lodRows || [],
        lodUidCounter: st.lodUidCounter || 1,
        lodSelectedSigmaId: st.lodSelectedSigmaId || '',
        lodManualSigma: Number.isFinite(st.lodManualSigma) ? st.lodManualSigma : null,
        errBarRows: st.errBarRows || [],
        errBarUidCounter: st.errBarUidCounter || 1,
        view: st.view || { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }
      };
    }

    function deserializeSingleDatasetState(st) {
      const d = st || {};
      const mapSer = list => (list || []).map((s, idx) => ({
        ...s,
        id: `s_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        origX: Float64Array.from(s.origX || []),
        origY: Float64Array.from(s.origY || []),
        curX: Float64Array.from(s.curX || []),
        curY: Float64Array.from(s.curY || [])
      }));
      return {
        fileName: d.fileName || '',
        headerRows: Array.isArray(d.headerRows) ? d.headerRows.map(r => Array.isArray(r) ? [...r] : r) : [],
        colNames: Array.isArray(d.colNames) ? [...d.colNames] : [],
        colGroups: Array.isArray(d.colGroups) ? [...d.colGroups] : [],
        colFormats: Array.isArray(d.colFormats) ? d.colFormats.map(f => f ? { ...f } : f) : [],
        rawRows: Array.isArray(d.rawRows) ? d.rawRows.map(r => Array.isArray(r) ? [...r] : r) : [],
        numericCols: (d.numericCols || []).map(arr => Float64Array.from(arr)),
        layoutMode: d.layoutMode || 'xyxy',
        series: mapSer(d.series),
        archivedSeries: mapSer(d.archivedSeries),
        activeSeriesIdx: d.activeSeriesIdx || 0,
        manualXCol: d.manualXCol ?? 0,
        manualYCol: d.manualYCol ?? 1,
        peakStats: Array.isArray(d.peakStats) ? d.peakStats.map(p => ({ ...p, uid: AppState.peakUidCounter++ })) : [],
        peakGroupCounter: d.peakGroupCounter || 1,
        sigmaPoints: Array.isArray(d.sigmaPoints) ? d.sigmaPoints.map(p => ({ ...p, uid: AppState.sigmaUidCounter++ })) : [],
        sigmaMultiResults: Array.isArray(d.sigmaMultiResults) ? d.sigmaMultiResults.map(r => ({ ...r })) : [],
        lodRows: Array.isArray(d.lodRows) ? d.lodRows.map(r => ({ ...r })) : [],
        lodUidCounter: d.lodUidCounter || ((d.lodRows && d.lodRows.length) ? d.lodRows.length + 1 : 1),
        lodSelectedSigmaId: d.lodSelectedSigmaId || '',
        lodManualSigma: typeof d.lodManualSigma === 'number' ? d.lodManualSigma : NaN,
        errBarRows: Array.isArray(d.errBarRows) ? d.errBarRows.map(r => ({ ...r })) : [],
        errBarUidCounter: d.errBarUidCounter || ((d.errBarRows && d.errBarRows.length) ? d.errBarRows.length + 1 : 1),
        view: d.view ? { ...d.view } : { xMin: 0, xMax: 1, yMin: 0, yMax: 1 },
        history: [], redoStack: [], peakSelection: null, peakSelections: [], moveSelection: null, editingStatUid: null
      };
    }

    function syncCopiedDatasetFromStorage() {
      try {
        const raw = localStorage.getItem(CROSS_TAB_DS_CLIP_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.name && parsed.state) {
          AppState.copiedDataset = {
            name: parsed.name,
            meta: parsed.meta ? { ...parsed.meta } : {},
            sourceProject: parsed.sourceProject || '',
            state: deserializeSingleDatasetState(parsed.state),
            fromCrossTab: true
          };
          updatePasteDatasetBtn();
        }
      } catch { /* ignore storage parse error */ }
    }

    function copyDatasetToClipboard(id) {
      saveCurrentDatasetState();
      const src = AppState.datasets.find(d => d.id === id);
      if (!src) return;
      AppState.copiedDataset = {
        name: src.name,
        meta: src.meta ? { ...src.meta } : {},
        sourceProject: AppState.projectFileName || '',
        state: cloneDatasetState(src.state),
        fromCrossTab: false
      };
      let crossSaved = false;
      try {
        const payload = JSON.stringify({
          name: src.name,
          meta: src.meta || {},
          sourceProject: AppState.projectFileName || '',
          state: serializeSingleDatasetState(src.state),
          copiedAt: Date.now()
        });
        if (payload.length <= 4200000) {
          localStorage.setItem(CROSS_TAB_DS_CLIP_KEY, payload);
          crossSaved = true;
        }
      } catch { /* quota exceeded: still works within current tab */ }
      updatePasteDatasetBtn();
      setStatus(crossSaved
        ? `已复制子项目「${src.name}」：可在本工程或其他打开的 WK-DataProc 窗口直接点击「粘贴副本」。`
        : `已复制子项目「${src.name}」（体量较大仅限本窗口粘贴；跨工程请用「导入数据 → 从 .wkdp 导入指定子项目」）。`);
    }

    // 跨子项目 / 跨窗口单条或多条曲线复制粘贴 (v6.10.0)
    function serializeSeriesItemForClip(s) {
      return {
        name: s.name || '未命名曲线',
        color: s.color || '#2563eb',
        isSimulated: Boolean(s.isSimulated),
        simBaseId: s.simBaseId || '',
        sourceDatRelPath: s.sourceDatRelPath || '',
        meta: s.meta ? { ...s.meta } : undefined,
        origX: Array.from(s.origX || []),
        origY: Array.from(s.origY || []),
        curX: Array.from(s.curX || []),
        curY: Array.from(s.curY || [])
      };
    }

    function deserializeSeriesItemFromClip(raw) {
      return {
        name: String(raw.name || '复制曲线'),
        color: raw.color || '#2563eb',
        isSimulated: Boolean(raw.isSimulated),
        simBaseId: raw.simBaseId || '',
        sourceDatRelPath: raw.sourceDatRelPath || '',
        meta: raw.meta ? { ...raw.meta } : undefined,
        origX: Float64Array.from(raw.origX || raw.curX || []),
        origY: Float64Array.from(raw.origY || raw.curY || []),
        curX: Float64Array.from(raw.curX || raw.origX || []),
        curY: Float64Array.from(raw.curY || raw.origY || [])
      };
    }

    function updatePasteSeriesBtn() {
      const cnt = Array.isArray(AppState.copiedSeriesList) ? AppState.copiedSeriesList.length : 0;
      if (dom.btnPasteSeries) {
        dom.btnPasteSeries.disabled = cnt === 0;
        dom.btnPasteSeries.textContent = cnt > 0 ? `粘贴(${cnt})` : '粘贴';
        dom.btnPasteSeries.style.borderColor = cnt > 0 ? '#2563eb' : '';
        dom.btnPasteSeries.style.color = cnt > 0 ? '#1d4ed8' : '';
        dom.btnPasteSeries.style.background = cnt > 0 ? '#eff6ff' : '';
      }
      if (dom.ctxSeriesPaste) {
        dom.ctxSeriesPaste.disabled = cnt === 0;
        dom.ctxSeriesPaste.textContent = cnt > 0 ? `粘贴曲线到当前子项目 (${cnt} 条)` : '粘贴曲线到当前子项目';
      }
    }

    function syncCopiedSeriesFromStorage() {
      try {
        const raw = localStorage.getItem(CROSS_TAB_SERIES_CLIP_KEY);
        if (!raw) { updatePasteSeriesBtn(); return; }
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          AppState.copiedSeriesList = parsed.items.map(deserializeSeriesItemFromClip);
        }
      } catch { /* ignore storage parse error */ }
      updatePasteSeriesBtn();
    }

    function copySelectedSeriesToClipboard(indicesOpt = null) {
      const idxs = Array.isArray(indicesOpt) && indicesOpt.length > 0 ? indicesOpt : getSelectedSeriesIndices('active');
      const items = idxs.map(i => AppState.series[i]).filter(Boolean);
      if (items.length === 0) { setStatus('请先选中至少 1 条曲线再复制。'); return; }
      AppState.copiedSeriesList = items.map(s => deserializeSeriesItemFromClip(serializeSeriesItemForClip(s)));
      let crossSaved = false;
      try {
        const payload = JSON.stringify({
          sourceDataset: (AppState.datasets.find(d => d.id === AppState.activeDatasetId) || {}).name || '',
          sourceProject: AppState.projectFileName || '',
          items: items.map(serializeSeriesItemForClip),
          copiedAt: Date.now()
        });
        if (payload.length <= 4200000) {
          localStorage.setItem(CROSS_TAB_SERIES_CLIP_KEY, payload);
          crossSaved = true;
        }
      } catch { /* quota exceeded */ }
      updatePasteSeriesBtn();
      const names = items.slice(0, 3).map(s => s.name).join('、') + (items.length > 3 ? ` 等 ${items.length} 条` : '');
      setStatus(crossSaved
        ? `已复制 ${items.length} 条曲线（${names}）：可粘贴到当前子项目、其他子项目或其他 WK-DataProc 窗口。`
        : `已复制 ${items.length} 条曲线（${names}，仅限当前窗口内粘贴）。`);
    }

    function makeUniqueSeriesName(baseName, existSet) {
      const clean = String(baseName || '曲线').trim().replace(/_(?:复制|副本)\d*$/, '');
      let candidate = `${clean}_复制`;
      let k = 2;
      while (existSet.has(candidate)) { candidate = `${clean}_复制${k++}`; }
      return candidate;
    }

    function cloneSeriesArrayForHistory(list) {
      return (list || []).map(s => ({
        ...s,
        meta: s.meta ? { ...s.meta } : undefined,
        origX: new Float64Array(s.origX || []),
        origY: new Float64Array(s.origY || []),
        curX: new Float64Array(s.curX || []),
        curY: new Float64Array(s.curY || [])
      }));
    }

    function pushSeriesStructureHistory(label) {
      AppState.lastLiveOp = null;
      AppState.history.push({
        kind: 'structure',
        seriesSnap: cloneSeriesArrayForHistory(AppState.series),
        archivedSnap: cloneSeriesArrayForHistory(AppState.archivedSeries),
        activeSeriesIdx: AppState.activeSeriesIdx,
        selectedIds: Array.from(AppState.selectedSeriesIds || []),
        peakStatsSnap: (AppState.peakStats || []).map(x => ({ ...x })),
        sigmaPointsSnap: (AppState.sigmaPoints || []).map(x => ({ ...x })),
        label
      });
      if (AppState.history.length > MAX_HISTORY) AppState.history.shift();
      AppState.redoStack = [];
      updateActionButtons();
    }

    function pasteCopiedSeriesToCurrent() {
      syncCopiedSeriesFromStorage();
      const list = Array.isArray(AppState.copiedSeriesList) ? AppState.copiedSeriesList : [];
      if (list.length === 0) { setStatus('剪贴板中暂无已复制的曲线。'); return; }
      pushSeriesStructureHistory(`粘贴 ${list.length} 条曲线`);
      const wasEmpty = AppState.series.length === 0;
      if (wasEmpty) {
        AppState.layoutMode = 'xyxy';
        if (dom.selLayoutMode) dom.selLayoutMode.value = 'xyxy';
        if (dom.manualColBox) dom.manualColBox.style.display = 'none';
        if (dom.seriesListBox) dom.seriesListBox.style.display = '';
      }
      const existNames = new Set(AppState.series.map(s => s.name));
      const existColors = new Set(AppState.series.map(s => s.color));
      const addedIndices = [];
      for (const item of list) {
        const name = makeUniqueSeriesName(item.name, existNames);
        existNames.add(name);
        let color = item.color;
        if (!color || existColors.has(color)) {
          color = PALETTE[(AppState.series.length + addedIndices.length) % PALETTE.length];
        }
        existColors.add(color);
        const newS = {
          id: `paste_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name,
          xCol: -1,
          yCol: -1,
          color,
          visible: true,
          isSimulated: false,
          simBaseId: '',
          sourceDatRelPath: item.sourceDatRelPath || '',
          meta: item.meta ? { ...item.meta } : undefined,
          origX: new Float64Array(item.origX),
          origY: new Float64Array(item.origY),
          curX: new Float64Array(item.curX),
          curY: new Float64Array(item.curY)
        };
        AppState.series.push(newS);
        addedIndices.push(AppState.series.length - 1);
      }
      if (addedIndices.length > 0) {
        AppState.activeSeriesIdx = addedIndices[addedIndices.length - 1];
        AppState.selectedSeriesIds = new Set(addedIndices.map(i => AppState.series[i].id));
        AppState.lastSeriesAnchorIdx = AppState.activeSeriesIdx;
        if (wasEmpty) resetView();
        refreshAll();
        setStatus(`已粘贴 ${addedIndices.length} 条曲线到当前子项目，画布与实时数据表已同步更新。`);
      }
    }

    function archiveSelectedSeries(indicesOpt = null) {
      const idxs = (Array.isArray(indicesOpt) && indicesOpt.length > 0 ? indicesOpt : getSelectedSeriesIndices('active'))
        .filter(i => i >= 0 && i < AppState.series.length)
        .sort((a, b) => b - a);
      if (idxs.length === 0) return;
      pushSeriesStructureHistory(`折叠删除 ${idxs.length} 条曲线`);
      if (!Array.isArray(AppState.archivedSeries)) AppState.archivedSeries = [];
      for (const i of idxs) {
        const [removed] = AppState.series.splice(i, 1);
        if (removed) AppState.archivedSeries.push(removed);
      }
      AppState.activeSeriesIdx = Math.max(0, Math.min(AppState.activeSeriesIdx, AppState.series.length - 1));
      AppState.selectedSeriesIds.clear();
      if (AppState.series[AppState.activeSeriesIdx]) AppState.selectedSeriesIds.add(AppState.series[AppState.activeSeriesIdx].id);
      AppState.selectedTableCols.clear();
      AppState.selectedTableRows.clear();
      AppState.tableCellSel = null;
      refreshAll();
      setStatus(`已折叠删除 ${idxs.length} 条曲线（可在左侧「已折叠曲线」抽屉中随时恢复）。`);
    }

    function deleteSelectedSeriesPermanently(indicesOpt = null) {
      const idxs = (Array.isArray(indicesOpt) && indicesOpt.length > 0 ? indicesOpt : getSelectedSeriesIndices('active'))
        .filter(i => i >= 0 && i < AppState.series.length)
        .sort((a, b) => a - b);
      if (idxs.length === 0) { setStatus('请先选中至少 1 条曲线再删除。'); return; }
      const delSet = new Set(idxs);
      const names = idxs.slice(0, 3).map(i => AppState.series[i].name).join('、') + (idxs.length > 3 ? ` 等 ${idxs.length} 条` : '');
      if (!confirm(`确定彻底删除选中的 ${idxs.length} 条曲线（${names}）及其对应数据吗？\n（提示：如需可恢复，请改用右键「折叠删除」。）`)) return;
      pushSeriesStructureHistory(`删除 ${idxs.length} 条曲线`);

      // 构建旧索引 -> 新索引映射，同步更新峰统计、空白 σ 点等关联数据
      const oldToNew = new Map();
      const newSeries = [];
      AppState.series.forEach((s, oldIdx) => {
        if (!delSet.has(oldIdx)) {
          oldToNew.set(oldIdx, newSeries.length);
          newSeries.push(s);
        }
      });
      AppState.series = newSeries;

      if (Array.isArray(AppState.peakStats)) {
        AppState.peakStats = AppState.peakStats
          .filter(st => oldToNew.has(st.seriesIdx))
          .map(st => ({ ...st, seriesIdx: oldToNew.get(st.seriesIdx) }));
      }
      if (Array.isArray(AppState.sigmaPoints)) {
        AppState.sigmaPoints = AppState.sigmaPoints
          .filter(p => oldToNew.has(p.seriesIdx))
          .map(p => ({ ...p, seriesIdx: oldToNew.get(p.seriesIdx) }));
      }
      if (AppState.series.length === 0) {
        AppState.rawRows = [];
        AppState.numericCols = [];
        AppState.colNames = [];
        AppState.colGroups = [];
        AppState.colFormats = [];
        AppState.headerRows = [];
      }
      AppState.activeSeriesIdx = Math.max(0, Math.min(AppState.activeSeriesIdx, AppState.series.length - 1));
      AppState.selectedSeriesIds.clear();
      if (AppState.series[AppState.activeSeriesIdx]) AppState.selectedSeriesIds.add(AppState.series[AppState.activeSeriesIdx].id);
      AppState.selectedTableCols.clear();
      AppState.selectedTableRows.clear();
      AppState.tableCellSel = null;
      AppState.selectedTableRow = -1;
      refreshAll();
      setStatus(`已彻底删除 ${idxs.length} 条曲线（${names}）及其对应数据表与统计记录。`);
    }

    function pasteDatasetAfter(afterId = null) {
      if (!AppState.copiedDataset) return null;
      saveCurrentDatasetState();
      const newId = `ds_${AppState.datasetUidCounter++}`;
      const newName = makeUniqueDatasetName(AppState.copiedDataset.name);
      const isCross = Boolean(AppState.copiedDataset.fromCrossTab);
      const baseMeta = AppState.copiedDataset.meta ? { ...AppState.copiedDataset.meta } : {};
      const newMeta = isCross
        ? { ...baseMeta, isCopiedRef: true, isReference: true, copiedFrom: AppState.copiedDataset.sourceProject || '其他WKDP工程' }
        : baseMeta;
      const newDs = { id: newId, name: newName, meta: newMeta, state: cloneDatasetState(AppState.copiedDataset.state) };
      newDs.state.fileName = newName;
      const afterIdx = afterId ? AppState.datasets.findIndex(d => d.id === afterId) : -1;
      if (afterIdx >= 0) AppState.datasets.splice(afterIdx + 1, 0, newDs);
      else AppState.datasets.push(newDs);
      applyDatasetState(newDs);
      renderDatasetTabs();
      refreshAll();
      setStatus(isCross
        ? `已跨工程粘贴参照子项目「${newName}」（已标记为参照，工作流 Stage 2/3/4 默认跳过，右键可取消标记）。`
        : `已粘贴并切换至副本子项目「${newName}」（与原项目完全独立，修改互不影响）。`);
      return newDs;
    }

    function duplicateDataset(id) {
      copyDatasetToClipboard(id);
      return pasteDatasetAfter(id);
    }

    function reorderDataset(dragId, targetId, placeAfter) {
      if (!dragId || !targetId || dragId === targetId) return;
      const fromIdx = AppState.datasets.findIndex(d => d.id === dragId);
      let toIdx = AppState.datasets.findIndex(d => d.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = AppState.datasets.splice(fromIdx, 1);
      toIdx = AppState.datasets.findIndex(d => d.id === targetId);
      const insertIdx = placeAfter ? (toIdx + 1) : toIdx;
      AppState.datasets.splice(insertIdx, 0, moved);
      renderDatasetTabs();
      setStatus(`已调整子项目「${moved.name}」顺序至第 ${insertIdx + 1} 位。`);
    }

    function startInlineRenameDataset(ds, tabEl) {
      if (!ds || !tabEl) return;
      const labelSpan = tabEl.querySelector('.ds-label');
      if (!labelSpan) return;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ds-tab-edit';
      inp.value = ds.name;
      inp.dataset.inlineRename = '1';
      tabEl.draggable = false;
      labelSpan.replaceWith(inp);
      inp.focus();
      inp.select();
      let finished = false;
      const commit = (save) => {
        if (finished) return;
        finished = true;
        const nn = inp.value.trim();
        if (save && nn && nn !== ds.name) {
          const oldDsName = ds.name;
          ds.name = nn;
          if (ds.state) ds.state.fileName = nn;
          if (ds.id === AppState.activeDatasetId) {
            AppState.fileName = nn;
            dom.fileInfo.textContent = AppState.rawRows.length > 0
              ? `${ds.name} · ${AppState.rawRows.length} 行 × ${AppState.colNames.length} 列 · ${AppState.series.length} 条曲线`
              : `${ds.name}（空白数据集）`;
          }
          // 同步更新全局 LOD 库中关联子项目名与电极名，避免改名后残留旧电极名或重复建项 (v6.14.4)
          const curProj = getCurrentProjectDisplayName();
          const newElecDisp = canonicalizeElectrodeDisplay((ds.meta && ds.meta.boundElectrode) || extractElectrodeInfo(nn).display);
          const newElecKey = getElectrodeCanonicalKey(newElecDisp);
          if (ds.meta && ds.meta.boundElectrode) ds.meta.boundElectrode = newElecDisp;
          let lodRenamed = false;
          for (const rec of (AppState.savedLods || [])) {
            if (rec && rec.projectName === curProj && (rec.datasetId === ds.id || rec.datasetName === oldDsName)) {
              const anCanon = normalizeAnalyteCanonical(rec.analyteLabel || rec.analyte || '');
              const anKey = anCanon.known ? anCanon.key : (rec.analyte || '');
              rec.datasetId = ds.id;
              rec.datasetName = nn;
              rec.electrode = newElecDisp;
              rec.name = `${newElecDisp}_${anCanon.label}`;
              rec.uniqueKey = `${curProj}::${newElecKey || nn}::${anKey}`;
              lodRenamed = true;
            }
          }
          if (lodRenamed) { persistSavedLods(true); renderSavedLodLibrary(); }
          setStatus(`已将子项目重命名为「${nn}」。`);
        }
        renderDatasetTabs();
      };
      inp.addEventListener('click', e => e.stopPropagation());
      inp.addEventListener('mousedown', e => e.stopPropagation());
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); commit(true); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commit(false); }
      });
      inp.addEventListener('blur', () => commit(true));
    }

    function openDatasetContextMenu(dsId, clientX, clientY) {
      closeAllPopups();
      syncCopiedDatasetFromStorage();
      AppState.ctxTargetDatasetId = dsId;
      const menu = dom.dsCtxMenu;
      if (!menu) return;
      if (dom.ctxDsPaste) {
        const has = Boolean(AppState.copiedDataset);
        dom.ctxDsPaste.disabled = !has;
        dom.ctxDsPaste.textContent = has ? `在此后粘贴副本（${AppState.copiedDataset.name}）` : '在此后粘贴副本（请先复制）';
      }
      if (dom.ctxDsToggleRef) {
        const targetDs = AppState.datasets.find(d => d.id === dsId);
        const isRef = isDatasetReference(targetDs);
        dom.ctxDsToggleRef.textContent = isRef ? '取消参照标记（纳入工作流处理）' : '设为参照子项目（工作流默认跳过）';
      }
      if (dom.ctxDsDelete) dom.ctxDsDelete.disabled = AppState.datasets.length <= 1;
      menu.classList.add('open');
      const mw = menu.offsetWidth || 210, mh = menu.offsetHeight || 190;
      const left = Math.min(window.innerWidth - mw - 8, Math.max(8, clientX));
      const top = Math.min(window.innerHeight - mh - 8, Math.max(8, clientY));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }

    function renderDatasetTabs() {
      if (!dom.datasetTabs) return;
      dom.datasetTabs.innerHTML = '';
      AppState.datasets.forEach(ds => {
        const isAct = ds.id === AppState.activeDatasetId;
        const cnt = isAct ? AppState.series.length : (ds.state.series ? ds.state.series.length : 0);
        const tab = document.createElement('div');
        tab.className = 'ds-tab' + (isAct ? ' active' : '');
        tab.dataset.dsId = ds.id;
        tab.draggable = true;
        const isRef = isDatasetReference(ds);
        const isBlankRun = Boolean(ds.meta && ds.meta.isBlankRun);
        const runNo = isBlankRun ? (Number(ds.meta.blankRunNo) || 2) : 0;
        const isActBlank = isBlankRun && ds.meta.isActiveBlank !== false;
        tab.title = isBlankRun
          ? `第 ${runNo} 次空白实验（${isActBlank ? '当前生效空白源' : '历史空白实验'}）· 保留原空白不变 · 点 × 可删除并自动回退`
          : (isRef
            ? '参照子项目（工作流 Stage 2/3/4 默认跳过）· 单击切换 · 双击改名 · 拖动调序 · 右键可取消参照标记'
            : '单击切换 · 双击改名 · 拖动调序 · 右键复制/粘贴副本');
        const refBadge = isRef ? '<span style="font-size:10px;padding:0 4px;border-radius:3px;background:rgba(100,116,139,0.22);color:inherit;font-weight:600;" title="参照子项目：工作流默认跳过">参</span>' : '';
        const blankBadge = isBlankRun ? `<span class="ds-blank-badge ${isActBlank ? 'is-active' : 'is-hist'}" title="${isActBlank ? '当前生效空白实验' : '历史空白实验'}">第${runNo}次${isActBlank ? '·生效' : ''}</span>` : '';
        tab.innerHTML = `${refBadge}${blankBadge}<span class="ds-label">${escapeHtml(ds.name)}${cnt > 0 ? ` (${cnt})` : ''}</span>${AppState.datasets.length > 1 ? '<span class="ds-close" title="关闭/删除该数据集">×</span>' : ''}`;
        tab.addEventListener('click', e => {
          if (e.target.closest('.ds-close')) { deleteDataset(ds.id); return; }
          if (e.target.closest('.ds-tab-edit')) return;
          switchDataset(ds.id);
        });
        tab.addEventListener('dblclick', e => {
          if (e.target.closest('.ds-close')) return;
          e.stopPropagation();
          startInlineRenameDataset(ds, tab);
        });
        tab.addEventListener('contextmenu', e => {
          e.preventDefault();
          e.stopPropagation();
          openDatasetContextMenu(ds.id, e.clientX, e.clientY);
        });
        tab.addEventListener('dragstart', e => {
          AppState.draggingDatasetId = ds.id;
          tab.classList.add('dragging');
          if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ds.id); }
        });
        tab.addEventListener('dragover', e => {
          if (!AppState.draggingDatasetId || AppState.draggingDatasetId === ds.id) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          const rect = tab.getBoundingClientRect();
          const isRight = (e.clientX - rect.left) > rect.width / 2;
          tab.classList.toggle('drag-over-left', !isRight);
          tab.classList.toggle('drag-over-right', isRight);
        });
        tab.addEventListener('dragleave', () => {
          tab.classList.remove('drag-over-left', 'drag-over-right');
        });
        tab.addEventListener('drop', e => {
          e.preventDefault();
          const rect = tab.getBoundingClientRect();
          const isRight = (e.clientX - rect.left) > rect.width / 2;
          tab.classList.remove('drag-over-left', 'drag-over-right');
          const dragId = AppState.draggingDatasetId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
          AppState.draggingDatasetId = null;
          reorderDataset(dragId, ds.id, isRight);
        });
        tab.addEventListener('dragend', () => {
          AppState.draggingDatasetId = null;
          dom.datasetTabs.querySelectorAll('.ds-tab').forEach(el => el.classList.remove('dragging', 'drag-over-left', 'drag-over-right'));
        });
        dom.datasetTabs.appendChild(tab);
      });
      updatePasteDatasetBtn();
    }

    /** 底层全链路级联同步：曲线变动后自动更新 ①峰统计(重寻峰顶) → ②空白σ点 → ③LOD校准表 → ④误差棒表 */
    function syncStatsWithCurves() {
      const statByUid = new Map();
      for (const st of AppState.peakStats) {
        const s = AppState.series[st.seriesIdx];
        if (!s || !s.curX || s.curX.length === 0) continue;
        if (Number.isFinite(st.xMinSel) && Number.isFinite(st.xMaxSel)) {
          let bestRow = -1, bestY = -Infinity;
          for (let i = 0; i < s.curX.length; i++) {
            if (s.curX[i] >= st.xMinSel && s.curX[i] <= st.xMaxSel && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) {
              bestY = s.curY[i]; bestRow = i;
            }
          }
          if (bestRow >= 0) st.rowIdx = bestRow;
        }
        if (st.rowIdx < 0 || st.rowIdx >= s.curX.length) continue;
        st.xVal = s.curX[st.rowIdx]; st.yVal = s.curY[st.rowIdx];
        st.xStr = getFormattedSeriesVal(s, st.rowIdx, 'x');
        st.yStr = getFormattedSeriesVal(s, st.rowIdx, 'y');
        statByUid.set(st.uid, st);
      }
      for (const p of AppState.sigmaPoints) {
        const s = AppState.series[p.seriesIdx];
        if (!s || !s.curX || s.curX.length === 0) continue;
        if (Number.isFinite(p.xMinSel) && Number.isFinite(p.xMaxSel)) {
          let bestRow = -1, bestY = -Infinity;
          for (let i = 0; i < s.curX.length; i++) {
            if (s.curX[i] >= p.xMinSel && s.curX[i] <= p.xMaxSel && !Number.isNaN(s.curY[i]) && s.curY[i] > bestY) {
              bestY = s.curY[i]; bestRow = i;
            }
          }
          if (bestRow >= 0) p.rowIdx = bestRow;
        }
        if (p.rowIdx < 0 || p.rowIdx >= s.curX.length) continue;
        p.xVal = s.curX[p.rowIdx]; p.yVal = s.curY[p.rowIdx];
        p.xStr = getFormattedSeriesVal(s, p.rowIdx, 'x');
        p.yStr = getFormattedSeriesVal(s, p.rowIdx, 'y');
      }
      if (AppState.liveSigmaDatasetId === AppState.activeDatasetId) syncLiveSigmaFromBoundDataset();
      // 按条件名建立当前峰统计实时索引（兜底重连，防止重寻峰/旧工程/新增平行曲线后 uid 断链）
      const statsByCond = new Map();
      for (const st of AppState.peakStats) {
        const s = AppState.series[st.seriesIdx];
        const cond = s ? extractConditionNameFromSeries(s.name) : (st.groupName || `峰${st.groupOrder}`);
        if (!statsByCond.has(cond)) statsByCond.set(cond, []);
        statsByCond.get(cond).push(st);
      }

      // 级联更新误差棒汇总表（优先按 statUids 同步，断链或同条件新增平行曲线时自动按条件名重拉）
      const errByUid = new Map();
      const errByConc = new Map();
      const errScale = Number(AppState.errBarScale) || 1;
      for (const row of AppState.errBarRows) {
        let updatedByUid = false;
        if (Array.isArray(row.statUids) && row.statUids.length > 0) {
          for (let k = 0; k < row.statUids.length; k++) {
            const uid = row.statUids[k];
            if (uid && statByUid.has(uid)) {
              row.values[k] = statByUid.get(uid).yVal;
              updatedByUid = true;
            }
          }
        }
        // 若来源为峰统计但 uid 未命中（如重寻峰或旧工程），按条件名自动重连最新峰值
        const isFromStats = !row.source || String(row.source).includes('峰统计');
        if (isFromStats && !updatedByUid && statsByCond.has(row.label)) {
          const matchedStats = statsByCond.get(row.label);
          row.values = matchedStats.map(st => st.yVal);
          row.statUids = matchedStats.map(st => st.uid);
        }
        errByUid.set(row.uid, row);
        const mConc = String(row.label || '').match(/([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
        if (mConc) {
          const cNum = Number(mConc[1]);
          if (Number.isFinite(cNum) && !errByConc.has(cNum)) errByConc.set(cNum, row);
        }
      }

      // 级联更新 LOD 校准表（优先同步绑定的误差棒 Mean ± SD；uid 断链时按浓度自动重连误差棒；无误差棒时回退单条峰统计）
      for (const row of AppState.lodRows) {
        let er = (row.errBarUid && errByUid.has(row.errBarUid)) ? errByUid.get(row.errBarUid) : null;
        if (!er && Number.isFinite(row.conc) && errByConc.has(row.conc) && (!row.source || !String(row.source).includes('粘贴'))) {
          er = errByConc.get(row.conc);
          row.errBarUid = er.uid;
        }
        if (er) {
          const stObj = computeSampleStats(er.values.map(v => v * errScale));
          if (stObj && stObj.n > 0) {
            row.yVal = stObj.mean;
            row.yStr = formatScientificNice(stObj.mean);
            row.sd = stObj.n >= 2 ? stObj.sigma : NaN;
            row.n = stObj.n;
          }
        } else if (row.statUid && statByUid.has(row.statUid)) {
          const st = statByUid.get(row.statUid);
          row.yVal = st.yVal; row.yStr = st.yStr;
        }
      }
    }

    /** 自动识别 UTF-8 / GBK 编码读取本地文件（解决国内仪器与 Excel 中文表头乱码） */
    function readFileSmartText(file, onLoaded) {
      const reader = new FileReader();
      reader.onload = ev => {
        const buf = new Uint8Array(ev.target.result);
        let text = '';
        try {
          text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
        } catch {
          try { text = new TextDecoder('gbk').decode(buf); }
          catch { text = new TextDecoder('utf-8').decode(buf); }
        }
        onLoaded(text);
      };
      reader.readAsArrayBuffer(file);
    }

    /* =========================================================================
       PROJECT SAVE / LOAD (.wkdp) & AUTO-SAVE (1 / 5 / 10 分钟定时保存)
       ========================================================================= */
    function getTodayDateStr() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function serializeHistoryStackForProject(stack, maxSteps = 20, maxTotalPts = 60000) {
      const list = Array.isArray(stack) ? stack : [];
      const kept = [];
      let ptsUsed = 0;
      for (let i = list.length - 1; i >= 0 && kept.length < maxSteps; i--) {
        const e = list[i];
        if (!e || e.kind === 'structure') continue;
        if (Array.isArray(e.multi) && e.multi.length > 0) {
          const stepPts = e.multi.reduce((a, it) => a + (it.xSnap ? it.xSnap.length : 0), 0);
          if (kept.length > 0 && ptsUsed + stepPts > maxTotalPts) break;
          ptsUsed += stepPts;
          kept.push({
            label: e.label || '',
            multi: e.multi.map(it => ({
              seriesIdx: it.seriesIdx,
              xSnap: Array.from(it.xSnap || []),
              ySnap: Array.from(it.ySnap || [])
            }))
          });
        } else if (Number.isInteger(e.seriesIdx) && e.xSnap && e.ySnap) {
          const stepPts = e.xSnap.length;
          if (kept.length > 0 && ptsUsed + stepPts > maxTotalPts) break;
          ptsUsed += stepPts;
          kept.push({
            seriesIdx: e.seriesIdx,
            xSnap: Array.from(e.xSnap),
            ySnap: Array.from(e.ySnap),
            label: e.label || ''
          });
        }
      }
      return kept.reverse();
    }

    function deserializeHistoryStackFromProject(raw, seriesCount) {
      if (!Array.isArray(raw)) return [];
      const out = [];
      for (const e of raw) {
        if (!e) continue;
        if (Array.isArray(e.multi)) {
          const multi = e.multi
            .filter(it => it && Number.isInteger(it.seriesIdx) && it.seriesIdx >= 0 && it.seriesIdx < seriesCount && Array.isArray(it.xSnap) && Array.isArray(it.ySnap))
            .map(it => ({ seriesIdx: it.seriesIdx, xSnap: Float64Array.from(it.xSnap), ySnap: Float64Array.from(it.ySnap) }));
          if (multi.length > 0) out.push({ multi, label: e.label || '' });
        } else if (Number.isInteger(e.seriesIdx) && e.seriesIdx >= 0 && e.seriesIdx < seriesCount && Array.isArray(e.xSnap) && Array.isArray(e.ySnap)) {
          out.push({ seriesIdx: e.seriesIdx, xSnap: Float64Array.from(e.xSnap), ySnap: Float64Array.from(e.ySnap), label: e.label || '' });
        }
      }
      return out;
    }

    function serializeProjectObject() {
      saveCurrentDatasetState();
      const serializeSeries = list => (list || []).map(s => ({
        id: s.id, name: s.name, xCol: s.xCol, yCol: s.yCol, color: s.color, visible: s.visible, isSimulated: Boolean(s.isSimulated), simBaseId: s.simBaseId || '',
        ...(s.sourceDatRelPath ? { sourceDatRelPath: s.sourceDatRelPath } : {}),
        ...(s.meta ? { meta: s.meta } : {}),
        origX: Array.from(s.origX || []), origY: Array.from(s.origY || []),
        curX: Array.from(s.curX || []), curY: Array.from(s.curY || [])
      }));
      const datasets = AppState.datasets.map(ds => ({
        id: ds.id,
        name: ds.name,
        ...(ds.meta && Object.keys(ds.meta).length > 0 ? { meta: ds.meta } : {}),
        state: {
          fileName: ds.state.fileName || '',
          headerRows: ds.state.headerRows || [],
          colNames: ds.state.colNames || [],
          colGroups: ds.state.colGroups || [],
          colFormats: ds.state.colFormats || [],
          rawRows: ds.state.rawRows || [],
          numericCols: (ds.state.numericCols || []).map(col => Array.from(col)),
          layoutMode: ds.state.layoutMode || 'xyxy',
          series: serializeSeries(ds.state.series),
          archivedSeries: serializeSeries(ds.state.archivedSeries),
          activeSeriesIdx: ds.state.activeSeriesIdx || 0,
          manualXCol: ds.state.manualXCol ?? 0,
          manualYCol: ds.state.manualYCol ?? 1,
          peakStats: ds.state.peakStats || [],
          peakGroupCounter: ds.state.peakGroupCounter || 1,
          sigmaPoints: ds.state.sigmaPoints || [],
          sigmaMultiResults: ds.state.sigmaMultiResults || [],
          lodRows: ds.state.lodRows || [],
          lodUidCounter: ds.state.lodUidCounter || 1,
          lodSelectedSigmaId: ds.state.lodSelectedSigmaId || '',
          lodManualSigma: Number.isFinite(ds.state.lodManualSigma) ? ds.state.lodManualSigma : null,
          errBarRows: ds.state.errBarRows || [],
          errBarUidCounter: ds.state.errBarUidCounter || 1,
          history: serializeHistoryStackForProject(ds.state.history, 20, 60000),
          redoStack: serializeHistoryStackForProject(ds.state.redoStack, 20, 60000),
          view: ds.state.view || { xMin: 0, xMax: 1, yMin: 0, yMax: 1 }
        }
      }));
      return {
        ...(AppState.projectExtraMeta || {}),
        format: 'WK-DataProc-Project',
        version: '4.3',
        savedAt: new Date().toISOString(),
        activeDatasetId: AppState.activeDatasetId,
        workGroup: AppState.workGroup,
        mode: AppState.mode,
        rightTab: AppState.rightTab,
        sigmaUnit: AppState.sigmaUnit,
        lodRows: AppState.lodRows,
        lodSelectedSigmaId: AppState.lodSelectedSigmaId,
        lodManualSigma: AppState.lodManualSigma,
        lodFactor: AppState.lodFactor,
        lodConcUnit: AppState.lodConcUnit,
        errBarRows: AppState.errBarRows,
        errBarScale: AppState.errBarScale,
        errBarYUnit: AppState.errBarYUnit,
        savedSigmas: AppState.savedSigmas,
        projectLodSummary: (AppState.savedLods || []).filter(r => r && r.projectName === getCurrentProjectDisplayName()),
        datasets
      };
    }

    function restoreProjectFromObject(proj, sourceLabel = '工程文件') {
      if (!proj || proj.format !== 'WK-DataProc-Project' || !Array.isArray(proj.datasets) || proj.datasets.length === 0) {
        alert('文件格式无效，不是有效的 WK-DataProc 工程文件 (.wkdp)。');
        return false;
      }
      const extraMeta = {};
      for (const k of ['sourceDir', 'batchDate', 'workflowMeta', 'experimentDate', 'summary']) {
        if (proj[k] !== undefined) extraMeta[k] = proj[k];
      }
      AppState.projectExtraMeta = extraMeta;
      // 每次打开/恢复 .wkdp 开启独立会话ID，确保关闭前的所有空白校准合并为一次新空白实验 (v6.15.0)
      AppState.projectSessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const restoredDatasets = proj.datasets.map((ds, idx) => {
        const st = ds.state || {};
        return {
          id: ds.id || `ds_${idx + 1}`,
          name: ds.name || `数据集${idx + 1}`,
          meta: ds.meta ? { ...ds.meta } : {},
          state: {
            fileName: st.fileName || '',
            headerRows: st.headerRows || [],
            colNames: st.colNames || [],
            colGroups: st.colGroups || [],
            colFormats: st.colFormats || [],
            rawRows: st.rawRows || [],
            numericCols: (st.numericCols || []).map(arr => Float64Array.from(arr)),
            layoutMode: st.layoutMode || 'xyxy',
            series: (st.series || []).map(s => ({
              ...s,
              origX: Float64Array.from(s.origX || []),
              origY: Float64Array.from(s.origY || []),
              curX: Float64Array.from(s.curX || []),
              curY: Float64Array.from(s.curY || [])
            })),
            activeSeriesIdx: st.activeSeriesIdx || 0,
            manualXCol: st.manualXCol ?? 0,
            manualYCol: st.manualYCol ?? 1,
            peakStats: st.peakStats || [],
            peakGroupCounter: st.peakGroupCounter || 1,
            sigmaPoints: st.sigmaPoints || [],
            sigmaMultiResults: Array.isArray(st.sigmaMultiResults) ? st.sigmaMultiResults.map(r => ({ ...r })) : [],
            lodRows: Array.isArray(st.lodRows) ? st.lodRows.map(r => ({ ...r })) : [],
            lodUidCounter: st.lodUidCounter || ((st.lodRows && st.lodRows.length) ? st.lodRows.length + 1 : 1),
            lodSelectedSigmaId: st.lodSelectedSigmaId || '',
            lodManualSigma: typeof st.lodManualSigma === 'number' ? st.lodManualSigma : NaN,
            errBarRows: Array.isArray(st.errBarRows) ? st.errBarRows.map(r => ({ ...r })) : [],
            errBarUidCounter: st.errBarUidCounter || ((st.errBarRows && st.errBarRows.length) ? st.errBarRows.length + 1 : 1),
            view: st.view || { xMin: 0, xMax: 1, yMin: 0, yMax: 1 },
            history: deserializeHistoryStackFromProject(st.history, (st.series || []).length),
            redoStack: deserializeHistoryStackFromProject(st.redoStack, (st.series || []).length),
            peakSelection: null, peakSelections: [], moveSelection: null, editingStatUid: null,
            archivedSeries: (st.archivedSeries || []).map(s => ({
              ...s,
              origX: Float64Array.from(s.origX || []),
              origY: Float64Array.from(s.origY || []),
              curX: Float64Array.from(s.curX || []),
              curY: Float64Array.from(s.curY || [])
            }))
          }
        };
      });

      // 合并工程内的 σ 库到本地持久化库（按 id 与 name 双重去重，不覆盖已有记录）
      if (Array.isArray(proj.savedSigmas)) {
        const existIds = new Set(AppState.savedSigmas.map(x => x.id));
        const existNames = new Set(AppState.savedSigmas.map(x => String(x.name || '').trim()).filter(Boolean));
        for (const sv of proj.savedSigmas) {
          const nm = sv ? String(sv.name || '').trim() : '';
          if (sv && sv.id && !existIds.has(sv.id) && (!nm || !existNames.has(nm))) {
            AppState.savedSigmas.push(sv);
            existIds.add(sv.id);
            if (nm) existNames.add(nm);
          }
        }
        persistSavedSigmas(false);
      }

      AppState.datasets = restoredDatasets;
      AppState.datasetUidCounter = restoredDatasets.length + 1;
      AppState.sigmaUnit = proj.sigmaUnit || 'A';
      dom.txtSigmaUnit.value = AppState.sigmaUnit;
      AppState.lodFactor = proj.lodFactor || 3;
      dom.selLodFactor.value = String(AppState.lodFactor);
      AppState.lodConcUnit = proj.lodConcUnit || 'μM';
      dom.txtConcUnit.value = AppState.lodConcUnit;
      AppState.errBarScale = Number(proj.errBarScale) || 1;
      AppState.errBarYUnit = proj.errBarYUnit || 'A';
      if (dom.selErrScale) dom.selErrScale.value = String(AppState.errBarScale);
      if (dom.txtErrYUnit) dom.txtErrYUnit.value = AppState.errBarYUnit;

      const targetDs = restoredDatasets.find(d => d.id === proj.activeDatasetId) || restoredDatasets[0];
      // 向后兼容旧版 .wkdp：若子项目未单独存储 LOD/误差棒，将工程顶层旧表迁移至活动子项目
      if (targetDs && targetDs.state) {
        if (targetDs.state.lodRows.length === 0 && Array.isArray(proj.lodRows) && proj.lodRows.length > 0) {
          targetDs.state.lodRows = proj.lodRows;
          targetDs.state.lodUidCounter = proj.lodRows.length + 1;
        }
        if (!targetDs.state.lodSelectedSigmaId && proj.lodSelectedSigmaId) targetDs.state.lodSelectedSigmaId = proj.lodSelectedSigmaId;
        if (!Number.isFinite(targetDs.state.lodManualSigma) && typeof proj.lodManualSigma === 'number') targetDs.state.lodManualSigma = proj.lodManualSigma;
        if (targetDs.state.errBarRows.length === 0 && Array.isArray(proj.errBarRows) && proj.errBarRows.length > 0) {
          targetDs.state.errBarRows = proj.errBarRows;
          targetDs.state.errBarUidCounter = proj.errBarRows.length + 1;
        }
      }
      applyDatasetState(targetDs);
      if (proj.workGroup) setWorkGroup(proj.workGroup);
      if (proj.mode) setMode(proj.mode);
      if (proj.rightTab) switchRightTab(proj.rightTab);
      if (sourceLabel && sourceLabel !== '工程文件' && sourceLabel !== '本地自动草稿') {
        if (/\.wkdp$/i.test(sourceLabel)) AppState.projectFileName = sourceLabel;
        document.title = `${sourceLabel} - WK-DataProc`;
      }
      renderDatasetTabs();
      refreshAll();
      setStatus(`已恢复「${sourceLabel}」（${restoredDatasets.length} 个数据集，上次保存：${proj.savedAt ? new Date(proj.savedAt).toLocaleString() : '未知'}）。`);
      return true;
    }

    /* IndexedDB 持久化工程文件句柄 + 串行写锁（避免刷新/自动保存并发导致句柄丢失与重复弹出另存为） */
    const HANDLE_IDB_NAME = 'WKDataProcHandleDB';
    const HANDLE_IDB_STORE = 'handles';
    let _projectWriteQueue = Promise.resolve();

    function openHandleDB() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) { resolve(null); return; }
        const req = indexedDB.open(HANDLE_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(HANDLE_IDB_STORE)) db.createObjectStore(HANDLE_IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
    }
    async function persistProjectHandle(handle) {
      if (!handle || !handle.name) return;
      try {
        const db = await openHandleDB(); if (!db) return;
        const tx = db.transaction(HANDLE_IDB_STORE, 'readwrite');
        const st = tx.objectStore(HANDLE_IDB_STORE);
        st.put(handle, `file:${handle.name}`);
        st.put(handle, 'last');
      } catch {}
    }
    async function loadPersistedProjectHandle(fileName) {
      if (!fileName) return null;
      try {
        const db = await openHandleDB(); if (!db) return null;
        return await new Promise(resolve => {
          const tx = db.transaction(HANDLE_IDB_STORE, 'readonly');
          const req = tx.objectStore(HANDLE_IDB_STORE).get(`file:${fileName}`);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      } catch { return null; }
    }
    async function ensureHandleWritePermission(handle, requestIfNeeded = false) {
      if (!handle) return false;
      try {
        if (typeof handle.queryPermission === 'function') {
          const q = await handle.queryPermission({ mode: 'readwrite' });
          if (q === 'granted') return true;
          if (requestIfNeeded && typeof handle.requestPermission === 'function') {
            const r = await handle.requestPermission({ mode: 'readwrite' });
            return r === 'granted';
          }
          return false;
        }
        return true;
      } catch {
        return false;
      }
    }
    function writeProjectToHandle(handle, jsonStr) {
      const task = async () => {
        const writable = await handle.createWritable();
        try {
          await writable.write(jsonStr);
          await writable.close();
        } catch (err) {
          try { await writable.abort(); } catch {}
          throw err;
        }
      };
      const p = _projectWriteQueue.then(task, task);
      _projectWriteQueue = p.catch(() => {});
      return p;
    }

    async function saveProjectFile(forceSaveAs = false) {
      const jsonStr = JSON.stringify(serializeProjectObject());
      const defaultName = AppState.projectFileName || `WK-DataProc_${getTodayDateStr()}.wkdp`;

      // 优先使用原生 File System Access API（支持串行静默覆盖保存 + 按文件名从 IDB 找回句柄）
      if (window.showSaveFilePicker) {
        try {
          if (!forceSaveAs && !AppState.projectFileHandle && AppState.projectFileName) {
            const cached = await loadPersistedProjectHandle(AppState.projectFileName);
            if (cached) AppState.projectFileHandle = cached;
          }
          let needPicker = forceSaveAs || !AppState.projectFileHandle;
          if (!needPicker) {
            const ok = await ensureHandleWritePermission(AppState.projectFileHandle, true);
            if (!ok) needPicker = true;
          }
          if (needPicker) {
            AppState.projectFileHandle = await window.showSaveFilePicker({
              suggestedName: defaultName,
              types: [{ description: 'WK-DataProc 工程文件 (.wkdp)', accept: { 'application/json': ['.wkdp'] } }]
            });
            AppState.projectFileName = AppState.projectFileHandle.name;
          }
          await writeProjectToHandle(AppState.projectFileHandle, jsonStr);
          persistProjectHandle(AppState.projectFileHandle);
          saveLocalAutoDraft(jsonStr);
          AppState.lastSavedAt = new Date().toLocaleTimeString();
          setStatus(`已保存工程文件「${AppState.projectFileName}」（${AppState.lastSavedAt}，后续按 Ctrl+S 或自动保存将直接原地更新此文件）。`);
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
          // 仅在文件确实不存在时清理句柄，避免因瞬时锁冲突误删有效句柄导致反复弹框
          if (err && err.name === 'NotFoundError') AppState.projectFileHandle = null;
          setStatus(`直接覆盖保存失败（${err && err.message ? err.message : '权限受限'}），已改用导出备份。`);
        }
      }

      // 回退方式：弹窗让用户自定义文件名（默认当天日期）后下载
      let fname = defaultName;
      if (forceSaveAs || !AppState.projectFileName) {
        const input = prompt('请输入工程文件名（可自定义命名，默认含当天日期）：', defaultName);
        if (!input || !input.trim()) return false;
        fname = input.trim().endsWith('.wkdp') ? input.trim() : `${input.trim()}.wkdp`;
        AppState.projectFileName = fname;
      }
      saveLocalAutoDraft(jsonStr);
      triggerDownload(new Blob([jsonStr], { type: 'application/json;charset=utf-8;' }), fname, `已导出工程文件「${fname}」（下次可从导入菜单打开继续工作）。`);
      AppState.lastSavedAt = new Date().toLocaleTimeString();
      return true;
    }

    /* 原生 IndexedDB 自动草稿引擎 (v6.16.0)：突破 localStorage 5MB 静默截断瓶颈，支持百 MB 多数据集工程，同时兼容旧 localStorage 降级回退 */
    const AUTODRAFT_IDB_NAME = 'WK_DataProc_DraftDB_v1';
    const AUTODRAFT_IDB_STORE = 'drafts';
    const AUTODRAFT_IDB_KEY = 'latest_project_draft';
    function openAutoDraftDb() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') { reject(new Error('NO_IDB')); return; }
        const req = indexedDB.open(AUTODRAFT_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(AUTODRAFT_IDB_STORE)) db.createObjectStore(AUTODRAFT_IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IDB_OPEN_FAIL'));
      });
    }
    async function writeAutoDraftToIdb(jsonStr) {
      const db = await openAutoDraftDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(AUTODRAFT_IDB_STORE, 'readwrite');
        tx.objectStore(AUTODRAFT_IDB_STORE).put({ savedAt: Date.now(), json: jsonStr }, AUTODRAFT_IDB_KEY);
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('IDB_WRITE_FAIL')); };
      });
    }
    async function readAutoDraftFromIdb() {
      try {
        const db = await openAutoDraftDb();
        return await new Promise((resolve) => {
          const tx = db.transaction(AUTODRAFT_IDB_STORE, 'readonly');
          const req = tx.objectStore(AUTODRAFT_IDB_STORE).get(AUTODRAFT_IDB_KEY);
          req.onsuccess = () => { db.close(); resolve(req.result && req.result.json ? req.result.json : null); };
          req.onerror = () => { db.close(); resolve(null); };
        });
      } catch {
        return null;
      }
    }
    async function loadLocalAutoDraft() {
      const idbRaw = await readAutoDraftFromIdb();
      if (idbRaw) return idbRaw;
      try { return localStorage.getItem(AUTODRAFT_STORAGE_KEY) || null; } catch { return null; }
    }
    async function hasLocalAutoDraft() {
      try { if (localStorage.getItem(AUTODRAFT_STORAGE_KEY)) return true; } catch {}
      const idbRaw = await readAutoDraftFromIdb();
      return Boolean(idbRaw);
    }

    async function saveLocalAutoDraft(preSerializedJson = null) {
      const str = preSerializedJson || JSON.stringify(serializeProjectObject());
      let ok = false;
      try {
        ok = await writeAutoDraftToIdb(str);
      } catch {}
      // 体积 < 2.5MB 时顺手镜像一份到 localStorage 以兼容旧版读取；超大工程仅存 IndexedDB 防配额溢出
      if (str.length < 2500000) {
        try { localStorage.setItem(AUTODRAFT_STORAGE_KEY, str); ok = true; } catch {}
      } else if (ok) {
        try { localStorage.removeItem(AUTODRAFT_STORAGE_KEY); } catch {}
      }
      return ok;
    }

    let _autoSaveInFlight = false;
    async function runAutoSaveTick() {
      if (_autoSaveInFlight) return;
      if (AppState.datasets.every(d => !d.state.rawRows || d.state.rawRows.length === 0) && AppState.lodRows.length === 0) return;
      _autoSaveInFlight = true;
      try {
        const jsonStr = JSON.stringify(serializeProjectObject());
        const draftOk = await saveLocalAutoDraft(jsonStr);
        const tStr = new Date().toLocaleTimeString();
        if (AppState.projectFileHandle) {
          const hasPerm = await ensureHandleWritePermission(AppState.projectFileHandle, false);
          if (hasPerm) {
            try {
              await writeProjectToHandle(AppState.projectFileHandle, jsonStr);
              AppState.lastSavedAt = tStr;
              setStatus(`已自动保存至工程文件「${AppState.projectFileName}」（${tStr}）。`);
              return;
            } catch {
              // 若瞬时写入失败，不销毁句柄，留待下次重试
            }
          }
        }
        if (draftOk) {
          AppState.lastSavedAt = tStr;
          setStatus(`已自动保存本地草稿（${tStr}，每隔 ${AppState.autoSaveMinutes} 分钟）。`);
        }
      } finally {
        _autoSaveInFlight = false;
      }
    }

    function setAutoSaveInterval(minutes, silentPref = false) {
      AppState.autoSaveMinutes = minutes;
      try { localStorage.setItem(AUTOSAVE_PREF_KEY, String(minutes)); } catch {}
      if (AppState.autoSaveTimerId) { clearInterval(AppState.autoSaveTimerId); AppState.autoSaveTimerId = null; }
      if (minutes > 0) {
        AppState.autoSaveTimerId = setInterval(runAutoSaveTick, minutes * 60 * 1000);
      }
      updateAutoSaveMenuUI();
      if (!silentPref) {
        saveUserPreferences(true);
        setStatus(minutes > 0 ? `已开启自动保存：每隔 ${minutes} 分钟保存一次。` : '已关闭定时自动保存。');
      }
    }

    function updateAutoSaveMenuUI() {
      const m = AppState.autoSaveMinutes;
      document.querySelectorAll('[data-autosave]').forEach(btn => {
        const v = Number(btn.dataset.autosave);
        const base = v === 0 ? '关闭自动保存' : `每隔 ${v} 分钟自动保存`;
        btn.textContent = (v === m ? '✓ ' : '　 ') + base;
      });
      if (dom.btnSaveMenu) {
        dom.btnSaveMenu.textContent = m > 0 ? `保存 (${m}分) ▾` : '保存 ▾';
      }
    }

    async function openProjectFileDialog() {
      if (window.showOpenFilePicker) {
        let handle = null;
        try {
          const picked = await window.showOpenFilePicker({
            types: [{ description: 'WK-DataProc 工程文件 (.wkdp)', accept: { 'application/json': ['.wkdp', '.json'] } }]
          });
          handle = picked && picked[0];
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          // 仅当浏览器不支持或安全策略拒绝 showOpenFilePicker 时才回退到 <input type="file">
          dom.projectFileInput.click();
          return;
        }
        if (!handle) return;
        try {
          const file = await handle.getFile();
          const text = await file.text();
          if (restoreProjectFromObject(JSON.parse(text), file.name)) {
            AppState.projectFileHandle = handle;
            AppState.projectFileName = file.name;
            persistProjectHandle(handle);
          }
        } catch (err) {
          alert(`读取或解析工程文件失败：${err && err.message ? err.message : err}`);
        }
        return;
      }
      dom.projectFileInput.click();
    }

    const MODE_HINTS = {
      peak_reshape: '峰型重塑：横向框选峰型区域，实时预览绿线，松手即从最高点平滑落至边界基线，区外同步抹平无台阶。',
      peak_tilt:    '峰位倾斜：第1步横向框选峰区间锁定峰底；第2步按住选区左右拖动或拖滑块，峰底不动、峰高不变，平滑扶正/调整峰倾斜度。',
      peak_sym:     '峰型对称：横向框选峰区后拖动「半峰宽」与「左右拖尾」滑块，严格锁死峰位与峰高不变，打破对称公式峰的刻板感。',
      erase:        '框选抹峰：按住左键横向框选尖峰区间，松手按两侧趋势平滑抹平。',
      smooth:       '局部平滑：拉出 XY 矩形框，自动锁定连续区间并 C1 无缝衔接边缘（可选保峰样条加密）。',
      peakshift:    '峰挪位：支持单峰与多峰一起挪位。框选峰区后按住紫色选区左右拖动（或输入 ΔX）；切「多峰同步」或按住 Ctrl/Shift 可连续框选多个峰一起挪位，也可批量作用于多条曲线。',
      move:         '整体平移：按住左键直接拖动整条曲线平移（可锁定仅 X / 仅 Y），或输入精确 ΔX / ΔY 应用。',
      brush:        '峰型推拉：支持「保形调峰高」、「区间贴合」（框外锁死不动，可上下推拉或一键贴合参考曲线）与「自由笔刷」（按 X 跨度 % 自适应，加密不缩水）。',
      point:      '单点拖拽：靠近当前曲线某点按住左键上下拖动，仅修改该点 Y 值。',
      merge:      '衔接合并：支持跨子项目框选多段有效区间；前段右端自动画衔接虚线（对上显绿、重叠/断层显红），可单段保峰强移基线或整体平移（带原虚线对照），调好后再选平滑衔接并确认合并。',
      baseline:   '基线调平：支持「全曲线调平」（框选保护峰区后整体调平）与「框选抹平」（松手自动抹平或框选后压向基线/齐平对齐，支持加密插点）。',
      pan:        '平移视图：左键拖动画布平移视角，滚轮缩放，双击重置视图。',
      stat_box:   '框选寻峰：横向框选区间，自动按数据表顺序找出可见曲线最高峰 (X, Y) 并记录标注。',
      stat_pick:  '手动选点：直接点击图上数据点记录 (X, Y)；也可在统计表点“重选”修改错误点。',
      stat_sim:   '平行曲线测试：可先框选重点微扰峰区（可多选），点击生成带 [平行] 标识的平行曲线用于重复性与敏感性评估。',
      calc_sigma: '计算 σ：在空白曲线图上框选峰区间、点击固定电位或逐点取数，实时算样本标准偏差 σ 并命名永久保存。',
      calc_lod:   'LOD 计算：从峰统计表一键导入或粘贴 (浓度C, 峰高Y)，勾选线性段自动画散点拟合直线得斜率 S，选用已存 σ 即得 LOD。',
      calc_errbar:'误差棒计算：从峰统计一键导入或粘贴多组平行峰值，实时计算均值 Mean、样本标准偏差 SD (yEr±) 与 RSD%，支持预览与导出至 Origin 绘误差棒。'
    };

    function getRowCount() { return AppState.rawRows.length; }
    function getMaxRowCount() {
      let maxN = AppState.rawRows.length;
      for (const s of AppState.series) if (s.curX && s.curX.length > maxN) maxN = s.curX.length;
      return maxN;
    }
    function getActiveSeries() {
      if (AppState.series.length === 0) return null;
      return AppState.series[Math.max(0, Math.min(AppState.series.length - 1, AppState.activeSeriesIdx))];
    }
    function isValModified(orig, cur) {
      if (Number.isNaN(orig) || Number.isNaN(cur)) return false;
      return Math.abs(cur - orig) > Math.max(1, Math.abs(orig), Math.abs(cur)) * 1e-12;
    }
    function isSeriesRowModified(s, r) {
      if (r < 0 || r >= s.curX.length) return false;
      if (r >= s.origX.length) return true;
      return isValModified(s.origX[r], s.curX[r]) || isValModified(s.origY[r], s.curY[r]);
    }
    function countSeriesModified(s) {
      let c = 0;
      const len = Math.max(s.origY.length, s.curY.length);
      for (let i = 0; i < len; i++) if (isSeriesRowModified(s, i)) c++;
      return c;
    }
    function remapStatsAfterDensify(seriesIdx) {
      const s = AppState.series[seriesIdx];
      if (!s || !s.curX || s.curX.length === 0) return;
      const findNearestByX = (targetX) => {
        let best = 0, bestD = Infinity;
        for (let i = 0; i < s.curX.length; i++) {
          const d = Math.abs(s.curX[i] - targetX);
          if (d < bestD) { bestD = d; best = i; }
        }
        return best;
      };
      for (const st of AppState.peakStats) if (st.seriesIdx === seriesIdx) st.rowIdx = findNearestByX(st.xVal);
      for (const p of AppState.sigmaPoints) if (p.seriesIdx === seriesIdx) p.rowIdx = findNearestByX(p.xVal);
    }

    /** 全局曲线多选工具（v6.1.0）：支持 Click 单选 / Ctrl+Click 跳选多选 / Shift+Click 连续多选 */
    function getSelectedSeriesIndices(scope = 'active') {
      if (scope === 'visible') {
        return AppState.series.map((ser, i) => (ser.visible ? i : -1)).filter(i => i >= 0);
      }
      const validSet = new Set(AppState.series.map(s => s.id));
      for (const id of Array.from(AppState.selectedSeriesIds)) if (!validSet.has(id)) AppState.selectedSeriesIds.delete(id);
      const idxs = [];
      AppState.series.forEach((s, i) => { if (AppState.selectedSeriesIds.has(s.id)) idxs.push(i); });
      if (idxs.length === 0 && AppState.series[AppState.activeSeriesIdx]) idxs.push(AppState.activeSeriesIdx);
      return idxs;
    }
    function handleSeriesSelectClick(idx, e) {
      const s = AppState.series[idx]; if (!s) return;
      const isCtrl = Boolean(e && (e.ctrlKey || e.metaKey));
      const isShift = Boolean(e && e.shiftKey);
      if (isShift && AppState.series.length > 0) {
        const anchor = Math.max(0, Math.min(AppState.series.length - 1, AppState.lastSeriesAnchorIdx || AppState.activeSeriesIdx || 0));
        const lo = Math.min(anchor, idx), hi = Math.max(anchor, idx);
        if (!isCtrl) AppState.selectedSeriesIds.clear();
        for (let i = lo; i <= hi; i++) {
          AppState.selectedSeriesIds.add(AppState.series[i].id);
          AppState.series[i].visible = true;
        }
        AppState.activeSeriesIdx = idx;
        AppState.focusHighlightActive = true;
      } else if (isCtrl) {
        if (!AppState.focusHighlightActive) {
          AppState.selectedSeriesIds.clear();
          if (AppState.series[AppState.activeSeriesIdx]) AppState.selectedSeriesIds.add(AppState.series[AppState.activeSeriesIdx].id);
        } else if (AppState.selectedSeriesIds.size === 0 && AppState.series[AppState.activeSeriesIdx]) {
          AppState.selectedSeriesIds.add(AppState.series[AppState.activeSeriesIdx].id);
        }
        if (AppState.selectedSeriesIds.has(s.id)) {
          if (AppState.selectedSeriesIds.size > 1) {
            AppState.selectedSeriesIds.delete(s.id);
            if (AppState.activeSeriesIdx === idx) {
              const firstLeft = AppState.series.findIndex(ser => AppState.selectedSeriesIds.has(ser.id));
              if (firstLeft >= 0) AppState.activeSeriesIdx = firstLeft;
            }
          } else {
            AppState.focusHighlightActive = false;
          }
        } else {
          AppState.selectedSeriesIds.add(s.id);
          AppState.activeSeriesIdx = idx;
          s.visible = true;
          AppState.focusHighlightActive = true;
        }
        AppState.lastSeriesAnchorIdx = idx;
      } else {
        const isSameSingleFocused = AppState.focusHighlightActive && AppState.selectedSeriesIds.size === 1 && AppState.selectedSeriesIds.has(s.id);
        if (isSameSingleFocused) {
          // 再次单击当前已高亮的单条曲线 -> 退出聚焦，所有曲线恢复全亮
          AppState.focusHighlightActive = false;
        } else {
          AppState.selectedSeriesIds.clear();
          AppState.selectedSeriesIds.add(s.id);
          AppState.activeSeriesIdx = idx;
          AppState.lastSeriesAnchorIdx = idx;
          s.visible = true;
          AppState.focusHighlightActive = true;
        }
      }
      const selCnt = getSelectedSeriesIndices('active').length;
      if (AppState.peakShiftScope !== 'visible' && selCnt <= 1 && !AppState.peakShiftMulti) {
        AppState.peakSelection = null; AppState.peakSelections = [];
      }
      AppState.moveSelection = null; AppState.movePickingRefY = false;
      updatePeakShiftControls(); updateMoveControls(); updateBrushControls();
      if (!AppState.focusHighlightActive) {
        setStatus('已退出单条聚焦：全部可见曲线恢复全亮显示（点击任意曲线可再次高亮聚焦，Ctrl/Shift 可同时高亮多条）。');
      } else {
        setStatus(selCnt > 1
          ? `已高亮聚焦 ${selCnt} 条曲线，其余曲线已淡化（点击「全显」可恢复全部全亮）。`
          : `已高亮聚焦「${AppState.series[AppState.activeSeriesIdx]?.name || s.name}」，其余曲线已淡化（再次点击它或点「全显」恢复全部全亮；Ctrl/Shift 可加选多条同时高亮）。`);
      }
      refreshAll();
    }

    function pushHistory(label, seriesIdx = AppState.activeSeriesIdx) {
      AppState.lastLiveOp = null;
      const s = AppState.series[seriesIdx]; if (!s) return;
      AppState.history.push({ seriesIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY), label });
      if (AppState.history.length > MAX_HISTORY) AppState.history.shift();
      AppState.redoStack = [];
      updateActionButtons();
    }
    function pushHistoryBatch(label, indices) {
      AppState.lastLiveOp = null;
      const multi = [];
      for (const idx of indices) {
        const s = AppState.series[idx];
        if (s) multi.push({ seriesIdx: idx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY) });
      }
      if (multi.length === 0) return;
      AppState.history.push({ multi, label });
      if (AppState.history.length > MAX_HISTORY) AppState.history.shift();
      AppState.redoStack = [];
      updateActionButtons();
    }
    function undo() {
      AppState.lastLiveOp = null;
      if (AppState.history.length === 0) { setStatus('已撤销至最早一步，没有更多可撤销的操作。'); return; }
      const entry = AppState.history.pop();
      if (entry.kind === 'structure') {
        AppState.redoStack.push({
          kind: 'structure',
          seriesSnap: cloneSeriesArrayForHistory(AppState.series),
          archivedSnap: cloneSeriesArrayForHistory(AppState.archivedSeries),
          activeSeriesIdx: AppState.activeSeriesIdx,
          selectedIds: Array.from(AppState.selectedSeriesIds || []),
          peakStatsSnap: (AppState.peakStats || []).map(x => ({ ...x })),
          sigmaPointsSnap: (AppState.sigmaPoints || []).map(x => ({ ...x })),
          label: entry.label
        });
        AppState.series = cloneSeriesArrayForHistory(entry.seriesSnap);
        AppState.archivedSeries = cloneSeriesArrayForHistory(entry.archivedSnap);
        AppState.activeSeriesIdx = Math.max(0, Math.min(entry.activeSeriesIdx || 0, AppState.series.length - 1));
        AppState.selectedSeriesIds = new Set(entry.selectedIds || []);
        AppState.peakStats = (entry.peakStatsSnap || []).map(x => ({ ...x }));
        AppState.sigmaPoints = (entry.sigmaPointsSnap || []).map(x => ({ ...x }));
      } else if (entry.multi) {
        const redoMulti = [];
        for (const item of entry.multi) {
          const s = AppState.series[item.seriesIdx]; if (!s) continue;
          redoMulti.push({ seriesIdx: item.seriesIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY) });
          s.curX = item.xSnap; s.curY = item.ySnap;
        }
        AppState.redoStack.push({ multi: redoMulti, label: entry.label });
      } else {
        const s = AppState.series[entry.seriesIdx]; if (!s) return;
        AppState.redoStack.push({ seriesIdx: entry.seriesIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY), label: entry.label });
        s.curX = entry.xSnap; s.curY = entry.ySnap; AppState.activeSeriesIdx = entry.seriesIdx; s.visible = true;
      }
      setStatus(`已撤销：${entry.label}（剩余可撤销 ${AppState.history.length} 步）`); refreshAll();
    }
    function redo() {
      AppState.lastLiveOp = null;
      if (AppState.redoStack.length === 0) { setStatus('已恢复至最新一步，没有更多可恢复的操作。'); return; }
      const entry = AppState.redoStack.pop();
      if (entry.kind === 'structure') {
        AppState.history.push({
          kind: 'structure',
          seriesSnap: cloneSeriesArrayForHistory(AppState.series),
          archivedSnap: cloneSeriesArrayForHistory(AppState.archivedSeries),
          activeSeriesIdx: AppState.activeSeriesIdx,
          selectedIds: Array.from(AppState.selectedSeriesIds || []),
          peakStatsSnap: (AppState.peakStats || []).map(x => ({ ...x })),
          sigmaPointsSnap: (AppState.sigmaPoints || []).map(x => ({ ...x })),
          label: entry.label
        });
        AppState.series = cloneSeriesArrayForHistory(entry.seriesSnap);
        AppState.archivedSeries = cloneSeriesArrayForHistory(entry.archivedSnap);
        AppState.activeSeriesIdx = Math.max(0, Math.min(entry.activeSeriesIdx || 0, AppState.series.length - 1));
        AppState.selectedSeriesIds = new Set(entry.selectedIds || []);
        AppState.peakStats = (entry.peakStatsSnap || []).map(x => ({ ...x }));
        AppState.sigmaPoints = (entry.sigmaPointsSnap || []).map(x => ({ ...x }));
      } else if (entry.multi) {
        const undoMulti = [];
        for (const item of entry.multi) {
          const s = AppState.series[item.seriesIdx]; if (!s) continue;
          undoMulti.push({ seriesIdx: item.seriesIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY) });
          s.curX = item.xSnap; s.curY = item.ySnap;
        }
        AppState.history.push({ multi: undoMulti, label: entry.label });
      } else {
        const s = AppState.series[entry.seriesIdx]; if (!s) return;
        AppState.history.push({ seriesIdx: entry.seriesIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY), label: entry.label });
        s.curX = entry.xSnap; s.curY = entry.ySnap; AppState.activeSeriesIdx = entry.seriesIdx; s.visible = true;
      }
      setStatus(`已恢复：${entry.label}（剩余可恢复 ${AppState.redoStack.length} 步）`); refreshAll();
    }

    /** 单曲线独立撤销/恢复：仅回滚/恢复目标曲线的快照，绝不影响其他曲线的调整 (v6.12.2) */
    function countSeriesHistorySteps(seriesIdx) {
      const countInStack = stack => {
        let cnt = 0;
        for (const e of (stack || [])) {
          if (!e || e.kind === 'structure') continue;
          if (e.multi) { if (e.multi.some(it => it.seriesIdx === seriesIdx)) cnt++; }
          else if (e.seriesIdx === seriesIdx) cnt++;
        }
        return cnt;
      };
      return { undoCnt: countInStack(AppState.history), redoCnt: countInStack(AppState.redoStack) };
    }
    function extractSeriesStepFromStack(stack, seriesIdx) {
      for (let i = stack.length - 1; i >= 0; i--) {
        const e = stack[i];
        if (!e || e.kind === 'structure') continue;
        if (e.multi) {
          const mIdx = e.multi.findIndex(it => it.seriesIdx === seriesIdx);
          if (mIdx >= 0) {
            const [item] = e.multi.splice(mIdx, 1);
            if (e.multi.length === 0) stack.splice(i, 1);
            return { xSnap: item.xSnap, ySnap: item.ySnap, label: e.label };
          }
        } else if (e.seriesIdx === seriesIdx) {
          stack.splice(i, 1);
          return { xSnap: e.xSnap, ySnap: e.ySnap, label: e.label };
        }
      }
      return null;
    }
    function undoActiveSeries(targetIdx = AppState.activeSeriesIdx) {
      AppState.lastLiveOp = null;
      const s = AppState.series[targetIdx];
      if (!s) return;
      const step = extractSeriesStepFromStack(AppState.history, targetIdx);
      if (!step) { setStatus(`曲线「${s.name}」没有可单独撤销的操作。`); return; }
      AppState.redoStack.push({ seriesIdx: targetIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY), label: step.label });
      s.curX = step.xSnap;
      s.curY = step.ySnap;
      s.visible = true;
      AppState.activeSeriesIdx = targetIdx;
      const left = countSeriesHistorySteps(targetIdx).undoCnt;
      setStatus(`已单独撤销「${s.name}」：${step.label}（该曲线剩余可撤销 ${left} 步，其他曲线不受影响）。`);
      refreshAll();
    }
    function redoActiveSeries(targetIdx = AppState.activeSeriesIdx) {
      AppState.lastLiveOp = null;
      const s = AppState.series[targetIdx];
      if (!s) return;
      const step = extractSeriesStepFromStack(AppState.redoStack, targetIdx);
      if (!step) { setStatus(`曲线「${s.name}」没有可单独恢复的操作。`); return; }
      AppState.history.push({ seriesIdx: targetIdx, xSnap: new Float64Array(s.curX), ySnap: new Float64Array(s.curY), label: step.label });
      if (AppState.history.length > MAX_HISTORY) AppState.history.shift();
      s.curX = step.xSnap;
      s.curY = step.ySnap;
      s.visible = true;
      AppState.activeSeriesIdx = targetIdx;
      const left = countSeriesHistorySteps(targetIdx).redoCnt;
      setStatus(`已单独恢复「${s.name}」：${step.label}（该曲线剩余可恢复 ${left} 步，其他曲线不受影响）。`);
      refreshAll();
    }

