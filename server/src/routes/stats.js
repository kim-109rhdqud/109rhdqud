import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

// 하루 경계는 한국 시간 기준 — "오늘 방문자"가 자정(KST)에 넘어가게.
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
export function kstDate(d = new Date()) {
  return new Date(d.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

// 숫자 부풀리기 방지용 — 정상 사용(세션당 방문 1번, 밈 상세 열 때 1번)보다 넉넉하게.
// PC방·학교처럼 여러 명이 IP 하나를 같이 쓰는 경우가 있어서 방문도 시간당 120으로 여유 있게 둠.
const limiter = (limit) =>
  rateLimit({ windowMs: 60 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false, message: { error: "요청이 너무 많아" } });
const visitLimiter = limiter(120);
const viewLimiter = limiter(300);

// 방문 1회 기록(누구나). 프론트가 브라우저 세션당 한 번만 보냄. 개인 정보 없이 날짜별 숫자만 올림.
router.post("/visit", visitLimiter, async (req, res, next) => {
  try {
    await prisma.$executeRaw`INSERT INTO "daily_visits" ("date", "count") VALUES (${kstDate()}, 1)
      ON CONFLICT ("date") DO UPDATE SET "count" = "daily_visits"."count" + 1`;
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// 밈 상세 조회 1회 기록(누구나). 프론트가 세션당 밈마다 한 번만 보냄. 나중에 실제 트렌드 순위 집계에도 쓸 수 있음.
router.post("/meme-view/:memeId", viewLimiter, async (req, res, next) => {
  try {
    const exists = await prisma.meme.findUnique({ where: { id: req.params.memeId }, select: { id: true } });
    if (!exists) return res.status(404).json({ error: "밈을 찾을 수 없어" });
    await prisma.$executeRaw`INSERT INTO "meme_daily_views" ("memeId", "date", "count") VALUES (${exists.id}, ${kstDate()}, 1)
      ON CONFLICT ("memeId", "date") DO UPDATE SET "count" = "meme_daily_views"."count" + 1`;
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

function countBy(rows, key) {
  const out = {};
  for (const r of rows) out[r[key]] = r._count._all;
  return out;
}

// 관리자 "사이트 통계" 화면용 한 번에 모은 요약. ?days=7|30|90 (기본 30).
router.get("/summary", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const dates = Array.from({ length: days }, (_, i) => kstDate(new Date(Date.now() - (days - 1 - i) * 86400000)));
    const from = dates[0];
    // createdAt(UTC) 기준 조회 시작점: from(KST 자정)을 UTC로 되돌린 시각.
    const fromUtc = new Date(new Date(`${from}T00:00:00Z`).getTime() - KST_OFFSET_MS);

    const [
      memeCount,
      userGroups,
      submissionGroups,
      scrapCount,
      verifiedCount,
      gradeGroups,
      archive,
      categories,
      memesForCategories,
      visits,
      viewsByDay,
      topViewedRaw,
      topScrappedRaw,
      recentUsers,
      recentMemes,
    ] = await Promise.all([
      prisma.meme.count(),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.submission.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.scrap.count(),
      prisma.verification.count({ where: { verified: true } }),
      prisma.meme.groupBy({ by: ["grade"], _count: { _all: true } }),
      prisma.$queryRaw`SELECT
          COUNT(*) FILTER (WHERE "firstRecord" IS NOT NULL)::int AS "firstRecord",
          COUNT(*) FILTER (WHERE "peak" IS NOT NULL)::int AS "peak",
          COUNT(*) FILTER (WHERE cardinality("spreadPath") > 0)::int AS "spreadPath",
          COUNT(*) FILTER (WHERE jsonb_array_length("sourceLinks") > 0)::int AS "sourceLinks"
        FROM "memes"`,
      prisma.category.findMany({ orderBy: { order: "asc" }, select: { name: true } }),
      prisma.meme.findMany({ select: { categories: true } }),
      prisma.dailyVisit.findMany({ where: { date: { gte: from } } }),
      prisma.memeDailyView.groupBy({ by: ["date"], where: { date: { gte: from } }, _sum: { count: true } }),
      prisma.memeDailyView.groupBy({
        by: ["memeId"],
        where: { date: { gte: from } },
        _sum: { count: true },
        orderBy: { _sum: { count: "desc" } },
        take: 10,
      }),
      prisma.scrap.groupBy({ by: ["memeId"], _count: { _all: true }, orderBy: { _count: { memeId: "desc" } }, take: 10 }),
      prisma.user.findMany({ where: { createdAt: { gte: fromUtc } }, select: { createdAt: true } }),
      prisma.meme.findMany({ where: { createdAt: { gte: fromUtc } }, select: { createdAt: true } }),
    ]);

    // 순위 목록에 이름 붙이기
    const ids = [...new Set([...topViewedRaw.map((r) => r.memeId), ...topScrappedRaw.map((r) => r.memeId)])];
    const names = Object.fromEntries(
      (await prisma.meme.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((m) => [m.id, m.name]),
    );

    // 날짜별 시계열 — 빈 날은 0으로 채움
    const visitMap = Object.fromEntries(visits.map((v) => [v.date, v.count]));
    const viewMap = Object.fromEntries(viewsByDay.map((v) => [v.date, v._sum.count ?? 0]));
    const tally = (rows) => rows.reduce((acc, r) => ((acc[kstDate(r.createdAt)] = (acc[kstDate(r.createdAt)] ?? 0) + 1), acc), {});
    const signupMap = tally(recentUsers);
    const newMemeMap = tally(recentMemes);
    const daily = dates.map((date) => ({
      date,
      visits: visitMap[date] ?? 0,
      memeViews: viewMap[date] ?? 0,
      signups: signupMap[date] ?? 0,
      newMemes: newMemeMap[date] ?? 0,
    }));

    const usersByRole = { user: 0, editor: 0, admin: 0, ...countBy(userGroups, "role") };
    const submissionsByStatus = { pending: 0, approved: 0, rejected: 0, ...countBy(submissionGroups, "status") };
    const gradeCounts = countBy(gradeGroups, "grade");

    res.json({
      days,
      today: { visits: visitMap[dates.at(-1)] ?? 0, memeViews: viewMap[dates.at(-1)] ?? 0 },
      totals: {
        memes: memeCount,
        users: Object.values(usersByRole).reduce((a, b) => a + b, 0),
        scraps: scrapCount,
        verified: verifiedCount,
        submissions: Object.values(submissionsByStatus).reduce((a, b) => a + b, 0),
      },
      usersByRole,
      submissionsByStatus,
      grades: { A: gradeCounts.A ?? 0, B: gradeCounts.B ?? 0, C: gradeCounts.C ?? 0, none: gradeCounts.null ?? 0 },
      archive: { total: memeCount, ...archive[0] },
      categories: categories.map((c) => ({ name: c.name, count: memesForCategories.filter((m) => m.categories.includes(c.name)).length })),
      daily,
      topViewed: topViewedRaw.map((r) => ({ id: r.memeId, name: names[r.memeId] ?? r.memeId, count: r._sum.count ?? 0 })),
      topScrapped: topScrappedRaw.map((r) => ({ id: r.memeId, name: names[r.memeId] ?? r.memeId, count: r._count._all })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
