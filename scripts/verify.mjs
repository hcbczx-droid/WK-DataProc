#!/usr/bin/env node
/**
 * WK-DataProc 0-Token 自动化发版质检与回归脚本 (v6.16.1)
 * 每次改版发布前运行：node scripts/verify.mjs
 *
 * 检查项：
 *   1. src/ 与 index.html 同步一致性
 *   2. <script> 完整 JS 语法校验
 *   3. HTML DOM ID 唯一性 & JS getElementById 零死引用校验
 *   4. 顶层作用域 → bindEvents() 内部函数跨作用域泄漏扫描（防 ReferenceError）
 *   5. index.html 版本号与 sw.js CACHE_NAME 严格一致
 *   6. 核心算法 E2E 回归（电极归并、_第N次 剥离、非破坏空白实验新建/会话复用/删除回退、跨项目最严反推）
 *   7. MCP 服务端与无头核心（mcp/server.mjs, core/*.mjs）语法门禁
 *   8. 动力学与实用性评价模块（06c-kinetics-recovery.js）算法回归 + DOM 绑定完整性 + 禁用词门禁
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assembleIndexHtml } from './build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error('VERIFY_FAIL:', msg);
  process.exit(1);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

// 1) src/ 与 index.html 严格同步检查
if (fs.existsSync(path.join(ROOT, 'src', 'head.html'))) {
  const built = assembleIndexHtml();
  const h1 = crypto.createHash('sha256').update(html, 'utf8').digest('hex');
  const h2 = crypto.createHash('sha256').update(built, 'utf8').digest('hex');
  if (h1 !== h2) fail('index.html 与 src/ 不同步，请先运行 node scripts/build.mjs');
  console.log('[PASS] 1/8 src/ <-> index.html 字节级同步一致');
}

// 2) <script> 语法检查
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) fail('未找到 <script> 标签');
const script = scriptMatch[1];
try {
  new Function(script);
} catch (err) {
  fail(`JS 语法错误: ${err.message}`);
}
console.log('[PASS] 2/8 <script> 语法校验通过');

// 3) DOM ID 唯一性 & 零死引用检查
const htmlPart = html.slice(html.indexOf('<body>'), html.indexOf('<script>'));
const htmlIds = [...htmlPart.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const dupIds = [...new Set(htmlIds.filter((v, i, a) => a.indexOf(v) !== i))];
if (dupIds.length > 0) fail(`HTML 存在重复 id: ${dupIds.join(', ')}`);
const htmlIdSet = new Set(htmlIds);
const domRefs = [...script.matchAll(/document\.getElementById\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
const missingDom = [...new Set(domRefs.filter(id => !htmlIdSet.has(id) && !script.includes(`id="${id}"`) && !script.includes(`id='${id}'`)))];
if (missingDom.length > 0) fail(`JS 存在死 DOM 引用: ${missingDom.join(', ')}`);
console.log(`[PASS] 3/8 DOM ID 完整性通过 (${htmlIds.length} 个 ID, 0 重复, 0 死引用)`);

// 4) 顶层 → bindEvents() 跨作用域裸调扫描
const bindIdx = script.indexOf('function bindEvents()');
if (bindIdx < 0) fail('未找到 function bindEvents()');
const topCode = script.slice(0, bindIdx);
const bindCode = script.slice(bindIdx);
const topFns = new Set([...topCode.matchAll(/^\s{4}function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]));
const bindFns = [...bindCode.matchAll(/^\s{6}function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]);
const nonCommentTop = topCode.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const bareLeaks = [];
for (const fn of bindFns) {
  if (topFns.has(fn)) continue;
  // 允许显式 window.fn(...) 调用，但禁止顶层裸调 fn(...)
  const re = new RegExp(`(?<!window\\.)(?<!\\.)\\b${fn}\\s*\\(`);
  if (re.test(nonCommentTop)) bareLeaks.push(fn);
}
if (bareLeaks.length > 0) fail(`检测到顶层跨作用域裸调 bindEvents 内部函数: ${bareLeaks.join(', ')}`);
console.log(`[PASS] 4/8 作用域安全扫描通过 (${topFns.size} 顶层函数, 0 裸调泄漏)`);

// 5) index.html 与 sw.js 版本号严格同步检查
const verHtml = (html.match(/class="ver">(v[\d.]+)/) || [])[1];
const verSw = (sw.match(/CACHE_NAME\s*=\s*'wk-dataproc-(v[\d.]+)'/) || [])[1];
if (!verHtml || !verSw || verHtml !== verSw) {
  fail(`版本号不同步: index.html=${verHtml} vs sw.js=${verSw}`);
}
console.log(`[PASS] 5/8 版本号一致 (${verHtml})`);

// 6) 核心算法 E2E 回归测试
function extractFn(name) {
  const re = new RegExp(`function ${name}\\b`);
  const idx = topCode.search(re);
  if (idx < 0) fail(`核心函数缺失: ${name}`);
  const brace = topCode.indexOf('{', idx);
  let depth = 0, end = brace;
  for (let i = brace; i < topCode.length; i++) {
    if (topCode[i] === '{') depth++;
    else if (topCode[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  return topCode.slice(idx, end);
}

const fns = [
  'normalizeUnicodeSci', 'normalizeAnalyteCanonical', 'inferAnalyteFromText',
  'stripBlankRunSuffix', 'canonicalizeElectrodeDisplay', 'getElectrodeCanonicalKey', 'extractElectrodeInfo',
  'isBlankDataset', 'getBlankRunMeta', 'listBlankRunsByElectrode', 'findSourceBlankDatasetForElectrode',
  'getDefaultEpForAnalyte', 'recomputeBlankDatasetSigmasAndSyncAll', 'applyBlankTuningBatch',
  'setActiveBlankRun', 'deleteBlankRunDataset', 'cloneDatasetState', 'createEmptyDatasetState',
  'saveCurrentDatasetState', 'applyDatasetState', 'interpolateYAtX', 'computeSampleStats',
  'formatScientificNice', 'convertConcToNm', 'persistSavedSigmas', 'persistSavedLods',
  'dedupeSavedSigmas', 'sanitizeAndDedupeSavedLods', 'normalizeSavedLodRecord'
];
const analyteMetaCode = topCode.match(/const ANALYTE_META = \{[\s\S]*?\};/)[0];
const sandbox = {
  console, Math, Date, Number, String, Array, Object, Map, Set, RegExp, JSON, Float64Array, isNaN, isFinite, parseFloat, parseInt,
  localStorage: { _m: {}, getItem(k){ return this._m[k] || null; }, setItem(k,v){ this._m[k] = String(v); }, removeItem(k){ delete this._m[k]; } },
  window: {},
  document: { getElementById: () => null, querySelectorAll: () => [], title: '' },
  dom: new Proxy({}, { get: () => null }),
  alert: () => {}, confirm: () => true, setTimeout: () => 0, clearTimeout: () => {},
  renderDatasetTabs: () => {}, renderSavedSigmaList: () => {}, renderSavedLodLibrary: () => {},
  refreshAll: () => {}, recomputeLodFit: () => {}, setStatus: () => {},
  scheduleCloudAutoSync: () => {}, pushHistoryBatch: () => {}, populateManualColumnSelectors: () => {}
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const testCode = `
  const SIGMA_STORAGE_KEY = 's', LOD_STORAGE_KEY = 'l';
  const DATASET_KEYS = ['fileName','headerRows','colNames','colGroups','colFormats','rawRows','numericCols','layoutMode','series','activeSeriesIdx','manualXCol','manualYCol','peakStats','peakGroupCounter','sigmaPoints','sigmaMultiResults','lodRows','lodUidCounter','lodSelectedSigmaId','lodManualSigma','errBarRows','errBarUidCounter','view','history','redoStack','peakSelection','peakSelections','moveSelection','editingStatUid','archivedSeries'];
  ${analyteMetaCode}
  const AppState = {
    projectSessionId: 'sess_1', datasets: [], activeDatasetId: 'ds_cal', datasetUidCounter: 10,
    peakUidCounter: 1, sigmaUidCounter: 1, sigmaUnit: 'A', lodAnalyte: 'Pb2+',
    sigmaTargetEps: [
      { enabled: true, label: 'Cd²⁺', analyte: 'Cd2+', ep: -0.80 },
      { enabled: true, label: 'Pb²⁺', analyte: 'Pb2+', ep: -0.55 },
      { enabled: true, label: 'Cu²⁺', analyte: 'Cu2+', ep: 0.05 },
      { enabled: true, label: 'Hg²⁺', analyte: 'Hg2+', ep: 0.30 }
    ],
    savedSigmas: [], savedLods: [], series: [], rawRows: [], colNames: [],
    selectedTableCols: new Set(), selectedTableRows: new Set()
  };
  ${fns.map(extractFn).join('\n')}
  this.__run = () => {
    // 电极别名与 _第N次 剥离
    for (const raw of ['S2.17', 'S-2.17', 'S1:2.17', '空白__S-1:2.17_第2次', '空白__S2.17_第3次']) {
      const info = extractElectrodeInfo(raw);
      if (info.display !== 'S-1:2.17' || getElectrodeCanonicalKey(info.display) !== 's1:2.17') {
        throw new Error('ELEC_NORM_FAIL: ' + raw + ' -> ' + JSON.stringify(info));
      }
    }
    // 非破坏性空白实验：原空白不动 + 会话内复用 + 跨会话新建 + 删除自动回退 + 跨项目联动刷新
    const N = 201, xs = new Float64Array(N);
    for (let i = 0; i < N; i++) xs[i] = -1.1 + i * 0.01;
    const mkY = off => { const y = new Float64Array(N); for (let i = 0; i < N; i++) y[i] = 1e-6 + off * 1e-7; return y; };
    const origBlankDs = {
      id: 'ds_blank_1', name: '空白__S-1:2.17', meta: {},
      state: { ...createEmptyDatasetState(), series: [-1, 0, 1].map((o, idx) => ({ id: 'b' + idx, name: 'b' + idx, visible: true, origX: Float64Array.from(xs), origY: mkY(o), curX: Float64Array.from(xs), curY: mkY(o) })) }
    };
    AppState.datasets = [{ id: 'ds_cal', name: '混合__S-1:2.17', meta: {}, state: createEmptyDatasetState() }, origBlankDs];
    AppState.savedLods = [
      { id: 'l1', origin: 'auto_lod', projectName: 'P1', datasetName: '混合__S-1:2.17', electrode: 'S-1:2.17', analyte: 'Pb2+', analyteLabel: 'Pb²⁺', slope: 2e-6, factor: 3, concUnit: 'μM', sigmaUsed: 1e-7, lod: 0.15, lodNm: 150, uniqueKey: 'P1::s1:2.17::Pb2+' },
      { id: 'l2', origin: 'auto_lod', projectName: 'P2', datasetName: 'Pb__S-1:2.17', electrode: 'S-1:2.17', analyte: 'Pb2+', analyteLabel: 'Pb²⁺', slope: 1e-6, factor: 3, concUnit: 'μM', sigmaUsed: 1e-7, lod: 0.30, lodNm: 300, uniqueKey: 'P2::s1:2.17::Pb2+' },
      { id: 'l3', origin: 'auto_lod', projectName: 'P1', datasetName: '混合__S-1:2.17', electrode: 'S-1:2.17', analyte: 'Cd2+', analyteLabel: 'Cd²⁺', slope: 1.5e-6, factor: 3, concUnit: 'μM', sigmaUsed: 1e-7, lod: 0.20, lodNm: 200, uniqueKey: 'P1::s1:2.17::Cd2+' }
    ];
    const r1 = applyBlankTuningBatch([{ electrodeRaw: 'S-1:2.17', electrodeDisp: 'S-1:2.17', electrodeKey: 's1:2.17', analyteKey: 'Pb2+', analyteLabel: 'Pb²⁺', targetEp: -0.55, mul: 0.5 }], 'local');
    if (r1.appliedRuns[0].blankDsName !== '空白__S-1:2.17_第2次') throw new Error('RUN2_NAME_FAIL');
    if (Math.abs(interpolateYAtX(origBlankDs.state.series[0].curX, origBlankDs.state.series[0].curY, -0.55) - 9e-7) > 1e-15) throw new Error('ORIG_MUTATED');
    if (Math.abs(AppState.savedLods.find(x => x.id === 'l2').lodNm - 150) > 0.01) throw new Error('CROSS_PROJ_FAIL');
    const r2 = applyBlankTuningBatch([{ electrodeRaw: 'S-1:2.17', electrodeDisp: 'S-1:2.17', electrodeKey: 's1:2.17', analyteKey: 'Cd2+', analyteLabel: 'Cd²⁺', targetEp: -0.80, mul: 0.4 }], 'local');
    if (r2.appliedRuns[0].createdNew !== false || AppState.datasets.length !== 3) throw new Error('SESSION_REUSE_FAIL');
    deleteBlankRunDataset(r1.appliedRuns[0].blankDsId, true);
    if (AppState.datasets.length !== 2 || Math.abs(AppState.savedLods.find(x => x.id === 'l2').lodNm - 300) > 0.01) throw new Error('ROLLBACK_FAIL');
  };
`;
vm.runInContext(testCode, sandbox);
sandbox.__run();
console.log('[PASS] 6/8 核心算法与空白实验回归 E2E 通过');

// 7) MCP 服务端与无头核心语法门禁（防止 mcp/ 与 core/ 静默退化）
const extraNodeFiles = ['mcp/server.mjs', 'core/dataproc-core.mjs', 'core/plot-renderer.mjs'];
for (const rel of extraNodeFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) fail(`缺失核心/MCP 文件: ${rel}`);
  try {
    execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
  } catch (err) {
    fail(`${rel} 语法错误: ${err.stderr ? err.stderr.toString('utf8').trim() : err.message}`);
  }
}
console.log(`[PASS] 7/8 MCP 与无头核心语法校验通过 (${extraNodeFiles.length} 个模块)`);

// 8) 动力学与实用性评价模块 (06c-kinetics-recovery.js) 单元测试 + DOM 绑定 + 禁用词门禁
const krModPath = path.join(ROOT, 'src', '06c-kinetics-recovery.js');
if (!fs.existsSync(krModPath)) fail('缺失模块 src/06c-kinetics-recovery.js');
const krSrc = fs.readFileSync(krModPath, 'utf8');

// 8a) 禁用词零容忍扫描（针对新增模块与新增弹窗 DOM）
const bannedWords = ['调优', '模拟', '优化', '仿真'];
const krModalStart = htmlPart.indexOf('id="kineticsRecoveryModal"');
const krModalHtml = krModalStart >= 0 ? htmlPart.slice(krModalStart) : '';
for (const w of bannedWords) {
  if (krSrc.includes(w)) fail(`src/06c-kinetics-recovery.js 含有禁用词: ${w}`);
  if (krModalHtml.includes(w)) fail(`kineticsRecoveryModal DOM 含有禁用词: ${w}`);
}

// 8b) 校验 06c 模块中全部 el('kr...') ID 均存在于 HTML
const krElRefs = [...krSrc.matchAll(/\bel\(['"](kr[^'"]+)['"]\)/g)].map(m => m[1]);
const missingKrDom = [...new Set(krElRefs.filter(id => !htmlIdSet.has(id)))];
if (missingKrDom.length > 0) fail(`06c-kinetics-recovery.js 存在未定义 DOM ID: ${missingKrDom.join(', ')}`);

// 8c) 在独立 VM 中执行 Randles-Sevcik ECSA、b 值、抗干扰、加标回收率与文本/扫速解析精确数值断言
const krSandbox = {
  console, Math, Date, Number, String, Array, Object, Map, Set, RegExp, JSON,
  Uint8Array, Float64Array, DataView, TextDecoder, isNaN, isFinite, parseFloat, parseInt
};
vm.createContext(krSandbox);
vm.runInContext(`${krSrc}\nthis.__krTest = () => {
  // 1. Randles-Sevcik ECSA 理论反验（n=1, D=7.6e-6 cm²/s, C=5 mM, T=25 °C, A_true = 0.07069 cm²）
  const F = 96485.33212, R = 8.314462618, T = 298.15;
  const K = 0.4463 * F * Math.sqrt(F / (R * T));
  const trueA = 0.07069;
  const D = 7.6e-6, C_mM = 5, n = 1;
  const slopeSI = K * Math.pow(n, 1.5) * trueA * Math.sqrt(D) * (C_mM * 1e-6); // A / (V/s)^0.5
  const scanRates = [10, 20, 50, 100, 150, 200]; // mV/s
  const diffRows = scanRates.map(v => {
    const ipUa = slopeSI * Math.sqrt(v / 1000) * 1e6;
    return { scanRate: v, ipa: ipUa, ipc: -ipUa, epa: 0.28, epc: 0.21, enabled: true };
  });
  const kin = krAnalyzeCvKinetics(diffRows, { scanRateUnit: 'mV/s', currentUnit: 'uA', n, D, C_mM, tempC: 25, geomArea: trueA });
  if (!kin.anSqrtFit || Math.abs(kin.anSqrtFit.r2 - 1) > 1e-10) throw new Error('KR_SQRT_R2_FAIL');
  if (!kin.anEcsa || Math.abs(kin.anEcsa.ecsaCm2 - trueA) > 1e-6) throw new Error('KR_ECSA_FAIL: ' + (kin.anEcsa && kin.anEcsa.ecsaCm2));
  if (Math.abs(kin.avgRf - 1.0) > 1e-4) throw new Error('KR_RF_FAIL: ' + kin.avgRf);
  if (!kin.anLogFit || Math.abs(kin.anLogFit.slope - 0.5) > 1e-8) throw new Error('KR_B_DIFF_FAIL: ' + (kin.anLogFit && kin.anLogFit.slope));
  if (kin.mechanism.code !== 'diffusion') throw new Error('KR_MECH_DIFF_FAIL: ' + kin.mechanism.code);

  // 2. 表面控制 b = 1.0 检验
  const surfRows = scanRates.map(v => ({ scanRate: v, ipa: 0.8 * v, enabled: true }));
  const kinSurf = krAnalyzeCvKinetics(surfRows, { scanRateUnit: 'mV/s', currentUnit: 'uA', n: 1, D, C_mM });
  if (!kinSurf.anLogFit || Math.abs(kinSurf.anLogFit.slope - 1.0) > 1e-8 || kinSurf.mechanism.code !== 'surface') {
    throw new Error('KR_B_SURF_FAIL');
  }

  // 3. 抗干扰 ΔI/I0 (%) 与 ±5% 判定检验
  const intRes = krCalcInterference(40.0, [
    { name: 'Na+', ratioLabel: '100x', current: 41.2, enabled: true },  // +3.0% -> PASS
    { name: 'Fe3+', ratioLabel: '50x', current: 37.2, enabled: true }   // -7.0% -> FAIL
  ], 5);
  if (Math.abs(intRes.items[0].relChangePct - 3.0) > 1e-9 || intRes.items[0].pass !== true) throw new Error('KR_INT_PASS_FAIL');
  if (Math.abs(intRes.items[1].relChangePct - (-7.0)) > 1e-9 || intRes.items[1].pass !== false) throw new Error('KR_INT_EXCEED_FAIL');
  if (intRes.passCount !== 1 || intRes.failCount !== 1 || intRes.allPass !== false) throw new Error('KR_INT_SUMMARY_FAIL');

  // 4. 真实水样加标回收率与 n=3 平行测试 RSD% 精确数值检验
  // 本底 0.10, 加标 1.00, 测得 [1.08, 1.10, 1.12] -> mean=1.10, sd=0.02, Recovery=(1.10-0.10)/1.00*100=100.00%, RSD=0.02/1.10*100=1.81818%
  const recRes = krCalcSpikedRecovery([
    { sampleName: '湖水', blankVal: 0.10, spikedConc: 1.00, measuredVals: [1.08, 1.10, 1.12], enabled: true }
  ], { minPct: 90, maxPct: 110, maxRsd: 5 });
  const r0 = recRes.items[0];
  if (Math.abs(r0.mean - 1.10) > 1e-9) throw new Error('KR_REC_MEAN_FAIL: ' + r0.mean);
  if (Math.abs(r0.sd - 0.02) > 1e-9) throw new Error('KR_REC_SD_FAIL: ' + r0.sd);
  if (Math.abs(r0.recoveryPct - 100.0) > 1e-9) throw new Error('KR_REC_PCT_FAIL: ' + r0.recoveryPct);
  if (Math.abs(r0.rsdPct - (0.02 / 1.10 * 100)) > 1e-9) throw new Error('KR_REC_RSD_FAIL: ' + r0.rsdPct);
  if (r0.pass !== true) throw new Error('KR_REC_PASS_FAIL');

  // 5. 扫速文本识别与摘要表解析检验
  const sr1 = krParseScanRateFromText('CV_150mVs.dat');
  const sr2 = krParseScanRateFromText('Scan Rate (V/s) = 0.05');
  if (!sr1 || sr1.mVs !== 150 || !sr2 || Math.abs(sr2.mVs - 50) > 1e-9) throw new Error('KR_SR_PARSE_FAIL');
  const pTxt = krParseCvTextContent('v(mV/s)\\tIpa(uA)\\tIpc(uA)\\n10\\t34.8\\t-33.9\\n50\\t75.4\\t-74.0\\n100\\t105.8\\t-103.6', 'paste');
  if (pTxt.mode !== 'summary' || pTxt.rows.length !== 3) throw new Error('KR_TEXT_PARSE_FAIL');
};`, krSandbox);
krSandbox.__krTest();
console.log(`[PASS] 8/8 动力学与实用性评价回归校验通过 (${new Set(krElRefs).size} 个 DOM 绑定, Randles-Sevcik/b值/抗干扰/回收率断言 + 0 禁用词)`);
console.log('ALL_VERIFY_CHECKS_PASSED');
