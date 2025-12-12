import { z } from "zod"

export const createOperationTheaterSchema = z.object({
    name: z.string().min(1, "Name is required"),
    location: z.string().min(1, "Location is required"),
    status: z.enum(["available", "occupied", "maintenance", "out-of-service"]).default("available"),
    capacity: z.number().min(1).default(1),
    equipment: z.array(z.string()).optional(),
    specialization: z.string().optional(),
})

export const updateOperationTheaterSchema = z.object({
    name: z.string().optional(),
    location: z.string().optional(),
    status: z.enum(["available", "occupied", "maintenance", "out-of-service"]).optional(),
    capacity: z.number().min(1).optional(),
    equipment: z.array(z.string()).optional(),
    specialization: z.string().optional().nullable(),
})

export type CreateOperationTheaterInput = z.infer<typeof createOperationTheaterSchema>
export type UpdateOperationTheaterInput = z.infer<typeof updateOperationTheaterSchema>
