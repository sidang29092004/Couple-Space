-- CreateEnum
CREATE TYPE "fun_challenge_status" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "fun_challenges" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "completed_by_id" UUID,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "status" "fun_challenge_status" NOT NULL DEFAULT 'ACTIVE',
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "fun_challenges_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fun_challenges_title_not_empty" CHECK (length(btrim("title")) > 0),
    CONSTRAINT "fun_challenges_completion_consistent" CHECK (
      ("status" = 'COMPLETED' AND "completed_at" IS NOT NULL AND "completed_by_id" IS NOT NULL)
      OR ("status" <> 'COMPLETED' AND "completed_at" IS NULL AND "completed_by_id" IS NULL)
    )
);

-- CreateIndex
CREATE INDEX "fun_challenges_couple_id_status_created_at_idx"
ON "fun_challenges"("couple_id", "status", "created_at");

-- AddForeignKey
ALTER TABLE "fun_challenges" ADD CONSTRAINT "fun_challenges_couple_id_fkey"
FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "fun_challenges" ADD CONSTRAINT "fun_challenges_created_by_id_fkey"
FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "fun_challenges" ADD CONSTRAINT "fun_challenges_completed_by_id_fkey"
FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
