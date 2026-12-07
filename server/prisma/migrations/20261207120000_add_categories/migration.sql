-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "inFilter" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");


-- 초기값: 2026-12-07까지 프론트 코드에 고정돼 있던 카테고리 6개(순서·색 그대로). 영상·기타는 필터에서 숨겨왔음.
INSERT INTO "categories" ("id", "name", "color", "order", "inFilter") VALUES
  (gen_random_uuid()::text, '유행어', 'blue', 0, true),
  (gen_random_uuid()::text, '상품', 'amber', 1, true),
  (gen_random_uuid()::text, '인물', 'rose', 2, true),
  (gen_random_uuid()::text, '챌린지', 'emerald', 3, true),
  (gen_random_uuid()::text, '영상', 'fuchsia', 4, false),
  (gen_random_uuid()::text, '기타', 'neutral', 5, false)
ON CONFLICT ("name") DO NOTHING;
