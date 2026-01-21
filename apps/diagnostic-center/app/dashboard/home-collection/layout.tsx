"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui";
import { Calendar, BarChart3 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

export default function HomeCollectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  // Determine active tab based on pathname
  const getActiveTab = () => {
    if (pathname === "/dashboard/home-collection/metrics") return "metrics";
    return "operations";
  };

  const [activeTab, setActiveTab] = useState(getActiveTab());

  const handleTabChange = (value: string) => {
    setActiveTab(value);

    // Navigate to the appropriate route
    switch (value) {
      case "operations":
        router.push("/dashboard/home-collection/operations");
        break;
      case "metrics":
        router.push("/dashboard/home-collection/metrics");
        break;
    }
  };

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Home Collection</h1>
        <p className="text-muted-foreground">
          Manage home sample collection operations and track performance
        </p>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="operations" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Operations
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Metrics
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {children}
        </TabsContent>
      </Tabs>
    </div>
  );
}
