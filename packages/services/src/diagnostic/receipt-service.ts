import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

interface ReceiptData {
    receiptNumber: string
    date: Date
    tenantName: string
    tenantAddress?: string
    tenantPhone?: string
    tenantEmail?: string
    patientName: string
    patientPhone: string
    items: Array<{
        name: string
        quantity: number
        price: number
        amount: number
    }>
    subtotal: number
    discount: number
    gstAmount: number
    total: number
    paymentMethod: string
    transactionId?: string
}

export class ReceiptService {
    static async generateReceipt(data: ReceiptData): Promise<string> {
        const doc = new jsPDF()

        // Header
        doc.setFontSize(20)
        doc.setFont("helvetica", "bold")
        doc.text(data.tenantName, 105, 20, { align: "center" })

        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")
        if (data.tenantAddress) {
            doc.text(data.tenantAddress, 105, 28, { align: "center" })
        }
        if (data.tenantPhone || data.tenantEmail) {
            const contact = [data.tenantPhone, data.tenantEmail].filter(Boolean).join(" | ")
            doc.text(contact, 105, 34, { align: "center" })
        }

        // Receipt Title
        doc.setFontSize(16)
        doc.setFont("helvetica", "bold")
        doc.text("RECEIPT", 105, 45, { align: "center" })

        // Receipt Info
        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")
        doc.text(`Receipt No: ${data.receiptNumber}`, 20, 55)
        doc.text(`Date: ${data.date.toLocaleDateString('en-IN')}`, 150, 55)

        // Patient Info
        doc.setFont("helvetica", "bold")
        doc.text("Patient Details:", 20, 65)
        doc.setFont("helvetica", "normal")
        doc.text(`Name: ${data.patientName}`, 20, 72)
        doc.text(`Phone: ${data.patientPhone}`, 20, 79)

        // Items Table
        const tableData = data.items.map(item => [
            item.name,
            item.quantity.toString(),
            `₹${item.price.toFixed(2)}`,
            `₹${item.amount.toFixed(2)}`
        ])

        autoTable(doc, {
            startY: 90,
            head: [['Description', 'Qty', 'Rate', 'Amount']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185], textColor: 255 },
            styles: { fontSize: 10 },
            columnStyles: {
                0: { cellWidth: 80 },
                1: { cellWidth: 20, halign: 'center' },
                2: { cellWidth: 40, halign: 'right' },
                3: { cellWidth: 40, halign: 'right' }
            }
        })

        // Get final Y position after table
        const finalY = (doc as any).lastAutoTable.finalY + 10

        // Totals
        const totalsX = 130
        doc.setFont("helvetica", "normal")
        doc.text("Subtotal:", totalsX, finalY)
        doc.text(`₹${data.subtotal.toFixed(2)}`, 190, finalY, { align: "right" })

        if (data.discount > 0) {
            doc.text("Discount:", totalsX, finalY + 7)
            doc.text(`-₹${data.discount.toFixed(2)}`, 190, finalY + 7, { align: "right" })
        }

        doc.text("GST:", totalsX, finalY + (data.discount > 0 ? 14 : 7))
        doc.text(`₹${data.gstAmount.toFixed(2)}`, 190, finalY + (data.discount > 0 ? 14 : 7), { align: "right" })

        // Total
        doc.setFont("helvetica", "bold")
        doc.setFontSize(12)
        const totalY = finalY + (data.discount > 0 ? 21 : 14)
        doc.text("Total:", totalsX, totalY)
        doc.text(`₹${data.total.toFixed(2)}`, 190, totalY, { align: "right" })

        // Payment Info
        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")
        doc.text(`Payment Method: ${data.paymentMethod}`, 20, totalY + 10)
        if (data.transactionId) {
            doc.text(`Transaction ID: ${data.transactionId}`, 20, totalY + 17)
        }

        // Footer
        doc.setFontSize(8)
        doc.setFont("helvetica", "italic")
        doc.text("Thank you for choosing our services!", 105, 280, { align: "center" })
        doc.text("This is a computer-generated receipt and does not require a signature.", 105, 285, { align: "center" })

        // Generate PDF as base64
        const pdfBase64 = doc.output('dataurlstring')
        return pdfBase64
    }

    static async generateAndSave(data: ReceiptData): Promise<{ url: string; base64: string }> {
        const base64 = await this.generateReceipt(data)

        // In production, upload to cloud storage (S3, Azure Blob, etc.)
        // For now, return the base64 data URL
        const url = base64

        return { url, base64 }
    }
}
