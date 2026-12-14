// 검색 로봇·카톡 미리보기용 HTML(2026-12-14). vercel.json이 화면 주소(/, /meme/:id, /dictionary …)를 전부 이 함수로 보냄.
// 하는 일: 빌드된 index.html에 ① 페이지별 제목·설명·공유 카드(og:) 태그 ② 실제 내용(밈 뜻·설명, 밈 목록 링크)을 미리 넣어서 돌려줌.
// 왜: 이 앱은 원래 빈 화면을 보낸 뒤 브라우저에서 API로 채우는 방식이라, JS를 잘 안 돌리는 로봇(네이버, 카톡 미리보기)은
// 내용을 못 읽음. 사람에겐 차이 없음 — React가 뜨면 #root 안 내용을 통째로 갈아끼움(main.jsx의 createRoot).
// 실패해도 사이트가 안 깨지게: API가 늦거나(Render 잠듦) 죽으면 기본 제목만 넣어서 그냥 보냄.
// 결과는 Vercel CDN에 캐시(s-maxage) — 대부분의 요청은 이 함수까지 안 옴.
import { pathToView } from "../src/lib/routes.js";
import { SITE_DESC, SITE_NAME, SITE_URL, clip, pageMeta } from "../src/lib/seo.js";

const API = process.env.VITE_API_URL || "https://trend-book.onrender.com";
const API_TIMEOUT_MS = 8000;
const MEMES_TTL_MS = 5 * 60 * 1000;

let templateCache = null;
let memesCache = { at: 0, data: null };

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// 빌드된 index.html 가져오기. ① 함수 번들에 같이 넣은 dist/index.html(vercel.json includeFiles)을 먼저 읽고
// ② 없으면 HTTP로 받음. 주의: 요청의 host는 보호(Vercel 로그인)가 걸린 배포 주소일 수 있어서, 거기서 받으면
// 로그인 화면 HTML이 200으로 옴(2026-12-14 운영 사고) — 그래서 <!--seo--> 표시가 있는 진짜 템플릿만 받아들임.
const isTemplate = (html) => typeof html === "string" && html.includes("<!--seo-->") && html.includes('<div id="root"></div>');

async function getTemplate(origin) {
  if (templateCache) return templateCache;
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  for (const file of [join(process.cwd(), "dist", "index.html"), new URL("../dist/index.html", import.meta.url)]) {
    try {
      const html = await readFile(file, "utf8");
      if (isTemplate(html)) return (templateCache = { html, source: "file" });
    } catch {
      // 다음 후보로
    }
  }
  for (const base of [SITE_URL, origin]) {
    try {
      const r = await fetch(`${base}/index.html`);
      const html = r.ok ? await r.text() : null;
      if (isTemplate(html)) return (templateCache = { html, source: base === SITE_URL ? "site" : "origin" });
    } catch {
      // 다음 후보로
    }
  }
  throw new Error("index.html 템플릿을 못 찾음");
}

