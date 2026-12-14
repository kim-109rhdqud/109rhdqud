// /sitemap.xml (2026-12-14) — 검색엔진에 "이 주소들이 있어" 알려주는 목록. 밈을 등록하면 자동으로 늘어남.
// 공개 화면(홈·사전·역사·트렌드) + 밈 상세 전부. 로그인·관리 화면은 안 넣음(robots.txt에서도 막음).
import { SITE_URL } from "../src/lib/seo.js";

const API = process.env.VITE_API_URL || "https://trend-book.onrender.com";

export default async function handler(req, res) {
  let memes = [];
  let ok = true;
  try {
    const r = await fetch(`${API}/memes`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`memes ${r.status}`);
    memes = await r.json();
  } catch (e) {
    console.error("sitemap: memes fetch failed", e.message);
    ok = false;
  }
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
  const latest = memes.reduce((a, m) => (m.updatedAt > a ? m.updatedAt : a), "");
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: day(latest) },
    { loc: `${SITE_URL}/dictionary`, lastmod: day(latest) },
    { loc: `${SITE_URL}/archive`, lastmod: day(latest) },
    { loc: `${SITE_URL}/trend` },
    ...memes.map((m) => ({ loc: `${SITE_URL}/meme/${encodeURIComponent(m.id)}`, lastmod: day(m.updatedAt) })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", ok ? "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" : "public, max-age=0, s-maxage=60");
  res.end(xml);
}
