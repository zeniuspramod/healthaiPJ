// Interface compatible with both Shared and Diagnostic appointment services (via adapter if needed)
export interface VoiceAppointmentService {
    getAvailableSlots(doctorId: string, date: Date): Promise<any[]>;
    confirmAppointment(appointmentId: string): Promise<any>;
    findActiveAppointmentByPhone(phoneNumber: string): Promise<any>;
}

export const createTools = (appointmentService: VoiceAppointmentService): ToolDefinition[] => {
    return [
        {
            name: 'checkAvailability',
            description: 'Check available appointment slots for a specific doctor and date.',
            parameters: {
                type: 'object',
                properties: {
                    doctorId: { type: 'string', description: 'ID of the doctor' },
                    date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
                },
                required: ['doctorId', 'date'],
            },
            handler: async (args: any) => {
                try {
                    const date = new Date(args.date);
                    const slots = await appointmentService.getAvailableSlots(args.doctorId, date);
                    const available = slots.filter(s => s.available).map(s => s.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

                    if (available.length === 0) return "No slots available for that date.";
                    return `Available slots are: ${available.join(', ')}`;
                } catch (error: any) {
                    return `Error checking availability: ${error.message}`;
                }
            },
        },
        {
            name: 'confirmAppointment',
            description: 'Confirm an existing appointment for the caller.',
            parameters: {
                type: 'object',
                properties: {
                    appointmentId: { type: 'string', description: 'The appointment ID to confirm' },
                },
                required: ['appointmentId'],
            },
            handler: async (args: any) => {
                try {
                    // In a real flow, we'd verify the caller identity first via phone number lookups handled in the system prompt context
                    // For now, assuming the agent has identified the appointment ID from context
                    const appt: any = await appointmentService.confirmAppointment(args.appointmentId);
                    return `Appointment confirmed for ${appt.patient?.firstName} with Dr. ${appt.doctor?.lastName} on ${appt.appointmentDate.toDateString()}.`;
                } catch (error: any) {
                    return `Failed to confirm appointment: ${error.message}`;
                }
            },
        },
        {
            name: 'lookupAppointmentByPhone',
            description: 'Look up an upcoming appointment using the patients phone number.',
            parameters: {
                type: 'object',
                properties: {
                    phoneNumber: { type: 'string', description: 'The caller\'s phone number' }
                },
                required: ['phoneNumber']
            },
            handler: async (args: any) => {
                try {
                    const appt: any = await appointmentService.findActiveAppointmentByPhone(args.phoneNumber);
                    if (!appt) return "I couldn't find an upcoming appointment for that phone number.";

                    return JSON.stringify({
                        appointmentId: appt.id,
                        doctor: `Dr. ${appt.doctor?.lastName}`,
                        date: appt.appointmentDate.toISOString(),
                        status: appt.status
                    });
                } catch (error: any) {
                    return `Error finding appointment: ${error.message}`;
                }
            }
        }
    ];
};
