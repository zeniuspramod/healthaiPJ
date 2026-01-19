"use client"

import { useState, useEffect } from "react"
import { Input, Label, Button, Textarea } from "@healthai/ui"
import { MapPin, Edit2, Check } from "lucide-react"

interface AddressConfirmationProps {
    patient: any
    onConfirm: (address: {
        addressLine1: string
        city: string
        state: string
        pincode: string
        landmark?: string
    }) => void
}

export function AddressConfirmation({ patient, onConfirm }: AddressConfirmationProps) {
    const [isEditing, setIsEditing] = useState(false)
    const [address, setAddress] = useState({
        addressLine1: patient?.addressLine1 || patient?.address || '',
        city: patient?.city || '',
        state: patient?.state || '',
        pincode: patient?.pincode || '',
        landmark: ''
    })

    useEffect(() => {
        if (patient) {
            const newAddress = {
                addressLine1: patient.addressLine1 || patient.address || '',
                city: patient.city || '',
                state: patient.state || '',
                pincode: patient.pincode || '',
                landmark: ''
            }
            setAddress(newAddress)
        }
    }, [patient])

    const handleConfirm = () => {
        onConfirm(address)
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Collection Address
                </h3>
                {!isEditing && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(true)}
                    >
                        <Edit2 className="mr-2 h-4 w-4" />
                        Edit Address
                    </Button>
                )}
            </div>

            {isEditing ? (
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="addressLine1">Address Line 1 *</Label>
                        <Textarea
                            id="addressLine1"
                            value={address.addressLine1}
                            onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })}
                            placeholder="House/Flat No., Building Name, Street"
                            rows={2}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="city">City *</Label>
                            <Input
                                id="city"
                                value={address.city}
                                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="state">State *</Label>
                            <Input
                                id="state"
                                value={address.state}
                                onChange={(e) => setAddress({ ...address, state: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="pincode">Pincode *</Label>
                            <Input
                                id="pincode"
                                value={address.pincode}
                                onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                                maxLength={6}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="landmark">Landmark (Optional)</Label>
                            <Input
                                id="landmark"
                                value={address.landmark}
                                onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                                placeholder="Near..."
                            />
                        </div>
                    </div>

                    <Button
                        onClick={() => setIsEditing(false)}
                        className="w-full"
                    >
                        <Check className="mr-2 h-4 w-4" />
                        Save Address
                    </Button>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="bg-muted p-4 rounded-lg space-y-2">
                        <p className="font-medium">{address.addressLine1}</p>
                        <p className="text-sm text-muted-foreground">
                            {address.city}, {address.state} - {address.pincode}
                        </p>
                        {address.landmark && (
                            <p className="text-sm text-muted-foreground">
                                Landmark: {address.landmark}
                            </p>
                        )}
                    </div>

                    <Button
                        onClick={handleConfirm}
                        className="w-full"
                        disabled={!address.addressLine1 || !address.city || !address.state || !address.pincode}
                    >
                        <Check className="mr-2 h-4 w-4" />
                        Confirm Address
                    </Button>
                </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-900">
                    <strong>Note:</strong> Sample will be collected from this address.
                    Please ensure someone is available at the time of collection.
                </p>
            </div>
        </div>
    )
}
