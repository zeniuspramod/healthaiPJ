
import * as React from "react"
import { cn } from "../lib/utils"

interface ReceiptItem {
    name: string
    price: number
    quantity: number
}

interface ReceiptProps {
    tenantName: string
    tenantAddress?: string
    tenantPhone?: string
    patientName: string
    patientId: string
    receiptNumber: string
    date: string
    items: ReceiptItem[]
    totalAmount: number
    discountAmount?: number
    paidAmount: number
    balanceAmount: number
    paymentMethod: string
    className?: string
}

export const ReceiptTemplate = React.forwardRef<HTMLDivElement, ReceiptProps>(({
    tenantName,
    tenantAddress,
    tenantPhone,
    patientName,
    patientId,
    receiptNumber,
    date,
    items,
    totalAmount,
    discountAmount = 0,
    paidAmount,
    balanceAmount,
    paymentMethod,
    className
}, ref) => {
    return (
        <div ref={ref} className={cn("w-[400px] bg-white text-black p-8 font-mono text-sm", className)}>
            {/* Header */}
            <div className="text-center mb-6 border-b pb-4">
                <h1 className="text-xl font-bold mb-2">{tenantName}</h1>
                {tenantAddress && <p className="text-xs">{tenantAddress}</p>}
                {tenantPhone && <p className="text-xs">Phone: {tenantPhone}</p>}
            </div>

            {/* Meta */}
            <div className="flex justify-between mb-4 text-xs">
                <div>
                    <p>Receipt #: {receiptNumber}</p>
                    <p>Date: {date}</p>
                </div>
                <div className="text-right">
                    <p>Patient: {patientName}</p>
                    <p>ID: {patientId}</p>
                </div>
            </div>

            {/* Items */}
            <div className="mb-4">
                <div className="flex justify-between border-b border-black pb-1 mb-2 font-bold">
                    <span>Description</span>
                    <span>Amt</span>
                </div>
                {items.map((item, i) => (
                    <div key={i} className="flex justify-between mb-1">
                        <span>{item.name}</span>
                        <span>{item.price.toFixed(2)}</span>
                    </div>
                ))}
            </div>

            {/* Totals */}
            <div className="border-t border-black pt-2 space-y-1">
                <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{(totalAmount + discountAmount).toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                    <div className="flex justify-between text-xs">
                        <span>Discount:</span>
                        <span>-{discountAmount.toFixed(2)}</span>
                    </div>
                )}
                <div className="flex justify-between font-bold text-lg border-y border-black py-1 my-2">
                    <span>Total:</span>
                    <span>{totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Paid ({paymentMethod}):</span>
                    <span>{paidAmount.toFixed(2)}</span>
                </div>
                {balanceAmount > 0 && (
                    <div className="flex justify-between font-bold">
                        <span>Balance Due:</span>
                        <span>{balanceAmount.toFixed(2)}</span>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="mt-8 text-center text-xs">
                <p>Thank you for your visit!</p>
                <p>Get well soon.</p>
            </div>
        </div>
    )
})

ReceiptTemplate.displayName = "ReceiptTemplate"
