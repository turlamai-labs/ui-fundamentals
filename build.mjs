// Build a single-file static book site from chapters/*.md into docs/index.html.
// No runtime JS; dark mode via CSS media query; print styles included.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL(".", import.meta.url).pathname;
const SRC = join(ROOT, "chapters");
const OUT_DIR = join(ROOT, "docs");

const PARTS = [
  { title: "序章", match: /^00-/ },
  { title: "第一部 视觉基础", match: /^0[12345]-/ },
  { title: "第二部 交互基础", match: /^(0[6789]|10)-/ },
  { title: "第三部 信息与流程", match: /^1[12345]-/ },
  { title: "第四部 工程实践与协作", match: /^1[6789]-|^20-/ },
  { title: "附录", match: /^appendix-/ },
];

const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const inline = (s) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

const isPlaceholder = (line) => /^\[(架构图|流程图|时序图|状态图|类图|ER图|截图)：.+\]\s*$/.test(line);

function renderBlock(tokens, line) {
  const heading = line.match(/^(#{1,4})\s+(.*)$/);
  if (heading) {
    const level = heading[1].length + 1; // shift # (chapter) to h2
    tokens.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    return;
  }
  if (isPlaceholder(line)) {
    tokens.push(`<p class="figure">${esc(line)}</p>`);
    return;
  }
  tokens.push(`<p>${inline(line)}</p>`);
}

function renderList(tokens, items) {
  tokens.push("<ul>");
  for (const item of items) tokens.push(`  <li>${inline(item)}</li>`);
  tokens.push("</ul>");
}

function renderTable(tokens, rows) {
  const cells = rows.map((r) =>
    r.replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim()),
  );
  const [head, , ...body] = cells;
  const thead = `<tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr>`;
  const tbody = body
    .map((row) => `<tr>${row.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
    .join("");
  tokens.push(`<table><thead>${thead}</thead><tbody>${tbody}</tbody></table>`);
}

function renderCode(tokens, lines, lang) {
  tokens.push(
    `<pre data-lang="${esc(lang)}"><code>${esc(lines.join("\n"))}</code></pre>`,
  );
}

function renderChapter(md) {
  const lines = md.split("\n");
  const tokens = [];
  let list = [];
  let table = [];
  let code = null;

  const flushList = () => {
    if (list.length) {
      renderList(tokens, list);
      list = [];
    }
  };
  const flushTable = () => {
    if (table.length) {
      renderTable(tokens, table);
      table = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (code !== null) {
      if (line.startsWith("```")) {
        renderCode(tokens, code, codeLang);
        code = null;
      } else code.push(raw);
      continue;
    }
    if (line.startsWith("```")) {
      flushList();
      flushTable();
      code = [];
      codeLang = line.slice(3).trim();
      continue;
    }
    if (!line.trim()) {
      flushList();
      flushTable();
      continue;
    }
    if (/^\|.*\|\s*$/.test(line)) {
      flushList();
      table.push(line);
      continue;
    }
    flushTable();
    if (/^[-*]\s+/.test(line)) {
      list.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }
    flushList();
    if (line.startsWith("> ")) {
      tokens.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      continue;
    }
    renderBlock(tokens, line);
  }
  flushList();
  flushTable();
  if (code !== null) renderCode(tokens, code, codeLang);
  return tokens.join("\n");
}

let codeLang = "";

const files = readdirSync(SRC)
  .filter((f) => /\.md$/.test(f))
  .sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    if (!isNaN(na)) return -1;
    if (!isNaN(nb)) return 1;
    return a.localeCompare(b);
  });

