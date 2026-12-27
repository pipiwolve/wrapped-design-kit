#!/usr/bin/env node
/**
 * scripts/build.mjs — 零依赖构建脚本
 * 1. 读取 tokens/tokens.json，注入 src/looks.js 的 THEMES 常量（保证 token 单一事实来源）
 * 2. 按依赖拓扑顺序将 src/*.js（标准 ESM）打包成 dist/wrapped-kit.js（IIFE，挂 window.WrappedKit）
 *    —— 这样用户双击 file:// HTML 不经过 CORS 也能直接用组件库
 * 3. 用 vm.Script 做语法校验，并验证 dist 在模拟 window 下能成功加载且导出齐全
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'src');

// 拓扑顺序：后面的模块可以引用前面模块的顶层导出
const ORDER = [
  'utils.js',
  'looks.js',
  'countup.js',
  'clipboard.js',
  'storage.js',
  'city.js',
  'share-card.js',
  'story.js'
];

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens', 'tokens.json'), 'utf8'));

const stripModuleSyntax = (code, file) => {
  // 去掉 import 语句（本库内部模块在同一 IIFE 作用域中拼接，外部依赖为零）
  let out = code.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"]\s*;?\s*$/gm, '');
  // 记录 export { A, B } 形式并去掉
  const namedReExport = [];
  out = out.replace(/^\s*export\s*\{([^}]+)\}\s*;?\s*$/gm, (_, names) => {
    names.split(',').map(s => s.trim()).filter(Boolean).forEach(n => {
      const parts = n.split(/\s+as\s+/).map(x => x.trim());
      namedReExport.push(parts.length === 2 ? `${parts[1]}: ${parts[0]}` : parts[0]);
    });
    return '';
  });
  out = out.replace(/\bexport\s+(?=(function|const|let|var|class|async)\b)/g, '');
  return { code: out, extraExports: namedReExport, file };
};

const exportNames = new Set(['THEMES', 'LOOKS']);
const parts = [];
parts.push(`/* wrapped-design-kit v${pkg.version} — MIT License (c) 2026 Tay`);
parts.push(` * Inspired by the visual language of T3 Code /wrapped (MIT, https://github.com/pingdotgg/t3code).`);
parts.push(` * Zero runtime dependencies. Works on file:// and modern browsers. */`);
parts.push('(function (global) {');
parts.push("'use strict';\n");

for (const file of ORDER) {
  let raw = fs.readFileSync(path.join(SRC_DIR, file), 'utf8');
  if (file === 'looks.js') {
    // 把 tokens.json 中的 themes 注入 THEMES
    const themesObj = {};
    for (const [key, v] of Object.entries(tokens.themes)) {
      const { name, bg, ink, dim, accent, onAccent, chrome, dark, mood } = v;
      themesObj[key] = { name, bg, ink, dim, accent, onAccent, chrome, dark, mood };
    }
    const themesJs = 'const THEMES = ' + JSON.stringify(themesObj, null, 2) + ';';
    raw = raw.replace(/\/\/ __THEMES_INJECT__[\s\S]*?const THEMES = \{[\s\S]*?\n\};/, themesJs);
    if (!raw.includes('const THEMES = {')) throw new Error('looks.js 中的 THEMES 占位未匹配成功');
  }

  // 收集 export 名称
  const re = /\bexport\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = re.exec(raw))) exportNames.add(m[1]);

  const { code, extraExports } = stripModuleSyntax(raw, file);
  extraExports.forEach(n => exportNames.add(n.split(':')[0].trim()));
  parts.push(`\n/* ── src/${file} ─────────────────────────────────────────────────── */`);
  parts.push(code.trim() + '\n');
}

parts.push('\n  const api = {');
parts.push('    version: ' + JSON.stringify(pkg.version) + ',');
parts.push([...exportNames].map(n => `    ${n}`).join(',\n'));
parts.push('  };\n');
parts.push('  global.WrappedKit = api;');
parts.push('  if (typeof module !== "undefined" && module.exports) module.exports = api;');
parts.push('})(typeof window !== "undefined" ? window : globalThis);\n');

const bundle = parts.join('\n');

// 1) 语法检查
new vm.Script(bundle, { filename: 'wrapped-kit.js' });

// 2) 在最小 window mock 中执行，确认导出可实例化且无顶层副作用报错
const sandbox = { window: undefined, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(bundle, sandbox, { filename: 'wrapped-kit.vm.js' });

const api = sandbox.WrappedKit;
const requiredExports = [
  'THEMES', 'LOOKS', 'applyLook', 'contrastRatio', 'ICONS', 'esc', 'clamp', 'styleAt', 'up', 'fade', 'cnt',
  'slideMetrics', 'shell', 'runCountUps', 'copyText', 'toast', 'createStore', 'createIsoCity',
  'SHARE_PALETTES', 'buildShareSVG', 'svgToPngBlob', 'downloadSharePNG', 'createStory'
];
for (const name of requiredExports) {
  if (typeof api[name] === 'undefined') throw new Error(`dist 缺少导出：${name}`);
}

// 简单功能自检
const landSvg = api.buildShareSVG('land', { title: '测试标题', metrics: [{ v: '1', l: '测试' }] });
if (!landSvg.startsWith('<svg') || !landSvg.includes('viewBox="0 0 1200 675"')) throw new Error('buildShareSVG 横版输出异常');
const ratio = api.contrastRatio('#FFFFFF', '#000000');
if (Math.abs(ratio - 21) > 0.01) throw new Error('contrastRatio 计算错误：' + ratio);

const outPath = path.join(ROOT, 'dist', 'wrapped-kit.js');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, bundle, 'utf8');

// 同步把 themes 写回 src/looks.js 的静态兜底，保证 ESM 源码单独 import 时 THEMES 也是最新完整的
let looksSrc = fs.readFileSync(path.join(SRC_DIR, 'looks.js'), 'utf8');
const themesLiteral = 'const THEMES = ' + JSON.stringify(
  Object.fromEntries(Object.entries(tokens.themes).map(([k, v]) => [k, {
    name: v.name, bg: v.bg, ink: v.ink, dim: v.dim, accent: v.accent, onAccent: v.onAccent, chrome: v.chrome, dark: v.dark, mood: v.mood
  }])),
  null,
  2
) + ';';
looksSrc = looksSrc.replace(/\/\/ __THEMES_INJECT__[\s\S]*?const THEMES = \{[\s\S]*?\n\};/, '// __THEMES_INJECT__（由 scripts/build.mjs 从 tokens/tokens.json 同步，勿手改本常量）\n' + themesLiteral);
fs.writeFileSync(path.join(SRC_DIR, 'looks.js'), looksSrc, 'utf8');

console.log(`[build] dist/wrapped-kit.js 生成成功（${(Buffer.byteLength(bundle, 'utf8') / 1024).toFixed(1)} KB），语法与导出校验全部通过（${requiredExports.length} 个核心导出）`);
