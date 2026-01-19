"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Home, MapPin, Clock, CheckCircle, ArrowLeft, ArrowRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

interface HomeCollectionSlot {
    id: string
    areaCode: string
    areaName: string
    timeWindow: string
    maxCollections: number
    bookedCount: number
    availableSlots: number
    isAvailable: boolean
}

type Step = 1 | 2 | 3

export default function HomeCollectionPage() {
    const [step, setStep] = useState<Step>(1)
    const [loading, setLoading] = useState(false)

    // Step 1: Pincode check
    const [pincode, setPincode] = useState("")
    const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [isAvailable, setIsAvailable] = useState(false)
    const [slots, setSlots] = useState<HomeCollectionSlot[]>([])

    // Step 2: Address details
    const [address, setAddress] = useState("")
    const [landmark, setLandmark] = useState("")
    const [selectedSlot, setSelectedSlot] = useState<HomeCollectionSlot | null>(null)

    // Step 3: Patient details (simplified - will integrate with existing patient flow)
    const [patientPhone, setPatientPhone] = useState("")

    const checkAvailability = async () => {
        if (pincode.length !== 6) {
            toast.error("Please enter a valid 6-digit pincode")
            return
        }

        setLoading(true)
        try {
            const res = await fetch("/api/home-collection/check-availability", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    pincode,
                    date: new Date(date).toISOString()
                })
            })

            if (res.ok) {
                const data = await res.json()
                setIsAvailable(data.available)
                setSlots(data.slots)

                if (data.available) {
                    toast.success("Home collection available in your area!")
                    setStep(2)
                } else {
                    toast.error("Sorry, home collection not available in this area")
                }
            } else {
                toast.error("Failed to check availability")
            }
        } catch (error) {
            console.error("Error checking availability:", error)
            toast.error("Failed to check availability")
        } finally {
            setLoading(false)
        }
    }

    const handleSlotSelection = (slot: HomeCollectionSlot) => {
        setSelectedSlot(slot)
    }

    const handleAddressSubmit = () => {
        if (!address.trim()) {
            toast.error("Please enter your address")
            return
        }
        if (!selectedSlot) {
            toast.error("Please select a time slot")
            return
        }
        setStep(3)
    }

    const handleBooking = async () => {
        if (!patientPhone || patientPhone.length !== 10) {
            toast.error("Please enter a valid 10-digit mobile number")
            return
        }

        setLoading(true)
        try {
            // This will integrate with existing appointment booking flow
            toast.success("Home collection booking confirmed!")

            // Reset form
            setStep(1)
            setPincode("")
            setAddress("")
            setLandmark("")
            setSelectedSlot(null)
            setPatientPhone("")
        } catch (error) {
            console.error("Error booking:", error)
            toast.error("Failed to book home collection")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Home Sample Collection</h1>
                    <p className="text-muted-foreground">Book sample collection at your doorstep</p>
                </div>
                <Badge variant="outline" className="text-sm">
                    Step {step} of 3
                </Badge>
            </div>

            {/* Step 1: Pincode Check */}
            {step === 1 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="h-5 w-5" />
                            Check Availability
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="pincode">Pincode *</Label>
                                <Input
                                    id="pincode"
                                    placeholder="Enter 6-digit pincode"
                                    value={pincode}
                                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    maxLength={6}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="date">Collection Date *</Label>
                                <Input
                                    id="date"
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    min={format(new Date(), "yyyy-MM-dd")}
                                />
                            </div>
                        </div>

                        <Button
                            onClick={checkAvailability}
                            disabled={loading || pincode.length !== 6}
                            className="w-full md:w-auto"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Checking...
                                </>
                            ) : (
                                <>
                                    <MapPin className="mr-2 h-4 w-4" />
                                    Check Availability
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Step 2: Address & Slot Selection */}
            {step === 2 && (
                <>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Home className="h-5 w-5" />
                                Collection Address
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="address">Complete Address *</Label>
                                <Input
                                    id="address"
                                    placeholder="Flat/House No, Building Name, Street"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="landmark">Landmark (Optional)</Label>
                                <Input
                                    id="landmark"
                                    placeholder="Near City Mall, Opposite Park"
                                    value={landmark}
                                    onChange={(e) => setLandmark(e.target.value)}
                                />
                            </div>
                            <div className="text-sm text-muted-foreground">
                                <p><strong>Pincode:</strong> {pincode}</p>
                                <p><strong>Date:</strong> {format(new Date(date), "MMM d, yyyy")}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Clock className="h-5 w-5" />
                                Select Time Slot
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-3">
                                {slots.map((slot) => (
                                    <button
                                        key={slot.id}
                                        onClick={() => handleSlotSelection(slot)}
                                        disabled={!slot.isAvailable}
                                        className={`
                      p-4 rounded-lg border-2 text-left transition-all
                      ${selectedSlot?.id === slot.id
                                                ? "border-primary bg-primary/5"
                                                : "border-border hover:border-primary/50"
                                            }
                      ${!slot.isAvailable ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    `}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-medium">{slot.timeWindow}</p>
                                                <p className="text-sm text-muted-foreground">{slot.areaName}</p>
                                            </div>
                                            <div className="text-right">
                                                {slot.isAvailable ? (
                                                    <>
                                                        <Badge variant="outline" className="text-xs">
                                                            {slot.availableSlots} slots left
                                                        </Badge>
                                                        {selectedSlot?.id === slot.id && (
                                                            <CheckCircle className="h-5 w-5 text-primary mt-1 ml-auto" />
                                                        )}
                                                    </>
                                                ) : (
                                                    <Badge variant="destructive" className="text-xs">
                                                        Fully Booked
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <div className="flex gap-3 mt-6">
                                <Button variant="outline" onClick={() => setStep(1)}>
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back
                                </Button>
                                <Button onClick={handleAddressSubmit} disabled={!selectedSlot}>
                                    Continue
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}

            {/* Step 3: Patient Details & Confirmation */}
            {step === 3 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <CheckCircle className="h-5 w-5" />
                            Confirm Booking
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="phone">Mobile Number *</Label>
                            <Input
                                id="phone"
                                placeholder="Enter 10-digit mobile number"
                                value={patientPhone}
                                onChange={(e) => setPatientPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                                maxLength={10}
                            />
                            <p className="text-xs text-muted-foreground">
                                We'll send booking confirmation via WhatsApp & SMS
                            </p>
                        </div>

                        <div className="bg-muted p-4 rounded-lg space-y-2">
                            <h3 className="font-semibold">Booking Summary</h3>
                            <div className="text-sm space-y-1">
                                <p><strong>Date:</strong> {format(new Date(date), "MMM d, yyyy")}</p>
                                <p><strong>Time:</strong> {selectedSlot?.timeWindow}</p>
                                <p><strong>Address:</strong> {address}</p>
                                {landmark && <p><strong>Landmark:</strong> {landmark}</p>}
                                <p><strong>Pincode:</strong> {pincode}</p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <Button variant="outline" onClick={() => setStep(2)}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Button>
                            <Button
                                onClick={handleBooking}
                                disabled={loading || patientPhone.length !== 10}
                                className="flex-1"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Booking...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Confirm Booking
                                    </>
                                )}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
