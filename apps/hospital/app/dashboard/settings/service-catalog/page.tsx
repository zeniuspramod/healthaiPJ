/**
 * Service Catalog Settings Page
 * Location: apps/hospital/app/dashboard/settings/service-catalog/page.tsx
 * Requirements: 9.1-9.11
 */

import { Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui";
import { Loader2, FolderTree, List } from "lucide-react";
import { ServiceCategoryList } from "@/components/service-category";
import { RateListList } from "@/components/rate-list";

export default function ServiceCatalogPage() {
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Service Catalog</h1>
        <p className="text-muted-foreground">
          Manage service categories and pricing rate lists
        </p>
      </div>

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories" className="flex items-center gap-2">
            <FolderTree className="h-4 w-4" />
            Categories
          </TabsTrigger>
          <TabsTrigger value="rate-lists" className="flex items-center gap-2">
            <List className="h-4 w-4" />
            Rate Lists
          </TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="mt-6">
          <Suspense
            fallback={
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            }
          >
            <ServiceCategoryList />
          </Suspense>
        </TabsContent>

        <TabsContent value="rate-lists" className="mt-6">
          <Suspense
            fallback={
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            }
          >
            <RateListList />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
