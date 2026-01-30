import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

// GET /api/laboratory/imaging/generate-report - Generate PDF report for imaging order
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const imagingOrderId = searchParams.get("imagingOrderId")

        if (!imagingOrderId) {
            return NextResponse.json({ error: "Imaging order ID is required" }, { status: 400 })
        }

        const prisma = await getDbClient()

        // Fetch imaging order with all related data
        const imagingOrder = await prisma.imagingOrder.findFirst({
            where: {
                id: imagingOrderId,
                tenantId: session.user.tenantId
            },
            include: {
                patient: true,
                doctor: true,
                // Note: attachments relation doesn't exist in imagingOrder model
                // attachments: {
                //     orderBy: {
                //         uploadedAt: 'asc'
                //     }
                // }
            }
        })

        if (!imagingOrder) {
            return NextResponse.json({ error: "Imaging order not found" }, { status: 404 })
        }

        // Generate PDF
        const doc = new jsPDF()
        const pageWidth = doc.internal.pageSize.getWidth()
        const pageHeight = doc.internal.pageSize.getHeight()
        let yPosition = 20

        // Helper function to add new page if needed
        const checkPageBreak = (requiredSpace: number) => {
            if (yPosition + requiredSpace > pageHeight - 20) {
                doc.addPage()
                yPosition = 20
                return true
            }
            return false
        }

        // Header
        doc.setFontSize(20)
        doc.setFont("helvetica", "bold")
        doc.text("DIAGNOSTIC IMAGING REPORT", pageWidth / 2, yPosition, { align: "center" })
        yPosition += 15

        // Order Information
        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")
        doc.text(`Order Number: ${imagingOrder.orderNumber}`, 20, yPosition)
        yPosition += 7
        doc.text(`Order Date: ${new Date(imagingOrder.orderDate).toLocaleDateString()}`, 20, yPosition)
        yPosition += 7
        if (imagingOrder.completedDate) {
            doc.text(`Completed Date: ${new Date(imagingOrder.completedDate).toLocaleDateString()}`, 20, yPosition)
            yPosition += 7
        }
        yPosition += 5

        // Patient Information Section
        checkPageBreak(40)
        doc.setFontSize(12)
        doc.setFont("helvetica", "bold")
        doc.text("PATIENT INFORMATION", 20, yPosition)
        yPosition += 8

        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")

        const patientInfo = [
            ["Name", `${imagingOrder.patient.firstName} ${imagingOrder.patient.lastName}`],
            ["Date of Birth", new Date(imagingOrder.patient.dateOfBirth).toLocaleDateString()],
            ["Gender", imagingOrder.patient.gender],
            ["Contact", imagingOrder.patient.phone || "N/A"],
        ]

        autoTable(doc, {
            startY: yPosition,
            head: [],
            body: patientInfo,
            theme: 'plain',
            styles: { fontSize: 10 },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 40 },
                1: { cellWidth: 'auto' }
            },
            margin: { left: 20 }
        })

        yPosition = (doc as any).lastAutoTable.finalY + 10

        // Examination Details
        checkPageBreak(40)
        doc.setFontSize(12)
        doc.setFont("helvetica", "bold")
        doc.text("EXAMINATION DETAILS", 20, yPosition)
        yPosition += 8

        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")

        const examInfo = [
            ["Imaging Type", imagingOrder.imagingType.replace('-', ' ').toUpperCase()],
            ["Body Part", imagingOrder.bodyPart],
            ["Priority", imagingOrder.priority.toUpperCase()],
            ["Ordered By", `Dr. ${imagingOrder.doctor.firstName} ${imagingOrder.doctor.lastName}`],
        ]

        autoTable(doc, {
            startY: yPosition,
            head: [],
            body: examInfo,
            theme: 'plain',
            styles: { fontSize: 10 },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 40 },
                1: { cellWidth: 'auto' }
            },
            margin: { left: 20 }
        })

        yPosition = (doc as any).lastAutoTable.finalY + 10

        // Clinical Indication
        checkPageBreak(30)
        doc.setFontSize(12)
        doc.setFont("helvetica", "bold")
        doc.text("CLINICAL INDICATION", 20, yPosition)
        yPosition += 8

        doc.setFontSize(10)
        doc.setFont("helvetica", "normal")
        const indicationLines = doc.splitTextToSize(imagingOrder.clinicalIndication, pageWidth - 40)
        doc.text(indicationLines, 20, yPosition)
        yPosition += (indicationLines.length * 5) + 10

        // Findings (if available)
        if (imagingOrder.findings) {
            checkPageBreak(30)
            doc.setFontSize(12)
            doc.setFont("helvetica", "bold")
            doc.text("FINDINGS", 20, yPosition)
            yPosition += 8

            doc.setFontSize(10)
            doc.setFont("helvetica", "normal")
            const findingsLines = doc.splitTextToSize(imagingOrder.findings, pageWidth - 40)
            doc.text(findingsLines, 20, yPosition)
            yPosition += (findingsLines.length * 5) + 10
        }

        // Impression (if available)
        if (imagingOrder.impression) {
            checkPageBreak(30)
            doc.setFontSize(12)
            doc.setFont("helvetica", "bold")
            doc.text("IMPRESSION", 20, yPosition)
            yPosition += 8

            doc.setFontSize(10)
            doc.setFont("helvetica", "normal")
            const impressionLines = doc.splitTextToSize(imagingOrder.impression, pageWidth - 40)
            doc.text(impressionLines, 20, yPosition)
            yPosition += (impressionLines.length * 5) + 10
        }

        // Images Section
        // Note: attachments relation doesn't exist in imagingOrder model
        // if (imagingOrder.attachments.length > 0) {
        //     checkPageBreak(30)
        //     doc.setFontSize(12)
        //     doc.setFont("helvetica", "bold")
        //     doc.text("IMAGING STUDIES", 20, yPosition)
        //     yPosition += 8

        //     doc.setFontSize(9)
        //     doc.setFont("helvetica", "italic")
        //     doc.text(`${imagingOrder.attachments.length} image(s) attached`, 20, yPosition)
        //     yPosition += 10

        //     // Add images to PDF
        //     for (let i = 0; i < imagingOrder.attachments.length; i++) {
        //         const attachment = imagingOrder.attachments[i]

        //         // Only add images, skip PDFs
        //         if (attachment.fileType.startsWith('image/')) {
        //             checkPageBreak(100)

        //             try {
        //                 // Add image caption
        //                 doc.setFontSize(9)
        //                 doc.setFont("helvetica", "normal")
        //                 doc.text(`Image ${i + 1}: ${attachment.fileName}`, 20, yPosition)
        //                 yPosition += 5

        //                 // Add image (scaled to fit)
        //                 const imgWidth = pageWidth - 40
        //                 const imgHeight = 100 // Fixed height, adjust as needed

        //                 doc.addImage(
        //                     attachment.fileData,
        //                     attachment.fileType.split('/')[1].toUpperCase(),
        //                     20,
        //                     yPosition,
        //                     imgWidth,
        //                     imgHeight,
        //                     undefined,
        //                     'FAST'
        //                 )

        //                 yPosition += imgHeight + 10
        //             } catch (error) {
        //                 console.error(`Error adding image ${i + 1}:`, error)
        //                 doc.setFontSize(9)
        //                 doc.setFont("helvetica", "italic")
        //                 doc.text(`[Image could not be embedded: ${attachment.fileName}]`, 20, yPosition)
        //                 yPosition += 10
        //             }
        //         }
        //     }
        // }

        // Footer on last page
        const totalPages = doc.getNumberOfPages()
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i)
            doc.setFontSize(8)
            doc.setFont("helvetica", "normal")
            doc.text(
                `Page ${i} of ${totalPages}`,
                pageWidth / 2,
                pageHeight - 10,
                { align: "center" }
            )
            doc.text(
                `Generated on ${new Date().toLocaleString()}`,
                pageWidth - 20,
                pageHeight - 10,
                { align: "right" }
            )
        }

        // Generate PDF buffer
        const pdfBuffer = Buffer.from(doc.output('arraybuffer'))

        // Return PDF as downloadable file
        return new NextResponse(pdfBuffer, {
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="Imaging_Report_${imagingOrder.orderNumber}.pdf"`,
            },
        })

    } catch (error) {
        console.error("Error generating imaging report:", error)
        return NextResponse.json({ error: "Failed to generate report" }, { status: 500 })
    }
}