const chapters = files.map((file) => {
  const md = readFileSync(join(SRC, file), "utf8").trim();
  const lines = md.split("\n");
  const title = (lines[0].match(/^#\s+(.*)$/) || [null, file])[1];
  const summary =
    (lines.find((l) => l.startsWith("> ")) || "").replace(/^>\s*/, "") ||
    "";
  return {
    file,
    title,
    summary,
    slug: file.replace(/\.md$/, ""),
    html: renderChapter(md),
  };
});

const toc = PARTS.map((part) => {
  const items = chapters.filter((c) => part.match.test(c.file));
  if (!items.length) return "";
  const lis = items
    .map(
      (c) =>
        `<li><a href="#${c.slug}">${esc(c.title)}</a><span>${esc(c.summary)}</span></li>`,
    )
    .join("\n");
  return `<section><h2>${esc(part.title)}</h2><ol>${lis}</ol></section>`;
}).join("\n");

const body = chapters
  .map(
    (c) =>
      `<article id="${c.slug}"><h1>${esc(c.title)}</h1><p class="summary">${inline(c.summary)}</p>${c.html}</article>`,
  )
  .join("\n<hr>\n");

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>界面设计的基本功——看得懂好坏，提得出要求</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0 auto; padding: 2rem 1.25rem 4rem; max-width: 46rem;
  font: 17px/1.8 -apple-system, "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
  background: #faf7f0; color: #2b2a26; }
a { color: #8a5a2a; }
nav.toc h1 { font-size: 1.5rem; }
nav.toc .tagline { color: #7a736a; margin: .2rem 0 2rem; }
nav.toc section h2 { font-size: 1.05rem; color: #8a5a2a; margin: 1.8rem 0 .6rem; }
nav.toc ol { list-style: none; padding-left: 0; margin: 0; }
nav.toc li { margin: .45rem 0; }
nav.toc li a { text-decoration: none; font-weight: 600; }
nav.toc li span { display: block; color: #7a736a; font-size: .88rem; }
article h1 { font-size: 1.45rem; margin: 2.5rem 0 .8rem; }
article h2 { font-size: 1.2rem; margin: 2.2rem 0 .8rem; }
article h3 { font-size: 1.05rem; margin: 1.6rem 0 .6rem; }
blockquote { margin: 1rem 0; padding: .6rem 1rem; border-left: 3px solid #c9a06a;
  background: rgba(201, 160, 106, .08); border-radius: 0 6px 6px 0; }
code { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: .9em;
  background: rgba(120, 110, 90, .14); padding: .1em .35em; border-radius: 4px; }
pre { padding: 1rem 1.2rem; border-radius: 8px; overflow-x: auto; background: #24211c; }
pre code { background: none; color: #e8e2d5; padding: 0; }
table { border-collapse: collapse; width: 100%; margin: 1rem 0; font-size: .92rem; }
th, td { border: 1px solid rgba(120, 110, 90, .35); padding: .45rem .7rem; text-align: left; }
th { background: rgba(201, 160, 106, .14); }
p.figure { border: 1px dashed rgba(138, 90, 42, .5); border-radius: 8px;
  padding: .8rem 1rem; color: #8a5a2a; background: rgba(201, 160, 106, .06); font-size: .9rem; }
hr { border: none; border-top: 1px solid rgba(120, 110, 90, .3); margin: 3rem 0; }
@media (prefers-color-scheme: dark) {
  body { background: #1d1b17; color: #d8d2c4; }
  a { color: #d9a86a; }
  nav.toc li span, nav.toc .tagline { color: #97907f; }
  th, td { border-color: rgba(200, 190, 170, .25); }
}
@media print {
  body { max-width: none; font-size: 11pt; }
  nav.toc { page-break-after: always; }
  article { page-break-before: always; }
  pre, blockquote, p.figure { border: 1pt solid #999; }
}
</style>
</head>
<body>
<nav class="toc">
<h1>界面设计的基本功</h1>
<p class="tagline">看得懂好坏，提得出要求:从视觉的原理到与设计师及 AI Agent 协作</p>
${toc}
</nav>
<main>
${body}
</main>
</body>
</html>
`;

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, "index.html"), html);
// Keep the GitHub Pages custom domain across rebuilds
writeFileSync(join(OUT_DIR, "CNAME"), "ui.jrtx.site\n");
console.log(`Built ${chapters.length} chapters into ${OUT_DIR}/index.html`);
