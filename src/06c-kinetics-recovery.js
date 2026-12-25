
    /* =========================================================================
       MODULE 06c: 多扫速 CV 动力学分析（Fig 6）与实用性评价（Fig 11）独立模块
       - 零侵入主引擎：不改动 SWV/SWASV 核心、寻峰、LOD 与既有 5 标签表逻辑
       - 纯算法与解析函数均声明在顶层作用域，供 UI 与 verify.mjs 回归门禁复用
       ========================================================================= */

    /** 普通最小二乘线性拟合（返回斜率、截距、R²、相关系数 r、标准误） */
    function krLinearFit(xs, ys) {
      const pairs = [];
      const len = Math.min(Array.isArray(xs) ? xs.length : 0, Array.isArray(ys) ? ys.length : 0);
      for (let i = 0; i < len; i++) {
        const x = Number(xs[i]), y = Number(ys[i]);
        if (Number.isFinite(x) && Number.isFinite(y)) pairs.push([x, y]);
      }
      const n = pairs.length;
      if (n < 2) return null;
      let sx = 0, sy = 0;
      for (const [x, y] of pairs) { sx += x; sy += y; }
      const mx = sx / n, my = sy / n;
      let sxx = 0, syy = 0, sxy = 0;
      for (const [x, y] of pairs) {
        const dx = x - mx, dy = y - my;
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
      }
      if (sxx <= 1e-30) return null;
      const slope = sxy / sxx;
      const intercept = my - slope * mx;
      let sse = 0;
      const yHat = [];
      for (const [x, y] of pairs) {
        const yh = slope * x + intercept;
        yHat.push(yh);
        const e = y - yh;
        sse += e * e;
      }
      const r2 = syy <= 1e-30 ? 1 : Math.max(0, Math.min(1, 1 - sse / syy));
      const r = (slope >= 0 ? 1 : -1) * Math.sqrt(r2);
      const s2 = n > 2 ? sse / (n - 2) : 0;
      const seSlope = n > 2 ? Math.sqrt(s2 / sxx) : NaN;
      const seIntercept = n > 2 ? Math.sqrt(s2 * (1 / n + (mx * mx) / sxx)) : NaN;
      return { slope, intercept, r2, r, n, mx, my, seSlope, seIntercept, yHat };
    }

    /** 电流单位换算到 A 的倍率 */
    function krCurrentUnitToAmp(unit) {
      const u = String(unit || 'uA').trim().toLowerCase();
      if (u === 'a') return 1;
      if (u === 'ma') return 1e-3;
      if (u === 'na') return 1e-9;
      return 1e-6; // 默认 μA / uA
    }

    /** 扫速单位换算到 V/s 的倍率 */
    function krScanRateUnitToVs(unit) {
      const u = String(unit || 'mV/s').trim().toLowerCase().replace(/\s+/g, '');
      if (u === 'v/s' || u === 'vs' || u === 'v·s-1' || u === 'v*s-1') return 1;
      return 1e-3; // 默认 mV/s
    }

    /**
     * Randles-Sevcik 方程计算电化学活性面积 ECSA (cm²):
     *   Ip (A) = K(T) * n^(3/2) * A (cm²) * D^(1/2) (cm·s^(-1/2)) * C (mol/cm³) * v^(1/2) ((V/s)^(1/2))
     * 其中 K(T) = 0.4463 * F * sqrt(F / (R * T))，25 °C (298.15 K) 时 K = 2.6865e5 C·mol^(-1)·V^(-1/2)
     */
    function krCalcRandlesSevcikEcsa(opts) {
      const slopeDisplay = Number(opts && opts.slope);
      const n = Number(opts && opts.n);
      const D = Number(opts && opts.D); // cm²/s
      const C_mM = Number(opts && opts.C_mM); // mM (mmol/L)
      const tempC = Number.isFinite(Number(opts && opts.tempC)) ? Number(opts.tempC) : 25;
      const currentUnit = (opts && opts.currentUnit) || 'uA';
      const scanRateUnit = (opts && opts.scanRateUnit) || 'mV/s';
      const geomArea = Number(opts && opts.geomArea);

      if (!Number.isFinite(slopeDisplay) || !Number.isFinite(n) || n <= 0 || !Number.isFinite(D) || D <= 0 || !Number.isFinite(C_mM) || C_mM <= 0) {
        return null;
      }
      const F = 96485.33212;
      const R = 8.314462618;
      const T = tempC + 273.15;
      if (!Number.isFinite(T) || T <= 0) return null;
      const K = 0.4463 * F * Math.sqrt(F / (R * T)); // ~2.6865e5 at 25 °C

      const iFactor = krCurrentUnitToAmp(currentUnit);
      const vFactor = krScanRateUnitToVs(scanRateUnit);
      // slopeDisplay = d(I_disp) / d(sqrt(v_disp)) -> slopeSI = d(I_A) / d(sqrt(v_Vs))
      const slopeSI = Math.abs(slopeDisplay) * iFactor / Math.sqrt(vFactor);
      const C_molPerCm3 = C_mM * 1e-6; // 1 mM = 1e-3 mol/L = 1e-6 mol/cm³
      const denom = K * Math.pow(n, 1.5) * Math.sqrt(D) * C_molPerCm3;
      if (denom <= 0) return null;
      const ecsaCm2 = slopeSI / denom;
      const roughnessFactor = (Number.isFinite(geomArea) && geomArea > 0) ? (ecsaCm2 / geomArea) : NaN;
      return {
        K,
        tempK: T,
        slopeSI,
        C_molPerCm3,
        ecsaCm2,
        roughnessFactor
      };
    }

    /** 按幂律双对数斜率 b 值判读电极过程控速机理 */
    function krClassifyBValue(b) {
      if (!Number.isFinite(b)) return { code: 'unknown', label: '数据不足', detail: '至少需要 2 组有效正值扫速与峰电流' };
      if (b <= 0.60) {
        return { code: 'diffusion', label: '扩散控制主导 (b ≈ 0.5)', detail: '半无限线性扩散主导电极反应过程，符合典型 Randles–Sevcik 行为' };
      }
      if (b < 0.85) {
        return { code: 'mixed', label: '扩散-表面混合控制 (0.5 < b < 1.0)', detail: '同时存在溶液扩散传质与电极表面吸附/赝电容贡献' };
      }
      return { code: 'surface', label: '表面控制主导 (b ≈ 1.0)', detail: '电极表面吸附或电容型氧化还原过程主导电流响应' };
    }

    /** 多扫速 CV 动力学完整计算 */
    function krAnalyzeCvKinetics(rows, params = {}) {
      const scanRateUnit = params.scanRateUnit || 'mV/s';
      const currentUnit = params.currentUnit || 'uA';
      const n = Number.isFinite(Number(params.n)) ? Number(params.n) : 1;
      const D = Number.isFinite(Number(params.D)) ? Number(params.D) : 7.6e-6;
      const C_mM = Number.isFinite(Number(params.C_mM)) ? Number(params.C_mM) : 5;
      const tempC = Number.isFinite(Number(params.tempC)) ? Number(params.tempC) : 25;
      const geomArea = Number.isFinite(Number(params.geomArea)) ? Number(params.geomArea) : 0.07069;

      const vFactor = krScanRateUnitToVs(scanRateUnit);
      const validRows = (Array.isArray(rows) ? rows : []).filter(r => r && r.enabled !== false && Number.isFinite(Number(r.scanRate)) && Number(r.scanRate) > 0);
      const enriched = validRows.map(r => {
        const v = Number(r.scanRate);
        const vVs = v * vFactor;
        const sqrtV = Math.sqrt(v);
        const sqrtVVs = Math.sqrt(vVs);
        const logV = Math.log10(v);
        const logVVs = Math.log10(vVs);
        const ipa = (r.ipa !== '' && r.ipa !== null && r.ipa !== undefined && Number.isFinite(Number(r.ipa))) ? Number(r.ipa) : NaN;
        const ipc = (r.ipc !== '' && r.ipc !== null && r.ipc !== undefined && Number.isFinite(Number(r.ipc))) ? Number(r.ipc) : NaN;
        const epa = (r.epa !== '' && r.epa !== null && r.epa !== undefined && Number.isFinite(Number(r.epa))) ? Number(r.epa) : NaN;
        const epc = (r.epc !== '' && r.epc !== null && r.epc !== undefined && Number.isFinite(Number(r.epc))) ? Number(r.epc) : NaN;
        const deltaEpMv = (Number.isFinite(epa) && Number.isFinite(epc)) ? Math.abs(epa - epc) * 1000 : NaN;
        const ratioIpaIpc = (Number.isFinite(ipa) && Number.isFinite(ipc) && Math.abs(ipc) > 1e-30) ? Math.abs(ipa / ipc) : NaN;
        return {
          ...r,
          v, vVs, sqrtV, sqrtVVs, logV, logVVs,
          ipa, ipc,
          absIpa: Number.isFinite(ipa) ? Math.abs(ipa) : NaN,
          absIpc: Number.isFinite(ipc) ? Math.abs(ipc) : NaN,
          logIpa: (Number.isFinite(ipa) && Math.abs(ipa) > 0) ? Math.log10(Math.abs(ipa)) : NaN,
          logIpc: (Number.isFinite(ipc) && Math.abs(ipc) > 0) ? Math.log10(Math.abs(ipc)) : NaN,
          epa, epc, deltaEpMv, ratioIpaIpc
        };
      }).sort((a, b) => a.v - b.v);

      const anSqrtFit = krLinearFit(enriched.map(r => r.sqrtV), enriched.map(r => r.ipa));
      const catSqrtFit = krLinearFit(enriched.map(r => r.sqrtV), enriched.map(r => r.ipc));
      const anLogFit = krLinearFit(enriched.map(r => r.logV), enriched.map(r => r.logIpa));
      const catLogFit = krLinearFit(enriched.map(r => r.logV), enriched.map(r => r.logIpc));

      const anEcsa = anSqrtFit ? krCalcRandlesSevcikEcsa({ slope: anSqrtFit.slope, n, D, C_mM, tempC, currentUnit, scanRateUnit, geomArea }) : null;
      const catEcsa = catSqrtFit ? krCalcRandlesSevcikEcsa({ slope: catSqrtFit.slope, n, D, C_mM, tempC, currentUnit, scanRateUnit, geomArea }) : null;

      let avgEcsaCm2 = NaN;
      if (anEcsa && catEcsa) avgEcsaCm2 = (anEcsa.ecsaCm2 + catEcsa.ecsaCm2) / 2;
      else if (anEcsa) avgEcsaCm2 = anEcsa.ecsaCm2;
      else if (catEcsa) avgEcsaCm2 = catEcsa.ecsaCm2;

      const avgRf = (Number.isFinite(avgEcsaCm2) && geomArea > 0) ? (avgEcsaCm2 / geomArea) : NaN;
      const primaryB = anLogFit ? anLogFit.slope : (catLogFit ? catLogFit.slope : NaN);
      const mechanism = krClassifyBValue(primaryB);

      const deltaEps = enriched.map(r => r.deltaEpMv).filter(Number.isFinite);
      const ratios = enriched.map(r => r.ratioIpaIpc).filter(Number.isFinite);
      const meanDeltaEpMv = deltaEps.length > 0 ? deltaEps.reduce((a, b) => a + b, 0) / deltaEps.length : NaN;
      const meanPeakRatio = ratios.length > 0 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : NaN;

      return {
        rows: enriched,
        params: { scanRateUnit, currentUnit, n, D, C_mM, tempC, geomArea },
        anSqrtFit,
        catSqrtFit,
        anLogFit,
        catLogFit,
        anEcsa,
        catEcsa,
        avgEcsaCm2,
        avgRf,
        primaryB,
        mechanism,
        meanDeltaEpMv,
        meanPeakRatio
      };
    }

    /** 从文件名、曲线名或文本头中识别扫速（返回统一换算后的 mV/s 数值，或 null） */
    function krParseScanRateFromText(text) {
      const s = String(text || '');
      // 优先匹配显式带单位: 100mV/s, 50 mVs, 0.1 V/s, 200mV_s
      const mMv = s.match(/(\d+(?:\.\d+)?)\s*(?:mv\s*\/?\s*s|mvs|mv_s|mv·s-1)/i);
      if (mMv) return { value: Number(mMv[1]), unit: 'mV/s', mVs: Number(mMv[1]) };
      const mV = s.match(/(?:^|[^a-zA-Z])(\d+(?:\.\d+)?)\s*(?:v\s*\/\s*s|v_s|v·s-1)(?:[^a-zA-Z]|$)/i);
      if (mV) return { value: Number(mV[1]), unit: 'V/s', mVs: Number(mV[1]) * 1000 };
      // 仪器参数头: Scan Rate (V/s) = 0.1 或 扫描速率(V/s) = 0.05
      const mHeadV = s.match(/(?:scan\s*rate|扫描速率)\s*[\(\[]?\s*v\s*\/\s*s\s*[\)\]]?\s*[=:]\s*([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/i);
      if (mHeadV) {
        const v = Number(mHeadV[1]);
        if (Number.isFinite(v) && v > 0) return { value: v * 1000, unit: 'mV/s', mVs: v * 1000 };
      }
      const mHeadMv = s.match(/(?:scan\s*rate|扫描速率)\s*[\(\[]?\s*mv\s*\/\s*s\s*[\)\]]?\s*[=:]\s*([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/i);
      if (mHeadMv) {
        const v = Number(mHeadMv[1]);
        if (Number.isFinite(v) && v > 0) return { value: v, unit: 'mV/s', mVs: v };
      }
      return null;
    }

    /**
     * 从单条 CV 曲线 (xs: V, ys: A 或显示单位) 中自动识别阳极峰 (Epa, Ipa) 与阴极峰 (Epc, Ipc)
     * 可选指定电位窗口 [eMin, eMax] 与仅取最后一个扫描循环
     */
    function krExtractCvPeaksFromXY(xs, ys, opts = {}) {
      const len = Math.min(xs ? xs.length : 0, ys ? ys.length : 0);
      if (len < 3) return null;
      const eMin = Number.isFinite(Number(opts.eMin)) ? Number(opts.eMin) : -Infinity;
      const eMax = Number.isFinite(Number(opts.eMax)) ? Number(opts.eMax) : Infinity;

      // 如为多圈 CV，检测电位拐点并可选仅保留最后一完整圈（约末尾 2 段）
      let startIdx = 0;
      if (opts.lastCycleOnly && len > 200) {
        const turns = [];
        let prevDir = 0;
        const step = Math.max(1, Math.floor(len / 4000));
        for (let i = step; i < len; i += step) {
          const d = xs[i] - xs[i - step];
          if (Math.abs(d) < 1e-6) continue;
          const dir = d > 0 ? 1 : -1;
          if (prevDir !== 0 && dir !== prevDir) turns.push(i);
          prevDir = dir;
        }
        if (turns.length >= 3) {
          startIdx = turns[turns.length - 3];
        }
      }

      let maxI = -Infinity, maxIdx = -1;
      let minI = Infinity, minIdx = -1;
      for (let i = startIdx; i < len; i++) {
        const x = Number(xs[i]), y = Number(ys[i]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        if (x < eMin || x > eMax) continue;
        if (y > maxI) { maxI = y; maxIdx = i; }
        if (y < minI) { minI = y; minIdx = i; }
      }
      if (maxIdx < 0 && minIdx < 0) return null;

      const scaleToDisplay = Number.isFinite(Number(opts.yMultiplier)) ? Number(opts.yMultiplier) : 1;
      return {
        epa: maxIdx >= 0 ? Number(xs[maxIdx]) : NaN,
        ipa: maxIdx >= 0 ? Number(ys[maxIdx]) * scaleToDisplay : NaN,
        epc: minIdx >= 0 ? Number(xs[minIdx]) : NaN,
        ipc: minIdx >= 0 ? Number(ys[minIdx]) * scaleToDisplay : NaN,
        pointCount: len - startIdx
      };
    }

    /**
     * 解析东华 DH7000 二进制 CV .dat 文件（ArrayBuffer / Uint8Array）
     * 格式特征：0x408 为 UTF-16LE XML 参数头长度；数据区为若干 6 通道 float32 块：
     *   [u32 byteLen = 24*N] + [E_mV * N, E_mV * N, I_mA * N, -I_mA * N, log10|I_A| * N, range * N] + [u32 = 6]
     */
    function krParseDh7000BinaryCvBuffer(buf, fileName = 'CV.dat') {
      const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
      if (bytes.byteLength === 0) {
        return { ok: false, empty: true, error: '文件为空（0 字节占位文件）', fileName };
      }
      if (bytes.byteLength < 0x420) {
        return { ok: false, isBinary: false, error: '非标准 DH7000 二进制 .dat', fileName };
      }
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const xmlLen = dv.getUint32(0x408, true);
      if (xmlLen <= 20 || 0x40c + xmlLen > bytes.byteLength) {
        return { ok: false, isBinary: false, error: '未检测到 DH7000 XML 头', fileName };
      }
      let xmlStr = '';
      try {
        xmlStr = new TextDecoder('utf-16le').decode(bytes.subarray(0x40c, 0x40c + xmlLen)).replace(/\u0000+$/, '');
      } catch {
        return { ok: false, isBinary: false, error: 'UTF-16LE 参数头解码失败', fileName };
      }
      if (!xmlStr.includes('<ExperimentParam') && !xmlStr.includes('BaseView')) {
        return { ok: false, isBinary: false, error: '非 DH7000 实验参数头', fileName };
      }

      const params = {};
      const attrRe = /ParamName="([^"]*)"[^>]*?ParamValue="([^"]*)"/g;
      let m;
      while ((m = attrRe.exec(xmlStr)) !== null) {
        const k = m[1].trim(), v = m[2].trim();
        if (!k || v === '') continue;
        // 同名 UIParam 存在数值项与 "vs Ref" 选项，禁止非数值覆盖已提取的数值参数
        const prevIsNum = params[k] !== undefined && !Number.isNaN(Number(params[k]));
        const curIsNum = !Number.isNaN(Number(v));
        if (!prevIsNum || curIsNum) params[k] = v;
      }
      const expNameMatch = xmlStr.match(/ExperimentName="([^"]*)"/);
      const expName = expNameMatch ? expNameMatch[1] : '';
      let scanRateVs = NaN;
      for (const [k, v] of Object.entries(params)) {
        if (/扫描速率|scan\s*rate/i.test(k)) {
          const num = Number(v);
          if (Number.isFinite(num) && num > 0) {
            scanRateVs = /mv/i.test(k) ? num / 1000 : num;
            break;
          }
        }
      }

      // 从 XML 提取合理电位边界 (mV)，排除电位间隔/步长等项，过滤非数据伪匹配块
      const potVals = [];
      for (const [k, v] of Object.entries(params)) {
        if (/电位|potential/i.test(k) && !/间隔|步长|step|increment/i.test(k)) {
          const nv = Number(v);
          if (Number.isFinite(nv) && Math.abs(nv) <= 10) potVals.push(nv * 1000);
        }
      }
      const eLoMv = potVals.length >= 2 ? (Math.min(...potVals) - 250) : -5000;
      const eHiMv = potVals.length >= 2 ? (Math.max(...potVals) + 250) : 5000;

      // 定位最后一个 "Segment" 标记后扫描 6 通道 float32 数据块
      let lastSeg = 0x40c + xmlLen;
      for (let i = bytes.byteLength - 8; i >= 0x40c + xmlLen; i--) {
        if (bytes[i] === 83 && bytes[i + 1] === 101 && bytes[i + 2] === 103 &&
            bytes[i + 3] === 109 && bytes[i + 4] === 101 && bytes[i + 5] === 110 && bytes[i + 6] === 116) {
          lastSeg = i;
          break;
        }
      }

      const xs = [];
      const ys = [];
      let pos = lastSeg;
      const limit = bytes.byteLength - 32;
      while (pos < limit) {
        const byteLen = dv.getUint32(pos, true);
        if (byteLen >= 24 && byteLen <= 240000 && byteLen % 24 === 0 && pos + 4 + byteLen + 4 <= bytes.byteLength) {
          const nPts = byteLen / 24;
          const tailCh = dv.getUint32(pos + 4 + byteLen, true);
          if (tailCh === 6) {
            const base = pos + 4;
            const e0a = dv.getFloat32(base, true);
            const e0b = dv.getFloat32(base + nPts * 4, true);
            const i0a = dv.getFloat32(base + nPts * 8, true);
            const i0b = dv.getFloat32(base + nPts * 12, true);
            const lg0 = dv.getFloat32(base + nPts * 16, true);
            const validFirst = Number.isFinite(e0a) && Number.isFinite(i0a) &&
              e0a >= eLoMv && e0a <= eHiMv && Math.abs(e0a - e0b) <= 1e-3 &&
              Math.abs(i0a) <= 10000 && Math.abs(i0a + i0b) <= Math.max(1e-5, Math.abs(i0a) * 1e-3) &&
              Number.isFinite(lg0) && lg0 > -20 && lg0 < 5;
            if (validFirst) {
              // 逐点全量核验，杜绝任何伪块跳字节污染电位范围
              let allOk = true;
              const blockE = new Array(nPts);
              const blockI = new Array(nPts);
              for (let k = 0; k < nPts; k++) {
                const eA = dv.getFloat32(base + k * 4, true);
                const eB = dv.getFloat32(base + (nPts + k) * 4, true);
                const iA = dv.getFloat32(base + (2 * nPts + k) * 4, true);
                const iB = dv.getFloat32(base + (3 * nPts + k) * 4, true);
                if (!Number.isFinite(eA) || !Number.isFinite(iA) ||
                    eA < eLoMv || eA > eHiMv || Math.abs(eA - eB) > 1e-3 ||
                    Math.abs(iA) > 10000 || Math.abs(iA + iB) > Math.max(1e-5, Math.abs(iA) * 1e-3)) {
                  allOk = false;
                  break;
                }
                blockE[k] = eA / 1000.0; // mV -> V
                blockI[k] = iA / 1000.0; // mA -> A
              }
              if (allOk) {
                for (let k = 0; k < nPts; k++) { xs.push(blockE[k]); ys.push(blockI[k]); }
                pos = pos + 4 + byteLen + 4;
                continue;
              }
            }
          }
        }
        pos += 1;
      }

      if (xs.length < 5) {
        return { ok: false, isBinary: true, error: '已识别 DH7000 参数头，但未提取到有效 CV 数据块', fileName, expName, params };
      }

      const srFromName = krParseScanRateFromText(fileName);
      const scanRateMvs = Number.isFinite(scanRateVs) ? (scanRateVs * 1000) : (srFromName ? srFromName.mVs : NaN);
      return {
        ok: true,
        isBinary: true,
        fileName,
        expName,
        scanRateVs: Number.isFinite(scanRateVs) ? scanRateVs : (Number.isFinite(scanRateMvs) ? scanRateMvs / 1000 : NaN),
        scanRateMvs,
        params,
        xs,
        ys
      };
    }

    /**
     * 解析文本格式的 CV 文件或粘贴汇总表：
     * - 情况 A：摘要表（行数 <= 30，含 2~5 列如 扫速, Ipa [, Ipc, Epa, Epc]）
     * - 情况 B：单条 CV 曲线（E, I 两列，行数 > 20）
     * - 情况 C：多条 CV 曲线宽表（XYXY 或 XYYY，表头带扫速名）
     */
    function krParseCvTextContent(text, fileName = '粘贴数据') {
      const cleaned = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const lines = cleaned.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return { mode: 'empty', rows: [], curves: [] };

      const sep = lines.some(l => l.includes('\t')) ? '\t' : (lines.some(l => l.includes(',')) ? ',' : (lines.some(l => l.includes(';')) ? ';' : 'ws'));
      const split = l => sep === 'ws' ? l.split(/\s+/) : l.split(sep).map(c => c.trim().replace(/^"|"$/g, ''));
      const isNum = t => t !== '' && !Number.isNaN(Number(t));

      const tokens = lines.map(split);
      let dataStart = -1;
      for (let i = 0; i < tokens.length; i++) {
        const nums = tokens[i].filter(isNum).length;
        if (nums >= 2) { dataStart = i; break; }
      }
      if (dataStart < 0) return { mode: 'empty', rows: [], curves: [] };

      const headerLines = lines.slice(0, dataStart);
      const headerText = headerLines.join('\n');
      const headerTokens = tokens.slice(0, dataStart);
      const dataTokens = tokens.slice(dataStart).filter(r => r.filter(isNum).length >= 2);
      if (dataTokens.length === 0) return { mode: 'empty', rows: [], curves: [] };

      const colCount = Math.max(...dataTokens.map(r => r.length));

      // 判断是否为摘要表：行数 <= 30 且第 1 列数值单调递增正值（典型扫速表，而非几百点电位曲线）
      const col0 = dataTokens.map(r => Number(r[0]));
      const allPosCol0 = col0.every(v => Number.isFinite(v) && v > 0);
      const looksLikeHeaderSummary = /scan\s*rate|扫速|ipa|ipc|ip\b|v\s*\(/i.test(headerText);
      const isSummaryTable = dataTokens.length <= 30 && allPosCol0 && (looksLikeHeaderSummary || (dataTokens.length <= 20 && col0[col0.length - 1] >= 1));

      if (isSummaryTable) {
        const rows = [];
        for (let i = 0; i < dataTokens.length; i++) {
          const r = dataTokens[i];
          const v = Number(r[0]);
          const ipa = isNum(r[1]) ? Number(r[1]) : NaN;
          const ipc = (r.length >= 3 && isNum(r[2])) ? Number(r[2]) : NaN;
          const epa = (r.length >= 4 && isNum(r[3])) ? Number(r[3]) : NaN;
          const epc = (r.length >= 5 && isNum(r[4])) ? Number(r[4]) : NaN;
          if (Number.isFinite(v) && v > 0 && (Number.isFinite(ipa) || Number.isFinite(ipc))) {
            rows.push({ label: `${v}`, scanRate: v, ipa: Number.isFinite(ipa) ? ipa : '', ipc: Number.isFinite(ipc) ? ipc : '', epa: Number.isFinite(epa) ? epa : '', epc: Number.isFinite(epc) ? epc : '', enabled: true });
          }
        }
        return { mode: 'summary', rows, curves: [] };
      }

      // 否则按 CV 曲线数据解析
      const curves = [];
      const lastHeader = headerTokens.length > 0 ? headerTokens[headerTokens.length - 1] : [];
      const topHeader = headerTokens.length >= 2 ? headerTokens[headerTokens.length - 2] : [];
      if (colCount <= 2) {
        const xs = [], ys = [];
        for (const r of dataTokens) {
          const x = Number(r[0]), y = Number(r[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); }
        }
        const srInfo = krParseScanRateFromText(headerText) || krParseScanRateFromText(fileName);
        curves.push({ label: fileName.replace(/\.[^.]+$/, ''), scanRateMvs: srInfo ? srInfo.mVs : NaN, xs, ys });
      } else {
        // 判断 XYXY 还是 XYYY
        const isXYXY = colCount >= 4 && colCount % 2 === 0 && (
          (lastHeader[0] && lastHeader[2] && lastHeader[0] === lastHeader[2]) ||
          dataTokens.slice(0, 10).every(r => Number.isFinite(Number(r[2])) && Math.abs(Number(r[2]) - Number(r[0])) < 0.05)
        );
        if (isXYXY) {
          for (let p = 0; p < Math.floor(colCount / 2); p++) {
            const xs = [], ys = [];
            for (const r of dataTokens) {
              const x = Number(r[p * 2]), y = Number(r[p * 2 + 1]);
              if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); }
            }
            const lbl = (topHeader[p * 2 + 1] || topHeader[p * 2] || lastHeader[p * 2 + 1] || `曲线${p + 1}`).trim();
            const srInfo = krParseScanRateFromText(lbl);
            curves.push({ label: lbl, scanRateMvs: srInfo ? srInfo.mVs : NaN, xs, ys });
          }
        } else {
          for (let c = 1; c < colCount; c++) {
            const xs = [], ys = [];
            for (const r of dataTokens) {
              const x = Number(r[0]), y = Number(r[c]);
              if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); }
            }
            const lbl = (topHeader[c] || lastHeader[c] || `曲线${c}`).trim();
            const srInfo = krParseScanRateFromText(lbl);
            curves.push({ label: lbl, scanRateMvs: srInfo ? srInfo.mVs : NaN, xs, ys });
          }
        }
      }
      return { mode: 'curves', rows: [], curves };
    }

    /**
     * 抗干扰 / 选择性计算器（Fig 11）
     * 计算每项干扰离子的 ΔI、ΔI/I0 (%)、I/I0 (%) 与抗干扰通过判定 (|ΔI/I0| <= thresholdPct)
     */
    function krCalcInterference(baseCurrent, rows, thresholdPct = 5) {
      const i0 = Number(baseCurrent);
      const thr = Number.isFinite(Number(thresholdPct)) && Number(thresholdPct) > 0 ? Number(thresholdPct) : 5;
      const validI0 = Number.isFinite(i0) && Math.abs(i0) > 1e-30;
      const items = (Array.isArray(rows) ? rows : []).map((r, idx) => {
        const enabled = r.enabled !== false;
        const cur = (r.current !== '' && r.current !== null && r.current !== undefined && Number.isFinite(Number(r.current))) ? Number(r.current) : NaN;
        const deltaI = (validI0 && Number.isFinite(cur)) ? (cur - i0) : NaN;
        const relChangePct = (validI0 && Number.isFinite(cur)) ? ((cur - i0) / i0) * 100 : NaN;
        const relResponsePct = (validI0 && Number.isFinite(cur)) ? (cur / i0) * 100 : NaN;
        const pass = Number.isFinite(relChangePct) ? (Math.abs(relChangePct) <= thr + 1e-12) : null;
        return {
          idx,
          name: String(r.name || ''),
          ratioLabel: String(r.ratioLabel || '50×'),
          current: cur,
          enabled,
          deltaI,
          relChangePct,
          relResponsePct,
          pass
        };
      });
      const active = items.filter(x => x.enabled && Number.isFinite(x.relChangePct));
      const passCount = active.filter(x => x.pass).length;
      const failCount = active.length - passCount;
      const maxAbsChangePct = active.length > 0 ? Math.max(...active.map(x => Math.abs(x.relChangePct))) : NaN;
      return {
        baseCurrent: validI0 ? i0 : NaN,
        thresholdPct: thr,
        items,
        totalCount: active.length,
        passCount,
        failCount,
        maxAbsChangePct,
        allPass: active.length > 0 && failCount === 0
      };
    }

    /**
     * 真实水样加标回收率与平行测试 RSD 计算器（Fig 11）
     * Recovery (%) = (Mean_found - Blank) / Spiked * 100
     * RSD (%) = SD / |Mean_found| * 100 (样本标准差分母 n-1)
     */
    function krCalcSpikedRecovery(rows, opts = {}) {
      const minPct = Number.isFinite(Number(opts.minPct)) ? Number(opts.minPct) : 90;
      const maxPct = Number.isFinite(Number(opts.maxPct)) ? Number(opts.maxPct) : 110;
      const maxRsd = Number.isFinite(Number(opts.maxRsd)) ? Number(opts.maxRsd) : 5;

      const items = (Array.isArray(rows) ? rows : []).map((r, idx) => {
        const enabled = r.enabled !== false;
        const blank = (r.blankVal !== '' && r.blankVal !== null && r.blankVal !== undefined && Number.isFinite(Number(r.blankVal))) ? Number(r.blankVal) : 0;
        const spiked = (r.spikedConc !== '' && r.spikedConc !== null && r.spikedConc !== undefined && Number.isFinite(Number(r.spikedConc))) ? Number(r.spikedConc) : NaN;
        const rawVals = Array.isArray(r.measuredVals) ? r.measuredVals : [];
        const vals = rawVals.map(v => (v !== '' && v !== null && v !== undefined) ? Number(v) : NaN).filter(Number.isFinite);
        const n = vals.length;
        const mean = n > 0 ? vals.reduce((a, b) => a + b, 0) / n : NaN;
        let sd = NaN;
        if (n >= 2) {
          const sumSq = vals.reduce((acc, v) => acc + (v - mean) * (v - mean), 0);
          sd = Math.sqrt(sumSq / (n - 1));
        }
        const rsdPct = (Number.isFinite(sd) && Number.isFinite(mean) && Math.abs(mean) > 1e-30) ? (sd / Math.abs(mean)) * 100 : NaN;
        const recoveryPct = (Number.isFinite(mean) && Number.isFinite(spiked) && spiked > 0) ? ((mean - blank) / spiked) * 100 : NaN;
        const recOk = Number.isFinite(recoveryPct) ? (recoveryPct >= minPct - 1e-12 && recoveryPct <= maxPct + 1e-12) : null;
        const rsdOk = Number.isFinite(rsdPct) ? (rsdPct <= maxRsd + 1e-12) : null;
        const pass = recOk === null ? null : (recOk && (rsdOk === null || rsdOk));
        return {
          idx,
          sampleName: String(r.sampleName || ''),
          analyte: String(r.analyte || ''),
          blankVal: blank,
          spikedConc: spiked,
          measuredVals: rawVals,
          validVals: vals,
          n,
          mean,
          sd,
          rsdPct,
          recoveryPct,
          recOk,
          rsdOk,
          pass,
          enabled
        };
      });

      const active = items.filter(x => x.enabled && Number.isFinite(x.recoveryPct));
      const recs = active.map(x => x.recoveryPct);
      const rsds = active.map(x => x.rsdPct).filter(Number.isFinite);
      return {
        minPct,
        maxPct,
        maxRsd,
        items,
        totalCount: active.length,
        passCount: active.filter(x => x.pass).length,
        minRecovery: recs.length > 0 ? Math.min(...recs) : NaN,
        maxRecovery: recs.length > 0 ? Math.max(...recs) : NaN,
        maxObservedRsd: rsds.length > 0 ? Math.max(...rsds) : NaN
      };
    }

    /** 绑定「动力学与实用性评价」弹窗事件与渲染逻辑 */
    function bindKineticsRecoveryEvents() {
      const modal = document.getElementById('kineticsRecoveryModal');
      const btnOpen = document.getElementById('btnOpenKineticsRecovery');
      if (!modal || !btnOpen) return;

      const KRState = {
        activeTab: 'cv',         // 'cv' | 'prac'
        pracSubTab: 'interf',    // 'interf' | 'rec'
        cvUid: 1,
        intUid: 1,
        recUid: 1,
        cvParams: {
          scanRateUnit: 'mV/s',
          currentUnit: 'uA',
          n: 1,
          D: 7.6e-6,
          C_mM: 5,
          tempC: 25,
          geomArea: 0.07069,
          winMin: '',
          winMax: ''
        },
        cvRows: [],
        intConfig: { analyte: 'Pb²⁺', unit: 'μA', baseI0: 42.50, thresholdPct: 5 },
        intRows: [],
        recConfig: { analyte: 'Pb²⁺', unit: 'μM', minPct: 90, maxPct: 110, maxRsd: 5 },
        recRows: []
      };

      const el = id => document.getElementById(id);
      const fmtNum = (v, dec = 4) => {
        if (!Number.isFinite(v)) return '--';
        if (Math.abs(v) !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5)) return v.toExponential(3);
        return Number(v.toFixed(dec)).toString();
      };
      const fmtFixed = (v, dec = 2) => Number.isFinite(v) ? v.toFixed(dec) : '--';
      const escHtml = s => (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

      function showKrHint(msg, isError = false) {
        const hint = el('krFooterHint');
        if (hint) {
          hint.textContent = msg;
          hint.style.color = isError ? '#b91c1c' : '#15803d';
        }
        if (typeof setStatus === 'function') setStatus(msg);
      }

      function loadDefaultCvDemo() {
        // 标准 5 mM K3[Fe(CN)6] / 0.1 M KCl 在 3 mm GCE 改性电极上的典型多扫速 CV 示例
        KRState.cvParams.scanRateUnit = 'mV/s';
        KRState.cvParams.currentUnit = 'uA';
        KRState.cvParams.n = 1;
        KRState.cvParams.D = 7.6e-6;
        KRState.cvParams.C_mM = 5;
        KRState.cvParams.tempC = 25;
        KRState.cvParams.geomArea = 0.07069;
        syncCvParamInputs();
        const demo = [
          { label: 'CV_10mVs',  scanRate: 10,  ipa: 34.8,  ipc: -33.9, epa: 0.258, epc: 0.184 },
          { label: 'CV_20mVs',  scanRate: 20,  ipa: 48.6,  ipc: -47.5, epa: 0.264, epc: 0.178 },
          { label: 'CV_50mVs',  scanRate: 50,  ipa: 75.4,  ipc: -74.0, epa: 0.275, epc: 0.168 },
          { label: 'CV_100mVs', scanRate: 100, ipa: 105.8, ipc: -103.6, epa: 0.289, epc: 0.155 },
          { label: 'CV_150mVs', scanRate: 150, ipa: 129.1, ipc: -126.4, epa: 0.301, epc: 0.144 },
          { label: 'CV_200mVs', scanRate: 200, ipa: 148.7, ipc: -145.8, epa: 0.312, epc: 0.135 }
        ];
        KRState.cvRows = demo.map(d => ({ uid: KRState.cvUid++, enabled: true, rawCurve: null, ...d }));
        renderCvWorkbench();
        showKrHint('已加载 6 组多扫速 CV 示例数据（10–200 mV/s，5 mM 铁氰化钾体系）。');
      }

      function loadDefaultInterfDemo() {
        KRState.intConfig = { analyte: 'Pb²⁺', unit: 'μA', baseI0: 42.50, thresholdPct: 5 };
        syncIntParamInputs();
        const demo = [
          { name: 'Na⁺',   ratioLabel: '100×', current: 42.95 },
          { name: 'K⁺',    ratioLabel: '100×', current: 41.88 },
          { name: 'Ca²⁺',  ratioLabel: '50×',  current: 43.30 },
          { name: 'Mg²⁺',  ratioLabel: '50×',  current: 41.62 },
          { name: 'Zn²⁺',  ratioLabel: '50×',  current: 43.82 },
          { name: 'Fe³⁺',  ratioLabel: '10×',  current: 41.05 },
          { name: 'Cl⁻',   ratioLabel: '100×', current: 42.12 },
          { name: 'SO₄²⁻', ratioLabel: '100×', current: 43.10 }
        ];
        KRState.intRows = demo.map(d => ({ uid: KRState.intUid++, enabled: true, ...d }));
        renderInterfWorkbench();
        showKrHint('已加载 8 组常见干扰离子（10×/50×/100×）抗干扰示例数据。');
      }

      function loadDefaultRecDemo() {
        KRState.recConfig = { analyte: 'Pb²⁺', unit: 'μM', minPct: 90, maxPct: 110, maxRsd: 5 };
        syncRecParamInputs();
        const demo = [
          { sampleName: '自来水', blankVal: 0, spikedConc: 0.50, measuredVals: [0.492, 0.511, 0.498] },
          { sampleName: '自来水', blankVal: 0, spikedConc: 2.00, measuredVals: [2.04,  1.96,  2.02] },
          { sampleName: '湖水',   blankVal: 0.08, spikedConc: 0.50, measuredVals: [0.571, 0.588, 0.569] },
          { sampleName: '湖水',   blankVal: 0.08, spikedConc: 2.00, measuredVals: [2.11,  2.05,  2.14] },
          { sampleName: '工业废水', blankVal: 0.25, spikedConc: 2.00, measuredVals: [2.21, 2.29, 2.18] }
        ];
        KRState.recRows = demo.map(d => ({ uid: KRState.recUid++, enabled: true, analyte: KRState.recConfig.analyte, ...d }));
        renderRecWorkbench();
        showKrHint('已加载 3 类真实水样（n=3 平行测试）加标回收率示例数据。');
      }

      function syncCvParamInputs() {
        const p = KRState.cvParams;
        if (el('krCvScanUnit')) el('krCvScanUnit').value = p.scanRateUnit;
        if (el('krCvCurrUnit')) el('krCvCurrUnit').value = p.currentUnit;
        if (el('krCvParamN')) el('krCvParamN').value = String(p.n);
        if (el('krCvParamD')) el('krCvParamD').value = String(Number((p.D * 1e6).toPrecision(6)));
        if (el('krCvParamC')) el('krCvParamC').value = String(p.C_mM);
        if (el('krCvParamT')) el('krCvParamT').value = String(p.tempC);
        if (el('krCvParamAgeo')) el('krCvParamAgeo').value = String(p.geomArea);
        if (el('krCvWinMin')) el('krCvWinMin').value = p.winMin === '' ? '' : String(p.winMin);
        if (el('krCvWinMax')) el('krCvWinMax').value = p.winMax === '' ? '' : String(p.winMax);
      }

      function syncIntParamInputs() {
        const c = KRState.intConfig;
        if (el('krIntAnalyte')) el('krIntAnalyte').value = c.analyte;
        if (el('krIntUnit')) el('krIntUnit').value = c.unit;
        if (el('krIntBaseI0')) el('krIntBaseI0').value = Number.isFinite(c.baseI0) ? String(c.baseI0) : '';
        if (el('krIntThreshold')) el('krIntThreshold').value = String(c.thresholdPct);
      }

      function syncRecParamInputs() {
        const c = KRState.recConfig;
        if (el('krRecAnalyte')) el('krRecAnalyte').value = c.analyte;
        if (el('krRecUnit')) el('krRecUnit').value = c.unit;
        if (el('krRecMinPct')) el('krRecMinPct').value = String(c.minPct);
        if (el('krRecMaxPct')) el('krRecMaxPct').value = String(c.maxPct);
        if (el('krRecMaxRsd')) el('krRecMaxRsd').value = String(c.maxRsd);
      }

      function readCvParamsFromDom() {
        const p = KRState.cvParams;
        p.scanRateUnit = el('krCvScanUnit') ? el('krCvScanUnit').value : 'mV/s';
        p.currentUnit = el('krCvCurrUnit') ? el('krCvCurrUnit').value : 'uA';
        const nv = Number(el('krCvParamN') && el('krCvParamN').value);
        if (Number.isFinite(nv) && nv > 0) p.n = nv;
        const dv = Number(el('krCvParamD') && el('krCvParamD').value);
        if (Number.isFinite(dv) && dv > 0) p.D = dv * 1e-6;
        const cv = Number(el('krCvParamC') && el('krCvParamC').value);
        if (Number.isFinite(cv) && cv > 0) p.C_mM = cv;
        const tv = Number(el('krCvParamT') && el('krCvParamT').value);
        if (Number.isFinite(tv)) p.tempC = tv;
        const av = Number(el('krCvParamAgeo') && el('krCvParamAgeo').value);
        if (Number.isFinite(av) && av > 0) p.geomArea = av;
        const wmin = el('krCvWinMin') ? el('krCvWinMin').value.trim() : '';
        const wmax = el('krCvWinMax') ? el('krCvWinMax').value.trim() : '';
        p.winMin = wmin === '' ? '' : Number(wmin);
        p.winMax = wmax === '' ? '' : Number(wmax);
      }

      function switchMainTab(tab) {
        KRState.activeTab = tab;
        const isCv = tab === 'cv';
        el('krTabBtnCv')?.classList.toggle('active', isCv);
        el('krTabBtnPrac')?.classList.toggle('active', !isCv);
        if (el('krPanelCv')) el('krPanelCv').style.display = isCv ? 'flex' : 'none';
        if (el('krPanelPrac')) el('krPanelPrac').style.display = isCv ? 'none' : 'flex';
        if (isCv) renderCvWorkbench();
        else switchPracSubTab(KRState.pracSubTab);
      }

      function switchPracSubTab(sub) {
        KRState.pracSubTab = sub;
        const isInt = sub === 'interf';
        el('krSubBtnInterf')?.classList.toggle('active', isInt);
        el('krSubBtnRec')?.classList.toggle('active', !isInt);
        if (el('krSubInterf')) el('krSubInterf').style.display = isInt ? 'flex' : 'none';
        if (el('krSubRec')) el('krSubRec').style.display = isInt ? 'none' : 'flex';
        if (isInt) renderInterfWorkbench();
        else renderRecWorkbench();
      }

      /* ---------------- 迷你 Canvas 2D 拟合图绘制（零外网依赖） ---------------- */
      function drawScatterFitCanvas(canvasId, title, xLabel, yLabel, seriesList) {
        const cv = el(canvasId);
        if (!cv) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(240, cv.clientWidth || 320);
        const cssH = Math.max(170, cv.clientHeight || 195);
        cv.width = Math.round(cssW * dpr);
        cv.height = Math.round(cssH * dpr);
        const ctx = cv.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cssW, cssH);

        const pad = { l: 48, r: 14, t: 24, b: 32 };
        const pw = cssW - pad.l - pad.r;
        const ph = cssH - pad.t - pad.b;

        ctx.fillStyle = '#334155';
        ctx.font = '600 11.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(title, pad.l, 15);

        const allPts = [];
        for (const s of seriesList) {
          for (const p of s.pts) {
            if (Number.isFinite(p.x) && Number.isFinite(p.y)) allPts.push(p);
          }
        }
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(pad.l, pad.t, pw, ph);

        if (allPts.length < 2) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('至少需要 2 组有效数据点', pad.l + pw / 2, pad.t + ph / 2);
          return;
        }

        let xMin = Math.min(...allPts.map(p => p.x)), xMax = Math.max(...allPts.map(p => p.x));
        let yMin = Math.min(...allPts.map(p => p.y)), yMax = Math.max(...allPts.map(p => p.y));
        const dx = (xMax - xMin) || 1;
        const dy = (yMax - yMin) || 1;
        xMin -= dx * 0.08; xMax += dx * 0.08;
        yMin -= dy * 0.12; yMax += dy * 0.12;

        const tx = x => pad.l + ((x - xMin) / (xMax - xMin)) * pw;
        const ty = y => pad.t + ph - ((y - yMin) / (yMax - yMin)) * ph;

        // 网格线与刻度
        ctx.font = '10px Consolas, monospace';
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#f1f5f9';
        for (let k = 0; k <= 4; k++) {
          const xv = xMin + (xMax - xMin) * (k / 4);
          const px = tx(xv);
          ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
          ctx.textAlign = 'center';
          ctx.fillText(fmtNum(xv, 2), px, pad.t + ph + 12);

          const yv = yMin + (yMax - yMin) * (k / 4);
          const py = ty(yv);
          ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py); ctx.stroke();
          ctx.textAlign = 'right';
          ctx.fillText(fmtNum(yv, 2), pad.l - 4, py + 3);
        }

        // 轴标签
        ctx.fillStyle = '#475569';
        ctx.font = '10.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(xLabel, pad.l + pw / 2, cssH - 5);
        ctx.save();
        ctx.translate(11, pad.t + ph / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(yLabel, 0, 0);
        ctx.restore();

        // 拟合线与散点
        let legY = pad.t + 12;
        for (const s of seriesList) {
          if (s.fit) {
            const x1 = xMin + (xMax - xMin) * 0.04;
            const x2 = xMax - (xMax - xMin) * 0.04;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(tx(x1), ty(s.fit.slope * x1 + s.fit.intercept));
            ctx.lineTo(tx(x2), ty(s.fit.slope * x2 + s.fit.intercept));
            ctx.stroke();
          }
          ctx.fillStyle = s.color;
          for (const p of s.pts) {
            if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
            ctx.beginPath();
            ctx.arc(tx(p.x), ty(p.y), 3.3, 0, Math.PI * 2);
            ctx.fill();
          }
          if (s.legend) {
            ctx.fillStyle = s.color;
            ctx.font = '600 10px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.fillText(s.legend, pad.l + 6, legY);
            legY += 13;
          }
        }
      }

      function drawInterferenceBarCanvas(res) {
        const cv = el('krIntCanvas');
        if (!cv) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(260, cv.clientWidth || 340);
        const cssH = Math.max(170, cv.clientHeight || 200);
        cv.width = Math.round(cssW * dpr);
        cv.height = Math.round(cssH * dpr);
        const ctx = cv.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cssW, cssH);

        const active = res.items.filter(x => x.enabled && Number.isFinite(x.relChangePct));
        const pad = { l: 44, r: 14, t: 24, b: 36 };
        const pw = cssW - pad.l - pad.r;
        const ph = cssH - pad.t - pad.b;

        ctx.fillStyle = '#334155';
        ctx.font = '600 11.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`相对变化率 ΔI / I₀ (%) · 判据 ±${res.thresholdPct}%`, pad.l, 15);
        ctx.strokeStyle = '#cbd5e1';
        ctx.strokeRect(pad.l, pad.t, pw, ph);

        if (active.length === 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '11.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('请输入基准 I₀ 与干扰离子实测电流', pad.l + pw / 2, pad.t + ph / 2);
          return;
        }

        const maxAbs = Math.max(res.thresholdPct * 1.6, ...active.map(x => Math.abs(x.relChangePct) * 1.25));
        const yMax = Math.ceil(maxAbs);
        const yMin = -yMax;
        const ty = y => pad.t + ph - ((y - yMin) / (yMax - yMin)) * ph;

        // ±threshold 阴影带与虚线
        ctx.fillStyle = 'rgba(22, 163, 74, 0.08)';
        ctx.fillRect(pad.l, ty(res.thresholdPct), pw, ty(-res.thresholdPct) - ty(res.thresholdPct));
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 1;
        for (const bound of [res.thresholdPct, -res.thresholdPct]) {
          ctx.beginPath(); ctx.moveTo(pad.l, ty(bound)); ctx.lineTo(pad.l + pw, ty(bound)); ctx.stroke();
        }
        ctx.restore();

        // 0 基准线
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(pad.l, ty(0)); ctx.lineTo(pad.l + pw, ty(0)); ctx.stroke();

        // Y 轴刻度
        ctx.fillStyle = '#64748b';
        ctx.font = '10px Consolas, monospace';
        ctx.textAlign = 'right';
        for (const tick of [-yMax, -res.thresholdPct, 0, res.thresholdPct, yMax]) {
          ctx.fillText(`${tick > 0 ? '+' : ''}${tick}%`, pad.l - 4, ty(tick) + 3);
        }

        // 柱状条
        const slotW = pw / active.length;
        const barW = Math.max(8, Math.min(34, slotW * 0.58));
        active.forEach((item, idx) => {
          const cx = pad.l + slotW * (idx + 0.5);
          const y0 = ty(0), y1 = ty(item.relChangePct);
          ctx.fillStyle = item.pass ? '#2563eb' : '#dc2626';
          ctx.fillRect(cx - barW / 2, Math.min(y0, y1), barW, Math.max(2, Math.abs(y1 - y0)));
          ctx.fillStyle = '#334155';
          ctx.font = '10px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          const shortLbl = item.name.slice(0, 6);
          ctx.fillText(shortLbl, cx, pad.t + ph + 13);
          ctx.fillStyle = '#64748b';
          ctx.font = '9px Consolas, monospace';
          ctx.fillText(item.ratioLabel, cx, pad.t + ph + 24);
        });
      }

      /* ---------------- Tab 1 渲染与事件：多扫速 CV 动力学台 ---------------- */
      function renderCvWorkbench() {
        readCvParamsFromDom();
        const res = krAnalyzeCvKinetics(KRState.cvRows, KRState.cvParams);
        const p = KRState.cvParams;
        const currLbl = p.currentUnit === 'uA' ? 'μA' : p.currentUnit;

        // 1) KPI 卡片
        const kpiWrap = el('krCvKpiGrid');
        if (kpiWrap) {
          const anEq = res.anSqrtFit
            ? `I<sub>pa</sub> = ${fmtNum(res.anSqrtFit.slope, 4)} v<sup>1/2</sup> ${res.anSqrtFit.intercept >= 0 ? '+' : '-'} ${fmtNum(Math.abs(res.anSqrtFit.intercept), 3)}`
            : '待输入 ≥2 组有效数据';
          const anR2 = res.anSqrtFit ? `R² = ${res.anSqrtFit.r2.toFixed(5)} (N=${res.anSqrtFit.n})` : '--';
          const catSub = res.catSqrtFit ? `阴极 R² = ${res.catSqrtFit.r2.toFixed(5)}` : '';

          const ecsaMain = Number.isFinite(res.avgEcsaCm2) ? `${res.avgEcsaCm2.toFixed(4)} cm²` : '--';
          const ecsaDetail = [
            res.anEcsa ? `阳极 ${res.anEcsa.ecsaCm2.toFixed(4)}` : '',
            res.catEcsa ? `阴极 ${res.catEcsa.ecsaCm2.toFixed(4)}` : '',
            Number.isFinite(res.avgRf) ? `R_f = ${res.avgRf.toFixed(2)}×` : ''
          ].filter(Boolean).join(' · ') || 'Randles–Sevcik 估算';

          const bMain = res.anLogFit ? `b<sub>a</sub> = ${res.anLogFit.slope.toFixed(4)}` : (res.catLogFit ? `b<sub>c</sub> = ${res.catLogFit.slope.toFixed(4)}` : '--');
          const bSub = [
            res.anLogFit ? `R²=${res.anLogFit.r2.toFixed(4)}` : '',
            res.catLogFit ? `b_c=${res.catLogFit.slope.toFixed(4)} (R²=${res.catLogFit.r2.toFixed(4)})` : ''
          ].filter(Boolean).join(' · ') || 'log|I_p| vs log v';

          const mechColor = res.mechanism.code === 'diffusion' ? '#1d4ed8' : (res.mechanism.code === 'surface' ? '#7c3aed' : '#b45309');
          const revInfo = [
            Number.isFinite(res.meanDeltaEpMv) ? `平均 ΔEp = ${res.meanDeltaEpMv.toFixed(1)} mV` : '',
            Number.isFinite(res.meanPeakRatio) ? `|Ipa/Ipc| = ${res.meanPeakRatio.toFixed(3)}` : ''
          ].filter(Boolean).join(' · ') || res.mechanism.detail;

          kpiWrap.innerHTML = `
            <div class="kr-kpi-card">
              <div class="kr-kpi-label">Randles–Sevcik 线性拟合 (${currLbl} vs (${p.scanRateUnit})<sup>1/2</sup>)</div>
              <div class="kr-kpi-val" style="font-size:13px;">${anEq}</div>
              <div class="kr-kpi-sub">${anR2}${catSub ? ' · ' + catSub : ''}</div>
            </div>
            <div class="kr-kpi-card">
              <div class="kr-kpi-label">电活性面积 ECSA (n=${p.n}, D=${(p.D * 1e6).toFixed(2)}×10⁻⁶, C=${p.C_mM} mM)</div>
              <div class="kr-kpi-val" style="color:#0f766e;">${ecsaMain}</div>
              <div class="kr-kpi-sub">${ecsaDetail}</div>
            </div>
            <div class="kr-kpi-card">
              <div class="kr-kpi-label">幂律双对数斜率 b (I<sub>p</sub> = a·v<sup>b</sup>)</div>
              <div class="kr-kpi-val" style="color:#5b21b6;">${bMain}</div>
              <div class="kr-kpi-sub">${bSub}</div>
            </div>
            <div class="kr-kpi-card">
              <div class="kr-kpi-label">动力学控速机理判读</div>
              <div class="kr-kpi-val" style="font-size:13px;color:${mechColor};">${escHtml(res.mechanism.label)}</div>
              <div class="kr-kpi-sub">${escHtml(revInfo)}</div>
            </div>
          `;
        }

        // 2) 数据表
        const tbody = el('krCvTableBody');
        if (tbody) {
          const vFactor = krScanRateUnitToVs(p.scanRateUnit);
          if (KRState.cvRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:#94a3b8;padding:18px;">暂无多扫速 CV 数据，请点击上方「从已加载曲线导入」「导入 CV 文件」「粘贴表格」或「加载示例数据」。</td></tr>';
          } else {
            tbody.innerHTML = KRState.cvRows.map(r => {
              const v = Number(r.scanRate);
              const sqrtV = Number.isFinite(v) && v > 0 ? Math.sqrt(v) : NaN;
              const logV = Number.isFinite(v) && v > 0 ? Math.log10(v) : NaN;
              const epa = r.epa !== '' && r.epa !== undefined && Number.isFinite(Number(r.epa)) ? Number(r.epa) : NaN;
              const epc = r.epc !== '' && r.epc !== undefined && Number.isFinite(Number(r.epc)) ? Number(r.epc) : NaN;
              const dep = (Number.isFinite(epa) && Number.isFinite(epc)) ? Math.abs(epa - epc) * 1000 : NaN;
              return `<tr data-cv-uid="${r.uid}">
                <td style="text-align:center;"><input type="checkbox" class="kr-cv-chk" ${r.enabled !== false ? 'checked' : ''} /></td>
                <td><input type="text" class="kr-inp kr-inp-txt kr-cv-label" value="${escHtml(r.label || '')}" /></td>
                <td><input type="number" step="any" class="kr-inp kr-cv-v" value="${r.scanRate !== '' && r.scanRate !== undefined ? escHtml(String(r.scanRate)) : ''}" placeholder="${p.scanRateUnit}" /></td>
                <td class="kr-num-ro">${fmtNum(sqrtV, 4)}</td>
                <td class="kr-num-ro">${fmtNum(logV, 4)}</td>
                <td><input type="number" step="any" class="kr-inp kr-cv-ipa" value="${r.ipa !== '' && r.ipa !== undefined && Number.isFinite(Number(r.ipa)) ? escHtml(String(r.ipa)) : ''}" placeholder="Ipa" /></td>
                <td><input type="number" step="any" class="kr-inp kr-cv-ipc" value="${r.ipc !== '' && r.ipc !== undefined && Number.isFinite(Number(r.ipc)) ? escHtml(String(r.ipc)) : ''}" placeholder="Ipc" /></td>
                <td><input type="number" step="any" class="kr-inp kr-cv-epa" value="${Number.isFinite(epa) ? escHtml(String(epa)) : ''}" placeholder="V" /></td>
                <td><input type="number" step="any" class="kr-inp kr-cv-epc" value="${Number.isFinite(epc) ? escHtml(String(epc)) : ''}" placeholder="V" /></td>
                <td class="kr-num-ro">${Number.isFinite(dep) ? dep.toFixed(1) : '--'}</td>
                <td style="text-align:center;"><button type="button" class="btn btn-xs btn-danger kr-cv-del">×</button></td>
              </tr>`;
            }).join('');
          }
          // 同步表头单位提示
          const hV = el('krCvThScanRate'), hIpa = el('krCvThIpa'), hIpc = el('krCvThIpc');
          if (hV) hV.textContent = `扫速 v (${p.scanRateUnit})`;
          if (hIpa) hIpa.textContent = `阳极峰 Ipa (${currLbl})`;
          if (hIpc) hIpc.textContent = `阴极峰 Ipc (${currLbl})`;
        }

        // 3) 双拟合图
        drawScatterFitCanvas(
          'krCvCanvasSqrt',
          `Ip vs v¹/² (Randles–Sevcik)`,
          `v¹/² ((${p.scanRateUnit})¹/²)`,
          `Ip (${currLbl})`,
          [
            {
              color: '#2563eb',
              pts: res.rows.filter(r => Number.isFinite(r.ipa)).map(r => ({ x: r.sqrtV, y: r.ipa })),
              fit: res.anSqrtFit,
              legend: res.anSqrtFit ? `Ipa: R²=${res.anSqrtFit.r2.toFixed(4)}` : ''
            },
            {
              color: '#dc2626',
              pts: res.rows.filter(r => Number.isFinite(r.ipc)).map(r => ({ x: r.sqrtV, y: r.ipc })),
              fit: res.catSqrtFit,
              legend: res.catSqrtFit ? `Ipc: R²=${res.catSqrtFit.r2.toFixed(4)}` : ''
            }
          ]
        );
        drawScatterFitCanvas(
          'krCvCanvasLog',
          `log|Ip| vs log(v) (幂律 b 值)`,
          `log₁₀(v / ${p.scanRateUnit})`,
          `log₁₀|Ip|`,
          [
            {
              color: '#7c3aed',
              pts: res.rows.filter(r => Number.isFinite(r.logIpa)).map(r => ({ x: r.logV, y: r.logIpa })),
              fit: res.anLogFit,
              legend: res.anLogFit ? `ba=${res.anLogFit.slope.toFixed(3)}, R²=${res.anLogFit.r2.toFixed(4)}` : ''
            },
            {
              color: '#0891b2',
              pts: res.rows.filter(r => Number.isFinite(r.logIpc)).map(r => ({ x: r.logV, y: r.logIpc })),
              fit: res.catLogFit,
              legend: res.catLogFit ? `bc=${res.catLogFit.slope.toFixed(3)}, R²=${res.catLogFit.r2.toFixed(4)}` : ''
            }
          ]
        );
      }

      function importLoadedCurvesToCv() {
        readCvParamsFromDom();
        if (typeof AppState === 'undefined' || !Array.isArray(AppState.series) || AppState.series.length === 0) {
          showKrHint('当前工作簿暂无已加载曲线，请先导入 CV 数据或直接点击「导入 CV 文件」。', true);
          return;
        }
        const visible = AppState.series.filter(s => s.visible);
        const list = visible.length > 0 ? visible : AppState.series;
        const p = KRState.cvParams;
        const eMin = Number.isFinite(p.winMin) ? p.winMin : -Infinity;
        const eMax = Number.isFinite(p.winMax) ? p.winMax : Infinity;
        // 自动判断已加载曲线 Y 轴是否为 A（典型 |Y| < 0.05），换算到当前设定显示电流单位
        let maxAbsY = 0;
        for (const s of list) {
          const ys = s.curY || s.origY || [];
          for (let i = 0; i < ys.length; i++) if (Number.isFinite(ys[i])) maxAbsY = Math.max(maxAbsY, Math.abs(ys[i]));
        }
        const yMul = maxAbsY < 0.05 ? (1 / krCurrentUnitToAmp(p.currentUnit)) : 1;

        let added = 0;
        for (const s of list) {
          const xs = Array.from(s.curX || s.origX || []);
          const ys = Array.from(s.curY || s.origY || []);
          const pk = krExtractCvPeaksFromXY(xs, ys, { eMin, eMax, lastCycleOnly: true, yMultiplier: yMul });
          if (!pk) continue;
          const srInfo = krParseScanRateFromText(s.name);
          const scanRateVal = srInfo ? (p.scanRateUnit === 'V/s' ? srInfo.mVs / 1000 : srInfo.mVs) : '';
          KRState.cvRows.push({
            uid: KRState.cvUid++,
            enabled: true,
            label: s.name || `曲线${added + 1}`,
            scanRate: scanRateVal,
            ipa: Number.isFinite(pk.ipa) ? Number(pk.ipa.toPrecision(6)) : '',
            ipc: Number.isFinite(pk.ipc) ? Number(pk.ipc.toPrecision(6)) : '',
            epa: Number.isFinite(pk.epa) ? Number(pk.epa.toFixed(4)) : '',
            epc: Number.isFinite(pk.epc) ? Number(pk.epc.toFixed(4)) : '',
            rawCurve: { xs, ys, isAmp: maxAbsY < 0.05 }
          });
          added++;
        }
        renderCvWorkbench();
        showKrHint(`已从当前画布导入 ${added} 条曲线（${maxAbsY < 0.05 ? '已自动将 A 换算至 ' + p.currentUnit : '按原电流数值提取'}）；未自动识别扫速的行请手动补填 v。`);
      }

      async function importCvFiles(fileList) {
        readCvParamsFromDom();
        const files = Array.from(fileList || []);
        if (files.length === 0) return;
        const p = KRState.cvParams;
        const eMin = Number.isFinite(p.winMin) ? p.winMin : -Infinity;
        const eMax = Number.isFinite(p.winMax) ? p.winMax : Infinity;
        let added = 0, emptySkipped = 0, errNotes = [];

        for (const f of files) {
          try {
            const buf = await f.arrayBuffer();
            if (buf.byteLength === 0) { emptySkipped++; continue; }
            // 1) 优先尝试 DH7000 二进制 .dat
            const bin = krParseDh7000BinaryCvBuffer(buf, f.name);
            if (bin.ok) {
              const yMul = 1 / krCurrentUnitToAmp(p.currentUnit);
              const pk = krExtractCvPeaksFromXY(bin.xs, bin.ys, { eMin, eMax, lastCycleOnly: true, yMultiplier: yMul });
              if (pk) {
                const srVal = Number.isFinite(bin.scanRateMvs) ? (p.scanRateUnit === 'V/s' ? bin.scanRateMvs / 1000 : bin.scanRateMvs) : '';
                KRState.cvRows.push({
                  uid: KRState.cvUid++,
                  enabled: true,
                  label: f.name.replace(/\.[^.]+$/, ''),
                  scanRate: srVal,
                  ipa: Number.isFinite(pk.ipa) ? Number(pk.ipa.toPrecision(6)) : '',
                  ipc: Number.isFinite(pk.ipc) ? Number(pk.ipc.toPrecision(6)) : '',
                  epa: Number.isFinite(pk.epa) ? Number(pk.epa.toFixed(4)) : '',
                  epc: Number.isFinite(pk.epc) ? Number(pk.epc.toFixed(4)) : '',
                  rawCurve: { xs: bin.xs, ys: bin.ys, isAmp: true }
                });
                added++;
                continue;
              }
            }
            // 2) 回退按文本 .dat / .csv / .txt 解析（兼容 UTF-8 与 GBK）
            let text = '';
            try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
            catch { text = new TextDecoder('gbk').decode(buf); }
            const parsed = krParseCvTextContent(text, f.name);
            if (parsed.mode === 'summary' && parsed.rows.length > 0) {
              for (const r of parsed.rows) {
                KRState.cvRows.push({ uid: KRState.cvUid++, rawCurve: null, ...r });
                added++;
              }
            } else if (parsed.mode === 'curves' && parsed.curves.length > 0) {
              for (const c of parsed.curves) {
                const maxAbsY = c.ys.reduce((m, y) => Math.max(m, Math.abs(y)), 0);
                const isAmp = maxAbsY < 0.05;
                const yMul = isAmp ? (1 / krCurrentUnitToAmp(p.currentUnit)) : 1;
                const pk = krExtractCvPeaksFromXY(c.xs, c.ys, { eMin, eMax, lastCycleOnly: true, yMultiplier: yMul });
                if (!pk) continue;
                const srVal = Number.isFinite(c.scanRateMvs) ? (p.scanRateUnit === 'V/s' ? c.scanRateMvs / 1000 : c.scanRateMvs) : '';
                KRState.cvRows.push({
                  uid: KRState.cvUid++,
                  enabled: true,
                  label: c.label,
                  scanRate: srVal,
                  ipa: Number.isFinite(pk.ipa) ? Number(pk.ipa.toPrecision(6)) : '',
                  ipc: Number.isFinite(pk.ipc) ? Number(pk.ipc.toPrecision(6)) : '',
                  epa: Number.isFinite(pk.epa) ? Number(pk.epa.toFixed(4)) : '',
                  epc: Number.isFinite(pk.epc) ? Number(pk.epc.toFixed(4)) : '',
                  rawCurve: { xs: c.xs, ys: c.ys, isAmp }
                });
                added++;
              }
            } else {
              errNotes.push(f.name);
            }
          } catch (err) {
            errNotes.push(`${f.name}(${err.message})`);
          }
        }

        renderCvWorkbench();
        const extra = [];
        if (emptySkipped > 0) extra.push(`跳过 ${emptySkipped} 个 0 字节空文件`);
        if (errNotes.length > 0) extra.push(`未解析: ${errNotes.join(', ')}`);
        showKrHint(`已导入 ${added} 组 CV 数据${extra.length ? '（' + extra.join('；') + '）' : ''}。`, added === 0 && extra.length > 0);
      }

      function reextractCvPeaksByWindow() {
        readCvParamsFromDom();
        const p = KRState.cvParams;
        const eMin = Number.isFinite(p.winMin) ? p.winMin : -Infinity;
        const eMax = Number.isFinite(p.winMax) ? p.winMax : Infinity;
        let updated = 0;
        for (const r of KRState.cvRows) {
          if (!r.rawCurve) continue;
          const yMul = r.rawCurve.isAmp ? (1 / krCurrentUnitToAmp(p.currentUnit)) : 1;
          const pk = krExtractCvPeaksFromXY(r.rawCurve.xs, r.rawCurve.ys, { eMin, eMax, lastCycleOnly: true, yMultiplier: yMul });
          if (!pk) continue;
          r.ipa = Number.isFinite(pk.ipa) ? Number(pk.ipa.toPrecision(6)) : '';
          r.ipc = Number.isFinite(pk.ipc) ? Number(pk.ipc.toPrecision(6)) : '';
          r.epa = Number.isFinite(pk.epa) ? Number(pk.epa.toFixed(4)) : '';
          r.epc = Number.isFinite(pk.epc) ? Number(pk.epc.toFixed(4)) : '';
          updated++;
        }
        renderCvWorkbench();
        showKrHint(updated > 0 ? `已按电位窗口重新提取 ${updated} 条原始 CV 曲线的氧化还原峰。` : '当前表格无关联原始曲线，仅支持手动编辑峰电流。', updated === 0);
      }

      function buildCvExportSheets() {
        readCvParamsFromDom();
        const res = krAnalyzeCvKinetics(KRState.cvRows, KRState.cvParams);
        const p = KRState.cvParams;
        const currLbl = p.currentUnit === 'uA' ? 'uA' : p.currentUnit;
        const hData = [[
          'Label', `v (${p.scanRateUnit})`, `v^(1/2)`, `log10(v)`,
          `Ipa (${currLbl})`, `log10(|Ipa|)`, `Ipc (${currLbl})`, `log10(|Ipc|)`,
          'Epa (V)', 'Epc (V)', 'DeltaEp (mV)', '|Ipa/Ipc|'
        ]];
        const sData = [], nData = [];
        for (const r of res.rows) {
          const vals = [
            r.label || '', r.v, r.sqrtV, r.logV,
            r.ipa, r.logIpa, r.ipc, r.logIpc,
            r.epa, r.epc, r.deltaEpMv, r.ratioIpaIpc
          ];
          sData.push(vals.map((val, i) => i === 0 ? String(val) : (Number.isFinite(val) ? String(Number(val.toPrecision(7))) : '')));
          nData.push(vals.map((val, i) => i === 0 ? NaN : (Number.isFinite(val) ? val : NaN)));
        }

        const hSum = [['项目 / Parameter', '数值 / Value', '单位 / 备注']];
        const sumRows = [
          ['电子转移数 n', p.n, '无量纲'],
          ['扩散系数 D', p.D, 'cm^2/s'],
          ['探针浓度 C', p.C_mM, 'mM'],
          ['温度 T', p.tempC, '°C'],
          ['几何电极面积 A_geo', p.geomArea, 'cm^2'],
          ['阳极 Ip vs v^(1/2) 斜率', res.anSqrtFit ? res.anSqrtFit.slope : NaN, `${currLbl}/(${p.scanRateUnit})^(1/2)`],
          ['阳极 Ip vs v^(1/2) 截距', res.anSqrtFit ? res.anSqrtFit.intercept : NaN, currLbl],
          ['阳极 Ip vs v^(1/2) R^2', res.anSqrtFit ? res.anSqrtFit.r2 : NaN, res.anSqrtFit ? `N=${res.anSqrtFit.n}` : '--'],
          ['阳极 ECSA (Randles-Sevcik)', res.anEcsa ? res.anEcsa.ecsaCm2 : NaN, 'cm^2'],
          ['阴极 Ip vs v^(1/2) 斜率', res.catSqrtFit ? res.catSqrtFit.slope : NaN, `${currLbl}/(${p.scanRateUnit})^(1/2)`],
          ['阴极 Ip vs v^(1/2) R^2', res.catSqrtFit ? res.catSqrtFit.r2 : NaN, res.catSqrtFit ? `N=${res.catSqrtFit.n}` : '--'],
          ['阴极 ECSA (Randles-Sevcik)', res.catEcsa ? res.catEcsa.ecsaCm2 : NaN, 'cm^2'],
          ['平均 ECSA', res.avgEcsaCm2, 'cm^2'],
          ['粗糙度因子 R_f (ECSA/A_geo)', res.avgRf, '无量纲'],
          ['阳极双对数斜率 b_a', res.anLogFit ? res.anLogFit.slope : NaN, res.anLogFit ? `R^2=${res.anLogFit.r2.toFixed(5)}` : '--'],
          ['阴极双对数斜率 b_c', res.catLogFit ? res.catLogFit.slope : NaN, res.catLogFit ? `R^2=${res.catLogFit.r2.toFixed(5)}` : '--'],
          ['动力学控速机理判读', res.mechanism.label, res.mechanism.detail]
        ];
        const sSum = sumRows.map(([k, v, u]) => [String(k), typeof v === 'number' ? (Number.isFinite(v) ? String(Number(v.toPrecision(7))) : '--') : String(v), String(u)]);
        const nSum = sumRows.map(([, v]) => [NaN, (typeof v === 'number' && Number.isFinite(v)) ? v : NaN, NaN]);
        return { res, sheets: [
          { name: 'CV_Kinetics_Origin', headerMatrix: hData, strMatrix: sData, numMatrix: nData },
          { name: 'Kinetics_Summary', headerMatrix: hSum, strMatrix: sSum, numMatrix: nSum }
        ] };
      }

      /* ---------------- Tab 2A 渲染与事件：抗干扰 / 选择性 ---------------- */
      function readIntConfigFromDom() {
        const c = KRState.intConfig;
        if (el('krIntAnalyte')) c.analyte = el('krIntAnalyte').value.trim() || '目标物';
        if (el('krIntUnit')) c.unit = el('krIntUnit').value;
        const i0 = Number(el('krIntBaseI0') && el('krIntBaseI0').value);
        c.baseI0 = Number.isFinite(i0) ? i0 : NaN;
        const thr = Number(el('krIntThreshold') && el('krIntThreshold').value);
        if (Number.isFinite(thr) && thr > 0) c.thresholdPct = thr;
      }

      function renderInterfWorkbench() {
        readIntConfigFromDom();
        const c = KRState.intConfig;
        const res = krCalcInterference(c.baseI0, KRState.intRows, c.thresholdPct);

        const kpi = el('krIntKpiStrip');
        if (kpi) {
          const passBadge = res.totalCount === 0
            ? '<span class="kr-pill kr-pill-muted">待输入数据</span>'
            : (res.allPass
              ? `<span class="kr-pill kr-pill-pass">全部通过 (${res.passCount}/${res.totalCount})</span>`
              : `<span class="kr-pill kr-pill-fail">存在超限 (${res.passCount}/${res.totalCount} 通过)</span>`);
          kpi.innerHTML = `
            <span>目标物 <b>${escHtml(c.analyte)}</b> · 基准 I₀ = <b>${Number.isFinite(res.baseCurrent) ? fmtNum(res.baseCurrent, 4) + ' ' + escHtml(c.unit) : '--'}</b></span>
            <span>最大 |ΔI/I₀| = <b>${Number.isFinite(res.maxAbsChangePct) ? res.maxAbsChangePct.toFixed(2) + '%' : '--'}</b></span>
            <span>判据：|ΔI/I₀| ≤ ${res.thresholdPct}%</span>
            ${passBadge}
          `;
        }

        const tbody = el('krIntTableBody');
        if (tbody) {
          if (KRState.intRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:16px;">暂无干扰物种记录，可点击「添加干扰离子」或「加载常见干扰组」。</td></tr>';
          } else {
            tbody.innerHTML = res.items.map((item, idx) => {
              const raw = KRState.intRows[idx];
              const badge = item.pass === null
                ? '<span class="kr-pill kr-pill-muted">--</span>'
                : (item.pass
                  ? `<span class="kr-pill kr-pill-pass">通过 (≤${res.thresholdPct}%)</span>`
                  : `<span class="kr-pill kr-pill-fail">超限 (>${res.thresholdPct}%)</span>`);
              return `<tr data-int-uid="${raw.uid}">
                <td style="text-align:center;"><input type="checkbox" class="kr-int-chk" ${raw.enabled !== false ? 'checked' : ''} /></td>
                <td><input type="text" class="kr-inp kr-inp-txt kr-int-name" value="${escHtml(raw.name || '')}" placeholder="如 Na⁺" /></td>
                <td><input type="text" class="kr-inp kr-inp-sm kr-int-ratio" value="${escHtml(raw.ratioLabel || '50×')}" placeholder="10×/50×/100×" /></td>
                <td><input type="number" step="any" class="kr-inp kr-int-cur" value="${raw.current !== '' && raw.current !== undefined && Number.isFinite(Number(raw.current)) ? escHtml(String(raw.current)) : ''}" placeholder="${escHtml(c.unit)}" /></td>
                <td class="kr-num-ro">${Number.isFinite(item.deltaI) ? (item.deltaI >= 0 ? '+' : '') + fmtNum(item.deltaI, 4) : '--'}</td>
                <td class="kr-num-ro" style="font-weight:600;color:${item.pass === false ? '#b91c1c' : '#0f172a'};">${Number.isFinite(item.relChangePct) ? (item.relChangePct >= 0 ? '+' : '') + item.relChangePct.toFixed(2) + '%' : '--'}</td>
                <td style="text-align:center;">${badge}</td>
                <td style="text-align:center;"><button type="button" class="btn btn-xs btn-danger kr-int-del">×</button></td>
              </tr>`;
            }).join('');
          }
        }
        drawInterferenceBarCanvas(res);
      }

      /* ---------------- Tab 2B 渲染与事件：真实水样加标回收率 ---------------- */
      function readRecConfigFromDom() {
        const c = KRState.recConfig;
        if (el('krRecAnalyte')) c.analyte = el('krRecAnalyte').value.trim() || '目标物';
        if (el('krRecUnit')) c.unit = el('krRecUnit').value;
        const mn = Number(el('krRecMinPct') && el('krRecMinPct').value);
        const mx = Number(el('krRecMaxPct') && el('krRecMaxPct').value);
        const mr = Number(el('krRecMaxRsd') && el('krRecMaxRsd').value);
        if (Number.isFinite(mn)) c.minPct = mn;
        if (Number.isFinite(mx)) c.maxPct = mx;
        if (Number.isFinite(mr) && mr > 0) c.maxRsd = mr;
      }

      function renderRecWorkbench() {
        readRecConfigFromDom();
        const c = KRState.recConfig;
        const res = krCalcSpikedRecovery(KRState.recRows, c);

        const kpi = el('krRecKpiStrip');
        if (kpi) {
          const rangeStr = Number.isFinite(res.minRecovery)
            ? `${res.minRecovery.toFixed(2)}% – ${res.maxRecovery.toFixed(2)}%`
            : '--';
          const rsdStr = Number.isFinite(res.maxObservedRsd) ? `≤ ${res.maxObservedRsd.toFixed(2)}%` : '--';
          const badge = res.totalCount === 0
            ? '<span class="kr-pill kr-pill-muted">待输入数据</span>'
            : (res.passCount === res.totalCount
              ? `<span class="kr-pill kr-pill-pass">全部达标 (${res.passCount}/${res.totalCount})</span>`
              : `<span class="kr-pill kr-pill-fail">${res.passCount}/${res.totalCount} 达标</span>`);
          kpi.innerHTML = `
            <span>目标物 <b>${escHtml(c.analyte)}</b> (${escHtml(c.unit)})</span>
            <span>回收率范围：<b>${rangeStr}</b></span>
            <span>平行测试 RSD：<b>${rsdStr}</b></span>
            <span>判据：${c.minPct}%–${c.maxPct}%，RSD ≤ ${c.maxRsd}%</span>
            ${badge}
          `;
        }

        const tbody = el('krRecTableBody');
        if (tbody) {
          if (KRState.recRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;color:#94a3b8;padding:16px;">暂无真实水样加标记录，可点击「添加水样行」或「加载水样示例」。</td></tr>';
          } else {
            tbody.innerHTML = res.items.map((item, idx) => {
              const raw = KRState.recRows[idx];
              const m = Array.isArray(raw.measuredVals) ? raw.measuredVals : ['', '', ''];
              const badge = item.pass === null
                ? '<span class="kr-pill kr-pill-muted">--</span>'
                : (item.pass
                  ? '<span class="kr-pill kr-pill-pass">达标</span>'
                  : '<span class="kr-pill kr-pill-fail">超限</span>');
              return `<tr data-rec-uid="${raw.uid}">
                <td style="text-align:center;"><input type="checkbox" class="kr-rec-chk" ${raw.enabled !== false ? 'checked' : ''} /></td>
                <td><input type="text" class="kr-inp kr-inp-txt kr-rec-sample" value="${escHtml(raw.sampleName || '')}" placeholder="自来水/湖水" /></td>
                <td><input type="number" step="any" class="kr-inp kr-rec-blank" value="${raw.blankVal !== '' && raw.blankVal !== undefined ? escHtml(String(raw.blankVal)) : '0'}" placeholder="0" /></td>
                <td><input type="number" step="any" class="kr-inp kr-rec-spiked" value="${raw.spikedConc !== '' && raw.spikedConc !== undefined ? escHtml(String(raw.spikedConc)) : ''}" placeholder="加标量" /></td>
                <td><input type="number" step="any" class="kr-inp kr-rec-m" data-m-idx="0" value="${m[0] !== undefined && m[0] !== '' ? escHtml(String(m[0])) : ''}" placeholder="测值1" /></td>
                <td><input type="number" step="any" class="kr-inp kr-rec-m" data-m-idx="1" value="${m[1] !== undefined && m[1] !== '' ? escHtml(String(m[1])) : ''}" placeholder="测值2" /></td>
                <td><input type="number" step="any" class="kr-inp kr-rec-m" data-m-idx="2" value="${m[2] !== undefined && m[2] !== '' ? escHtml(String(m[2])) : ''}" placeholder="测值3" /></td>
                <td class="kr-num-ro">${Number.isFinite(item.mean) ? fmtNum(item.mean, 4) : '--'}</td>
                <td class="kr-num-ro" style="font-weight:600;color:${item.recOk === false ? '#b91c1c' : '#0f766e'};">${Number.isFinite(item.recoveryPct) ? item.recoveryPct.toFixed(2) + '%' : '--'}</td>
                <td class="kr-num-ro" style="color:${item.rsdOk === false ? '#b91c1c' : '#334155'};">${Number.isFinite(item.rsdPct) ? item.rsdPct.toFixed(2) + '%' : '--'}</td>
                <td style="text-align:center;">${badge} <button type="button" class="btn btn-xs btn-danger kr-rec-del" style="margin-left:3px;">×</button></td>
              </tr>`;
            }).join('');
          }
        }

        // 论文三线表实时预览
        const preview = el('krRecThreeLinePreview');
        if (preview) {
          const active = res.items.filter(x => x.enabled && (Number.isFinite(x.mean) || Number.isFinite(x.spikedConc)));
          if (active.length === 0) {
            preview.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:12px;font-size:12px;">输入有效水样数据后自动生成标准论文三线表预览</div>';
          } else {
            let lastSample = '';
            const trs = active.map(x => {
              const showSample = x.sampleName !== lastSample ? x.sampleName : '';
              lastSample = x.sampleName;
              const origStr = x.blankVal === 0 ? 'ND' : fmtNum(x.blankVal, 3);
              const foundStr = Number.isFinite(x.mean)
                ? (Number.isFinite(x.sd) ? `${fmtNum(x.mean, 3)} ± ${fmtNum(x.sd, 3)}` : fmtNum(x.mean, 3))
                : '--';
              return `<tr>
                <td style="text-align:left;font-weight:${showSample ? '600' : '400'};">${escHtml(showSample)}</td>
                <td>${origStr}</td>
                <td>${Number.isFinite(x.spikedConc) ? fmtNum(x.spikedConc, 3) : '--'}</td>
                <td>${foundStr}</td>
                <td>${Number.isFinite(x.recoveryPct) ? x.recoveryPct.toFixed(2) : '--'}</td>
                <td>${Number.isFinite(x.rsdPct) ? x.rsdPct.toFixed(2) : '--'}</td>
              </tr>`;
            }).join('');
            preview.innerHTML = `
              <div class="kr-three-line-caption">Table. Determination of ${escHtml(c.analyte)} in real water samples (n = 3)</div>
              <table class="kr-three-line-table">
                <thead>
                  <tr>
                    <th style="text-align:left;">Sample</th>
                    <th>Original (${escHtml(c.unit)})</th>
                    <th>Spiked (${escHtml(c.unit)})</th>
                    <th>Found (${escHtml(c.unit)}, Mean ± SD)</th>
                    <th>Recovery (%)</th>
                    <th>RSD (%)</th>
                  </tr>
                </thead>
                <tbody>${trs}</tbody>
              </table>
            `;
          }
        }
      }

      function buildPracticalityExportSheets() {
        readIntConfigFromDom();
        readRecConfigFromDom();
        const ic = KRState.intConfig, rc = KRState.recConfig;
        const intRes = krCalcInterference(ic.baseI0, KRState.intRows, ic.thresholdPct);
        const recRes = krCalcSpikedRecovery(KRState.recRows, rc);

        // Sheet 1: Anti-Interference
        const hInt = [[`Interferent (${ic.analyte})`, 'Conc. Ratio', `I (${ic.unit})`, `I0 (${ic.unit})`, `DeltaI (${ic.unit})`, 'DeltaI/I0 (%)', 'I/I0 (%)', `Status (<= ${ic.thresholdPct}%)`]];
        const sInt = [], nInt = [];
        for (const x of intRes.items.filter(i => i.enabled)) {
          sInt.push([
            x.name, x.ratioLabel,
            Number.isFinite(x.current) ? String(x.current) : '',
            Number.isFinite(intRes.baseCurrent) ? String(intRes.baseCurrent) : '',
            Number.isFinite(x.deltaI) ? x.deltaI.toFixed(5) : '',
            Number.isFinite(x.relChangePct) ? x.relChangePct.toFixed(3) : '',
            Number.isFinite(x.relResponsePct) ? x.relResponsePct.toFixed(3) : '',
            x.pass === null ? '--' : (x.pass ? 'PASS' : 'EXCEED')
          ]);
          nInt.push([NaN, NaN, x.current, intRes.baseCurrent, x.deltaI, x.relChangePct, x.relResponsePct, NaN]);
        }

        // Sheet 2: Spiked Recovery
        const hRec = [['Sample', `Original (${rc.unit})`, `Spiked (${rc.unit})`, 'Rep1', 'Rep2', 'Rep3', `Mean (${rc.unit})`, `SD (${rc.unit})`, 'Recovery (%)', 'RSD (%)', 'Status']];
        const sRec = [], nRec = [];
        for (const x of recRes.items.filter(i => i.enabled)) {
          const m0 = Number(x.measuredVals[0]), m1 = Number(x.measuredVals[1]), m2 = Number(x.measuredVals[2]);
          sRec.push([
            x.sampleName,
            String(x.blankVal),
            Number.isFinite(x.spikedConc) ? String(x.spikedConc) : '',
            Number.isFinite(m0) ? String(m0) : '',
            Number.isFinite(m1) ? String(m1) : '',
            Number.isFinite(m2) ? String(m2) : '',
            Number.isFinite(x.mean) ? x.mean.toFixed(5) : '',
            Number.isFinite(x.sd) ? x.sd.toFixed(5) : '',
            Number.isFinite(x.recoveryPct) ? x.recoveryPct.toFixed(2) : '',
            Number.isFinite(x.rsdPct) ? x.rsdPct.toFixed(2) : '',
            x.pass === null ? '--' : (x.pass ? 'PASS' : 'CHECK')
          ]);
          nRec.push([NaN, x.blankVal, x.spikedConc, m0, m1, m2, x.mean, x.sd, x.recoveryPct, x.rsdPct, NaN]);
        }
        return {
          intRes, recRes,
          sheets: [
            { name: 'Anti_Interference', headerMatrix: hInt, strMatrix: sInt, numMatrix: nInt },
            { name: 'Spiked_Recovery', headerMatrix: hRec, strMatrix: sRec, numMatrix: nRec }
          ]
        };
      }

      /* ---------------- 弹窗开关与全部事件绑定 ---------------- */
      btnOpen.addEventListener('click', () => {
        modal.classList.add('open');
        if (KRState.cvRows.length === 0) loadDefaultCvDemo();
        if (KRState.intRows.length === 0) loadDefaultInterfDemo();
        if (KRState.recRows.length === 0) loadDefaultRecDemo();
        switchMainTab(KRState.activeTab);
      });
      el('krBtnCloseModal')?.addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('open')) modal.classList.remove('open');
      });

      el('krTabBtnCv')?.addEventListener('click', () => switchMainTab('cv'));
      el('krTabBtnPrac')?.addEventListener('click', () => switchMainTab('prac'));
      el('krSubBtnInterf')?.addEventListener('click', () => switchPracSubTab('interf'));
      el('krSubBtnRec')?.addEventListener('click', () => switchPracSubTab('rec'));

      // CV 参数变更联动
      ['krCvScanUnit', 'krCvCurrUnit', 'krCvParamN', 'krCvParamD', 'krCvParamC', 'krCvParamT', 'krCvParamAgeo', 'krCvWinMin', 'krCvWinMax'].forEach(id => {
        el(id)?.addEventListener('change', () => renderCvWorkbench());
      });

      el('krBtnCvImportLoaded')?.addEventListener('click', importLoadedCurvesToCv);
      el('krBtnCvImportFiles')?.addEventListener('click', () => el('krCvFileInput')?.click());
      el('krCvFileInput')?.addEventListener('change', e => {
        const files = e.target.files;
        importCvFiles(files).finally(() => { e.target.value = ''; });
      });
      el('krBtnCvReextract')?.addEventListener('click', reextractCvPeaksByWindow);
      el('krBtnCvOpenPaste')?.addEventListener('click', () => {
        const box = el('krCvPasteBox');
        if (box) box.style.display = box.style.display === 'none' ? 'flex' : 'none';
      });
      el('krBtnCvCancelPaste')?.addEventListener('click', () => {
        const box = el('krCvPasteBox'); if (box) box.style.display = 'none';
      });
      el('krBtnCvApplyPaste')?.addEventListener('click', () => {
        const ta = el('krCvPasteText');
        const txt = ta ? ta.value : '';
        if (!txt.trim()) { showKrHint('粘贴内容为空。', true); return; }
        readCvParamsFromDom();
        const p = KRState.cvParams;
        const parsed = krParseCvTextContent(txt, '粘贴CV');
        let added = 0;
        if (parsed.mode === 'summary' && parsed.rows.length > 0) {
          for (const r of parsed.rows) { KRState.cvRows.push({ uid: KRState.cvUid++, rawCurve: null, ...r }); added++; }
        } else if (parsed.mode === 'curves' && parsed.curves.length > 0) {
          const eMin = Number.isFinite(p.winMin) ? p.winMin : -Infinity;
          const eMax = Number.isFinite(p.winMax) ? p.winMax : Infinity;
          for (const c of parsed.curves) {
            const maxAbsY = c.ys.reduce((m, y) => Math.max(m, Math.abs(y)), 0);
            const isAmp = maxAbsY < 0.05;
            const yMul = isAmp ? (1 / krCurrentUnitToAmp(p.currentUnit)) : 1;
            const pk = krExtractCvPeaksFromXY(c.xs, c.ys, { eMin, eMax, lastCycleOnly: true, yMultiplier: yMul });
            if (!pk) continue;
            const srVal = Number.isFinite(c.scanRateMvs) ? (p.scanRateUnit === 'V/s' ? c.scanRateMvs / 1000 : c.scanRateMvs) : '';
            KRState.cvRows.push({
              uid: KRState.cvUid++, enabled: true, label: c.label, scanRate: srVal,
              ipa: Number.isFinite(pk.ipa) ? Number(pk.ipa.toPrecision(6)) : '',
              ipc: Number.isFinite(pk.ipc) ? Number(pk.ipc.toPrecision(6)) : '',
              epa: Number.isFinite(pk.epa) ? Number(pk.epa.toFixed(4)) : '',
              epc: Number.isFinite(pk.epc) ? Number(pk.epc.toFixed(4)) : '',
              rawCurve: { xs: c.xs, ys: c.ys, isAmp }
            });
            added++;
          }
        }
        if (added > 0) {
          if (ta) ta.value = '';
          const box = el('krCvPasteBox'); if (box) box.style.display = 'none';
          renderCvWorkbench();
          showKrHint(`已解析粘贴数据并追加 ${added} 组 CV 动力学记录。`);
        } else {
          showKrHint('未能从粘贴内容识别有效数值列（支持「扫速 Ipa [Ipc Epa Epc]」或「电位 电流」）。', true);
        }
      });
      el('krBtnCvLoadDemo')?.addEventListener('click', loadDefaultCvDemo);
      el('krBtnCvAddRow')?.addEventListener('click', () => {
        KRState.cvRows.push({ uid: KRState.cvUid++, enabled: true, label: `CV_${KRState.cvRows.length + 1}`, scanRate: '', ipa: '', ipc: '', epa: '', epc: '', rawCurve: null });
        renderCvWorkbench();
      });
      el('krBtnCvClear')?.addEventListener('click', () => {
        KRState.cvRows = [];
        renderCvWorkbench();
        showKrHint('已清空多扫速 CV 数据表。');
      });

      // CV 表格事件代理
      el('krCvTableBody')?.addEventListener('input', e => {
        const tr = e.target.closest('tr[data-cv-uid]');
        if (!tr) return;
        const row = KRState.cvRows.find(r => r.uid === Number(tr.dataset.cvUid));
        if (!row) return;
        if (e.target.classList.contains('kr-cv-label')) row.label = e.target.value;
        else if (e.target.classList.contains('kr-cv-v')) row.scanRate = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-cv-ipa')) row.ipa = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-cv-ipc')) row.ipc = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-cv-epa')) row.epa = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-cv-epc')) row.epc = e.target.value === '' ? '' : Number(e.target.value);
        // 仅重算派生列、KPI与拟合图，避免打断输入焦点
        const v = Number(row.scanRate);
        const roCells = tr.querySelectorAll('.kr-num-ro');
        if (roCells[0]) roCells[0].textContent = (Number.isFinite(v) && v > 0) ? fmtNum(Math.sqrt(v), 4) : '--';
        if (roCells[1]) roCells[1].textContent = (Number.isFinite(v) && v > 0) ? fmtNum(Math.log10(v), 4) : '--';
        const dep = (Number.isFinite(Number(row.epa)) && row.epa !== '' && Number.isFinite(Number(row.epc)) && row.epc !== '')
          ? Math.abs(Number(row.epa) - Number(row.epc)) * 1000 : NaN;
        if (roCells[2]) roCells[2].textContent = Number.isFinite(dep) ? dep.toFixed(1) : '--';
        // 仅更新 KPI 和 Canvas
        const savedFocus = document.activeElement;
        const res = krAnalyzeCvKinetics(KRState.cvRows, KRState.cvParams);
        renderCvKpiAndChartsOnly(res);
        if (savedFocus && savedFocus.focus) savedFocus.focus();
      });

      function renderCvKpiAndChartsOnly(res) {
        const p = KRState.cvParams;
        const currLbl = p.currentUnit === 'uA' ? 'μA' : p.currentUnit;
        const kpiWrap = el('krCvKpiGrid');
        if (kpiWrap) {
          const anEq = res.anSqrtFit
            ? `I<sub>pa</sub> = ${fmtNum(res.anSqrtFit.slope, 4)} v<sup>1/2</sup> ${res.anSqrtFit.intercept >= 0 ? '+' : '-'} ${fmtNum(Math.abs(res.anSqrtFit.intercept), 3)}`
            : '待输入 ≥2 组有效数据';
          const anR2 = res.anSqrtFit ? `R² = ${res.anSqrtFit.r2.toFixed(5)} (N=${res.anSqrtFit.n})` : '--';
          const catSub = res.catSqrtFit ? `阴极 R² = ${res.catSqrtFit.r2.toFixed(5)}` : '';
          const ecsaMain = Number.isFinite(res.avgEcsaCm2) ? `${res.avgEcsaCm2.toFixed(4)} cm²` : '--';
          const ecsaDetail = [
            res.anEcsa ? `阳极 ${res.anEcsa.ecsaCm2.toFixed(4)}` : '',
            res.catEcsa ? `阴极 ${res.catEcsa.ecsaCm2.toFixed(4)}` : '',
            Number.isFinite(res.avgRf) ? `R_f = ${res.avgRf.toFixed(2)}×` : ''
          ].filter(Boolean).join(' · ') || 'Randles–Sevcik 估算';
          const bMain = res.anLogFit ? `b<sub>a</sub> = ${res.anLogFit.slope.toFixed(4)}` : (res.catLogFit ? `b<sub>c</sub> = ${res.catLogFit.slope.toFixed(4)}` : '--');
          const bSub = [
            res.anLogFit ? `R²=${res.anLogFit.r2.toFixed(4)}` : '',
            res.catLogFit ? `b_c=${res.catLogFit.slope.toFixed(4)} (R²=${res.catLogFit.r2.toFixed(4)})` : ''
          ].filter(Boolean).join(' · ') || 'log|I_p| vs log v';
          const mechColor = res.mechanism.code === 'diffusion' ? '#1d4ed8' : (res.mechanism.code === 'surface' ? '#7c3aed' : '#b45309');
          const revInfo = [
            Number.isFinite(res.meanDeltaEpMv) ? `平均 ΔEp = ${res.meanDeltaEpMv.toFixed(1)} mV` : '',
            Number.isFinite(res.meanPeakRatio) ? `|Ipa/Ipc| = ${res.meanPeakRatio.toFixed(3)}` : ''
          ].filter(Boolean).join(' · ') || res.mechanism.detail;
          kpiWrap.innerHTML = `
            <div class="kr-kpi-card"><div class="kr-kpi-label">Randles–Sevcik 线性拟合 (${currLbl} vs (${p.scanRateUnit})<sup>1/2</sup>)</div><div class="kr-kpi-val" style="font-size:13px;">${anEq}</div><div class="kr-kpi-sub">${anR2}${catSub ? ' · ' + catSub : ''}</div></div>
            <div class="kr-kpi-card"><div class="kr-kpi-label">电活性面积 ECSA (n=${p.n}, D=${(p.D * 1e6).toFixed(2)}×10⁻⁶, C=${p.C_mM} mM)</div><div class="kr-kpi-val" style="color:#0f766e;">${ecsaMain}</div><div class="kr-kpi-sub">${ecsaDetail}</div></div>
            <div class="kr-kpi-card"><div class="kr-kpi-label">幂律双对数斜率 b (I<sub>p</sub> = a·v<sup>b</sup>)</div><div class="kr-kpi-val" style="color:#5b21b6;">${bMain}</div><div class="kr-kpi-sub">${bSub}</div></div>
            <div class="kr-kpi-card"><div class="kr-kpi-label">动力学控速机理判读</div><div class="kr-kpi-val" style="font-size:13px;color:${mechColor};">${escHtml(res.mechanism.label)}</div><div class="kr-kpi-sub">${escHtml(revInfo)}</div></div>
          `;
        }
        drawScatterFitCanvas('krCvCanvasSqrt', `Ip vs v¹/² (Randles–Sevcik)`, `v¹/² ((${p.scanRateUnit})¹/²)`, `Ip (${currLbl})`, [
          { color: '#2563eb', pts: res.rows.filter(r => Number.isFinite(r.ipa)).map(r => ({ x: r.sqrtV, y: r.ipa })), fit: res.anSqrtFit, legend: res.anSqrtFit ? `Ipa: R²=${res.anSqrtFit.r2.toFixed(4)}` : '' },
          { color: '#dc2626', pts: res.rows.filter(r => Number.isFinite(r.ipc)).map(r => ({ x: r.sqrtV, y: r.ipc })), fit: res.catSqrtFit, legend: res.catSqrtFit ? `Ipc: R²=${res.catSqrtFit.r2.toFixed(4)}` : '' }
        ]);
        drawScatterFitCanvas('krCvCanvasLog', `log|Ip| vs log(v) (幂律 b 值)`, `log₁₀(v / ${p.scanRateUnit})`, `log₁₀|Ip|`, [
          { color: '#7c3aed', pts: res.rows.filter(r => Number.isFinite(r.logIpa)).map(r => ({ x: r.logV, y: r.logIpa })), fit: res.anLogFit, legend: res.anLogFit ? `ba=${res.anLogFit.slope.toFixed(3)}, R²=${res.anLogFit.r2.toFixed(4)}` : '' },
          { color: '#0891b2', pts: res.rows.filter(r => Number.isFinite(r.logIpc)).map(r => ({ x: r.logV, y: r.logIpc })), fit: res.catLogFit, legend: res.catLogFit ? `bc=${res.catLogFit.slope.toFixed(3)}, R²=${res.catLogFit.r2.toFixed(4)}` : '' }
        ]);
      }

      el('krCvTableBody')?.addEventListener('change', e => {
        if (!e.target.classList.contains('kr-cv-chk')) return;
        const tr = e.target.closest('tr[data-cv-uid]');
        const row = tr && KRState.cvRows.find(r => r.uid === Number(tr.dataset.cvUid));
        if (row) { row.enabled = e.target.checked; renderCvWorkbench(); }
      });
      el('krCvTableBody')?.addEventListener('click', e => {
        if (!e.target.classList.contains('kr-cv-del')) return;
        const tr = e.target.closest('tr[data-cv-uid]');
        if (!tr) return;
        KRState.cvRows = KRState.cvRows.filter(r => r.uid !== Number(tr.dataset.cvUid));
        renderCvWorkbench();
      });

      // CV 导出与复制
      el('krBtnCvCopyOrigin')?.addEventListener('click', () => {
        const { sheets } = buildCvExportSheets();
        const sh = sheets[0];
        if (sh.strMatrix.length === 0) { showKrHint('暂无可复制的 CV 动力学数据。', true); return; }
        const tsv = [...sh.headerMatrix, ...sh.strMatrix].map(r => r.join('\t')).join('\r\n');
        copyToClipboard(tsv, `已复制 ${sh.strMatrix.length} 行 Origin 制表符宽表（含 v, v¹/², log v, Ipa/Ipc, log|Ip|, ΔEp）。`);
        showKrHint(`已复制 ${sh.strMatrix.length} 行 Origin 宽表，可直接粘贴至 Origin Worksheet。`);
      });
      el('krBtnCvCopySummary')?.addEventListener('click', () => {
        const { res } = buildCvExportSheets();
        const p = KRState.cvParams;
        const currLbl = p.currentUnit === 'uA' ? 'μA' : p.currentUnit;
        const lines = [];
        if (res.anSqrtFit) lines.push(`Anodic Ip vs v^(1/2): Ipa (${currLbl}) = ${fmtNum(res.anSqrtFit.slope, 4)} v^(1/2) ${res.anSqrtFit.intercept >= 0 ? '+' : '-'} ${fmtNum(Math.abs(res.anSqrtFit.intercept), 3)}, R² = ${res.anSqrtFit.r2.toFixed(5)} (N = ${res.anSqrtFit.n})`);
        if (res.catSqrtFit) lines.push(`Cathodic Ip vs v^(1/2): Ipc (${currLbl}) = ${fmtNum(res.catSqrtFit.slope, 4)} v^(1/2) ${res.catSqrtFit.intercept >= 0 ? '+' : '-'} ${fmtNum(Math.abs(res.catSqrtFit.intercept), 3)}, R² = ${res.catSqrtFit.r2.toFixed(5)} (N = ${res.catSqrtFit.n})`);
        if (Number.isFinite(res.avgEcsaCm2)) lines.push(`ECSA (Randles-Sevcik, n=${p.n}, D=${p.D.toExponential(2)} cm²/s, C=${p.C_mM} mM, T=${p.tempC} °C) = ${res.avgEcsaCm2.toFixed(4)} cm²` + (Number.isFinite(res.avgRf) ? ` (Rf = ${res.avgRf.toFixed(2)})` : ''));
        if (res.anLogFit) lines.push(`Power-law slope: b_a = ${res.anLogFit.slope.toFixed(4)} (R² = ${res.anLogFit.r2.toFixed(5)})` + (res.catLogFit ? `, b_c = ${res.catLogFit.slope.toFixed(4)} (R² = ${res.catLogFit.r2.toFixed(5)})` : '') + ` -> ${res.mechanism.label}`);
        if (lines.length === 0) { showKrHint('暂无有效拟合结论可复制。', true); return; }
        copyToClipboard(lines.join('\r\n'), '已复制 CV 动力学拟合结论摘要。');
        showKrHint('已复制 CV 动力学拟合结论摘要（含方程、R²、ECSA 与 b 值判读）。');
      });
      el('krBtnCvExportCsv')?.addEventListener('click', () => {
        const { sheets } = buildCvExportSheets();
        const sh = sheets[0];
        if (sh.strMatrix.length === 0) { showKrHint('暂无可导出的 CV 动力学数据。', true); return; }
        const csv = '\uFEFF' + [...sh.headerMatrix, ...sh.strMatrix].map(r => r.map(c => /[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(',')).join('\r\n');
        triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'CV_Kinetics_Analysis.csv', '已导出 CV 动力学 CSV 结果表。');
        showKrHint('已导出 CV_Kinetics_Analysis.csv。');
      });
      el('krBtnCvExportXlsx')?.addEventListener('click', () => {
        const { sheets } = buildCvExportSheets();
        if (sheets[0].strMatrix.length === 0) { showKrHint('暂无可导出的 CV 动力学数据。', true); return; }
        triggerDownload(buildMultiSheetXlsxBlob(sheets), 'CV_Kinetics_Analysis.xlsx', '已导出 CV 动力学双工作表 Excel (.xlsx)。');
        showKrHint('已导出 CV_Kinetics_Analysis.xlsx（含 Origin 宽表与动力学汇总两张工作表）。');
      });

      // 抗干扰参数与表格事件
      ['krIntAnalyte', 'krIntUnit', 'krIntBaseI0', 'krIntThreshold'].forEach(id => {
        el(id)?.addEventListener('input', () => renderInterfWorkbench());
      });
      el('krBtnIntAddRow')?.addEventListener('click', () => {
        KRState.intRows.push({ uid: KRState.intUid++, enabled: true, name: '', ratioLabel: '50×', current: '' });
        renderInterfWorkbench();
      });
      el('krBtnIntLoadDemo')?.addEventListener('click', loadDefaultInterfDemo);
      el('krBtnIntClear')?.addEventListener('click', () => { KRState.intRows = []; renderInterfWorkbench(); });
      el('krIntTableBody')?.addEventListener('input', e => {
        const tr = e.target.closest('tr[data-int-uid]');
        if (!tr) return;
        const row = KRState.intRows.find(r => r.uid === Number(tr.dataset.intUid));
        if (!row) return;
        if (e.target.classList.contains('kr-int-name')) row.name = e.target.value;
        else if (e.target.classList.contains('kr-int-ratio')) row.ratioLabel = e.target.value;
        else if (e.target.classList.contains('kr-int-cur')) row.current = e.target.value === '' ? '' : Number(e.target.value);
        // 局部刷新该行计算列与图形
        readIntConfigFromDom();
        const res = krCalcInterference(KRState.intConfig.baseI0, KRState.intRows, KRState.intConfig.thresholdPct);
        const item = res.items.find((_, i) => KRState.intRows[i] && KRState.intRows[i].uid === row.uid);
        if (item) {
          const ro = tr.querySelectorAll('.kr-num-ro');
          if (ro[0]) ro[0].textContent = Number.isFinite(item.deltaI) ? (item.deltaI >= 0 ? '+' : '') + fmtNum(item.deltaI, 4) : '--';
          if (ro[1]) {
            ro[1].textContent = Number.isFinite(item.relChangePct) ? (item.relChangePct >= 0 ? '+' : '') + item.relChangePct.toFixed(2) + '%' : '--';
            ro[1].style.color = item.pass === false ? '#b91c1c' : '#0f172a';
          }
          const badgeTd = tr.children[6];
          if (badgeTd) {
            badgeTd.innerHTML = item.pass === null
              ? '<span class="kr-pill kr-pill-muted">--</span>'
              : (item.pass ? `<span class="kr-pill kr-pill-pass">通过 (≤${res.thresholdPct}%)</span>` : `<span class="kr-pill kr-pill-fail">超限 (>${res.thresholdPct}%)</span>`);
          }
        }
        const kpi = el('krIntKpiStrip');
        if (kpi) {
          const c = KRState.intConfig;
          const passBadge = res.totalCount === 0
            ? '<span class="kr-pill kr-pill-muted">待输入数据</span>'
            : (res.allPass ? `<span class="kr-pill kr-pill-pass">全部通过 (${res.passCount}/${res.totalCount})</span>` : `<span class="kr-pill kr-pill-fail">存在超限 (${res.passCount}/${res.totalCount} 通过)</span>`);
          kpi.innerHTML = `<span>目标物 <b>${escHtml(c.analyte)}</b> · 基准 I₀ = <b>${Number.isFinite(res.baseCurrent) ? fmtNum(res.baseCurrent, 4) + ' ' + escHtml(c.unit) : '--'}</b></span><span>最大 |ΔI/I₀| = <b>${Number.isFinite(res.maxAbsChangePct) ? res.maxAbsChangePct.toFixed(2) + '%' : '--'}</b></span><span>判据：|ΔI/I₀| ≤ ${res.thresholdPct}%</span>${passBadge}`;
        }
        drawInterferenceBarCanvas(res);
      });
      el('krIntTableBody')?.addEventListener('change', e => {
        if (!e.target.classList.contains('kr-int-chk')) return;
        const tr = e.target.closest('tr[data-int-uid]');
        const row = tr && KRState.intRows.find(r => r.uid === Number(tr.dataset.intUid));
        if (row) { row.enabled = e.target.checked; renderInterfWorkbench(); }
      });
      el('krIntTableBody')?.addEventListener('click', e => {
        if (!e.target.classList.contains('kr-int-del')) return;
        const tr = e.target.closest('tr[data-int-uid]');
        if (!tr) return;
        KRState.intRows = KRState.intRows.filter(r => r.uid !== Number(tr.dataset.intUid));
        renderInterfWorkbench();
      });

      el('krBtnIntCopyOrigin')?.addEventListener('click', () => {
        const { sheets } = buildPracticalityExportSheets();
        const sh = sheets[0];
        if (sh.strMatrix.length === 0) { showKrHint('暂无抗干扰数据可复制。', true); return; }
        const tsv = [...sh.headerMatrix, ...sh.strMatrix].map(r => r.join('\t')).join('\r\n');
        copyToClipboard(tsv, `已复制 ${sh.strMatrix.length} 行抗干扰 Origin 柱状图宽表。`);
        showKrHint('已复制抗干扰 Origin 柱状图宽表（含 I、I₀、ΔI/I₀% 与 I/I₀%）。');
      });
      el('krBtnIntExportCsv')?.addEventListener('click', () => {
        const { sheets } = buildPracticalityExportSheets();
        const sh = sheets[0];
        if (sh.strMatrix.length === 0) { showKrHint('暂无抗干扰数据可导出。', true); return; }
        const csv = '\uFEFF' + [...sh.headerMatrix, ...sh.strMatrix].map(r => r.map(c => /[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(',')).join('\r\n');
        triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'Anti_Interference.csv', '已导出抗干扰评价 CSV。');
        showKrHint('已导出 Anti_Interference.csv。');
      });

      // 回收率参数与表格事件
      ['krRecAnalyte', 'krRecUnit', 'krRecMinPct', 'krRecMaxPct', 'krRecMaxRsd'].forEach(id => {
        el(id)?.addEventListener('input', () => renderRecWorkbench());
      });
      el('krBtnRecAddRow')?.addEventListener('click', () => {
        KRState.recRows.push({ uid: KRState.recUid++, enabled: true, sampleName: '水样', analyte: KRState.recConfig.analyte, blankVal: 0, spikedConc: '', measuredVals: ['', '', ''] });
        renderRecWorkbench();
      });
      el('krBtnRecLoadDemo')?.addEventListener('click', loadDefaultRecDemo);
      el('krBtnRecClear')?.addEventListener('click', () => { KRState.recRows = []; renderRecWorkbench(); });
      el('krRecTableBody')?.addEventListener('input', e => {
        const tr = e.target.closest('tr[data-rec-uid]');
        if (!tr) return;
        const row = KRState.recRows.find(r => r.uid === Number(tr.dataset.recUid));
        if (!row) return;
        if (e.target.classList.contains('kr-rec-sample')) row.sampleName = e.target.value;
        else if (e.target.classList.contains('kr-rec-blank')) row.blankVal = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-rec-spiked')) row.spikedConc = e.target.value === '' ? '' : Number(e.target.value);
        else if (e.target.classList.contains('kr-rec-m')) {
          const mi = Number(e.target.dataset.mIdx);
          if (!Array.isArray(row.measuredVals)) row.measuredVals = ['', '', ''];
          row.measuredVals[mi] = e.target.value === '' ? '' : Number(e.target.value);
        }
        // 局部刷新计算列与论文三线表预览
        readRecConfigFromDom();
        const c = KRState.recConfig;
        const res = krCalcSpikedRecovery(KRState.recRows, c);
        const item = res.items.find((_, i) => KRState.recRows[i] && KRState.recRows[i].uid === row.uid);
        if (item) {
          const ro = tr.querySelectorAll('.kr-num-ro');
          if (ro[0]) ro[0].textContent = Number.isFinite(item.mean) ? fmtNum(item.mean, 4) : '--';
          if (ro[1]) {
            ro[1].textContent = Number.isFinite(item.recoveryPct) ? item.recoveryPct.toFixed(2) + '%' : '--';
            ro[1].style.color = item.recOk === false ? '#b91c1c' : '#0f766e';
          }
          if (ro[2]) {
            ro[2].textContent = Number.isFinite(item.rsdPct) ? item.rsdPct.toFixed(2) + '%' : '--';
            ro[2].style.color = item.rsdOk === false ? '#b91c1c' : '#334155';
          }
        }
        // 重绘 KPI 和三线表（不重建 input 行，保持输入光标）
        const kpi = el('krRecKpiStrip');
        if (kpi) {
          const rangeStr = Number.isFinite(res.minRecovery) ? `${res.minRecovery.toFixed(2)}% – ${res.maxRecovery.toFixed(2)}%` : '--';
          const rsdStr = Number.isFinite(res.maxObservedRsd) ? `≤ ${res.maxObservedRsd.toFixed(2)}%` : '--';
          const badge = res.totalCount === 0
            ? '<span class="kr-pill kr-pill-muted">待输入数据</span>'
            : (res.passCount === res.totalCount ? `<span class="kr-pill kr-pill-pass">全部达标 (${res.passCount}/${res.totalCount})</span>` : `<span class="kr-pill kr-pill-fail">${res.passCount}/${res.totalCount} 达标</span>`);
          kpi.innerHTML = `<span>目标物 <b>${escHtml(c.analyte)}</b> (${escHtml(c.unit)})</span><span>回收率范围：<b>${rangeStr}</b></span><span>平行测试 RSD：<b>${rsdStr}</b></span><span>判据：${c.minPct}%–${c.maxPct}%，RSD ≤ ${c.maxRsd}%</span>${badge}`;
        }
        const preview = el('krRecThreeLinePreview');
        if (preview) {
          const active = res.items.filter(x => x.enabled && (Number.isFinite(x.mean) || Number.isFinite(x.spikedConc)));
          if (active.length === 0) {
            preview.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:12px;font-size:12px;">输入有效水样数据后自动生成标准论文三线表预览</div>';
          } else {
            let lastSample = '';
            const trs = active.map(x => {
              const showSample = x.sampleName !== lastSample ? x.sampleName : '';
              lastSample = x.sampleName;
              const origStr = x.blankVal === 0 ? 'ND' : fmtNum(x.blankVal, 3);
              const foundStr = Number.isFinite(x.mean) ? (Number.isFinite(x.sd) ? `${fmtNum(x.mean, 3)} ± ${fmtNum(x.sd, 3)}` : fmtNum(x.mean, 3)) : '--';
              return `<tr><td style="text-align:left;font-weight:${showSample ? '600' : '400'};">${escHtml(showSample)}</td><td>${origStr}</td><td>${Number.isFinite(x.spikedConc) ? fmtNum(x.spikedConc, 3) : '--'}</td><td>${foundStr}</td><td>${Number.isFinite(x.recoveryPct) ? x.recoveryPct.toFixed(2) : '--'}</td><td>${Number.isFinite(x.rsdPct) ? x.rsdPct.toFixed(2) : '--'}</td></tr>`;
            }).join('');
            preview.innerHTML = `<div class="kr-three-line-caption">Table. Determination of ${escHtml(c.analyte)} in real water samples (n = 3)</div><table class="kr-three-line-table"><thead><tr><th style="text-align:left;">Sample</th><th>Original (${escHtml(c.unit)})</th><th>Spiked (${escHtml(c.unit)})</th><th>Found (${escHtml(c.unit)}, Mean ± SD)</th><th>Recovery (%)</th><th>RSD (%)</th></tr></thead><tbody>${trs}</tbody></table>`;
          }
        }
      });
      el('krRecTableBody')?.addEventListener('change', e => {
        if (!e.target.classList.contains('kr-rec-chk')) return;
        const tr = e.target.closest('tr[data-rec-uid]');
        const row = tr && KRState.recRows.find(r => r.uid === Number(tr.dataset.recUid));
        if (row) { row.enabled = e.target.checked; renderRecWorkbench(); }
      });
      el('krRecTableBody')?.addEventListener('click', e => {
        if (!e.target.classList.contains('kr-rec-del')) return;
        const tr = e.target.closest('tr[data-rec-uid]');
        if (!tr) return;
        KRState.recRows = KRState.recRows.filter(r => r.uid !== Number(tr.dataset.recUid));
        renderRecWorkbench();
      });

      el('krBtnRecCopyThreeLine')?.addEventListener('click', () => {
        const { recRes } = buildPracticalityExportSheets();
        const c = KRState.recConfig;
        const active = recRes.items.filter(x => x.enabled && Number.isFinite(x.mean));
        if (active.length === 0) { showKrHint('暂无有效加标回收率数据可复制。', true); return; }
        const header = ['Sample', `Original (${c.unit})`, `Spiked (${c.unit})`, `Found (${c.unit}, Mean ± SD)`, 'Recovery (%)', 'RSD (%)'];
        const lines = [header.join('\t')];
        for (const x of active) {
          const origStr = x.blankVal === 0 ? 'ND' : fmtNum(x.blankVal, 3);
          const foundStr = Number.isFinite(x.sd) ? `${fmtNum(x.mean, 3)} ± ${fmtNum(x.sd, 3)}` : fmtNum(x.mean, 3);
          lines.push([x.sampleName, origStr, fmtNum(x.spikedConc, 3), foundStr, fmtFixed(x.recoveryPct, 2), fmtFixed(x.rsdPct, 2)].join('\t'));
        }
        copyToClipboard(lines.join('\r\n'), `已复制 ${active.length} 行论文三线表（TSV，可直接粘贴至 Word / Excel）。`);
        showKrHint('已复制论文三线表（TSV 格式），可直接粘贴至 Word 表格或 Excel。');
      });
      el('krBtnRecCopyOrigin')?.addEventListener('click', () => {
        const { sheets } = buildPracticalityExportSheets();
        const sh = sheets[1];
        if (sh.strMatrix.length === 0) { showKrHint('暂无回收率数据可复制。', true); return; }
        const tsv = [...sh.headerMatrix, ...sh.strMatrix].map(r => r.join('\t')).join('\r\n');
        copyToClipboard(tsv, `已复制 ${sh.strMatrix.length} 行加标回收率 Origin 柱状图宽表。`);
        showKrHint('已复制加标回收率 Origin 宽表（含平行测值、Mean、SD、Recovery% 与 RSD%）。');
      });
      el('krBtnRecExportCsv')?.addEventListener('click', () => {
        const { sheets } = buildPracticalityExportSheets();
        const sh = sheets[1];
        if (sh.strMatrix.length === 0) { showKrHint('暂无回收率数据可导出。', true); return; }
        const csv = '\uFEFF' + [...sh.headerMatrix, ...sh.strMatrix].map(r => r.map(c => /[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(',')).join('\r\n');
        triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'Spiked_Recovery.csv', '已导出加标回收率 CSV。');
        showKrHint('已导出 Spiked_Recovery.csv。');
      });
      el('krBtnPracExportXlsx')?.addEventListener('click', () => {
        const { sheets } = buildPracticalityExportSheets();
        if (sheets[0].strMatrix.length === 0 && sheets[1].strMatrix.length === 0) {
          showKrHint('抗干扰与回收率表均为空，暂无可导出数据。', true);
          return;
        }
        triggerDownload(buildMultiSheetXlsxBlob(sheets), 'Practicality_Interference_Recovery.xlsx', '已导出实用性评价双工作表 Excel (.xlsx)。');
        showKrHint('已导出 Practicality_Interference_Recovery.xlsx（含抗干扰与加标回收率两张工作表）。');
      });
    }

    if (typeof document !== 'undefined') {
      bindKineticsRecoveryEvents();
    }
