"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui";
import { VerificationQueueTable } from "@/components/results/verification-queue-table";
import { ImagingVerificationQueueTable } from "@/components/results/imaging-verification-queue-table";
import { ReleasedReportsTable } from "@/components/reports/released-reports-table";
import { FileText, Camera, Archive } from "lucide-react";

export default function ResultsPage() {
  const [activeTab, setActiveTab] = useState<"lab" | "imaging" | "released">(
    "lab",
  );

  return (
    <div className="space-y-6 p-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          Results Management
        </h1>
        <p className="text-muted-foreground">
          Verify, release, and manage lab and imaging reports
        </p>
      </div>

      {/* Main Content Card */}
      <Card>
        <CardContent className="pt-6">
          <Tabs
            value={activeTab}
            onValueChange={(value) =>
              setActiveTab(value as "lab" | "imaging" | "released")
            }
          >
            <TabsList className="grid w-full max-w-2xl grid-cols-3">
              <TabsTrigger value="lab" className="gap-2">
                <FileText className="h-4 w-4" />
                Lab Results
              </TabsTrigger>
              <TabsTrigger value="imaging" className="gap-2">
                <Camera className="h-4 w-4" />
                Imaging Results
              </TabsTrigger>
              <TabsTrigger value="released" className="gap-2">
                <Archive className="h-4 w-4" />
                Released Reports
              </TabsTrigger>
            </TabsList>

            <TabsContent value="lab" className="mt-6">
              <VerificationQueueTable />
            </TabsContent>

            <TabsContent value="imaging" className="mt-6">
              <ImagingVerificationQueueTable />
            </TabsContent>

            <TabsContent value="released" className="mt-6">
              <ReleasedReportsTable />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
