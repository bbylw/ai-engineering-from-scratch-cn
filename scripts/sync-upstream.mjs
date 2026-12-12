#!/usr/bin/env node
/**
 * Sync this repo with the upstream course.
 *
 * 1. Fetches the official Chinese README from i18n/zh/README.md.
 * 2. Writes README.md with repo-relative links turned into absolute GitHub links,
 *    because this repo only contains the site, not the lessons.
 * 3. Builds src/data/curriculum.json from the "课程目录" tables.
 *
 * Usage: pnpm run sync:upstream
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "rohitg00/ai-engineering-from-scratch";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const HTML = `https://github.com/${REPO}`;
const SOURCE = `${RAW}/i18n/zh/README.md`;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function absoluteUrl(path) {
  const [file, fragment] = path.split("#");
  const suffix = fragment ? `#${fragment}` : "";
  if (file.startsWith("assets/") || /\.(svg|png|jpe?g|gif|webp)$/i.test(file)) {
    return `${RAW}/${file}${suffix}`;
  }
  const isDir = file.endsWith("/") || !/\.[a-z0-9]+$/i.test(file);
  return `${HTML}/${isDir ? "tree" : "blob"}/main/${file}${suffix}`;
}

function localizeLinks(markdown) {
  return markdown.replace(/\.\.\/\.\.\/([^\s"')>]+)/g, (_, path) => absoluteUrl(path));
}

function parseCurriculum(markdown) {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim() === "## 课程目录");
  if (start === -1) throw new Error("课程目录 section not found in upstream README");
  const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));

  const phases = [];
  let phase = null;
  for (const line of lines.slice(start, end === -1 ? undefined : end)) {
    let m = line.match(/^### 阶段 (\d+)：(.*?) `(\d+) 节课`/);
    if (m) {
      phase = { num: Number(m[1]), title: m[2].trim(), desc: "", items: [] };
      phases.push(phase);
      continue;
    }
    m = line.match(/^<summary><b>阶段 (\d+) *[—-]+ *(.*?)<\/b> &nbsp;<code>(\d+) 节课<\/code>/);
    if (m) {
      phase = { num: Number(m[1]), title: m[2].trim(), desc: "", items: [] };
      phases.push(phase);
      continue;
    }
    if (phase && !phase.desc) {
      m = line.match(/^> (.*)$/) || line.match(/<em>(.*?)<\/em>/);
      if (m) phase.desc = m[1].trim();
    }
    m = line.match(
      /^\| (\d+) \| \[(.*?)\]\(((?:\.\.\/)*phases\/[^)]*)\) \| (.*?) \| (.*?) \|(?: (.*?) \|)?$/,
    );
    if (m && phase) {
      const link = m[3].replace(/^(\.\.\/)+/, "").replace(/\/$/, "");
      const group = m[4].trim();
      phase.items.push({
        num: m[1],
        name: m[2],
        type: group === "学习" ? "learn" : "build",
        lang: m[5].trim(),
        // Phase 19 rows group lessons by track instead of learn/build.
        track: phase.num === 19 ? group : undefined,
        url: `${HTML}/tree/main/${link}/`,
      });
    }
  }

  for (const p of phases) {
    for (const item of p.items) if (item.track === undefined) delete item.track;
  }
  return phases;
}

async function main() {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`GET ${SOURCE} failed: ${response.status}`);
  const upstream = await response.text();

  await writeFile(resolve(root, "README.md"), localizeLinks(upstream), "utf8");

  const phases = parseCurriculum(upstream);
  const total = phases.reduce((sum, p) => sum + p.items.length, 0);
  const data = { source: SOURCE, total, phases };

  const out = resolve(root, "src/data/curriculum.json");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(data, null, 2)}\n`, "utf8");

  const summary = phases.map((p) => `  P${p.num} ${p.title}: ${p.items.length}`).join("\n");
  console.log(`Synced ${total} lessons in ${phases.length} phases.\n${summary}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
