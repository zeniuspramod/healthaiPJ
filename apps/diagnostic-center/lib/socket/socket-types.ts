/**
 * Socket.IO Event Types
 * TypeScript definitions for all Socket.IO events in the diagnostic center
 */

// ==================== Queue Events ====================

export interface QueueUpdatedEvent {
    queue: any[]
    timestamp: string
}

export interface QueueItemAddedEvent {
    item: any
    timestamp: string
}

export interface QueueItemUpdatedEvent {
    item: any
    timestamp: string
}

export interface QueueItemRemovedEvent {
    itemId: string
    timestamp: string
}

// ==================== Verification Events ====================

export interface VerificationNewEvent {
    result: any
    timestamp: string
}

export interface VerificationCompletedEvent {
    resultId: string
    timestamp: string
}

export interface VerificationCriticalEvent {
    result: any
    timestamp: string
}

// ==================== Sample Collection Events ====================

export interface SampleCollectedEvent {
    queueId: string
    sampleDetails: any
    timestamp: string
}

export interface ResultsEnteredEvent {
    labOrderId: string
    timestamp: string
}

// ==================== Dashboard Events ====================

export interface StatsUpdatedEvent {
    stats: any
    timestamp: string
}

// ==================== Notification Events ====================

export interface NotificationEvent {
    notification: {
        id?: string
        title: string
        message: string
        type: 'info' | 'success' | 'warning' | 'error'
        action?: {
            label: string
            url: string
        }
    }
    timestamp: string
}

export interface PersonalNotificationEvent {
    notification: {
        id?: string
        title: string
        message: string
        type: 'info' | 'success' | 'warning' | 'error'
    }
    timestamp: string
}

// ==================== Appointment Events ====================

export interface AppointmentCreatedEvent {
    appointment: any
    timestamp: string
}

export interface AppointmentUpdatedEvent {
    appointment: any
    timestamp: string
}

// ==================== Patient Events ====================

export interface PatientCreatedEvent {
    patientId: string
    mrn: string
    name: string
    phone: string
    timestamp: string
}

// ==================== Lab Order Events ====================

export interface LabOrderCollectedEvent {
    orderId: string
    orderNumber: string
    patientName: string
    barcodeNumber: string
    timestamp: string
}

export interface LabOrderResultsEnteredEvent {
    orderId: string
    orderNumber: string
    patientName: string
    timestamp: string
}

// ==================== Schedule Events ====================

export interface SlotCreatedEvent {
    slotId: string
    serviceType: string
    date: string
    startTime: string
    timestamp: string
}

export interface SlotUpdatedEvent {
    slotId: string
    timestamp: string
}

export interface SlotDeletedEvent {
    slotId: string
    timestamp: string
}

export interface RecurringSlotsCreatedEvent {
    count: number
    timestamp: string
}

// ==================== Appointment Operation Events ====================

export interface AppointmentConfirmedEvent {
    appointmentId: string
    appointmentNumber: string
    patientName: string
    timestamp: string
}

export interface AppointmentRescheduledEvent {
    appointmentId: string
    appointmentNumber: string
    newDate: string
    newTime: string
    timestamp: string
}

export interface AppointmentCancelledEvent {
    appointmentId: string
    appointmentNumber: string
    reason: string
    timestamp: string
}

export interface AppointmentCheckedInEvent {
    appointmentId: string
    appointmentNumber: string
    patientName: string
    timestamp: string
}

export interface AppointmentCreatedEvent {
    appointmentId: string
    appointmentNumber: string
    patientName: string
    appointmentDate: string
    appointmentTime: string
    timestamp: string
}

// ==================== Socket Event Map ====================

export interface ServerToClientEvents {
    // Queue events
    'queue:updated': (data: QueueUpdatedEvent) => void
    'queue:item:added': (data: QueueItemAddedEvent) => void
    'queue:item:updated': (data: QueueItemUpdatedEvent) => void
    'queue:item:removed': (data: QueueItemRemovedEvent) => void

    // Verification events
    'verification:new': (data: VerificationNewEvent) => void
    'verification:completed': (data: VerificationCompletedEvent) => void
    'verification:critical': (data: VerificationCriticalEvent) => void

    // Sample collection events
    'sample:collected': (data: SampleCollectedEvent) => void
    'results:entered': (data: ResultsEnteredEvent) => void

    // Dashboard events
    'stats:updated': (data: StatsUpdatedEvent) => void

    // Notification events
    'notification': (data: NotificationEvent) => void
    'notification:personal': (data: PersonalNotificationEvent) => void

    // Appointment events
    'appointment:created': (data: AppointmentCreatedEvent) => void
    'appointment:updated': (data: AppointmentUpdatedEvent) => void

    // Patient events
    'patient:created': (data: PatientCreatedEvent) => void

    // Lab Order events
    'lab-order:collected': (data: LabOrderCollectedEvent) => void
    'lab-order:results-entered': (data: LabOrderResultsEnteredEvent) => void

    // Schedule events
    'schedule:slot-created': (data: SlotCreatedEvent) => void
    'schedule:slot-updated': (data: SlotUpdatedEvent) => void
    'schedule:slot-deleted': (data: SlotDeletedEvent) => void
    'schedule:recurring-created': (data: RecurringSlotsCreatedEvent) => void

    // Appointment operation events
    'appointment:created': (data: AppointmentCreatedEvent) => void
    'appointment:confirmed': (data: AppointmentConfirmedEvent) => void
    'appointment:rescheduled': (data: AppointmentRescheduledEvent) => void
    'appointment:cancelled': (data: AppointmentCancelledEvent) => void
    'appointment:checked-in': (data: AppointmentCheckedInEvent) => void

    // System events
    'pong': () => void
}

export interface ClientToServerEvents {
    'ping': () => void
}

export interface InterServerEvents {
    ping: () => void
}

export interface SocketData {
    tenantId?: string
    userId?: string
    role?: string
}
