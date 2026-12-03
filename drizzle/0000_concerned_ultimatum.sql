CREATE TABLE "compute_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"ip_hash" text NOT NULL,
	"login_lc" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "optouts" (
	"login_lc" text PRIMARY KEY NOT NULL,
	"github_id" bigint,
	"method" text,
	"verified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "share_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"login_lc" text NOT NULL,
	"card" text NOT NULL,
	"channel" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wraps" (
	"login_lc" text NOT NULL,
	"year" integer NOT NULL,
	"login" text NOT NULL,
	"github_id" bigint,
	"status" text DEFAULT 'pending' NOT NULL,
	"phase" text,
	"stats_version" integer DEFAULT 1 NOT NULL,
	"stats" jsonb,
	"archetype" text,
	"titles" text[],
	"contributions" integer,
	"longest_streak" integer,
	"night_pct" real,
	"weekend_pct" real,
	"ai_pct" real,
	"langs_count" integer,
	"prs_merged" integer,
	"reviews" integer,
	"stars_earned" integer,
	"code_age" integer,
	"country" text,
	"city" text,
	"twin_opt_in" boolean DEFAULT false NOT NULL,
	"referrals" integer DEFAULT 0 NOT NULL,
	"ref_by" text,
	"avatar_url" text,
	"name" text,
	"error" text,
	"fetch_ms" integer,
	"computed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wraps_login_lc_year_pk" PRIMARY KEY("login_lc","year")
);
--> statement-breakpoint
CREATE INDEX "compute_log_ip_idx" ON "compute_log" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "wraps_contrib_idx" ON "wraps" USING btree ("year","contributions");--> statement-breakpoint
CREATE INDEX "wraps_streak_idx" ON "wraps" USING btree ("year","longest_streak");--> statement-breakpoint
CREATE INDEX "wraps_night_idx" ON "wraps" USING btree ("year","night_pct");--> statement-breakpoint
CREATE INDEX "wraps_ai_idx" ON "wraps" USING btree ("year","ai_pct");--> statement-breakpoint
CREATE INDEX "wraps_country_idx" ON "wraps" USING btree ("year","country");--> statement-breakpoint
CREATE INDEX "wraps_archetype_idx" ON "wraps" USING btree ("year","archetype");