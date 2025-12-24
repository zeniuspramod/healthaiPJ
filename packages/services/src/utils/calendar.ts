/**
 * Generate iCalendar (ICS) content for an appointment
 */
export function generateIcs(event: {
    uid: string
    startTime: Date
    endTime: Date
    summary: string
    description: string
    location: string
    organizerName: string
    organizerEmail: string
    attendeeName: string
    attendeeEmail: string
}): string {
    const formatDate = (date: Date): string => {
        return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    }

    const now = formatDate(new Date())
    const start = formatDate(event.startTime)
    const end = formatDate(event.endTime)

    // Fold long lines (RFC 5545 requires lines to be <= 75 octets)
    // For simplicity in this helper, we'll just keep descriptions reasonably short or rely on clients to handle it,
    // but strictly speaking we should fold.
    // A simple replacement for newlines is essential though.
    const cleanDescription = event.description.replace(/\n/g, '\\n')

    return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//HealthAI//Telehealth Appointments//EN
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
DTSTART:${start}
DTEND:${end}
DTSTAMP:${now}
UID:${event.uid}
SUMMARY:${event.summary}
DESCRIPTION:${cleanDescription}
LOCATION:${event.location}
ORGANIZER;CN=${event.organizerName}:mailto:${event.organizerEmail}
ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=${event.attendeeName};X-NUM-GUESTS=0:mailto:${event.attendeeEmail}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') // Ensure CRLF line endings
}
