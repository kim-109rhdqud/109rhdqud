-- CreateTable
CREATE TABLE "daily_visits" (
    "date" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "daily_visits_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "meme_daily_views" (
    "memeId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "meme_daily_views_pkey" PRIMARY KEY ("memeId","date")
);

-- AddForeignKey
ALTER TABLE "meme_daily_views" ADD CONSTRAINT "meme_daily_views_memeId_fkey" FOREIGN KEY ("memeId") REFERENCES "memes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

