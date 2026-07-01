-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "plaid_primary" TEXT,
ADD COLUMN     "plaid_detailed" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "categories_plaid_primary_plaid_detailed_key" ON "categories"("plaid_primary", "plaid_detailed");
