ALTER TABLE "wraps" ALTER COLUMN "twin_opt_in" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "wraps" ADD COLUMN "twin_key" text;--> statement-breakpoint
ALTER TABLE "wraps" ADD COLUMN "twin_vec" jsonb;--> statement-breakpoint
CREATE INDEX "wraps_twin_idx" ON "wraps" USING btree ("year","twin_key");