import { z } from "zod"

const equipmentSchema = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    if (typeof val === "string") {
      if (!val.trim()) return []
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    }
    return val || []
  })

export const createOperationTheaterSchema = z.object({
  name: z.string().min(1, "Name is required"),
  location: z.string().min(1, "Location is required"),
  status: z.enum(["available", "occupied", "maintenance", "out-of-service", "cleaning"]).default("available"),
  capacity: z.number().min(1).default(1),
  equipment: equipmentSchema,
  specialization: z.string().optional(),
})

export const updateOperationTheaterSchema = z.object({
  name: z.string().optional(),
  location: z.string().optional(),
  status: z.enum(["available", "occupied", "maintenance", "out-of-service", "cleaning"]).optional(),
  capacity: z.number().min(1).optional(),
  equipment: equipmentSchema,
  specialization: z.string().optional().nullable(),
})

export type CreateOperationTheaterInput = z.infer<typeof createOperationTheaterSchema>
export type UpdateOperationTheaterInput = z.infer<typeof updateOperationTheaterSchema>

export type CreateOperationTheaterRequest = z.input<typeof createOperationTheaterSchema>
export type UpdateOperationTheaterRequest = z.input<typeof updateOperationTheaterSchema>
