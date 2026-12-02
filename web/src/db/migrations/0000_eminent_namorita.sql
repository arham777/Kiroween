CREATE TYPE "public"."event_kind" AS ENUM('log', 'violation', 'run');--> statement-breakpoint
CREATE TYPE "public"."run_stage" AS ENUM('ingest', 'detect', 'fix', 'pr');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('queued', 'running', 'clean', 'unfixed', 'ready', 'review', 'merged', 'closed', 'error');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('critical', 'high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."violation_status" AS ENUM('queued', 'patching', 'testing', 'verified', 'failed', 'skipped');--> statement-breakpoint
CREATE TABLE "llm_calls" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" integer,
	"task" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"tokens_in" integer DEFAULT 0 NOT NULL,
	"tokens_out" integer DEFAULT 0 NOT NULL,
	"ms" integer NOT NULL,
	"ok" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patch_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"violation_id" integer NOT NULL,
	"attempt" integer NOT NULL,
	"diff" text NOT NULL,
	"root_cause" text NOT NULL,
	"files_changed" text[] NOT NULL,
	"ok" boolean NOT NULL,
	"tests_passed" integer DEFAULT 0 NOT NULL,
	"tests_failed" integer DEFAULT 0 NOT NULL,
	"seconds" integer NOT NULL,
	"output_tail" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempt_non_negative" CHECK ("patch_attempts"."attempt" >= 0)
);
--> statement-breakpoint
CREATE TABLE "repos" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "repos_full_name_unique" UNIQUE("full_name")
);
--> statement-breakpoint
CREATE TABLE "rules" (
	"id" serial PRIMARY KEY NOT NULL,
	"repo_id" integer NOT NULL,
	"text" text NOT NULL,
	"source_path" text NOT NULL,
	"quote" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "run_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"run_id" integer NOT NULL,
	"kind" "event_kind" NOT NULL,
	"stage" "run_stage",
	"message" text NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"repo_id" integer NOT NULL,
	"branch" text NOT NULL,
	"sha" text,
	"status" "run_status" DEFAULT 'queued' NOT NULL,
	"stage" "run_stage",
	"error" text,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"fix_branch" text,
	"pr_title" text,
	"pr_body" text,
	"pr_number" integer,
	"pr_url" text,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "violations" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" integer NOT NULL,
	"checker" text NOT NULL,
	"rule_code" text NOT NULL,
	"fingerprint" text NOT NULL,
	"severity" "severity" NOT NULL,
	"title" text NOT NULL,
	"file_path" text NOT NULL,
	"line_start" integer NOT NULL,
	"line_end" integer NOT NULL,
	"explanation" text NOT NULL,
	"allowed_paths" text[] NOT NULL,
	"status" "violation_status" DEFAULT 'queued' NOT NULL,
	"skip_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "llm_calls" ADD CONSTRAINT "llm_calls_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patch_attempts" ADD CONSTRAINT "patch_attempts_violation_id_violations_id_fk" FOREIGN KEY ("violation_id") REFERENCES "public"."violations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules" ADD CONSTRAINT "rules_repo_id_repos_id_fk" FOREIGN KEY ("repo_id") REFERENCES "public"."repos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "run_events" ADD CONSTRAINT "run_events_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_repo_id_repos_id_fk" FOREIGN KEY ("repo_id") REFERENCES "public"."repos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "violations" ADD CONSTRAINT "violations_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rules_repo_text" ON "rules" USING btree ("repo_id","text");--> statement-breakpoint
CREATE INDEX "run_events_run_id" ON "run_events" USING btree ("run_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "runs_one_active_per_repo" ON "runs" USING btree ("repo_id") WHERE "runs"."status" in ('queued', 'running');--> statement-breakpoint
CREATE INDEX "violations_run" ON "violations" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "violations_fingerprint" ON "violations" USING btree ("fingerprint");