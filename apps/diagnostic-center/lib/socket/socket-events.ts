/**
 * Socket.IO Event Emitter
 * Centralized event emission for real-time updates across the diagnostic center
 */

import { Server as SocketIOServer } from 'socket.io'

export class SocketEvents {
    private static getIO(): SocketIOServer | null {
        return (global as any).io || null
    }

    /**
     * Check if Socket.IO is available
     */
    static isAvailable(): boolean {
        return this.getIO() !== null
    }

    // ==================== Queue Events ====================

    /**
     * Emit when entire queue is updated
     */
    static emitQueueUpdate(tenantId: string, queue: any[]) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('queue:updated', {
            queue,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] queue:updated → tenant:${tenantId} (${queue.length} items)`)
    }

    /**
     * Emit when a new item is added to queue
     */
    static emitQueueItemAdded(tenantId: string, item: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('queue:item:added', {
            item,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] queue:item:added → tenant:${tenantId} (${item.token || item.id})`)
    }

    /**
     * Emit when a queue item is updated
     */
    static emitQueueItemUpdated(tenantId: string, item: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('queue:item:updated', {
            item,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] queue:item:updated → tenant:${tenantId} (${item.token || item.id})`)
    }

    /**
     * Emit when a queue item is removed/completed
     */
    static emitQueueItemRemoved(tenantId: string, itemId: string) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('queue:item:removed', {
            itemId,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] queue:item:removed → tenant:${tenantId} (${itemId})`)
    }

    // ==================== Verification Events ====================

    /**
     * Emit when a new result is ready for verification
     */
    static emitVerificationNew(tenantId: string, result: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('verification:new', {
            result,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] verification:new → tenant:${tenantId} (${result.reportNumber})`)
    }

    /**
     * Emit when a result is verified
     */
    static emitVerificationCompleted(tenantId: string, resultId: string) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('verification:completed', {
            resultId,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] verification:completed → tenant:${tenantId} (${resultId})`)
    }

    /**
     * Emit critical value alert
     */
    static emitCriticalValue(tenantId: string, result: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('verification:critical', {
            result,
            timestamp: new Date().toISOString()
        })
        console.log(`🚨 [Socket] verification:critical → tenant:${tenantId} (${result.reportNumber})`)
    }

    // ==================== Sample Collection Events ====================

    /**
     * Emit when sample is collected
     */
    static emitSampleCollected(tenantId: string, queueId: string, sampleDetails: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('sample:collected', {
            queueId,
            sampleDetails,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] sample:collected → tenant:${tenantId} (${queueId})`)
    }

    /**
     * Emit when results are entered
     */
    static emitResultsEntered(tenantId: string, labOrderId: string) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('results:entered', {
            labOrderId,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] results:entered → tenant:${tenantId} (${labOrderId})`)
    }

    /**
     * Emit when lab result is verified
     */
    static emitLabResultVerified(tenantId: string, data: { reportId: string, reportNumber: string, patientName: string }) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('lab-result:verified', {
            ...data,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-result:verified → tenant:${tenantId} (${data.reportNumber})`)
    }

    /**
     * Emit when lab result is released
     */
    static emitLabResultReleased(tenantId: string, data: { reportId: string, reportNumber: string, orderId: string, orderNumber: string, patientName: string }) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('lab-result:released', {
            ...data,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-result:released → tenant:${tenantId} (${data.reportNumber})`)
    }

    // ==================== Dashboard Events ====================

    /**
     * Emit dashboard stats update
     */
    static emitStatsUpdate(tenantId: string, stats: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('stats:updated', {
            stats,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] stats:updated → tenant:${tenantId}`)
    }

    // ==================== Notification Events ====================

    /**
     * Emit system notification to all users in tenant
     */
    static emitNotification(tenantId: string, notification: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('notification', {
            notification,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] notification → tenant:${tenantId}`)
    }

    /**
     * Emit notification to specific user
     */
    static emitUserNotification(userId: string, notification: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`user:${userId}`).emit('notification:personal', {
            notification,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] notification:personal → user:${userId}`)
    }

    // ==================== Appointment Events ====================

    /**
     * Emit when new appointment is created
     */
    /* static emitAppointmentCreated(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:created', {
            appointment,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:created → tenant:${tenantId}`)
    } */

    /**
     * Emit when appointment status changes
     */
    static emitAppointmentUpdated(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:updated', {
            appointment,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:updated → tenant:${tenantId}`)
    }

    // ==================== Patient Events ====================

    /**
     * Emit when new patient is created
     */
    static emitPatientCreated(tenantId: string, patient: { patientId: string; mrn: string; name: string; phone: string }) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('patient:created', {
            ...patient,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] patient:created → tenant:${tenantId} (${patient.mrn})`)
    }

    // ==================== Lab Order Events ====================

    /**
     * Emit when sample is collected for lab order
     */
    static emitLabOrderCollected(tenantId: string, order: { orderId: string; orderNumber: string; patientName: string; barcodeNumber: string }) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('lab-order:collected', {
            ...order,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-order:collected → tenant:${tenantId} (${order.orderNumber})`)
    }

    /**
     * Emit when results are entered for lab order
     */
    static emitLabOrderResultsEntered(tenantId: string, order: { orderId: string; orderNumber: string; patientName: string }) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('lab-order:results-entered', {
            ...order,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-order:results-entered → tenant:${tenantId} (${order.orderNumber})`)
    }

    /**
     * Emit when new lab order is created
     */
    static emitLabOrderCreated(tenantId: string, order: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('lab-order:created', {
            orderId: order.id,
            orderNumber: order.orderNumber,
            patientName: order.patient ? `${order.patient.firstName} ${order.patient.lastName}` : 'Unknown',
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-order:created → tenant:${tenantId} (${order.orderNumber})`)
    }

    // ==================== Schedule Events ====================

    /**
     * Emit when new slot is created
     */
    static emitSlotCreated(tenantId: string, slot: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('schedule:slot-created', {
            slotId: slot.id,
            serviceType: slot.serviceType,
            date: slot.date.toISOString(),
            startTime: slot.startTime,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] schedule:slot-created → tenant:${tenantId} (${slot.id})`)
    }

    /**
     * Emit when slot is updated
     */
    static emitSlotUpdated(tenantId: string, slot: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('schedule:slot-updated', {
            slotId: slot.id,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] schedule:slot-updated → tenant:${tenantId} (${slot.id})`)
    }

    /**
     * Emit when slot is deleted
     */
    static emitSlotDeleted(tenantId: string, slotId: string) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('schedule:slot-deleted', {
            slotId,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] schedule:slot-deleted → tenant:${tenantId} (${slotId})`)
    }

    /**
     * Emit when recurring slots are created
     */
    static emitRecurringSlotsCreated(tenantId: string, count: number) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('schedule:recurring-created', {
            count,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] schedule:recurring-created → tenant:${tenantId} (${count} slots)`)
    }

    // ==================== Appointment Operation Events ====================

    /**
     * Emit when new appointment is created
     */
    static emitAppointmentCreated(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:created', {
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
            appointmentDate: appointment.appointmentDate.toISOString(),
            appointmentTime: appointment.appointmentTime,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:created → tenant:${tenantId} (${appointment.appointmentNumber})`)
    }

    /**
     * Emit when appointment is confirmed
     */
    static emitAppointmentConfirmed(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:confirmed', {
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:confirmed → tenant:${tenantId} (${appointment.appointmentNumber})`)
    }

    /**
     * Emit when appointment is rescheduled
     */
    static emitAppointmentRescheduled(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:rescheduled', {
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            newDate: appointment.appointmentDate.toISOString(),
            newTime: appointment.appointmentTime,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:rescheduled → tenant:${tenantId} (${appointment.appointmentNumber})`)
    }

    /**
     * Emit when appointment is cancelled
     */
    static emitAppointmentCancelled(tenantId: string, appointment: any, reason: string) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:cancelled', {
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            reason,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:cancelled → tenant:${tenantId} (${appointment.appointmentNumber})`)
    }

    /**
     * Emit when patient checks in for appointment
     */
    static emitAppointmentCheckedIn(tenantId: string, appointment: any) {
        const io = this.getIO()
        if (!io) return

        io.to(`tenant:${tenantId}`).emit('appointment:checked-in', {
            appointmentId: appointment.id,
            appointmentNumber: appointment.appointmentNumber,
            patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] appointment:checked-in → tenant:${tenantId} (${appointment.appointmentNumber})`)
    }
    /**
         * Emit when a lab order is rejected
         */
    static emitLabOrderRejected(tenantId: string, order: { orderId: string; orderNumber: string; patientName: string; reason: string }) {
        const io = this.getIO()
        if (!io) return
        io.to(`tenant:${tenantId}`).emit('lab-order:rejected', {
            ...order,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] lab-order:rejected → tenant:${tenantId} (${order.orderNumber})`)
    }
    /**
     * Emit when an imaging order is rejected
     */
    static emitImagingOrderRejected(tenantId: string, order: { orderId: string; orderNumber: string; patientName: string; reason: string }) {
        const io = this.getIO()
        if (!io) return
        io.to(`tenant:${tenantId}`).emit('imaging-order:rejected', {
            ...order,
            timestamp: new Date().toISOString()
        })
        console.log(`📤 [Socket] imaging-order:rejected → tenant:${tenantId} (${order.orderNumber})`)
    }
}
