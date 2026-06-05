ALTER TABLE "Organization"
ADD COLUMN "licenseStatus" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN "licenseActivatedAt" TIMESTAMP(3),
ADD COLUMN "hb9CoinBalance" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "managedApiWalletCents" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "PaymentHistory"
ADD COLUMN "paymentType" TEXT NOT NULL DEFAULT 'license';

CREATE TABLE "Hb9CoinTransaction" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT,
  "type" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "note" TEXT NOT NULL,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Hb9CoinTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ManagedApiWalletTransaction" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "note" TEXT NOT NULL,
  "paymentId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ManagedApiWalletTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PlatformSetting" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "encryptedValue" TEXT,
  "value" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PlatformSetting_key_key" ON "PlatformSetting"("key");
CREATE INDEX "Hb9CoinTransaction_organizationId_createdAt_idx" ON "Hb9CoinTransaction"("organizationId", "createdAt");
CREATE INDEX "Hb9CoinTransaction_userId_createdAt_idx" ON "Hb9CoinTransaction"("userId", "createdAt");
CREATE INDEX "ManagedApiWalletTransaction_organizationId_createdAt_idx" ON "ManagedApiWalletTransaction"("organizationId", "createdAt");

ALTER TABLE "Hb9CoinTransaction" ADD CONSTRAINT "Hb9CoinTransaction_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Hb9CoinTransaction" ADD CONSTRAINT "Hb9CoinTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Hb9CoinTransaction" ADD CONSTRAINT "Hb9CoinTransaction_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ManagedApiWalletTransaction" ADD CONSTRAINT "ManagedApiWalletTransaction_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
