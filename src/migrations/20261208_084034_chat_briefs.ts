import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_form_submissions_source" AS ENUM('form', 'chat');
  CREATE TABLE "form_submissions_answers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"section" varchar,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  ALTER TABLE "form_submissions" ADD COLUMN "company" varchar;
  ALTER TABLE "form_submissions" ADD COLUMN "summary" varchar;
  ALTER TABLE "form_submissions" ADD COLUMN "source" "enum_form_submissions_source" DEFAULT 'form' NOT NULL;
  ALTER TABLE "form_submissions" ADD COLUMN "chat_ref" varchar;
  ALTER TABLE "form_submissions_answers" ADD CONSTRAINT "form_submissions_answers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."form_submissions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "form_submissions_answers_order_idx" ON "form_submissions_answers" USING btree ("_order");
  CREATE INDEX "form_submissions_answers_parent_id_idx" ON "form_submissions_answers" USING btree ("_parent_id");
  CREATE INDEX "form_submissions_chat_ref_idx" ON "form_submissions" USING btree ("chat_ref");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_submissions_answers" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "form_submissions_answers" CASCADE;
  DROP INDEX "form_submissions_chat_ref_idx";
  ALTER TABLE "form_submissions" DROP COLUMN "company";
  ALTER TABLE "form_submissions" DROP COLUMN "summary";
  ALTER TABLE "form_submissions" DROP COLUMN "source";
  ALTER TABLE "form_submissions" DROP COLUMN "chat_ref";
  DROP TYPE "public"."enum_form_submissions_source";`)
}
