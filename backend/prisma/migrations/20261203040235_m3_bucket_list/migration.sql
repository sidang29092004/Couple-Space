-- CreateEnum
CREATE TYPE "bucket_category" AS ENUM ('TRAVEL', 'FOOD', 'LEARNING', 'EXPERIENCE', 'OTHER');

-- CreateEnum
CREATE TYPE "bucket_item_status" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "bucket_challenge_status" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "bucket_lists" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bucket_lists_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bucket_lists_name_not_empty" CHECK (length(btrim("name")) > 0)
);

-- CreateTable
CREATE TABLE "bucket_items" (
    "id" UUID NOT NULL,
    "list_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "completed_by_id" UUID,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(1000),
    "category" "bucket_category" NOT NULL DEFAULT 'EXPERIENCE',
    "status" "bucket_item_status" NOT NULL DEFAULT 'ACTIVE',
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bucket_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bucket_items_completion_consistent" CHECK (
      ("status" = 'COMPLETED' AND "completed_at" IS NOT NULL AND "completed_by_id" IS NOT NULL)
      OR ("status" <> 'COMPLETED' AND "completed_at" IS NULL AND "completed_by_id" IS NULL)
    )
);

-- CreateTable
CREATE TABLE "bucket_evidence" (
    "id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(40) NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "caption" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bucket_evidence_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bucket_evidence_file_valid" CHECK (
      "byte_size" BETWEEN 1 AND 5242880
      AND "mime_type" IN ('image/jpeg', 'image/png', 'image/webp')
    )
);

-- CreateTable
CREATE TABLE "bucket_challenges" (
    "id" UUID NOT NULL,
    "list_id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "duration_days" INTEGER NOT NULL,
    "target_completions" INTEGER NOT NULL DEFAULT 1,
    "starts_on" DATE NOT NULL,
    "status" "bucket_challenge_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "bucket_challenges_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bucket_challenges_target_valid" CHECK (
      "duration_days" IN (7, 30) AND "target_completions" BETWEEN 1 AND 30
    )
);

-- CreateTable
CREATE TABLE "bucket_badge_awards" (
    "id" UUID NOT NULL,
    "list_id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "milestone" INTEGER NOT NULL,
    "awarded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bucket_badge_awards_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bucket_badge_awards_milestone_positive" CHECK ("milestone" > 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "bucket_lists_couple_id_key" ON "bucket_lists"("couple_id");

-- CreateIndex
CREATE INDEX "bucket_items_list_id_status_category_created_at_idx" ON "bucket_items"("list_id", "status", "category", "created_at");

-- CreateIndex
CREATE INDEX "bucket_items_list_id_completed_at_idx" ON "bucket_items"("list_id", "completed_at");

-- CreateIndex
CREATE INDEX "bucket_evidence_item_id_created_at_idx" ON "bucket_evidence"("item_id", "created_at");

-- CreateIndex
CREATE INDEX "bucket_challenges_list_id_status_starts_on_idx" ON "bucket_challenges"("list_id", "status", "starts_on");

-- CreateIndex
CREATE INDEX "bucket_badge_awards_list_id_awarded_at_idx" ON "bucket_badge_awards"("list_id", "awarded_at");

-- CreateIndex
CREATE UNIQUE INDEX "bucket_badge_awards_list_id_code_key" ON "bucket_badge_awards"("list_id", "code");

-- AddForeignKey
ALTER TABLE "bucket_lists" ADD CONSTRAINT "bucket_lists_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_lists" ADD CONSTRAINT "bucket_lists_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_items" ADD CONSTRAINT "bucket_items_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "bucket_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_items" ADD CONSTRAINT "bucket_items_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_items" ADD CONSTRAINT "bucket_items_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_evidence" ADD CONSTRAINT "bucket_evidence_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "bucket_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_evidence" ADD CONSTRAINT "bucket_evidence_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_challenges" ADD CONSTRAINT "bucket_challenges_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "bucket_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_challenges" ADD CONSTRAINT "bucket_challenges_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_challenges" ADD CONSTRAINT "bucket_challenges_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bucket_badge_awards" ADD CONSTRAINT "bucket_badge_awards_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "bucket_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
