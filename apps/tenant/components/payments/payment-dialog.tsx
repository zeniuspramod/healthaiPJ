"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import {
    CreditCard,
    Smartphone,
    Building2,
    Wallet,
    QrCode,
    Banknote,
    Check,
    Loader2,
    AlertCircle,
    X,
    CheckCircle2,
    Shield,
    Lock,
} from "lucide-react"
import { cn } from "@/lib/utils"

type PaymentMethod =
    | "credit_card"
    | "debit_card"
    | "upi"
    | "net_banking"
    | "wallet"
    | "qr_scanner"
    | "cash"

type PaymentStatus = "idle" | "processing" | "success" | "failed"

interface PaymentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    orderId: string
    orderNumber: string
    orderType: "lab_order" | "imaging_order" | "pharmacy" | "consultation" | "other"
    amount: number
    patientName: string
    patientEmail?: string
    patientPhone?: string
    onPaymentSuccess: (paymentData: any) => void
    onPaymentFailed?: (error: string) => void
}

const PAYMENT_METHODS: {
    id: PaymentMethod
    label: string
    icon: React.ReactNode
    description: string
    category: "digital" | "cash"
}[] = [
        {
            id: "credit_card",
            label: "Credit Card",
            icon: <CreditCard className="h-5 w-5" />,
            description: "Visa, Mastercard, Amex",
            category: "digital",
        },
        {
            id: "debit_card",
            label: "Debit Card",
            icon: <CreditCard className="h-5 w-5" />,
            description: "All bank debit cards",
            category: "digital",
        },
        {
            id: "upi",
            label: "UPI",
            icon: <Smartphone className="h-5 w-5" />,
            description: "GPay, PhonePe, Paytm",
            category: "digital",
        },
        {
            id: "net_banking",
            label: "Net Banking",
            icon: <Building2 className="h-5 w-5" />,
            description: "All major banks",
            category: "digital",
        },
        {
            id: "wallet",
            label: "Wallet",
            icon: <Wallet className="h-5 w-5" />,
            description: "Digital wallets",
            category: "digital",
        },
        {
            id: "qr_scanner",
            label: "Scan & Pay",
            icon: <QrCode className="h-5 w-5" />,
            description: "Scan QR code",
            category: "digital",
        },
        {
            id: "cash",
            label: "Cash",
            icon: <Banknote className="h-5 w-5" />,
            description: "Pay at counter",
            category: "cash",
        },
    ]

