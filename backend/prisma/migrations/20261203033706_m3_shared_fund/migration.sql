-- CreateEnum
CREATE TYPE "fund_transaction_type" AS ENUM ('CONTRIBUTION', 'EXPENSE');

-- CreateEnum
CREATE TYPE "fund_reminder_frequency" AS ENUM ('WEEKLY', 'MONTHLY');

-- CreateTable
CREATE TABLE "love_funds" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "target_vnd" INTEGER,
    "deadline" DATE,
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "love_funds_pkey" PRIMARY KEY ("id")
    ,CONSTRAINT "love_funds_target_positive" CHECK ("target_vnd" IS NULL OR "target_vnd" > 0)
);

-- CreateTable
CREATE TABLE "fund_transactions" (
    "id" UUID NOT NULL,
    "fund_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "type" "fund_transaction_type" NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "category" VARCHAR(40),
    "description" VARCHAR(300),
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "member_one_share_vnd" INTEGER,
    "member_two_share_vnd" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_transactions_pkey" PRIMARY KEY ("id")
    ,CONSTRAINT "fund_transactions_amount_positive" CHECK ("amount_vnd" > 0)
    ,CONSTRAINT "fund_transactions_split_valid" CHECK (
      ("type" = 'CONTRIBUTION' AND "member_one_share_vnd" IS NULL AND "member_two_share_vnd" IS NULL)
      OR
      ("type" = 'EXPENSE'
        AND "member_one_share_vnd" IS NOT NULL AND "member_one_share_vnd" >= 0
        AND "member_two_share_vnd" IS NOT NULL AND "member_two_share_vnd" >= 0
        AND "member_one_share_vnd" + "member_two_share_vnd" = "amount_vnd")
    )
);

-- CreateTable
CREATE TABLE "fund_transaction_reversals" (
    "id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "reason" VARCHAR(300) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_transaction_reversals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fund_reminder_schedules" (
    "id" UUID NOT NULL,
    "fund_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "amount_vnd" INTEGER NOT NULL,
    "frequency" "fund_reminder_frequency" NOT NULL,
    "weekday" INTEGER,
    "day_of_month" INTEGER,
    "starts_on" DATE NOT NULL,
    "minutes_after_midnight" INTEGER NOT NULL DEFAULT 540,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_reminder_schedules_pkey" PRIMARY KEY ("id")
    ,CONSTRAINT "fund_reminder_schedules_valid" CHECK (
      "version" > 0 AND "amount_vnd" > 0 AND "minutes_after_midnight" BETWEEN 0 AND 1439
      AND (("frequency" = 'WEEKLY' AND "weekday" BETWEEN 0 AND 6 AND "day_of_month" IS NULL)
        OR ("frequency" = 'MONTHLY' AND "day_of_month" BETWEEN 1 AND 28 AND "weekday" IS NULL))
    )
);

-- CreateTable
CREATE TABLE "fund_reminder_agreements" (
    "schedule_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "agreed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_reminder_agreements_pkey" PRIMARY KEY ("schedule_id","user_id")
);

-- CreateIndex
CREATE INDEX "love_funds_couple_id_archived_at_created_at_idx" ON "love_funds"("couple_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "fund_transactions_fund_id_occurred_at_idx" ON "fund_transactions"("fund_id", "occurred_at");

-- CreateIndex
CREATE INDEX "fund_transactions_created_by_id_occurred_at_idx" ON "fund_transactions"("created_by_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "fund_transaction_reversals_transaction_id_key" ON "fund_transaction_reversals"("transaction_id");

-- CreateIndex
CREATE INDEX "fund_transaction_reversals_created_by_id_created_at_idx" ON "fund_transaction_reversals"("created_by_id", "created_at");

-- CreateIndex
CREATE INDEX "fund_reminder_schedules_fund_id_version_idx" ON "fund_reminder_schedules"("fund_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "fund_reminder_schedules_fund_id_version_key" ON "fund_reminder_schedules"("fund_id", "version");

-- CreateIndex
CREATE INDEX "fund_reminder_agreements_user_id_agreed_at_idx" ON "fund_reminder_agreements"("user_id", "agreed_at");

-- AddForeignKey
ALTER TABLE "love_funds" ADD CONSTRAINT "love_funds_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "love_funds" ADD CONSTRAINT "love_funds_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_transactions" ADD CONSTRAINT "fund_transactions_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "love_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_transactions" ADD CONSTRAINT "fund_transactions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_transaction_reversals" ADD CONSTRAINT "fund_transaction_reversals_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "fund_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_transaction_reversals" ADD CONSTRAINT "fund_transaction_reversals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_reminder_schedules" ADD CONSTRAINT "fund_reminder_schedules_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "love_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_reminder_schedules" ADD CONSTRAINT "fund_reminder_schedules_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_reminder_agreements" ADD CONSTRAINT "fund_reminder_agreements_schedule_id_fkey" FOREIGN KEY ("schedule_id") REFERENCES "fund_reminder_schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fund_reminder_agreements" ADD CONSTRAINT "fund_reminder_agreements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