async function getMemes() {
  if (memesCache.data && Date.now() - memesCache.at < MEMES_TTL_MS) return memesCache.data;
  try {
    const r = await fetch(`${API}/memes`, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (!r.ok) throw new Error(`memes ${r.status}`);
    memesCache = { at: Date.now(), data: await r.json() };
    return memesCache.data;
  } catch (e) {
    console.error("page: memes fetch failed", e.message);
    return memesCache.data; // 예전 것이라도 있으면 씀(없으면 null)
  }
}

const memeLink = (m) =>
  `<li><a href="/meme/${encodeURIComponent(m.id)}">${esc(m.name)}</a> — ${esc(m.oneLiner)}${m.period ? ` <small>(${esc(m.period)})</small>` : ""}</li>`;

function memeListHtml(memes) {
  if (!memes?.length) return "";
  return `<h2>수록된 밈 ${memes.length}개</h2><ul>${memes.map(memeLink).join("")}</ul>`;
}

const section = (title, body) => (body ? `<h2>${esc(title)}</h2><p>${esc(body).replace(/\n/g, "<br />")}</p>` : "");

function memeHtml(m, memes) {
  const related = (m.relatedMemeIds ?? []).map((id) => memes?.find((x) => x.id === id)).filter(Boolean);
  const pop = m.popularized?.date ? `<p>대중화 시점: ${esc(m.popularized.date)}${m.popularized.evidence ? ` — ${esc(m.popularized.evidence)}` : ""}</p>` : "";
  return `<article>
<p><a href="/dictionary">밈 사전</a>${m.categories?.length ? ` › ${esc(m.categories.join(", "))}` : ""}</p>
<h1>${esc(m.name)}</h1>
<p>${esc(m.oneLiner)}</p>
${m.oneLineSummary ? `<p><strong>한 줄 요약:</strong> ${esc(m.oneLineSummary)}</p>` : ""}
${section("이게 뭐야?", m.whatIsIt)}
${section("왜 유행했어?", m.whyPopular)}
${section("어떻게 사용하는 거야?", m.howToUse)}
${m.period ? `<p>유행 시기: ${esc(m.period)}</p>` : ""}
${pop}
${m.platforms?.length ? `<p>주요 플랫폼: ${esc(m.platforms.join(", "))}</p>` : ""}
${m.keywords?.length ? `<p>관련 키워드: ${m.keywords.map((k) => `#${esc(k)}`).join(" ")}</p>` : ""}
${related.length ? `<h2>관련 밈</h2><ul>${related.map(memeLink).join("")}</ul>` : ""}
</article>`;
}

function bodyHtml(view, meme, memes, meta) {
  if (view.name === "detail" && meme) return memeHtml(meme, memes);
  const heading = view.name === "home" ? SITE_NAME : meta.title.split(" — ")[0];
  const list = ["home", "dictionary", "archive"].includes(view.name) ? memeListHtml(memes) : "";
  return `<h1>${esc(heading)}</h1><p>${esc(meta.description)}</p>${list}`;
}

function headTags({ title, description, noindex }, url, jsonLd) {
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta property="og:locale" content="ko_KR" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  if (noindex) tags.push(`<meta name="robots" content="noindex" />`);
  if (jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`);
  return tags.join("\n    ");
}

// index.html의 기본 제목·설명·og 블록(<!--seo-->…<!--/seo-->)을 페이지별 것으로 갈아끼움.
export function render(template, { path, search, memes }) {
  const view = pathToView(path, new URLSearchParams(search));
  const meme = view.name === "detail" ? memes?.find((m) => m.id === view.id) : undefined;
  // 밈 목록을 못 받았으면(API 실패) "없는 밈"이라고 단정하지 않음 — 기본 제목으로, 검색 제외 표시도 안 붙임.
  const unknown = view.name === "detail" && !memes;
  const meta = unknown
    ? { title: SITE_NAME, description: SITE_DESC, noindex: false }
    : pageMeta(view, { meme, count: memes?.length });
  const url = `${SITE_URL}${path}`;
  const jsonLd =
    meme &&
    {
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      name: meme.name,
      description: clip(meme.whatIsIt || meme.oneLiner, 300),
      url,
      inDefinedTermSet: { "@type": "DefinedTermSet", name: `${SITE_NAME} 밈 사전`, url: `${SITE_URL}/dictionary` },
    };
  const html = template
    .replace(/<!--seo-->[\s\S]*<!--\/seo-->/, headTags(meta, url, jsonLd))
    .replace('<div id="root"></div>', `<div id="root"><div class="seo-prerender">${bodyHtml(view, meme, memes, meta)}</div></div>`);
  return { html, status: view.name === "detail" && memes && !meme ? 404 : 200 };
}

export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const origin = `${proto}://${req.headers.host}`;
  const u = new URL(req.url, origin);
  const path = u.searchParams.get("path") || "/";
  u.searchParams.delete("path");

  // 확장자가 있는 주소(없는 .js·.png 등)는 화면이 아니라 파일 요청 — HTML을 주면 브라우저가 헷갈리니 그냥 404.
  if (/\.[a-z0-9]{1,8}$/i.test(path)) {
    res.statusCode = 404;
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    return res.end("not found");
  }

  let template;
  try {
    const t = await getTemplate(origin);
    template = t.html;
    res.setHeader("X-Template-Source", t.source);
  } catch (e) {
    console.error("page: template fetch failed", e.message);
    res.statusCode = 502;
    return res.end("잠시 후 다시 시도해줘");
  }

  const memes = await getMemes();
  let out;
  try {
    out = render(template, { path, search: u.search, memes });
  } catch (e) {
    console.error("page: render failed", e);
    out = { html: template, status: 200 };
  }
  res.statusCode = out.status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  // 내용을 제대로 채웠으면 CDN에 1시간(+ 하루는 옛것을 주면서 뒤에서 갱신), API 실패면 1분만.
  res.setHeader(
    "Cache-Control",
    memes ? "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" : "public, max-age=0, s-maxage=60",
  );
  res.end(out.html);
}