export function PaymentDialog({
    open,
    onOpenChange,
    orderId,
    orderNumber,
    orderType,
    amount,
    patientName,
    patientEmail,
    patientPhone,
    onPaymentSuccess,
    onPaymentFailed,
}: PaymentDialogProps) {
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("upi")
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle")
    const [upiId, setUpiId] = useState("")
    const [cardNumber, setCardNumber] = useState("")
    const [cardExpiry, setCardExpiry] = useState("")
    const [cardCVV, setCardCVV] = useState("")
    const [cardName, setCardName] = useState("")
    const [cashReceived, setCashReceived] = useState("")
    const [transactionId, setTransactionId] = useState("")
    const [errorMessage, setErrorMessage] = useState("")
    const [qrCodeUrl, setQrCodeUrl] = useState("")

    const { toast } = useToast()

    // Reset state when dialog opens
    useEffect(() => {
        if (open) {
            setPaymentStatus("idle")
            setErrorMessage("")
            setSelectedMethod("upi")
            setUpiId("")
            setCardNumber("")
            setCardExpiry("")
            setCardCVV("")
            setCardName("")
            setCashReceived("")
        }
    }, [open])

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
        }).format(value)
    }

    const formatCardNumber = (value: string) => {
        const cleaned = value.replace(/\D/g, "")
        const formatted = cleaned.replace(/(\d{4})(?=\d)/g, "$1 ")
        return formatted.substring(0, 19) // Max 16 digits + 3 spaces
    }

    const formatExpiry = (value: string) => {
        const cleaned = value.replace(/\D/g, "")
        if (cleaned.length >= 2) {
            return cleaned.substring(0, 2) + "/" + cleaned.substring(2, 4)
        }
        return cleaned
    }

    const handleProcessPayment = async () => {
        setPaymentStatus("processing")
        setErrorMessage("")

        try {
            // Validate based on payment method
            if (selectedMethod === "upi" && !upiId) {
                throw new Error("Please enter UPI ID")
            }
            if (
                (selectedMethod === "credit_card" || selectedMethod === "debit_card") &&
                (!cardNumber || !cardExpiry || !cardCVV)
            ) {
                throw new Error("Please fill in all card details")
            }

            // For digital payments, create a payment order first
            if (selectedMethod !== "cash") {
                // Create Razorpay order (or mock order in demo mode)
                const orderResponse = await fetch("/api/payments/razorpay/create-order", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        amount: Math.round(amount * 100),
                        currency: "INR",
                        receipt: orderNumber,
                        notes: {
                            orderId,
                            orderType,
                            patientName,
                            paymentMethod: selectedMethod,
                        },
                    }),
                })

                if (!orderResponse.ok) {
                    throw new Error("Failed to create payment order")
                }

                const orderData = await orderResponse.json()

                // For demo mode or QR payments, simulate success
                if (orderData.demo_mode || selectedMethod === "qr_scanner") {
                    // Simulate payment processing
                    await new Promise((resolve) => setTimeout(resolve, 2000))

                    // Generate a demo transaction ID
                    const demoTransactionId = `TXN-${Date.now()}-${Math.random()
                        .toString(36)
                        .substring(7)
                        .toUpperCase()}`

                    setTransactionId(demoTransactionId)

                    // Record payment in database
                    const paymentResponse = await fetch(
                        `/api/laboratory/orders/${orderId}/payment`,
                        {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                method: selectedMethod,
                                provider: "razorpay",
                                transactionId: demoTransactionId,
                                gatewayOrderId: orderData.id,
                                gatewayPaymentId: `pay_demo_${Date.now()}`,
                                amount,
                                status: "completed",
                                metadata: {
                                    upiId: selectedMethod === "upi" ? upiId : undefined,
                                    demo: true,
                                },
                            }),
                        }
                    )

                    if (!paymentResponse.ok) {
                        throw new Error("Failed to record payment")
                    }

                    const paymentData = await paymentResponse.json()

                    setPaymentStatus("success")
                    toast({
                        title: "Payment Successful",
                        description: `Transaction ID: ${demoTransactionId}`,
                    })

                    setTimeout(() => {
                        onPaymentSuccess(paymentData)
                        onOpenChange(false)
                    }, 2000)

                    return
                }

                // For real Razorpay integration
                if (typeof window !== "undefined" && (window as any).Razorpay) {
                    const options = {
                        key: orderData.metadata?.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                        amount: orderData.amount,
                        currency: orderData.currency,
                        name: "ZeniusHealthAI",
                        description: `Payment for ${orderType.replace("_", " ")} - ${orderNumber}`,
                        order_id: orderData.id,
                        prefill: {
                            name: patientName,
                            email: patientEmail,
                            contact: patientPhone,
                        },
                        theme: {
                            color: "#FF6B35",
                        },
                        handler: async function (response: any) {
                            // Verify payment
                            const verifyResponse = await fetch("/api/payments/razorpay/verify", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_signature: response.razorpay_signature,
                                }),
                            })

                            const verifyData = await verifyResponse.json()

                            if (verifyData.verified) {
                                // Record payment
                                const paymentResponse = await fetch(
                                    `/api/laboratory/orders/${orderId}/payment`,
                                    {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                            method: selectedMethod,
                                            provider: "razorpay",
                                            transactionId: response.razorpay_payment_id,
                                            gatewayOrderId: response.razorpay_order_id,
                                            gatewayPaymentId: response.razorpay_payment_id,
                                            amount,
                                            status: "completed",
                                        }),
                                    }
                                )

                                const paymentData = await paymentResponse.json()
                                setTransactionId(response.razorpay_payment_id)
                                setPaymentStatus("success")
                                toast({
                                    title: "Payment Successful",
                                    description: `Transaction ID: ${response.razorpay_payment_id}`,
                                })

                                setTimeout(() => {
                                    onPaymentSuccess(paymentData)
                                    onOpenChange(false)
                                }, 2000)
                            } else {
                                throw new Error("Payment verification failed")
                            }
                        },
                        modal: {
                            ondismiss: function () {
                                setPaymentStatus("idle")
                            },
                        },
                    }

                    const razorpay = new (window as any).Razorpay(options)
                    razorpay.open()
                    return
                }

                // Fallback to demo mode
                await new Promise((resolve) => setTimeout(resolve, 2000))
                const demoTransactionId = `TXN-${Date.now()}`
                setTransactionId(demoTransactionId)
                setPaymentStatus("success")

            } else {
                // Cash payment
                if (!cashReceived || parseFloat(cashReceived) < amount) {
                    throw new Error(
                        `Insufficient cash. Required: ${formatCurrency(amount)}`
                    )
                }

                // Record cash payment
                const cashTransactionId = `CASH-${Date.now()}`
                const paymentResponse = await fetch(
                    `/api/laboratory/orders/${orderId}/payment`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            method: "cash",
                            provider: "manual",
                            transactionId: cashTransactionId,
                            amount,
                            status: "completed",
                            metadata: {
                                cashReceived: parseFloat(cashReceived),
                                change: parseFloat(cashReceived) - amount,
                            },
                        }),
                    }
                )

                if (!paymentResponse.ok) {
                    throw new Error("Failed to record payment")
                }

                const paymentData = await paymentResponse.json()
                setTransactionId(cashTransactionId)
                setPaymentStatus("success")
                toast({
                    title: "Payment Recorded",
                    description: `Change: ${formatCurrency(parseFloat(cashReceived) - amount)}`,
                })

                setTimeout(() => {
                    onPaymentSuccess(paymentData)
                    onOpenChange(false)
                }, 2000)
            }
        } catch (error) {
            console.error("Payment error:", error)
            setPaymentStatus("failed")
            const message = error instanceof Error ? error.message : "Payment failed"
            setErrorMessage(message)
            onPaymentFailed?.(message)
            toast({
                variant: "destructive",
                title: "Payment Failed",
                description: message,
            })
        }
    }

    const renderPaymentForm = () => {
        switch (selectedMethod) {
            case "credit_card":
            case "debit_card":
                return (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Card Number</Label>
                            <Input
                                placeholder="1234 5678 9012 3456"
                                value={cardNumber}
                                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                maxLength={19}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Expiry Date</Label>
                                <Input
                                    placeholder="MM/YY"
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                                    maxLength={5}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>CVV</Label>
                                <Input
                                    type="password"
                                    placeholder="***"
                                    value={cardCVV}
                                    onChange={(e) =>
                                        setCardCVV(e.target.value.replace(/\D/g, "").substring(0, 4))
                                    }
                                    maxLength={4}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Cardholder Name</Label>
                            <Input
                                placeholder="Name on card"
                                value={cardName}
                                onChange={(e) => setCardName(e.target.value)}
                            />
                        </div>
                    </div>
                )

            case "upi":
                return (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>UPI ID</Label>
                            <Input
                                placeholder="yourname@upi"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                            <Shield className="h-4 w-4" />
                            <span>Your payment is secured with 256-bit encryption</span>
                        </div>
                    </div>
                )

            case "qr_scanner":
                return (
                    <div className="space-y-4">
                        <div className="flex flex-col items-center justify-center p-8 bg-white rounded-lg border">
                            {/* Demo QR Code - Replace with actual generated QR */}
                            <div className="w-48 h-48 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center mb-4 relative overflow-hidden">
                                <div className="absolute inset-0 grid grid-cols-8 gap-0.5 p-4">
                                    {Array.from({ length: 64 }).map((_, i) => (
                                        <div
                                            key={i}
                                            className={cn(
                                                "aspect-square rounded-sm",
                                                Math.random() > 0.5 ? "bg-gray-900" : "bg-transparent"
                                            )}
                                        />
                                    ))}
                                </div>
                                <QrCode className="h-12 w-12 text-gray-400 absolute" />
                            </div>
                            <p className="text-sm text-muted-foreground text-center">
                                Scan this QR code with any UPI app to pay
                            </p>
                        </div>
                    </div>
                )

            case "net_banking":
                return (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            You will be redirected to your bank's website to complete the payment.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {["HDFC", "ICICI", "SBI", "Axis", "Kotak", "Other"].map((bank) => (
                                <Button
                                    key={bank}
                                    variant="outline"
                                    className="h-12 justify-start"
                                >
                                    <Building2 className="h-4 w-4 mr-2" />
                                    {bank}
                                </Button>
                            ))}
                        </div>
                    </div>
                )

            case "wallet":
                return (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2">
                            {["Paytm", "PhonePe", "Amazon Pay", "Freecharge"].map((wallet) => (
                                <Button
                                    key={wallet}
                                    variant="outline"
                                    className="h-12 justify-start"
                                >
                                    <Wallet className="h-4 w-4 mr-2" />
                                    {wallet}
                                </Button>
                            ))}
                        </div>
                    </div>
                )

            case "cash":
                return (
                    <div className="space-y-4">
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <div className="flex items-center gap-2 text-emerald-700 mb-2">
                                <Banknote className="h-5 w-5" />
                                <span className="font-medium">Cash Payment</span>
                            </div>
                            <p className="text-sm text-emerald-600">
                                Enter the cash amount received from the patient
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label>Cash Received</Label>
                            <Input
                                type="number"
                                placeholder="0.00"
                                value={cashReceived}
                                onChange={(e) => setCashReceived(e.target.value)}
                                className="text-lg font-semibold"
                            />
                        </div>
                        {cashReceived && parseFloat(cashReceived) >= amount && (
                            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                <p className="text-sm text-green-700">
                                    Change to return:{" "}
                                    <span className="font-bold">
                                        {formatCurrency(parseFloat(cashReceived) - amount)}
                                    </span>
                                </p>
                            </div>
                        )}
                    </div>
                )

            default:
                return null
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5 text-primary" />
                        Secure Payment
                    </DialogTitle>
                    <DialogDescription>
                        Complete payment for Order #{orderNumber}
                    </DialogDescription>
                </DialogHeader>

                {paymentStatus === "success" ? (
                    <div className="py-12 flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4 animate-in zoom-in duration-300">
                            <CheckCircle2 className="h-10 w-10 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-green-600 mb-2">
                            Payment Successful!
                        </h3>
                        <p className="text-muted-foreground mb-4">
                            Transaction ID: {transactionId}
                        </p>
                        <Badge variant="secondary" className="text-lg px-4 py-2">
                            {formatCurrency(amount)}
                        </Badge>
                    </div>
                ) : paymentStatus === "failed" ? (
                    <div className="py-12 flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
                            <X className="h-10 w-10 text-red-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-red-600 mb-2">
                            Payment Failed
                        </h3>
                        <p className="text-muted-foreground mb-4">{errorMessage}</p>
                        <Button
                            variant="outline"
                            onClick={() => setPaymentStatus("idle")}
                        >
                            Try Again
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Order Summary */}
                        <Card className="bg-muted/30">
                            <CardContent className="pt-4">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm text-muted-foreground">Patient</span>
                                    <span className="font-medium">{patientName}</span>
                                </div>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm text-muted-foreground">Order</span>
                                    <span className="font-medium">{orderNumber}</span>
                                </div>
                                <Separator className="my-3" />
                                <div className="flex justify-between items-center text-lg">
                                    <span className="font-semibold">Amount to Pay</span>
                                    <span className="font-bold text-primary">
                                        {formatCurrency(amount)}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Payment Methods */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">Select Payment Method</Label>
                            <Tabs defaultValue="digital" className="w-full">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="digital">Digital Payment</TabsTrigger>
                                    <TabsTrigger value="cash">Cash</TabsTrigger>
                                </TabsList>

                                <TabsContent value="digital" className="space-y-4 mt-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {PAYMENT_METHODS.filter((m) => m.category === "digital").map(
                                            (method) => (
                                                <Card
                                                    key={method.id}
                                                    className={cn(
                                                        "cursor-pointer transition-all hover:border-primary/50",
                                                        selectedMethod === method.id &&
                                                        "border-primary bg-primary/5 ring-1 ring-primary"
                                                    )}
                                                    onClick={() => setSelectedMethod(method.id)}
                                                >
                                                    <CardContent className="p-3 flex flex-col items-center text-center">
                                                        <div
                                                            className={cn(
                                                                "w-10 h-10 rounded-full flex items-center justify-center mb-2",
                                                                selectedMethod === method.id
                                                                    ? "bg-primary text-white"
                                                                    : "bg-muted"
                                                            )}
                                                        >
                                                            {method.icon}
                                                        </div>
                                                        <span className="text-sm font-medium">
                                                            {method.label}
                                                        </span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {method.description}
                                                        </span>
                                                    </CardContent>
                                                </Card>
                                            )
                                        )}
                                    </div>
                                </TabsContent>

                                <TabsContent value="cash" className="space-y-4 mt-4">
                                    <Card
                                        className={cn(
                                            "cursor-pointer transition-all hover:border-primary/50",
                                            selectedMethod === "cash" &&
                                            "border-primary bg-primary/5 ring-1 ring-primary"
                                        )}
                                        onClick={() => setSelectedMethod("cash")}
                                    >
                                        <CardContent className="p-4 flex items-center gap-4">
                                            <div
                                                className={cn(
                                                    "w-12 h-12 rounded-full flex items-center justify-center",
                                                    selectedMethod === "cash"
                                                        ? "bg-primary text-white"
                                                        : "bg-muted"
                                                )}
                                            >
                                                <Banknote className="h-6 w-6" />
                                            </div>
                                            <div>
                                                <span className="font-medium">Cash Payment</span>
                                                <p className="text-sm text-muted-foreground">
                                                    Record cash payment at the counter
                                                </p>
                                            </div>
                                            {selectedMethod === "cash" && (
                                                <Check className="h-5 w-5 text-primary ml-auto" />
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                            </Tabs>

                            {/* Payment Form */}
                            <div className="pt-2">{renderPaymentForm()}</div>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={paymentStatus === "processing"}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleProcessPayment}
                                disabled={paymentStatus === "processing"}
                                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 gap-2"
                            >
                                {paymentStatus === "processing" ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Lock className="h-4 w-4" />
                                        Pay {formatCurrency(amount)}
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
