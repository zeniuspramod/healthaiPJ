-- CreateIndex
CREATE INDEX "lifestyle_history_recordedBy_idx" ON "lifestyle_history"("recordedBy");

-- AddForeignKey
ALTER TABLE "lifestyle_history" ADD CONSTRAINT "lifestyle_history_recordedBy_fkey" FOREIGN KEY ("recordedBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
