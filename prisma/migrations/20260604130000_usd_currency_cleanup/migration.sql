ALTER TABLE "SubscriptionPlan" RENAME COLUMN "pricePaise" TO "priceCents";
ALTER TABLE "BillingInvoice" RENAME COLUMN "amountPaise" TO "amountCents";
ALTER TABLE "Funnel" RENAME COLUMN "costPerLeadPaise" TO "costPerLeadCents";
ALTER TABLE "Funnel" RENAME COLUMN "costPerConversionPaise" TO "costPerConversionCents";
ALTER TABLE "SaleAttribution" RENAME COLUMN "amountPaise" TO "amountCents";
ALTER TABLE "SaleAttribution" RENAME COLUMN "costPaise" TO "costCents";

UPDATE "PaymentLink" SET "currency" = 'USD' WHERE "currency" <> 'USD';
ALTER TABLE "PaymentLink" ALTER COLUMN "currency" SET DEFAULT 'USD';
