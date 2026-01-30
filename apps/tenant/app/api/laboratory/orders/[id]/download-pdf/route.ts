import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { formatDate } from "@/lib/utils/date-utils"

// GET /api/laboratory/orders/[id]/download-pdf - Generate PDF report
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient()

        // Fetch order with results
        const order = await db.labOrder.findUnique({
            where: { id },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                results: {
                    include: {
                        resultItems: true,
                    },
                },
            },
        })

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 })
        }

        if (order.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Fetch tenant configuration for hospital name
        const tenantConfig = await db.tenantConfig.findUnique({
            where: { tenantId: order.tenantId },
        })

        const hospitalName = tenantConfig?.tenantName || "Healthcare Facility"

        // Generate HTML for PDF
        const html = generateResultHTML(order, hospitalName)

        // Return HTML that will be converted to PDF on client side
        return new NextResponse(html, {
            headers: {
                'Content-Type': 'text/html',
                'Content-Disposition': `inline; filename="lab-results-${order.orderNumber}.html"`,
            },
        })
    } catch (error) {
        console.error("Error generating PDF:", error)
        return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 })
    }
}

function generateResultHTML(order: any, hospitalName: string): string {
    const getFlagColor = (flag: string) => {
        switch (flag) {
            case "normal":
                return "#16a34a"
            case "abnormal":
                return "#ca8a04"
            case "critical-low":
            case "critical-high":
                return "#dc2626"
            default:
                return "#6b7280"
        }
    }

    // Zenius HealthAI logo as base64 SVG (matching portal branding)
    const healthAILogo = `data:image/svg+xml;base64,${Buffer.from(`
        <svg width="200" height="60" viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#1E3A5F;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#3b82f6;stop-opacity:1" />
                </linearGradient>
            </defs>
            <!-- Medical Cross with Pulse -->
            <g transform="translate(10, 15)">
                <rect x="6" y="0" width="8" height="30" fill="url(#gradient)" rx="2"/>
                <rect x="0" y="11" width="20" height="8" fill="url(#gradient)" rx="2"/>
                <!-- Pulse line overlay -->
                <path d="M 2 15 L 6 15 L 8 10 L 10 20 L 12 15 L 18 15" stroke="#ffffff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.8"/>
            </g>
            <!-- Zenius Text -->
            <text x="40" y="28" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#1E3A5F">Zenius</text>
            <!-- HealthAI Text with gradient -->
            <text x="40" y="48" font-family="Arial, sans-serif" font-size="22" font-weight="800" fill="url(#gradient)">Health</text>
            <text x="115" y="48" font-family="Arial, sans-serif" font-size="22" font-weight="800" fill="#3b82f6">AI</text>
            <!-- Tagline -->
            <text x="40" y="56" font-family="Arial, sans-serif" font-size="8" fill="#6b7280" letter-spacing="0.5">HEALTHCARE PLATFORM</text>
        </svg>
    `).toString('base64')}`

    let resultsHTML = ''
    
    if (order.results && order.results.length > 0) {
        order.results.forEach((result: any) => {
            resultsHTML += `
                <div style="margin-bottom: 30px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; page-break-inside: avoid;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <h3 style="margin: 0; font-size: 18px; font-weight: 600;">${result.testName}</h3>
                        ${result.criticalValues ? '<span style="background: #dc2626; color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600;">⚠ CRITICAL</span>' : ''}
                    </div>
                    
                    <p style="color: #6b7280; font-size: 14px; margin-bottom: 15px;">
                        Reported by: ${result.reportedBy} on ${formatDate(result.reportedDate)}
                    </p>
                    
                    ${result.resultItems && result.resultItems.length > 0 ? `
                        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
                            <thead>
                                <tr style="background: #f3f4f6;">
                                    <th style="text-align: left; padding: 12px; border: 1px solid #e5e7eb; font-weight: 600;">Parameter</th>
                                    <th style="text-align: left; padding: 12px; border: 1px solid #e5e7eb; font-weight: 600;">Value</th>
                                    <th style="text-align: left; padding: 12px; border: 1px solid #e5e7eb; font-weight: 600;">Unit</th>
                                    <th style="text-align: left; padding: 12px; border: 1px solid #e5e7eb; font-weight: 600;">Normal Range</th>
                                    <th style="text-align: left; padding: 12px; border: 1px solid #e5e7eb; font-weight: 600;">Flag</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${result.resultItems.map((item: any) => `
                                    <tr>
                                        <td style="padding: 12px; border: 1px solid #e5e7eb; font-weight: 500;">${item.parameter}</td>
                                        <td style="padding: 12px; border: 1px solid #e5e7eb;">${item.value}</td>
                                        <td style="padding: 12px; border: 1px solid #e5e7eb; color: #6b7280;">${item.unit || '-'}</td>
                                        <td style="padding: 12px; border: 1px solid #e5e7eb; color: #6b7280;">${item.normalRange || '-'}</td>
                                        <td style="padding: 12px; border: 1px solid #e5e7eb;">
                                            <span style="color: ${getFlagColor(item.flag)}; font-weight: 500; text-transform: capitalize;">
                                                ${item.flag || 'normal'}
                                            </span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    ` : ''}
                    
                    ${result.interpretation ? `
                        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 15px; margin-top: 15px;">
                            <p style="margin: 0 0 8px 0; font-weight: 600; color: #1e40af;">Interpretation:</p>
                            <p style="margin: 0; color: #1e3a8a; line-height: 1.6;">${result.interpretation}</p>
                        </div>
                    ` : ''}
                </div>
            `
        })
    } else {
        resultsHTML = '<p style="text-align: center; color: #6b7280; padding: 40px;">No results available</p>'
    }

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Lab Results - ${order.orderNumber}</title>
            <style>
                @media print {
                    body { margin: 0; }
                    .no-print { display: none; }
                    @page { margin: 1cm; }
                }
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                    line-height: 1.6;
                    color: #1f2937;
                    max-width: 900px;
                    margin: 0 auto;
                    padding: 40px 20px;
                }
            </style>
        </head>
        <body>
            <!-- Header with Logo and Hospital Name -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #1E3A5F;">
                <div>
                    <img src="${healthAILogo}" alt="Zenius HealthAI Logo" style="height: 60px; margin-bottom: 10px;">
                    <h2 style="margin: 0; color: #1E3A5F; font-size: 24px; font-weight: 700;">${hospitalName}</h2>
                </div>
                <div style="text-align: right;">
                    <h1 style="margin: 0 0 5px 0; color: #1E3A5F; font-size: 28px; font-weight: 700;">Laboratory Report</h1>
                    <p style="margin: 0; color: #6b7280; font-size: 14px;">Order #${order.orderNumber}</p>
                </div>
            </div>
            
            <!-- Patient Information -->
            <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                <h2 style="margin: 0 0 15px 0; font-size: 20px; color: #1E3A5F; border-bottom: 2px solid #1E3A5F; padding-bottom: 10px;">Patient Information</h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <p style="margin: 0; color: #6b7280; font-size: 14px;">Patient Name</p>
                        <p style="margin: 5px 0 0 0; font-weight: 600; font-size: 16px;">${order.patient?.firstName} ${order.patient?.lastName}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #6b7280; font-size: 14px;">Medical Record Number</p>
                        <p style="margin: 5px 0 0 0; font-weight: 600; font-size: 16px;">${order.patient?.mrn}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #6b7280; font-size: 14px;">Test Name</p>
                        <p style="margin: 5px 0 0 0; font-weight: 600; font-size: 16px;">${order.testName}</p>
                    </div>
                    <div>
                        <p style="margin: 0; color: #6b7280; font-size: 14px;">Result Date</p>
                        <p style="margin: 5px 0 0 0; font-weight: 600; font-size: 16px;">${order.resultDate ? formatDate(order.resultDate) : 'N/A'}</p>
                    </div>
                    ${order.doctor ? `
                    <div>
                        <p style="margin: 0; color: #6b7280; font-size: 14px;">Ordered By</p>
                        <p style="margin: 5px 0 0 0; font-weight: 600; font-size: 16px;">Dr. ${order.doctor.firstName} ${order.doctor.lastName}</p>
                    </div>
                    ` : ''}
                </div>
            </div>
            
            <!-- Results -->
            <div>
                <h2 style="margin: 0 0 20px 0; font-size: 20px; color: #1E3A5F; border-bottom: 2px solid #1E3A5F; padding-bottom: 10px;">Test Results</h2>
                ${resultsHTML}
            </div>
            
            <!-- Footer -->
            <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 20px;">
                    <div style="flex: 1;">
                        <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 12px;">Report Generated</p>
                        <p style="margin: 0; font-weight: 600; font-size: 14px;">${formatDate(new Date())}</p>
                    </div>
                    <div style="flex: 1; text-align: right;">
                        <p style="margin: 0 0 5px 0; color: #6b7280; font-size: 12px;">Authorized Signature</p>
                        <div style="border-top: 1px solid #9ca3af; width: 200px; margin-left: auto; margin-top: 30px;"></div>
                    </div>
                </div>
                <div style="text-align: center; color: #6b7280; font-size: 11px; padding: 15px; background: #f9fafb; border-radius: 6px;">
                    <p style="margin: 0 0 5px 0;">This is a computer-generated report and is valid without signature.</p>
                    <p style="margin: 0;">For any queries, please contact ${hospitalName}</p>
                </div>
            </div>
            
            <!-- Print Button -->
            <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()" style="background: linear-gradient(135deg, #1E3A5F 0%, #3b82f6 100%); color: white; border: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 6px rgba(30, 58, 95, 0.3); transition: all 0.3s;">
                    🖨️ Print / Save as PDF
                </button>
            </div>
        </body>
        </html>
    `
}
