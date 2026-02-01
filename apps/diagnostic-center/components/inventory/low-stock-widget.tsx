"use client";

import { useMemo } from "react";
import useSWR from "swr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@healthai/ui";
import { Badge } from "@healthai/ui";
import { Button } from "@healthai/ui";
import { AlertTriangle, Package, ArrowRight, AlertCircle } from "lucide-react";
import Link from "next/link";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  unit: string;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function LowStockWidget() {
  const { data, error, isLoading, mutate } = useSWR<InventoryItem[]>(
    "/api/inventory/low-stock",
    fetcher,
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: true,
    },
  );

  // Get top 5 items
  const items = useMemo(() => {
    return data?.slice(0, 5) || [];
  }, [data]);

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            Low Stock Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-2 py-4">
            <AlertCircle className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Failed to load alerts
            </p>
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Low Stock Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription className="text-xs">
              Items below minimum stock
            </CardDescription>
          </div>
          <Badge className="bg-orange-600">{items.length}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No low stock items</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.sku}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-red-600">
                    {item.currentStock} {item.unit}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Min: {item.minStock}
                  </p>
                </div>
              </div>
            ))}
            <Link href="/dashboard/inventory?filter=low-stock">
              <Button variant="outline" size="sm" className="w-full mt-2">
                View All
                <ArrowRight className="h-3 w-3 ml-2" />
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
