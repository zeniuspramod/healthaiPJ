import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
} from "@healthai/ui";
import { Button } from "@healthai/ui";
import { ArrowRight, Check, Calendar, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PatientLookup } from "./patient-lookup";
import { TestSelection } from "./test-selection";
import { SlotSelection } from "./slot-selection";
import { BookingTypeSelector } from "./booking-type-selector";
import { PaymentCollection } from "./payment-collection";
import { AddressConfirmation } from "./address-confirmation";
import { HomeSlotSelection } from "./home-slot-selection";

export function AppointmentModal({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0: Booking Type, 1: Patient, 2: Tests, 3: Slot, 4: Success
  const [bookingType, setBookingType] = useState<
    "walk_in" | "scheduled" | "home_collection" | null
  >(null);
  const [patient, setPatient] = useState<any>(null);
  const [tests, setTests] = useState<any[]>([]);
  const [slot, setSlot] = useState<any>(null);
  const [payment, setPayment] = useState<any>(null);
  const [collectionAddress, setCollectionAddress] = useState<any>(null);
  const [appointmentType, setAppointmentType] = useState<string>("scheduled");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appointmentNumber, setAppointmentNumber] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date()); // NEW: Persist date selection

  const totalAmount = tests.reduce((sum, item) => sum + item.price, 0);

  const handleNext = () => setStep(step + 1);
  const handleBack = () => setStep(step - 1);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient,
          tests,
          slot,
          bookingType, // NEW: Send booking type
          payment: bookingType === "walk_in" ? payment : undefined, // NEW: Only send payment for walk-in
          appointmentType:
            bookingType === "scheduled" ? appointmentType : undefined, // Only send for scheduled appointments
          // Home Collection Fields
          collectionAddress: collectionAddress
            ? `${collectionAddress.addressLine1}, ${collectionAddress.city}, ${collectionAddress.state}`
            : undefined,
          collectionPincode: collectionAddress?.pincode,
          collectionLandmark: collectionAddress?.landmark,
          homeCollectionSlotId:
            bookingType === "home_collection" ? slot?.slotId : undefined,
          // For scheduled/walk-in, slot contains capacityBlockId if needed (often inside slot object)
          capacityBlockId:
            bookingType !== "home_collection"
              ? slot?.capacityBlockId
              : undefined,
        }),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || "Booking failed");
      }

      const data = await res.json();
      setAppointmentNumber(data.appointmentNumber || "N/A");
      // Home collection has an extra step (address), so success is step 5
      // Walk-in and scheduled success is step 4
      setStep(bookingType === "home_collection" ? 5 : 4);
    } catch (error: any) {
      console.error("Booking error:", error);
      toast.error(
        error.message || "Failed to book appointment. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    // Reset state after animation
    setTimeout(() => {
      setStep(0);
      setBookingType(null);
      setPatient(null);
      setTests([]);
      setSlot(null);
      setPayment(null);
      setCollectionAddress(null);
      setAppointmentType("scheduled");
      setAppointmentNumber("");
      setSelectedDate(new Date()); // Reset date
    }, 300);
  };

  const handleChangeBookingType = () => {
    // Go back to step 0 but keep patient and tests
    setStep(0);
    setBookingType(null);
    setSlot(null);
    setPayment(null);
    setCollectionAddress(null);
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <BookingTypeSelector
            onSelect={(type) => {
              setBookingType(type);
              handleNext();
            }}
          />
        );
      case 1:
        return (
          <PatientLookup
            selectedPatient={patient}
            onSelect={(p) => {
              setPatient(p);
              handleNext();
            }}
          />
        );
      case 2:
        return (
          <div className="space-y-4">
            <TestSelection selectedItems={tests} onSelectionChange={setTests} />

            {/* Appointment Type Selector - Only for Scheduled */}
            {bookingType === "scheduled" && (
              <div className="space-y-2 pt-4 border-t">
                <Label
                  htmlFor="appointmentType"
                  className="text-sm font-medium"
                >
                  Appointment Type
                </Label>
                <Select
                  value={appointmentType}
                  onValueChange={setAppointmentType}
                >
                  <SelectTrigger id="appointmentType">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="follow_up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Select appointment type for reporting and priority handling
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={handleBack} className="flex-1">
                Back
              </Button>
              <Button
                onClick={() => {
                  // Walk-in requires payment before slot
                  if (bookingType === "walk_in") {
                    handleNext(); // Go to payment step
                  } else {
                    handleNext(); // Go to slot selection
                  }
                }}
                disabled={tests.length === 0}
                className="flex-1"
              >
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        );
      case 3:
        // Conditional: Payment for walk-in, Address for home collection, Slot for scheduled
        if (bookingType === "walk_in") {
          // Walk-in: Show payment
          return (
            <div className="space-y-4">
              <PaymentCollection
                amount={totalAmount}
                testIds={tests.map((t) => t.id)}
                onPaymentComplete={(paymentDetails) => {
                  setPayment(paymentDetails);
                }}
              />
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!payment || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Confirm Booking
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        } else if (bookingType === "home_collection") {
          // Home Collection: Show address confirmation
          return (
            <div className="space-y-4">
              <AddressConfirmation
                patient={patient}
                currentAddress={collectionAddress}
                onConfirm={(address) => {
                  setCollectionAddress(address);
                }}
              />
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  disabled={!collectionAddress}
                  className="flex-1"
                >
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        } else {
          // Scheduled: Show slot selection
          return (
            <div className="space-y-4">
              <SlotSelection
                tests={tests}
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
                onSlotSelect={(s) => {
                  setSlot(s);
                }}
              />
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!slot || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Confirm Booking
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        }
      case 4:
        // Home collection needs slot selection after address
        if (bookingType === "home_collection") {
          return (
            <div className="space-y-4">
              <HomeSlotSelection
                pincode={collectionAddress?.pincode}
                onSlotSelect={(s) => {
                  setSlot(s);
                }}
              />
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!slot || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Confirm Booking
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        }
        // Fallthrough for walk-in and scheduled success (step 4)
        return (
          <div className="text-center py-8 space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">
                Appointment Booked!
              </h3>
              <p className="text-muted-foreground mb-4">
                Appointment has been successfully scheduled
              </p>
              <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Appointment Number:
                  </span>
                  <span className="font-semibold">{appointmentNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Patient:</span>
                  <span className="font-semibold">
                    {patient?.firstName} {patient?.lastName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date & Time:</span>
                  <span className="font-semibold">
                    {slot?.date
                      ? new Date(slot.date).toLocaleDateString()
                      : "N/A"}{" "}
                    • {slot?.startTime || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Amount:</span>
                  <span className="font-semibold">
                    ₹{totalAmount.toLocaleString()}
                  </span>
                </div>
                {bookingType === "walk_in" ? (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-green-900 text-xs">
                    <strong>Payment Received:</strong> ₹
                    {payment?.amount?.toLocaleString() ||
                      totalAmount.toLocaleString()}
                  </div>
                ) : (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-blue-900 text-xs">
                    <strong>Note:</strong> Payment will be collected at check-in
                  </div>
                )}
              </div>
            </div>
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        );
      case 5: // Success step for home collection (after address and slot)
        return (
          <div className="text-center py-8 space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">
                Home Collection Booked!
              </h3>
              <p className="text-muted-foreground mb-4">
                Sample collection has been successfully scheduled
              </p>
              <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Appointment Number:
                  </span>
                  <span className="font-semibold">{appointmentNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Patient:</span>
                  <span className="font-semibold">
                    {patient?.firstName} {patient?.lastName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Collection Date:
                  </span>
                  <span className="font-semibold">
                    {slot?.date
                      ? new Date(slot.date).toLocaleDateString()
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time Window:</span>
                  <span className="font-semibold">
                    {slot?.timeWindow || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Collection Address:
                  </span>
                  <span className="font-semibold text-right">
                    {collectionAddress?.addressLine1}, {collectionAddress?.city}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Amount:</span>
                  <span className="font-semibold">
                    ₹{totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-blue-900 text-xs">
                  <strong>Note:</strong> Our phlebotomist will visit your
                  address during the selected time window. Payment will be
                  collected at the time of sample collection.
                </div>
              </div>
            </div>
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  const getStepTitle = () => {
    switch (step) {
      case 0:
        return "Select Booking Type";
      case 1:
        return "Select Patient";
      case 2:
        return "Select Tests";
      case 3:
        if (bookingType === "walk_in") {
          return "Collect Payment";
        } else if (bookingType === "home_collection") {
          return "Collection Address";
        } else {
          return "Select Slot";
        }
      case 4:
        if (bookingType === "home_collection") {
          return "Select Time Slot";
        } else {
          return "Appointment Confirmed";
        }
      case 5:
        return "Appointment Confirmed";
      default:
        return "Book Appointment";
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {getStepTitle()}
            </div>
            {bookingType && step > 0 && step < 4 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleChangeBookingType}
              >
                Change Booking Type
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Progress Indicator */}
        {((bookingType === "home_collection" && step < 5) ||
          (bookingType !== "home_collection" && step < 4)) && (
          <div className="flex items-center gap-2 mb-4">
            {Array.from(
              { length: bookingType === "home_collection" ? 5 : 4 },
              (_, i) => i,
            ).map((s) => (
              <div key={s} className="flex-1">
                <div
                  className={`h-2 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`}
                />
              </div>
            ))}
          </div>
        )}

        {renderStep()}
      </DialogContent>
    </Dialog>
  );
}
