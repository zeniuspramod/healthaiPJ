'use server'

import { getTenantContext } from '@healthai/database'
import { AppointmentService } from '@healthai/services'
import type {
    PatientScheduleAppointmentDto,
    CancelAppointmentDto,
    TimeSlot
} from '@healthai/services'
import type { Appointment } from '@/lib/types'

export async function getUpcomingAppointmentsAction(
    patientId: string,
    tenantId: string,
    limit: number = 3
): Promise<Appointment[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    const appointments = await service.getMyAppointments(patientId, {
        startDate: new Date(),
        status: ['scheduled', 'confirmed', 'checked-in'],
        limit
    })

    return appointments.map(apt => ({
        ...apt,
        scheduledDate: apt.appointmentDate, // Map for frontend compatibility
    })) as unknown as Appointment[]
}

export async function getAppointmentHistoryAction(
    patientId: string,
    tenantId: string,
    limit: number = 20
): Promise<Appointment[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    const appointments = await service.getAppointmentHistory(patientId, limit)

    return appointments.map(apt => ({
        ...apt,
        scheduledDate: apt.appointmentDate,
    })) as unknown as Appointment[]
}

export async function scheduleAppointmentAction(
    patientId: string,
    tenantId: string,
    data: PatientScheduleAppointmentDto
): Promise<Appointment> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    const appointment = await service.scheduleAppointment(patientId, data)
    return {
        ...appointment,
        scheduledDate: appointment.appointmentDate,
    } as unknown as Appointment
}

export async function cancelAppointmentAction(
    patientId: string,
    tenantId: string,
    data: CancelAppointmentDto
): Promise<Appointment> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    const appointment = await service.cancelAppointment(patientId, data)
    return {
        ...appointment,
        scheduledDate: appointment.appointmentDate,
    } as unknown as Appointment
}

export async function getAvailableSlotsAction(
    doctorId: string,
    date: Date,
    tenantId: string,
    duration: number = 30
): Promise<TimeSlot[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    const parsedDate = typeof date === 'string' ? new Date(date) : date
    return await service.getAvailableSlots(doctorId, parsedDate, duration)
}

export async function getAvailableDoctorsAction(tenantId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new AppointmentService(db, tenantId)
    return await service.getAvailableDoctors()
}
