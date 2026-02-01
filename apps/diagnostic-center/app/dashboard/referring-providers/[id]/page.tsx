"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  DollarSign,
  Users,
  Clock,
  Phone,
  Mail,
  Building2,
  Edit,
  Calendar,
  X,
} from "lucide-react";
import { Button, Badge } from "@healthai/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import { Input, Label } from "@healthai/ui";
import { Pagination } from "@healthai/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui";
import { AddProviderDialog } from "@/components/referring-providers/add-provider-dialog";
import { CommissionsTab } from "@/components/referring-providers/commissions-tab";

interface ProviderStats {
  totalReferrals: number;
  totalLabOrders: number;
  totalImagingOrders: number;
  totalRevenue: number;
  totalLabRevenue: number;
  totalImagingRevenue: number;
  totalCommissionPaid: number;
  totalCommissionPending: number;
}

interface Provider {
  id: string;
  type: string;
  name: string;
  phone: string;
  email?: string;
  hospitalName?: string;
  address?: string;
  city?: string;
  state?: string;
  commissionType: string;
  commissionValue: number;
  isActive: boolean;
}

interface RecentReferral {
  id: string;
  orderNumber: string;
  patientName: string;
  mrn: string;
  orderDate: Date;
  amount: number;
  commissionAmount: number;
  status: string;
  type: "lab" | "imaging";
}

interface PaginationInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export default function ProviderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [referrals, setReferrals] = useState<RecentReferral[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activeTab, setActiveTab] = useState("referrals");

  useEffect(() => {
    fetchProviderDetails();
    fetchReferrals(1);
  }, [params.id]);

  const fetchProviderDetails = async () => {
    try {
      const res = await fetch(`/api/referring-providers/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setProvider(data.provider);
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Error fetching provider details:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReferrals = async (page: number) => {
    setReferralsLoading(true);
    try {
      let url = `/api/referring-providers/${params.id}/referrals?page=${page}&pageSize=${pagination.pageSize}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReferrals(data.referrals);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error("Error fetching referrals:", error);
    } finally {
      setReferralsLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    fetchReferrals(newPage);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPagination((prev) => ({ ...prev, pageSize: newPageSize, page: 1 }));
    fetchReferrals(1);
  };

  const handleDateFilterApply = () => {
    fetchReferrals(1); // Reset to page 1 when applying filter
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
    // Fetch will be triggered by useEffect
  };

  // Refetch when date filter changes
  useEffect(() => {
    if (params.id && !loading) {
      fetchReferrals(1);
    }
  }, [startDate, endDate]);

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>;
  }

  if (!provider || !stats) {
    return <div className="p-6 text-center">Provider not found</div>;
  }

  const commissionPending = stats.totalCommissionPending;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{provider.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline">
                {provider.type.charAt(0).toUpperCase() + provider.type.slice(1)}
              </Badge>
              <Badge variant={provider.isActive ? "default" : "secondary"}>
                {provider.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        </div>
        <AddProviderDialog
          mode="edit"
          provider={provider}
          onSuccess={fetchProviderDetails}
          trigger={
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit Provider
            </Button>
          }
        />
      </div>

      {/* Contact Info */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium">{provider.phone}</p>
              </div>
            </div>
            {provider.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{provider.email}</p>
                </div>
              </div>
            )}
            {provider.hospitalName && (
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    Hospital/Clinic
                  </p>
                  <p className="font-medium">{provider.hospitalName}</p>
                </div>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Commission</p>
              <p className="font-medium">
                {provider.commissionType === "percentage"
                  ? `${provider.commissionValue}%`
                  : `₹${provider.commissionValue}`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Referrals and Commissions */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
        </TabsList>

        <TabsContent value="referrals" className="space-y-4">
          {/* Referral Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Referrals
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalReferrals}</div>
                <p className="text-xs text-muted-foreground">
                  Lab: {stats.totalLabOrders} • Imaging:{" "}
                  {stats.totalImagingOrders}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Revenue
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₹{stats.totalRevenue.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  Lab: ₹{stats.totalLabRevenue.toLocaleString()} • Imaging: ₹
                  {stats.totalImagingRevenue.toLocaleString()}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Avg Commission
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {provider.commissionType === "percentage"
                    ? `${provider.commissionValue}%`
                    : `₹${provider.commissionValue}`}
                </div>
                <p className="text-xs text-muted-foreground">Per referral</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Referrals */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Referrals</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="startDate" className="text-sm">
                      From:
                    </Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-40"
                    />
                    <Label htmlFor="endDate" className="text-sm">
                      To:
                    </Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-40"
                    />
                    {(startDate || endDate) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleClearFilter}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {referralsLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading referrals...
                </div>
              ) : referrals.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-8">
                  No referrals found
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Patient</TableHead>
                        <TableHead>MRN</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Commission</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referrals.map((referral) => (
                        <TableRow key={referral.id}>
                          <TableCell className="font-medium">
                            {referral.orderNumber}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {referral.type === "lab" ? "Lab" : "Imaging"}
                            </Badge>
                          </TableCell>
                          <TableCell>{referral.patientName}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {referral.mrn}
                          </TableCell>
                          <TableCell>
                            {new Date(referral.orderDate).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            ₹{referral.amount.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right text-green-600">
                            ₹{referral.commissionAmount.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                referral.status === "completed"
                                  ? "default"
                                  : referral.status === "cancelled"
                                    ? "destructive"
                                    : "secondary"
                              }
                            >
                              {referral.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {/* Pagination Controls */}
                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                    pageSize={pagination.pageSize}
                    pageSizeOptions={[5, 10, 20, 50]}
                    total={pagination.totalCount}
                    itemName="referrals"
                    onPageChange={handlePageChange}
                    onPageSizeChange={handlePageSizeChange}
                    isLoading={referralsLoading}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commissions">
          <CommissionsTab
            providerId={params.id as string}
            isActive={activeTab === "commissions"}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
