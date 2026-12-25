# AI 接续开发交接说明（WK-DataProc `v6.17.0` · 模块化零依赖 PWA）

> **给下一个接手本仓库的 AI**：修改代码前请先通读本文件。**日常开发只需阅读并修改 `src/` 下对应的 1 个模块文件**，切勿直接全量盲读 17,000 行的构建产物 `index.html`！

---

## 1. 仓库定位与硬性约束

- **仓库形态**：开发态模块化 + 运行态零依赖单文件 PWA 桌面应用，托管于 GitHub 并通过 `.github/workflows/deploy-pages.yml` 自动部署至 GitHub Pages。
- **硬性约束**：
  1. **零外网依赖**：不得引入必须联网才能加载的在线 CDN。原生多 Sheet `.xlsx` 导出由内置 `buildMultiSheetXlsxBlob` + `buildMinimalZip` 实现。
  2. **双模式兼容**：构建输出的 `index.html` 既支持 GitHub Pages `https://` PWA 安装与自动更新，也支持直接双击 `file://` 打开零报错。
  3. **单一源码真源与构建规范**：**只改 `src/` 下的源码文件**，改完运行 `node scripts/build.mjs` 重新拼装 `index.html`，再用 `node scripts/verify.mjs` 跑全量 6 项质检（语法、DOM ID、作用域泄漏、版本号一致、核心回归 E2E）通过后方可提交发布。
  4. **发版规范**：仅在用户明确要求「发布 / 上传」时执行 `git commit` 与 `git push`；每次发版同步更新 `src/layout.html` 版本徽章、`sw.js` `CACHE_NAME`、`CHANGELOG.md`。
  5. **脱敏边界**：严禁向本公开仓库写入个人姓名、邮箱、账号、本机绝对路径或未公开原始科研数据（`数据保存/` 已在 `.gitignore` 中忽略）。
  6. **省 Token 开发守则**：每迭代 1–2 个小版本建议新开干净会话，避免超长会话跨日引发 Prefix Cache 过期断层；改动前用 `src/` 模块地图精准定位单文件。

---

## 2. 模块化源码地图（`src/` → `index.html`）

| 源码文件 | 职责范围 |
| :--- | :--- |
| `src/head.html` | HTML 头部与 PWA meta / manifest 引入 |
| `src/styles.css` | 全部 CSS 样式（主界面、5 标签表格、弹窗、LOD 预演条、空白实验徽章） |
| `src/layout.html` | 全部 DOM 结构（顶栏、多数据集标签栏、左中右三栏、Auto-LOD / 全局 LOD 对比库 / 云同步弹窗） |
| `src/01-state-project.js` | `AppState` 全局与每子项目快照（`DATASET_KEYS`）、Undo/Redo 与单曲线独立撤销、多数据集复制/拖拽/改名、`.wkdp` 序列化/恢复（含 `projectLodSummary`）、**IndexedDB 百 MB 自动草稿引擎** |
| `src/02-parser-export.js` | 原格式保真解析（UTF-8/GBK/CHI660E/DH7000）、原/改双色导出、原生零依赖多 Sheet `.xlsx` 构建器 |
| `src/03-math-lod.js` | 抹峰/平滑/挪峰/基线/平行生成、多目标误差棒与 LOD 拟合、**电极别名与 `_第N次` 指纹归一化**、**非破坏性空白实验版本引擎 & 跨项目联动刷新**、文献对标评估 |
| `src/04-canvas.js` | 多视图 Canvas 渲染引擎（曲线图、分屏联动、LOD 拟合图、误差棒图、微扰区与衔接虚线） |
| `src/05-interaction.js` | 鼠标/键盘交互控制器（缩放平移、框选、推拉、单点/误差棒/LOD 点拖拽、快捷键） |
| `src/06-ui-tables.js` | 5 标签实时数据表（曲线数据 / 峰统计 / σ 计算 / LOD / 误差棒）与核心交互 `bindEvents()` |
| `src/06b-lod-library.js` | 全项目一键算 LOD、**全局 LOD 对比库（σ 预演 / 跨项目最严反推 / 空白实验管理抽屉）**、`bindLodLibraryEvents()` |
| `src/07-cloud-sync.js` | 个人习惯持久化（`USER_PREF_KEYS`）、GitHub 私有 Gist 云同步（含 `savedSigmas` / `savedLods` / `lodBenchmarks` / `pendingBlankPlan`）、初始化启动与 PWA 注册 |
| `scripts/build.mjs` | 零依赖构建脚本（`node scripts/build.mjs` / `--check`） |
| `scripts/verify.mjs` | 零依赖发版质检与 E2E 回归脚本（7 项强制门禁，含 MCP 与无头核心语法） |
| `core/` & `mcp/` | 早期 `v5.3/v5.4` 无头核心与 stdio MCP Server（当前默认按需启用，主前端迭代以 `src/` 为准） |

---

## 3. 核心架构约定

- **作用域铁律**：凡是被顶层渲染、画布交互、云同步或 `.wkdp` 恢复调用的辅助函数，**一律声明在顶层作用域**（`src/01~07` 顶层），严禁埋在 `bindEvents()` 内部；`scripts/verify.mjs` 第 4 项会自动拦截任何顶层裸调 `bindEvents()` 内部函数的回归。
- **非破坏性空白实验（`v6.15+`）**：原始空白数据集永不覆写；同一 `.wkdp` 会话内的所有空白调优合并写入克隆并列的 `_第2次` / `_第3次` 数据集（`meta.isBlankRun = true, isActiveBlank = true`），并跨大项目同步刷新全局 `savedLods`；删除当前生效批次时自动回退至剩余最新空白并联动重算。
- **跨工程参照子项目协议**：外部复制/导入的子项目写入 `meta.isCopiedRef = true` / `isReference = true`，下游 `wk-data-workflow` Stage 2/3 自动跳过不误导出/不误回写。
