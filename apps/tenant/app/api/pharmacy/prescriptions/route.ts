import { NextResponse } from "next/server";
import { getDbClient } from "@/lib/db-client";

export async function GET() {
    try {
        const prisma = await getDbClient();
        
        const prescriptions = await prisma.prescriptionOrder.findMany({
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    },
                },
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
                medications: true,
            },
            orderBy: {
                prescriptionDate: 'desc',
            },
        });

        return NextResponse.json(prescriptions);
    } catch (error) {
        console.error("Error fetching prescriptions:", error);
        return NextResponse.json(
            { error: "Failed to fetch prescriptions" },
            { status: 500 }
        );
    }
}