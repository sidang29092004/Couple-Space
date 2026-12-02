CREATE TYPE "memory_kind" AS ENUM ('PREFERENCE', 'NOTE', 'JOURNAL');
CREATE TYPE "content_visibility" AS ENUM ('PRIVATE', 'SHARED');
CREATE TYPE "calendar_event_kind" AS ENUM ('ANNIVERSARY', 'BIRTHDAY', 'HOLIDAY', 'PERSONAL', 'SHARED');

ALTER TABLE "couples" ADD COLUMN "relationship_start_date" DATE;
ALTER TABLE "couple_members" ADD COLUMN "share_birth_date" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "memory_entries" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "kind" "memory_kind" NOT NULL DEFAULT 'NOTE',
    "title" VARCHAR(120) NOT NULL,
    "category" VARCHAR(40),
    "content" VARCHAR(5000) NOT NULL,
    "visibility" "content_visibility" NOT NULL DEFAULT 'PRIVATE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "memory_entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "calendar_events" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "kind" "calendar_event_kind" NOT NULL DEFAULT 'SHARED',
    "visibility" "content_visibility" NOT NULL DEFAULT 'PRIVATE',
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(2000),
    "location" VARCHAR(200),
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6),
    "reminder_minutes" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "calendar_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "albums" (
    "id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(1000),
    "visibility" "content_visibility" NOT NULL DEFAULT 'PRIVATE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "albums_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "photos" (
    "id" UUID NOT NULL,
    "album_id" UUID NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(40) NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "caption" VARCHAR(500),
    "taken_at" DATE,
    "is_favorite" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "photos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "idempotency_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "scope" VARCHAR(120) NOT NULL,
    "key" UUID NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "resource_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "memory_entries_couple_id_visibility_updated_at_idx" ON "memory_entries"("couple_id", "visibility", "updated_at");
CREATE INDEX "memory_entries_created_by_id_kind_updated_at_idx" ON "memory_entries"("created_by_id", "kind", "updated_at");
CREATE INDEX "calendar_events_couple_id_starts_at_idx" ON "calendar_events"("couple_id", "starts_at");
CREATE INDEX "calendar_events_created_by_id_starts_at_idx" ON "calendar_events"("created_by_id", "starts_at");
CREATE INDEX "albums_couple_id_visibility_updated_at_idx" ON "albums"("couple_id", "visibility", "updated_at");
CREATE INDEX "photos_album_id_is_favorite_created_at_idx" ON "photos"("album_id", "is_favorite", "created_at");
CREATE UNIQUE INDEX "idempotency_records_user_id_scope_key_key" ON "idempotency_records"("user_id", "scope", "key");
CREATE INDEX "idempotency_records_created_at_idx" ON "idempotency_records"("created_at");

ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "albums" ADD CONSTRAINT "albums_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "albums" ADD CONSTRAINT "albums_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "photos" ADD CONSTRAINT "photos_album_id_fkey" FOREIGN KEY ("album_id") REFERENCES "albums"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "photos" ADD CONSTRAINT "photos_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "idempotency_records" ADD CONSTRAINT "idempotency_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
