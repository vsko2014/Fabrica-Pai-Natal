CREATE TABLE "families" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "family_members" (
	"family_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "family_members_family_id_user_id_pk" PRIMARY KEY("family_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "gifts" ADD COLUMN "family_id" uuid;--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (SELECT 1 FROM "user" WHERE "username" = 'vasco67') THEN
		RAISE EXCEPTION 'Cannot create the initial family: user vasco67 does not exist';
	END IF;
END $$;--> statement-breakpoint
INSERT INTO "families" ("name", "created_by")
SELECT 'Família', "id" FROM "user" WHERE "username" = 'vasco67';--> statement-breakpoint
INSERT INTO "family_members" ("family_id", "user_id")
SELECT "families"."id", "user"."id"
FROM "families"
CROSS JOIN "user"
WHERE "families"."created_by" = (SELECT "id" FROM "user" WHERE "username" = 'vasco67')
	AND "families"."name" = 'Família';--> statement-breakpoint
UPDATE "gifts"
SET "family_id" = (
	SELECT "id" FROM "families"
	WHERE "created_by" = (SELECT "id" FROM "user" WHERE "username" = 'vasco67')
		AND "name" = 'Família'
);--> statement-breakpoint
ALTER TABLE "gifts" ALTER COLUMN "family_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "families" ADD CONSTRAINT "families_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "families_created_by_idx" ON "families" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "family_members_user_id_idx" ON "family_members" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint