"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  Button,
  Input,
  Badge,
} from "@healthai/ui";
import {
  Search,
  MoreVertical,
  UserPlus,
  Phone,
  MapPin,
  Calendar,
  Edit,
  User,
} from "lucide-react";
import { RegistrationModal } from "@/components/front-desk/registration-modal";
import { EditPatientModal } from "@/components/patients/edit-patient-modal";
import { Pagination } from "@healthai/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@healthai/ui";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  age?: number | null;
  gender: string;
  phone: string;
  email?: string;
  addressLine1?: string;
  city?: string;
  mrn?: string;
}

interface PatientsResponse {
  patients: Patient[];
  total: number;
  pageSize: number;
  currentPage: number;
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("skip", ((currentPage - 1) * pageSize).toString());
      params.append("take", pageSize.toString());

      const res = await fetch(`/api/patients?${params.toString()}`);
      if (res.ok) {
        const data: PatientsResponse = await res.json();
        setPatients(data.patients);
        setTotal(data.total);
      }
    } catch (error) {
      console.error("Failed to fetch patients", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(fetchPatients, 500);
    return () => clearTimeout(timeout);
  }, [search, currentPage, pageSize]);

  // Listen for real-time patient creation events
  useEffect(() => {
    const handlePatientCreated = () => {
      fetchPatients(); // Refresh the patient list
    };

    // Subscribe to Socket.IO event
    if (typeof window !== "undefined") {
      const socket = (window as any).socket;
      if (socket) {
        socket.on("patient:created", handlePatientCreated);
        return () => {
          socket.off("patient:created", handlePatientCreated);
        };
      }
    }
  }, []);

  const getAge = (patient: Patient) => {
    // Use age if already calculated by backend
    if (patient.age !== null && patient.age !== undefined) {
      return patient.age;
    }
    // Fallback to dateOfBirth calculation
    if (patient.dateOfBirth) {
      try {
        return (
          new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()
        );
      } catch {
        return "?";
      }
    }
    return "?";
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
          <p className="text-muted-foreground">
            Manage patient records and medical history.
          </p>
        </div>
        <RegistrationModal>
          <Button>
            <UserPlus className="mr-2 h-4 w-4" />
            Register Patient
          </Button>
        </RegistrationModal>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4 space-y-0">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients by name or phone..."
              className="pl-8 max-w-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1); // Reset to first page on search
              }}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Patient Name
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    MRN / ID
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Contact
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Demographics
                  </th>
                  <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center">
                      Loading...
                    </td>
                  </tr>
                ) : patients.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-center">
                      No patients found
                    </td>
                  </tr>
                ) : (
                  patients.map((patient) => (
                    <tr
                      key={patient.id}
                      className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="p-4 align-middle font-medium">
                        {patient.firstName} {patient.lastName}
                      </td>
                      <td className="p-4 align-middle">
                        <Badge variant="outline" className="font-mono text-xs">
                          {patient.mrn || "N/A"}
                        </Badge>
                      </td>
                      <td className="p-4 align-middle">
                        <div className="flex flex-col text-sm">
                          <div className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            {patient.phone}
                          </div>
                          {patient.addressLine1 && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                              <MapPin className="h-3 w-3" />
                              {patient.city || "Unknown City"}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4 align-middle">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="capitalize">
                            {patient.gender}
                          </Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" /> {getAge(patient)}{" "}
                            yrs
                          </span>
                        </div>
                      </td>
                      <td className="p-4 align-middle text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View Profile"
                            asChild
                          >
                            <a href={`/dashboard/patients/${patient.id}`}>
                              <User className="h-4 w-4 text-muted-foreground hover:text-primary" />
                            </a>
                          </Button>
                          <EditPatientModal
                            patient={patient}
                            onSuccess={fetchPatients}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit Details"
                            >
                              <Edit className="h-4 w-4 text-muted-foreground hover:text-primary" />
                            </Button>
                          </EditPatientModal>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Shared Pagination Component - Always displayed */}
          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, totalPages)}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50, 100]}
            total={total}
            itemName="patients"
            onPageChange={(page) => setCurrentPage(page)}
            onPageSizeChange={(newPageSize) => {
              setPageSize(newPageSize);
              setCurrentPage(1); // Reset to first page when changing page size
            }}
            isLoading={loading}
          />
        </CardContent>
      </Card>
    </div>
  );
}
