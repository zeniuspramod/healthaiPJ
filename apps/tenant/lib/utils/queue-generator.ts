/**
 * Queue Number Generation Utility for Outpatient Visits
 * 
 * This utility generates queue numbers with daily reset and priority-based positioning.
 * Queue numbers are calculated based on visit type and priority to ensure emergency
 * cases are seen first while maintaining order within each priority level.
 * 
 * Priority Levels:
 * - Emergency: Priority 1 (Queue 1-999)
 * - New: Priority 2 (Queue 1000-1999)
 * - Follow-up: Priority 3 (Queue 2000-2999)
 */

import { getDbClient } from "@/lib/db-client";

/**
 * Visit type priority mapping
 * Lower numbers = higher priority (seen first)
 */
const VISIT_TYPE_PRIORITY = {
  emergency: 1,
  new: 2,
  "follow-up": 3,
} as const;

/**
 * Queue number ranges by priority
 * Each priority level gets a 1000-number range
 */
const QUEUE_RANGES = {
  1: { start: 1, end: 999 },      // Emergency
  2: { start: 1000, end: 1999 },  // New
  3: { start: 2000, end: 2999 },  // Follow-up
} as const;

type VisitType = keyof typeof VISIT_TYPE_PRIORITY;

/**
 * Get the priority level for a visit type
 */
function getVisitPriority(visitType: string): number {
  const normalizedType = visitType.toLowerCase() as VisitType;
  return VISIT_TYPE_PRIORITY[normalizedType] || VISIT_TYPE_PRIORITY["follow-up"];
}

/**
 * Get the queue number range for a priority level
 */
function getQueueRange(priority: number): { start: number; end: number } {
  return QUEUE_RANGES[priority as keyof typeof QUEUE_RANGES] || QUEUE_RANGES[3];
}

/**
 * Generate the next queue number for an outpatient visit
 * 
 * @param tenantId - The tenant ID
 * @param visitDate - The date of the visit
 * @param visitType - The type of visit (emergency, new, follow-up)
 * @returns The next available queue number for the given priority
 */
export async function generateQueueNumber(
  tenantId: string,
  visitDate: Date,
  visitType: string
): Promise<number> {
  const db = await getDbClient();
  // Get priority for this visit type
  const priority = getVisitPriority(visitType);
  const range = getQueueRange(priority);

  // Define start and end of the day for the visit date
  const startOfDay = new Date(visitDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(visitDate);
  endOfDay.setHours(23, 59, 59, 999);

  // Find the highest queue number in this priority range for today
  const lastVisit = await db.outpatientVisit.findFirst({
    where: {
      tenantId,
      visitDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
      queueNumber: {
        gte: range.start,
        lte: range.end,
      },
    },
    orderBy: {
      queueNumber: "desc",
    },
  });

  // If no visits in this range yet, start at the beginning of the range
  if (!lastVisit) {
    return range.start;
  }

  // Increment from the last queue number
  const nextQueueNumber = lastVisit.queueNumber + 1;

  // Ensure we don't exceed the range
  if (nextQueueNumber > range.end) {
    throw new Error(
      `Queue number range exhausted for ${visitType} visits. ` +
      `Maximum ${range.end - range.start + 1} visits per day for this type.`
    );
  }

  return nextQueueNumber;
}

/**
 * Calculate the queue position (how many patients ahead) for a given queue number
 * 
 * @param tenantId - The tenant ID
 * @param visitDate - The date of the visit
 * @param queueNumber - The queue number to check position for
 * @returns The number of patients ahead in the queue
 */
export async function calculateQueuePosition(
  tenantId: string,
  visitDate: Date,
  queueNumber: number
): Promise<number> {
  const db = await getDbClient();
  const startOfDay = new Date(visitDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(visitDate);
  endOfDay.setHours(23, 59, 59, 999);

  // Count visits with lower queue numbers that are still waiting
  const patientsAhead = await db.outpatientVisit.count({
    where: {
      tenantId,
      visitDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
      queueNumber: {
        lt: queueNumber,
      },
      status: {
        in: ["waiting", "in-consultation"],
      },
    },
  });

  return patientsAhead;
}

/**
 * Get queue statistics for a given day
 * 
 * @param tenantId - The tenant ID
 * @param visitDate - The date to get statistics for
 * @returns Queue statistics by visit type
 */
export async function getQueueStatistics(
  tenantId: string,
  visitDate: Date
) {
  const db = await getDbClient();
  const startOfDay = new Date(visitDate);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(visitDate);
  endOfDay.setHours(23, 59, 59, 999);

  const visits = await db.outpatientVisit.findMany({
    where: {
      tenantId,
      visitDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    select: {
      visitType: true,
      status: true,
      queueNumber: true,
    },
  });

  const stats = {
    emergency: { total: 0, waiting: 0, inConsultation: 0, completed: 0 },
    new: { total: 0, waiting: 0, inConsultation: 0, completed: 0 },
    "follow-up": { total: 0, waiting: 0, inConsultation: 0, completed: 0 },
    total: visits.length,
  };

  visits.forEach((visit: any) => {
    const type = visit.visitType.toLowerCase() as VisitType;
    if (stats[type]) {
      stats[type].total++;
      if (visit.status === "waiting") stats[type].waiting++;
      else if (visit.status === "in-consultation") stats[type].inConsultation++;
      else if (visit.status === "completed") stats[type].completed++;
    }
  });

  return stats;
}
