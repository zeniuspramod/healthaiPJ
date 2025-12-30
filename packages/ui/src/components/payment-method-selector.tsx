
import * as React from "react"
import { CreditCard, Banknote, QrCode } from "lucide-react"
import { cn } from "../lib/utils"
import { Label } from "./label"
import { RadioGroup, RadioGroupItem } from "./radio-group"

export type PaymentMethod = "CASH" | "CARD" | "UPI"

interface PaymentMethodSelectorProps {
    value: PaymentMethod
    onChange: (value: PaymentMethod) => void
    className?: string
}

export function PaymentMethodSelector({ value, onChange, className }: PaymentMethodSelectorProps) {
    return (
        <div className={cn("grid gap-4", className)}>
            <RadioGroup
                defaultValue={value}
                onValueChange={(v) => onChange(v as PaymentMethod)}
                className="grid grid-cols-3 gap-4"
            >
                <div>
                    <RadioGroupItem value="CASH" id="cash" className="peer sr-only" />
                    <Label
                        htmlFor="cash"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                    >
                        <Banknote className="mb-3 h-6 w-6" />
                        Cash
                    </Label>
                </div>
                <div>
                    <RadioGroupItem value="CARD" id="card" className="peer sr-only" />
                    <Label
                        htmlFor="card"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                    >
                        <CreditCard className="mb-3 h-6 w-6" />
                        Card
                    </Label>
                </div>
                <div>
                    <RadioGroupItem value="UPI" id="upi" className="peer sr-only" />
                    <Label
                        htmlFor="upi"
                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                    >
                        <QrCode className="mb-3 h-6 w-6" />
                        UPI
                    </Label>
                </div>
            </RadioGroup>
        </div>
    )
}
