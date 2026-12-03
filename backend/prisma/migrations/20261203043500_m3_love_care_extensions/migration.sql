-- CreateTable
CREATE TABLE "love_care_daily_notes" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "date_lookup_hash" BYTEA NOT NULL,
    "month_lookup_hash" BYTEA NOT NULL,
    "data_encrypted" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "love_care_daily_notes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "love_care_daily_notes_hashes_valid" CHECK (
      octet_length("date_lookup_hash") = 32
      AND octet_length("month_lookup_hash") = 32
      AND octet_length("data_encrypted") >= 29
    )
);

-- CreateTable
CREATE TABLE "love_care_settings" (
    "owner_id" UUID NOT NULL,
    "share_summary" BOOLEAN NOT NULL DEFAULT false,
    "reminder_enabled" BOOLEAN NOT NULL DEFAULT false,
    "reminder_days_before" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "love_care_settings_pkey" PRIMARY KEY ("owner_id"),
    CONSTRAINT "love_care_settings_reminder_days_valid" CHECK ("reminder_days_before" BETWEEN 0 AND 7)
);

-- CreateIndex
CREATE UNIQUE INDEX "love_care_daily_notes_owner_id_date_lookup_hash_key"
ON "love_care_daily_notes"("owner_id", "date_lookup_hash");

-- CreateIndex
CREATE INDEX "love_care_daily_notes_owner_id_month_lookup_hash_idx"
ON "love_care_daily_notes"("owner_id", "month_lookup_hash");

-- AddForeignKey
ALTER TABLE "love_care_daily_notes" ADD CONSTRAINT "love_care_daily_notes_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "love_care_settings" ADD CONSTRAINT "love_care_settings_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add demo marker without changing existing cycle records
ALTER TABLE "love_care_cycles" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;
