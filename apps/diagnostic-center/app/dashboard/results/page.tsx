"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui";
import { VerificationQueueTable } from "@/components/results/verification-queue-table";
import { ImagingVerificationQueueTable } from "@/components/results/imaging-verification-queue-table";
import { FileText, Camera } from "lucide-react";

export default function ResultsPage() {
  const [activeTab, setActiveTab] = useState<"lab" | "imaging">("lab");

  return (
    <div className="p-8 h-[calc(100vh-64px)]">
      <Card>
        <CardHeader>
          <CardTitle>Results Verification</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as "lab" | "imaging")}
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="lab" className="gap-2">
                <FileText className="h-4 w-4" />
                Lab Results
              </TabsTrigger>
              <TabsTrigger value="imaging" className="gap-2">
                <Camera className="h-4 w-4" />
                Imaging Results
              </TabsTrigger>
            </TabsList>

            <TabsContent value="lab" className="mt-6">
              <VerificationQueueTable />
            </TabsContent>

            <TabsContent value="imaging" className="mt-6">
              <ImagingVerificationQueueTable />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
