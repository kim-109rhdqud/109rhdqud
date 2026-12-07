import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();

// 프론트 팔레트(src/data/categoryColors.js)와 키가 같아야 함 — Tailwind 클래스는 빌드 때 고정돼서 서버는 키만 검증.
export const CATEGORY_COLORS = ["violet", "blue", "sky", "emerald", "lime", "amber", "orange", "rose", "fuchsia", "neutral"];
const NAME_MAX = 20;

// 밈 등록·수정, 제보에서 쓰는 검증: 넘어온 카테고리 이름이 전부 실제로 있는지.
export async function findUnknownCategories(names) {
  const existing = await prisma.category.findMany({ where: { name: { in: names } }, select: { name: true } });
  const known = new Set(existing.map((c) => c.name));
  return names.filter((n) => !known.has(n));
}

function parseName(raw) {
  const name = String(raw ?? "").trim();
  if (!name) return { error: "카테고리 이름을 적어줘" };
  if (name.length > NAME_MAX) return { error: `카테고리 이름은 ${NAME_MAX}자까지야` };
  return { name };
}

// 목록은 누구나(필터·폼·태그 색에 다 씀). 순서대로.
router.get("/", async (req, res, next) => {
  try {
    res.json(await prisma.category.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] }));
  } catch (err) {
    next(err);
  }
});

// 이하 전부 관리자 전용.
router.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { name, error } = parseName(req.body.name);
    if (error) return res.status(400).json({ error });
    const color = req.body.color ?? "neutral";
    if (!CATEGORY_COLORS.includes(color)) return res.status(400).json({ error: "지원하지 않는 색이야" });
    const last = await prisma.category.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const category = await prisma.category.create({
      data: { name, color, inFilter: req.body.inFilter !== false, order: (last?.order ?? -1) + 1 },
    });
    res.status(201).json(category);
  } catch (err) {
    if (err.code === "P2002") return res.status(409).json({ error: "이미 있는 카테고리야" });
    next(err);
  }
});

// 순서 바꾸기: 전체 id를 원하는 순서대로 받음. "/:id"보다 먼저 등록해야 "order"가 id로 잡히지 않음.
router.put("/order", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { ids } = req.body;
    const all = await prisma.category.findMany({ select: { id: true } });
    if (!Array.isArray(ids) || ids.length !== all.length || new Set(ids).size !== ids.length || !all.every((c) => ids.includes(c.id))) {
      return res.status(400).json({ error: "카테고리 전체 id를 한 번씩 보내줘" });
    }
    await prisma.$transaction(ids.map((id, order) => prisma.category.update({ where: { id }, data: { order } })));
    res.json(await prisma.category.findMany({ orderBy: { order: "asc" } }));
  } catch (err) {
    next(err);
  }
});

// 이름·색·필터 표시 수정. 이름을 바꾸면 그 이름을 쓰던 밈과 제보도 같은 트랜잭션에서 새 이름으로 바꿈
// (Meme.categories가 FK가 아니라 이름 배열이라서).
router.patch("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const current = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ error: "카테고리를 찾을 수 없어" });

    const data = {};
    if (req.body.name !== undefined) {
      const { name, error } = parseName(req.body.name);
      if (error) return res.status(400).json({ error });
      data.name = name;
    }
    if (req.body.color !== undefined) {
      if (!CATEGORY_COLORS.includes(req.body.color)) return res.status(400).json({ error: "지원하지 않는 색이야" });
      data.color = req.body.color;
    }
    if (req.body.inFilter !== undefined) data.inFilter = !!req.body.inFilter;

    const renamed = data.name !== undefined && data.name !== current.name;
    const category = await prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({ where: { id: current.id }, data });
      if (renamed) {
        await tx.$executeRaw`UPDATE "memes" SET "categories" = array_replace("categories", ${current.name}, ${data.name}) WHERE ${current.name} = ANY("categories")`;
        await tx.$executeRaw`UPDATE "submissions" SET "payload" = jsonb_set("payload", '{category}', to_jsonb(${data.name}::text)) WHERE "payload"->>'category' = ${current.name}`;
      }
      return updated;
    });
    res.json(category);
  } catch (err) {
    if (err.code === "P2002") return res.status(409).json({ error: "이미 있는 카테고리 이름이야" });
    next(err);
  }
});

// 삭제: 쓰는 밈이 하나라도 있으면 막음 — 밈의 카테고리가 비거나 사라진 이름이 남는 걸 피하려고.
router.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const current = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ error: "카테고리를 찾을 수 없어" });
    const inUse = await prisma.meme.count({ where: { categories: { has: current.name } } });
    if (inUse > 0) {
      return res.status(409).json({ error: `밈 ${inUse}개가 이 카테고리를 쓰고 있어서 지울 수 없어. 먼저 그 밈들의 카테고리를 바꿔줘` });
    }
    await prisma.category.delete({ where: { id: current.id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
