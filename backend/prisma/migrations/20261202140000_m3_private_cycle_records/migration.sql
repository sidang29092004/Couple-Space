CREATE TABLE "love_care_cycles" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "period_start_encrypted" BYTEA NOT NULL,
    "period_end_encrypted" BYTEA,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "love_care_cycles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "love_care_cycles_owner_id_created_at_idx"
ON "love_care_cycles"("owner_id", "created_at");

ALTER TABLE "love_care_cycles"
ADD CONSTRAINT "love_care_cycles_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
