-- DropIndex
DROP INDEX "Skin_isPublic_idx";

-- DropIndex
DROP INDEX "Theme_isPublic_idx";

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "Skin_isPublic_updatedAt_idx" ON "Skin"("isPublic", "updatedAt");

-- CreateIndex
CREATE INDEX "SkinVersion_userId_idx" ON "SkinVersion"("userId");

-- CreateIndex
CREATE INDEX "Deployment_skinId_idx" ON "Deployment"("skinId");

-- CreateIndex
CREATE INDEX "Theme_isPublic_updatedAt_idx" ON "Theme"("isPublic", "updatedAt");
