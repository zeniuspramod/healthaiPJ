"use client";

import { useState, useEffect } from "react";
import { Search, UserPlus, Phone, User, Calendar, Plus } from "lucide-react";
import { Button, Input, Card, CardContent } from "@healthai/ui";
import { Label } from "@healthai/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@healthai/ui";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { ReferringDoctorAutocomplete } from "./referring-doctor-autocomplete";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  gender: string;
  age: number;
  dateOfBirth?: string;
  email?: string;
  address?: string; // Keep for backward compatibility
  addressLine1?: string;
  city?: string;
  state?: string;
  pincode?: string;
  aadharNumber?: string;
  abhaId?: string;
  whatsappConsent?: boolean;
  uhid?: string;
}

interface PatientLookupProps {
  onSelect: (patient: Patient) => void;
  selectedPatient?: Patient | null;
}

export function PatientLookup({
  onSelect,
  selectedPatient,
}: PatientLookupProps) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Patient[]>([]);
  const [isCreateMode, setIsCreateMode] = useState(false);

  // New patient form state
  const [newPatient, setNewPatient] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    gender: "male",
    age: "",
    dateOfBirth: "",
    email: "",
    addressLine1: "",
    city: "",
    state: "",
    pincode: "",
    aadharNumber: "",
    abhaId: "",
    whatsappConsent: false,
  });
  const [referringProvider, setReferringProvider] = useState<any>(null);
  const [states, setStates] = useState<
    Array<{ id: string; code: string; name: string }>
  >([]);
  const [loadingStates, setLoadingStates] = useState(false);

  const debouncedQuery = useDebounce(query, 500);

  // Fetch states on component mount
  useEffect(() => {
    const fetchStates = async () => {
      setLoadingStates(true);
      try {
        const res = await fetch("/api/states?countryCode=IN");
        if (res.ok) {
          const data = await res.json();
          setStates(data);
        }
      } catch (error) {
        console.error("Error fetching states:", error);
      } finally {
        setLoadingStates(false);
      }
    };
    fetchStates();
  }, []);

  // Real API search
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 3) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    fetch(`/api/patients?search=${encodeURIComponent(debouncedQuery)}`)
      .then((res) => res.json())
      .then((data) => {
        // Handle new API response format: { patients: [], total, pageSize, currentPage }
        const patientsList = data.patients || data; // Support both old and new format
        const patients = patientsList.map((p: any) => {
          console.log("[PatientLookup] Mapping patient:", {
            id: p.id,
            name: `${p.firstName} ${p.lastName}`,
            gender: p.gender,
            genderType: typeof p.gender,
          });
          return {
            id: p.id,
            firstName: p.firstName,
            lastName: p.lastName,
            phone: p.phone,
            gender: p.gender,
            age:
              p.age ||
              (p.dateOfBirth
                ? new Date().getFullYear() -
                  new Date(p.dateOfBirth).getFullYear()
                : 0),
            dateOfBirth: p.dateOfBirth,
            email: p.email,
            address: p.addressLine1,
            uhid: p.mrn,
          };
        });
        setResults(patients);
      })
      .catch((err) => {
        console.error("Error searching patients:", err);
        setResults([]);
      })
      .finally(() => setIsSearching(false));
  }, [debouncedQuery]);

  const handleCreatePatient = () => {
    // Pass new patient data to parent - backend will create it
    const createdUser: Patient = {
      id: "", // Empty ID indicates new patient to backend
      firstName: newPatient.firstName,
      lastName: newPatient.lastName,
      phone: newPatient.phone,
      gender: newPatient.gender,
      age: parseInt(newPatient.age) || 0,
      dateOfBirth: newPatient.dateOfBirth || undefined,
      email: newPatient.email,
      // Pass individual address fields instead of concatenated string
      addressLine1: newPatient.addressLine1,
      city: newPatient.city,
      state: newPatient.state,
      pincode: newPatient.pincode,
      whatsappConsent: newPatient.whatsappConsent,
      uhid: undefined,
    };
    onSelect(createdUser);
    setIsCreateMode(false);
    // Reset form
    setNewPatient({
      firstName: "",
      lastName: "",
      phone: "",
      gender: "male",
      age: "",
      dateOfBirth: "",
      email: "",
      addressLine1: "",
      city: "",
      state: "",
      pincode: "",
      aadharNumber: "",
      abhaId: "",
      whatsappConsent: false,
    });
  };

  if (selectedPatient) {
    return (
      <div className="border rounded-lg p-4 bg-muted/20 relative">
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-2 right-2 h-8 text-muted-foreground hover:text-destructive"
          onClick={() => onSelect(null as any)}
        >
          Change
        </Button>
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              {selectedPatient.firstName} {selectedPatient.lastName}
            </h3>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" /> {selectedPatient.phone}
              </span>
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" /> {selectedPatient.gender},{" "}
                {selectedPatient.age}y
              </span>
            </div>
            {selectedPatient.uhid && (
              <div className="text-xs font-mono bg-muted px-2 py-0.5 rounded mt-2 inline-block">
                {selectedPatient.uhid}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isCreateMode) {
    return (
      <div className="border rounded-lg p-4 space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">New Patient Details</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCreateMode(false)}
          >
            Cancel
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>First Name *</Label>
            <Input
              value={newPatient.firstName}
              onChange={(e) =>
                setNewPatient({ ...newPatient, firstName: e.target.value })
              }
              placeholder="John"
            />
          </div>
          <div className="space-y-2">
            <Label>Last Name *</Label>
            <Input
              value={newPatient.lastName}
              onChange={(e) =>
                setNewPatient({ ...newPatient, lastName: e.target.value })
              }
              placeholder="Doe"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Phone Number *</Label>
            <Input
              value={newPatient.phone}
              onChange={(e) =>
                setNewPatient({ ...newPatient, phone: e.target.value })
              }
              placeholder="9876543210"
              type="tel"
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              value={newPatient.email}
              onChange={(e) =>
                setNewPatient({ ...newPatient, email: e.target.value })
              }
              placeholder="john@example.com"
              type="email"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-2">
            <Label>Age</Label>
            <Input
              type="number"
              value={newPatient.age}
              onChange={(e) =>
                setNewPatient({ ...newPatient, age: e.target.value })
              }
              placeholder="Age"
            />
          </div>
          <div className="space-y-2">
            <Label>Gender *</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={newPatient.gender}
              onChange={(e) =>
                setNewPatient({ ...newPatient, gender: e.target.value })
              }
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Date of Birth</Label>
            <Input
              type="date"
              value={newPatient.dateOfBirth}
              onChange={(e) =>
                setNewPatient({ ...newPatient, dateOfBirth: e.target.value })
              }
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Address Line 1 *</Label>
          <Input
            value={newPatient.addressLine1}
            onChange={(e) =>
              setNewPatient({ ...newPatient, addressLine1: e.target.value })
            }
            placeholder="House/Flat No., Building, Street"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>City *</Label>
            <Input
              value={newPatient.city}
              onChange={(e) =>
                setNewPatient({ ...newPatient, city: e.target.value })
              }
              placeholder="City"
            />
          </div>
          <div className="space-y-2">
            <Label>State *</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={newPatient.state}
              onChange={(e) =>
                setNewPatient({ ...newPatient, state: e.target.value })
              }
              disabled={loadingStates}
            >
              <option value="">Select State</option>
              {states.map((state) => (
                <option key={state.id} value={state.name}>
                  {state.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Pincode *</Label>
          <Input
            value={newPatient.pincode}
            onChange={(e) =>
              setNewPatient({ ...newPatient, pincode: e.target.value })
            }
            placeholder="Pincode"
            maxLength={6}
            type="text"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Aadhar Number</Label>
            <Input
              value={newPatient.aadharNumber}
              onChange={(e) =>
                setNewPatient({ ...newPatient, aadharNumber: e.target.value })
              }
              placeholder="1234 5678 9012"
              maxLength={12}
            />
          </div>
          <div className="space-y-2">
            <Label>ABHA ID</Label>
            <Input
              value={newPatient.abhaId}
              onChange={(e) =>
                setNewPatient({ ...newPatient, abhaId: e.target.value })
              }
              placeholder="14-1234-5678-9012"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Referring Doctor (Optional)</Label>
          <ReferringDoctorAutocomplete
            onSelect={setReferringProvider}
            selectedProvider={referringProvider}
          />
        </div>

        <div className="flex items-center space-x-2 p-3 bg-muted/30 rounded-lg">
          <input
            type="checkbox"
            id="whatsapp"
            checked={newPatient.whatsappConsent}
            onChange={(e) =>
              setNewPatient({
                ...newPatient,
                whatsappConsent: e.target.checked,
              })
            }
            className="h-4 w-4 rounded border-gray-300"
          />
          <label htmlFor="whatsapp" className="text-sm cursor-pointer">
            I consent to receive updates via WhatsApp
          </label>
        </div>

        <div className="pt-2">
          <Button
            onClick={handleCreatePatient}
            disabled={
              !newPatient.firstName ||
              !newPatient.lastName ||
              !newPatient.phone ||
              !newPatient.addressLine1 ||
              !newPatient.city ||
              !newPatient.state ||
              !newPatient.pincode
            }
            className="w-full"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Create Patient
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or phone (min 3 chars)..."
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {isSearching && (
        <div className="text-center py-4 text-sm text-muted-foreground">
          Searching...
        </div>
      )}

      {!isSearching && results.length > 0 && (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {results.map((patient) => (
            <div
              key={patient.id}
              className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => {
                console.log("[PatientLookup] Selected patient:", {
                  id: patient.id,
                  name: `${patient.firstName} ${patient.lastName}`,
                  gender: patient.gender,
                  genderType: typeof patient.gender,
                  fullPatient: patient,
                });
                onSelect(patient);
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">
                    {patient.firstName[0]}
                    {patient.lastName[0]}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-sm">
                    {patient.firstName} {patient.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {patient.phone}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {/* Always allow creating a new patient (Family Member logic) */}
          <div className="pt-2 border-t mt-2">
            <Button
              variant="outline"
              className="w-full dashed border-primary/20 text-primary hover:text-primary hover:bg-primary/5"
              onClick={() => {
                // Pre-fill phone if it was the search query
                const isPhone = /^\d+$/.test(debouncedQuery);
                if (isPhone) {
                  setNewPatient((prev) => ({ ...prev, phone: debouncedQuery }));
                }
                setIsCreateMode(true);
              }}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Register New Family Member
            </Button>
          </div>
        </div>
      )}

      {!isSearching && query.length > 2 && results.length === 0 && (
        <div className="text-center py-6 border-2 border-dashed rounded-lg">
          <p className="text-muted-foreground mb-3">
            No patient found with "{query}"
          </p>
          <Button onClick={() => setIsCreateMode(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Create New Patient
          </Button>
        </div>
      )}

      {!isSearching && query.length <= 2 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          Start typing to search existing patients
          <br /> or
          <Button
            variant="link"
            onClick={() => setIsCreateMode(true)}
            className="px-1 h-auto"
          >
            register new patient
          </Button>
        </div>
      )}
    </div>
  );
}
