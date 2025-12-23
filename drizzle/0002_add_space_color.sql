ALTER TABLE "space" ADD COLUMN IF NOT EXISTS "color" varchar(20);
ALTER TABLE "space" ALTER COLUMN "updatedAt" SET DEFAULT now();
