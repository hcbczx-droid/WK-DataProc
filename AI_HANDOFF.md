# AI 接续开发交接说明（WK-DataProc · GitHub PWA 仓库版）

> **给下一个接手本仓库的 AI**：修改代码前请先通读本文件。

---

## 1. 仓库定位与硬性约束

- **仓库形态**：纯静态零依赖 PWA 桌面应用，托管于 GitHub 并通过 `.github/workflows/deploy-pages.yml` 自动部署至 GitHub Pages。
- **硬性约束**：
  1. **零外网依赖**：不得引入必须联网才能加载的在线 CDN。原生多 Sheet `.xlsx` 导出由内置 `buildMultiSheetXlsxBlob` + `buildMinimalZip` 实现。
  2. **双模式兼容**：`index.html` 既要支持 GitHub Pages 的 `https://` PWA 安装与自动更新，也要支持直接双击 `file://` 打开零报错。
  3. **原始数据只读 + 格式保真**：`rawRows`、`numericCols`、`origX`/`origY` 只读；所有显示、复制、导出走 `formatLikeOriginal`，严格保持原始小数位数与科学计数法样式。
  4. **发版规范**：每次有显著功能更新时，同步更新 `index.html` 标题版本号、`sw.js` 中的 `CACHE_NAME`、`CHANGELOG.md` 与本文件。
  5. **脱敏边界**：严禁向本公开仓库写入个人姓名、邮箱、账号、本机绝对路径或科研未公开原始数据。

---

## 2. 仓库文件地图

- `index.html`：主程序，内部分为 8 大区块注释（`SECTION 1: STYLES` ~ `SECTION 8: 4-TAB REALTIME TABLES & UI BINDINGS` + 末尾 `setupPwa`）。
- `manifest.json`：PWA 清单（`display: standalone`，相对路径 `./` 适配 GitHub Pages 子路径）。
- `sw.js`：Service Worker，采用 **Network-First** 策略实现联网自动更新与断网离线回退。
- `icons/icon.svg`：应用矢量图标。
- `.github/workflows/deploy-pages.yml`：push 到 `main` 自动部署 GitHub Pages。

---

## 3. 核心状态（`AppState`，位于 `index.html` `SECTION 3`）

- `datasets` / `activeDatasetId`：多数据集快照列表（每个数据集独立保存 `DATASET_KEYS` 中的曲线、表头、撤销栈、峰统计、σ 空白点与视图）；`savedSigmas` 与 `lodRows` 全局跨数据集共享。
- `series`：`Array<{ id, name, xCol, yCol, color, visible, origX, origY, curX, curY }>`（v4.4 起支持单条曲线局部 PCHIP 加密插点，`curX/curY` 长度可独立大于只读的 `origX/origY`）
- `workGroup` / `mode`：`'edit' | 'stat' | 'calc'` 及对应子模式（v4.4 新增 `smoothDensify`、`moveScope='whole'|'region'`、`moveFeather`、`moveSelection`、`moveTargetY`）
- `peakStats`：按 `(groupOrder, seriesIdx)` 排序的多曲线峰统计记录
- `sigmaPoints` / `savedSigmas`：空白样本点与持久化 σ 库（`localStorage` key: `WK_DataProc_SavedSigmas_v1`）
- `lodRows` / `lodFitResult`：校准曲线散点表与 OLS 拟合 / LOD / LOQ 结果
- `rightTab`：`'data' | 'stats' | 'sigma' | 'lod'`
