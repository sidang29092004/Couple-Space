-- CreateEnum
CREATE TYPE "date_place_category" AS ENUM ('CAFE', 'RESTAURANT', 'ENTERTAINMENT', 'CINEMA', 'TRAVEL', 'OTHER');

-- CreateEnum
CREATE TYPE "date_plan_status" AS ENUM ('PLANNED', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "date_places" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "category" "date_place_category" NOT NULL,
    "area" VARCHAR(120) NOT NULL,
    "address" VARCHAR(250),
    "description" VARCHAR(1000),
    "min_budget_vnd" INTEGER,
    "max_budget_vnd" INTEGER,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "date_places_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "date_place_saves" (
    "place_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "saved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "date_place_saves_pkey" PRIMARY KEY ("place_id","user_id")
);

-- CreateTable
CREATE TABLE "date_place_reviews" (
    "id" UUID NOT NULL,
    "place_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "date_place_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "date_plans" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "place_id" UUID,
    "title" VARCHAR(120) NOT NULL,
    "scheduled_at" TIMESTAMPTZ(6) NOT NULL,
    "budget_vnd" INTEGER,
    "notes" VARCHAR(1000),
    "status" "date_plan_status" NOT NULL DEFAULT 'PLANNED',
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "date_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "date_places_couple_id_archived_at_category_area_idx" ON "date_places"("couple_id", "archived_at", "category", "area");

-- CreateIndex
CREATE INDEX "date_place_saves_user_id_saved_at_idx" ON "date_place_saves"("user_id", "saved_at");

-- CreateIndex
CREATE INDEX "date_place_reviews_place_id_rating_idx" ON "date_place_reviews"("place_id", "rating");

-- CreateIndex
CREATE UNIQUE INDEX "date_place_reviews_place_id_created_by_id_key" ON "date_place_reviews"("place_id", "created_by_id");

-- CreateIndex
CREATE INDEX "date_plans_couple_id_status_scheduled_at_idx" ON "date_plans"("couple_id", "status", "scheduled_at");

-- CreateIndex
CREATE INDEX "date_plans_place_id_idx" ON "date_plans"("place_id");

-- AddForeignKey
ALTER TABLE "date_places" ADD CONSTRAINT "date_places_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_places" ADD CONSTRAINT "date_places_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_place_saves" ADD CONSTRAINT "date_place_saves_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "date_places"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_place_saves" ADD CONSTRAINT "date_place_saves_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_place_reviews" ADD CONSTRAINT "date_place_reviews_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "date_places"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_place_reviews" ADD CONSTRAINT "date_place_reviews_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_plans" ADD CONSTRAINT "date_plans_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_plans" ADD CONSTRAINT "date_plans_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "date_plans" ADD CONSTRAINT "date_plans_place_id_fkey" FOREIGN KEY ("place_id") REFERENCES "date_places"("id") ON DELETE SET NULL ON UPDATE CASCADE;
