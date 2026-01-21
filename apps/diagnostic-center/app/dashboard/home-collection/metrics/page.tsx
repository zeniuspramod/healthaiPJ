"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Clock,
  MapPin,
  Users,
  Package,
  CheckCircle,
  XCircle,
  Download,
  Loader2,
  Calendar,
} from "lucide-react";
import { format } from "date-fns";

interface MetricsData {
  totalCollections: number;
  completedCollections: number;
  cancelledCollections: number;
  cancellationRate: number;
  averageCollectionsPerRoute: number;
  averageTimePerCollection: number;
  phlebotomistPerformance: Array<{
    phlebotomistId: string;
    name: string;
    collectionsCompleted: number;
    averageTime: number;
  }>;
  statusBreakdown: {
    scheduled: number;
    en_route: number;
    collected: number;
    completed: number;
    cancelled: number;
  };
  areaBreakdown: Array<{
    areaCode: string;
    areaName: string;
    totalCollections: number;
    completedCollections: number;
  }>;
}

interface ServiceableArea {
  id: string;
  pincode: string;
  areaName: string;
  isActive: boolean;
}

interface Phlebotomist {
  id: string;
  firstName: string;
  lastName: string;
}

export default function HomeCollectionMetricsPage() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Filters
  const [startDate, setStartDate] = useState(
    format(
      new Date(new Date().setDate(new Date().getDate() - 30)),
      "yyyy-MM-dd",
    ),
  );
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [selectedPhlebotomist, setSelectedPhlebotomist] =
    useState<string>("all");

  // Filter data
  const [areas, setAreas] = useState<ServiceableArea[]>([]);
  const [phlebotomists, setPhlebotomists] = useState<Phlebotomist[]>([]);

  useEffect(() => {
    fetchAreas();
    fetchPhlebotomists();
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [startDate, endDate, selectedArea, selectedPhlebotomist]);

  const fetchAreas = async () => {
    try {
      const res = await fetch("/api/serviceable-areas");
      if (res.ok) {
        const data = await res.json();
        setAreas(data.filter((a: ServiceableArea) => a.isActive));
      }
    } catch (error) {
      console.error("Error fetching areas:", error);
    }
  };

  const fetchPhlebotomists = async () => {
    try {
      const res = await fetch("/api/users?role=phlebotomist");
      if (res.ok) {
        const data = await res.json();
        setPhlebotomists(data.filter((p: any) => p.isActive));
      }
    } catch (error) {
      console.error("Error fetching phlebotomists:", error);
    }
  };

  const fetchMetrics = async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append("startDate", startDate);
      params.append("endDate", endDate);

      if (selectedArea && selectedArea !== "all") {
        const area = areas.find((a) => a.id === selectedArea);
        if (area) params.append("areaCode", area.pincode);
      }

      if (selectedPhlebotomist && selectedPhlebotomist !== "all") {
        params.append("phlebotomistId", selectedPhlebotomist);
      }

      const res = await fetch(
        `/api/home-collection/metrics?${params.toString()}`,
      );

      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (error) {
      console.error("Error fetching metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);

    try {
      const params = new URLSearchParams();
      params.append("startDate", startDate);
      params.append("endDate", endDate);
      params.append("format", "csv");

      if (selectedArea && selectedArea !== "all") {
        const area = areas.find((a) => a.id === selectedArea);
        if (area) params.append("areaCode", area.pincode);
      }

      if (selectedPhlebotomist && selectedPhlebotomist !== "all") {
        params.append("phlebotomistId", selectedPhlebotomist);
      }

      const res = await fetch(
        `/api/home-collection/metrics/export?${params.toString()}`,
      );

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `home-collection-metrics-${format(new Date(), "yyyy-MM-dd")}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error("Error exporting metrics:", error);
    } finally {
      setExporting(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: "bg-gray-100 text-gray-800",
      en_route: "bg-blue-100 text-blue-800",
      collected: "bg-green-100 text-green-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (loading && !metrics) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">Loading metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Filters</CardTitle>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={exporting || !metrics}
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Date Range */}
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* Area Filter */}
            <div className="space-y-2">
              <Label>Area</Label>
              <Select value={selectedArea} onValueChange={setSelectedArea}>
                <SelectTrigger>
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={area.id}>
                      {area.areaName} ({area.pincode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Phlebotomist Filter */}
            <div className="space-y-2">
              <Label>Phlebotomist</Label>
              <Select
                value={selectedPhlebotomist}
                onValueChange={setSelectedPhlebotomist}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Phlebotomists" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Phlebotomists</SelectItem>
                  {phlebotomists.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {metrics && (
        <>
          {/* KPI Cards */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Collections
                </CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.totalCollections}
                </div>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(startDate), "MMM d")} -{" "}
                  {format(new Date(endDate), "MMM d, yyyy")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {metrics.completedCollections}
                </div>
                <p className="text-xs text-muted-foreground">
                  {metrics.totalCollections > 0
                    ? `${((metrics.completedCollections / metrics.totalCollections) * 100).toFixed(1)}% completion rate`
                    : "No data"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
                <XCircle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {metrics.cancelledCollections}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {metrics.cancellationRate > 0 ? (
                    <>
                      <TrendingUp className="h-3 w-3" />
                      {metrics.cancellationRate.toFixed(1)}% cancellation rate
                    </>
                  ) : (
                    "0% cancellation rate"
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Avg Per Route
                </CardTitle>
                <MapPin className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metrics.averageCollectionsPerRoute.toFixed(1)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Collections per route
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Status Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(metrics.statusBreakdown).map(
                  ([status, count]) => {
                    const total = metrics.totalCollections;
                    const percentage = total > 0 ? (count / total) * 100 : 0;

                    return (
                      <div
                        key={status}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <Badge className={getStatusColor(status)}>
                            {status.replace("_", " ")}
                          </Badge>
                          <div className="flex-1">
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <p className="font-semibold">{count}</p>
                          <p className="text-xs text-muted-foreground">
                            {percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </CardContent>
          </Card>

          {/* Phlebotomist Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Phlebotomist Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.phlebotomistPerformance.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No phlebotomist data available for this period
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Phlebotomist</TableHead>
                        <TableHead className="text-right">
                          Collections Completed
                        </TableHead>
                        <TableHead className="text-right">Avg Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {metrics.phlebotomistPerformance.map((perf) => (
                        <TableRow key={perf.phlebotomistId}>
                          <TableCell className="font-medium">
                            {perf.name}
                          </TableCell>
                          <TableCell className="text-right">
                            {perf.collectionsCompleted}
                          </TableCell>
                          <TableCell className="text-right">
                            {perf.averageTime > 0
                              ? `${perf.averageTime.toFixed(0)} min`
                              : "N/A"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Area Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Area-wise Collections
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.areaBreakdown.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No area data available for this period
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Area</TableHead>
                        <TableHead>Pincode</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Completed</TableHead>
                        <TableHead className="text-right">
                          Success Rate
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {metrics.areaBreakdown.map((area) => {
                        const successRate =
                          area.totalCollections > 0
                            ? (area.completedCollections /
                                area.totalCollections) *
                              100
                            : 0;

                        return (
                          <TableRow key={area.areaCode}>
                            <TableCell className="font-medium">
                              {area.areaName}
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {area.areaCode}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {area.totalCollections}
                            </TableCell>
                            <TableCell className="text-right text-green-600">
                              {area.completedCollections}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant={
                                  successRate >= 90 ? "default" : "secondary"
                                }
                              >
                                {successRate.toFixed(1)}%
                              </Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
