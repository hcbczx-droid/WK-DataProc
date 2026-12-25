#!/usr/bin/env node
/**
 * WK-DataProc 零依赖单文件构建器 (v6.16.1)
 * 将 src/ 下的模块化源码无损拼装为单文件 index.html，兼顾：
 *   1. 开发态按模块阅读/编辑（每次仅读 1 个模块，省 70%-85% Token）；
 *   2. 运行态单文件零外部依赖（双击 file:// 与 GitHub Pages PWA 100% 兼容）。
 *
 * 用法：
 *   node scripts/build.mjs          # 从 src/ 构建 index.html
 *   node scripts/build.mjs --check  # 检查 index.html 是否与 src/ 严格同步
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'index.html');

export const JS_MODULES = [
  '01-state-project.js',
  '02-parser-export.js',
  '03-math-lod.js',
  '04-canvas.js',
  '05-interaction.js',
  '06-ui-tables.js',
  '06b-lod-library.js',
  '06c-kinetics-recovery.js',
  '07-cloud-sync.js',
];

export function assembleIndexHtml() {
  const head = fs.readFileSync(path.join(SRC, 'head.html'), 'utf8');
  const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');
  const layout = fs.readFileSync(path.join(SRC, 'layout.html'), 'utf8');
  const jsParts = JS_MODULES.map(f => fs.readFileSync(path.join(SRC, f), 'utf8'));
  const tail = fs.readFileSync(path.join(SRC, 'tail.html'), 'utf8');
  return head + css + layout + jsParts.join('') + tail;
}

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const checkOnly = process.argv.includes('--check');
  const built = assembleIndexHtml();
  if (checkOnly) {
    if (!fs.existsSync(OUT)) {
      console.error('BUILD_CHECK_FAIL: index.html does not exist');
      process.exit(1);
    }
    const existing = fs.readFileSync(OUT, 'utf8');
    if (sha256(existing) !== sha256(built)) {
      console.error('BUILD_CHECK_FAIL: index.html is out of sync with src/. Run: node scripts/build.mjs');
      process.exit(1);
    }
    console.log(`BUILD_CHECK_OK (${Buffer.byteLength(built, 'utf8')} bytes, sha256=${sha256(built).slice(0, 12)})`);
  } else {
    fs.writeFileSync(OUT, built, 'utf8');
    console.log(`BUILD_OK -> index.html (${Buffer.byteLength(built, 'utf8')} bytes, ${built.split(/\r?\n/).length} lines, sha256=${sha256(built).slice(0, 12)})`);
  }
}
