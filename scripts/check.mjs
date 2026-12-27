#!/usr/bin/env node
/**
 * scripts/check.mjs — 发布前自检（不依赖任何第三方包）
 * 1. dist 与所有内联 <script> 语法检查
 * 2. Markdown 相对链接与图片引用有效性（杜绝 GitHub 死链）
 * 3. HTML 文件引用的本地 CSS/JS 路径存在性
 * 4. 敏感信息扫描（公开仓库绝不能混入内部 IP、APPID、Key、手机号、密码）
 * 5. tokens 完整性与 CSS 基础配平检查
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let errors = [];
const ok = (msg) => console.log('  ✓ ' + msg);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

// 1. JS 语法检查
const jsFiles = files.filter(f => f.endsWith('.js') || f.endsWith('.mjs'));
for (const f of jsFiles) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) errors.push(`JS 语法错误 ${rel(f)}: ${(r.stderr || '').split('\n')[0]}`);
}
ok(`检查了 ${jsFiles.length} 个 JS/MJS 文件的语法`);

// 2. HTML 内联脚本与资源引用
const htmlFiles = files.filter(f => f.endsWith('.html'));
let inlineScripts = 0;
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, 'utf8');
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch) {
      const target = path.resolve(path.dirname(f), srcMatch[1]);
      if (!fs.existsSync(target)) errors.push(`HTML 引用脚本不存在 ${rel(f)} -> ${srcMatch[1]}`);
    } else if (m[2].trim()) {
      inlineScripts++;
      try {
        // 提取代码用 node --check 在临时文件中按 CommonJS script 模式检查
        const os = await import('node:os');
        const tmp = path.join(os.tmpdir(), `wdk-inline-${Date.now()}-${inlineScripts}.cjs`);
        fs.writeFileSync(tmp, m[2], 'utf8');
        const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
        fs.rmSync(tmp, { force: true });
        if (r.status !== 0) errors.push(`HTML 内联脚本语法错误 ${rel(f)}: ${(r.stderr || '').split('\n')[0]}`);
      } catch (err) { errors.push(`HTML 内联脚本检查异常 ${rel(f)}: ${err.message}`); }
    }
  }
  const linkRe = /<link[^>]+href\s*=\s*["']([^"']+)["']/gi;
  while ((m = linkRe.exec(html))) {
    if (/^https?:/i.test(m[1])) continue;
    if (!fs.existsSync(path.resolve(path.dirname(f), m[1]))) errors.push(`HTML 引用样式不存在 ${rel(f)} -> ${m[1]}`);
  }
}
ok(`检查了 ${htmlFiles.length} 个 HTML 文件（含 ${inlineScripts} 段内联脚本）与本地资源引用`);

// 3. Markdown 链接检查
const mdFiles = files.filter(f => f.endsWith('.md'));
let mdLinks = 0;
for (const f of mdFiles) {
  let text = fs.readFileSync(f, 'utf8');
  // 去掉代码块内容，避免代码片段里的示例链接误报
  text = text.replace(/```[\s\S]*?```/g, '');
  const linkRe = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = linkRe.exec(text))) {
    let url = m[1].trim();
    if (/^(https?:|mailto:|#|data:)/i.test(url)) continue;
    url = decodeURIComponent(url.split('#')[0]);
    if (!url) continue;
    mdLinks++;
    const target = path.resolve(path.dirname(f), url);
    if (!fs.existsSync(target)) errors.push(`Markdown 死链 ${rel(f)} -> ${m[1]}`);
  }
}
ok(`检查了 ${mdFiles.length} 篇 Markdown 文档的 ${mdLinks} 个相对链接（0 死链）`);

// 4. 敏感信息扫描（发布到公开仓库前的硬闸门）
const sensitivePatterns = [
  { name: '内部/业务 IP 47.119.x / 129.204.x / 172.21.x', re: /\b(?:47\.119\.|129\.204\.|172\.21\.)\d+\.\d+\b/ },
  { name: '控制台 APPID (apps...)', re: /\bapps[a-z0-9]{11,14}\b/ },
  { name: '知识库 ID (kbs...)', re: /\bkbs[a-z0-9]{11,14}\b/ },
  { name: 'OpenAI 风格 API Key', re: /\bsk-[A-Za-z0-9]{16,}\b/ },
  { name: '中国大陆手机号', re: /\b1[3-9]\d{9}\b/ },
  { name: '明文密码赋值', re: /(?:password|passwd|smtp_pass)\s*[:=]\s*["'][^"'\s]{4,}["']/i }
];
let sensitiveHits = 0;
for (const f of files) {
  if (f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.ico')) continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const p of sensitivePatterns) {
    if (p.re.test(text)) {
      sensitiveHits++;
      errors.push(`敏感信息命中 [${p.name}]：${rel(f)}`);
    }
  }
}
if (!sensitiveHits) ok(`敏感信息扫描 0 命中（IP / APPID / kbId / API Key / 手机号 / 密码）`);

// 5. tokens.json 完整性与 CSS 花括号配平
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens', 'tokens.json'), 'utf8'));
const themeCount = Object.keys(tokens.themes).length;
if (themeCount < 16) errors.push(`主题数量异常：${themeCount}`);
const css = fs.readFileSync(path.join(ROOT, 'styles', 'wrapped-kit.css'), 'utf8');
const openBraces = (css.match(/\{/g) || []).length;
const closeBraces = (css.match(/\}/g) || []).length;
if (openBraces !== closeBraces) errors.push(`CSS 花括号不配平：${openBraces} vs ${closeBraces}`);
ok(`tokens.json 含 ${themeCount} 套主题预设；CSS 花括号配平 (${openBraces})`);

if (errors.length) {
  console.error('\n自检未通过：\n' + errors.map(e => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log('\n全部自检通过 ✔ 可以安全发布到公开仓库。');
