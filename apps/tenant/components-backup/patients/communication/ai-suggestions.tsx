"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Sparkles, Copy, Check } from "lucide-react"
import { Patient } from "@/lib/types"
import { toast } from "sonner"

interface AISuggestionsProps {
    patient: Patient
    channel: string
    onSelectSuggestion: (text: string) => void
}

type Tone = "professional" | "friendly" | "urgent" | "empathetic"

interface Suggestion {
    id: string
    text: string
    tone: Tone
    confidence: number
}

export function AISuggestions({ patient, channel, onSelectSuggestion }: AISuggestionsProps) {
    const [tone, setTone] = useState<Tone>("professional")
    const [suggestions, setSuggestions] = useState<Suggestion[]>([])
    const [loading, setLoading] = useState(false)
    const [copiedId, setCopiedId] = useState<string | null>(null)

    useEffect(() => {
        generateSuggestions()
    }, [tone, channel])

    const generateSuggestions = () => {
        setLoading(true)

        // Mock AI suggestions based on tone and channel
        setTimeout(() => {
            const mockSuggestions = getSuggestionsByToneAndChannel(tone, channel, patient)
            setSuggestions(mockSuggestions)
            setLoading(false)
        }, 500)
    }

    const getSuggestionsByToneAndChannel = (tone: Tone, channel: string, patient: Patient): Suggestion[] => {
        const firstName = patient.firstName

        const suggestionTemplates: Record<Tone, Record<string, string[]>> = {
            professional: {
                email: [
                    `Dear ${firstName},\n\nThank you for reaching out. I have reviewed your recent medical records and would like to discuss the next steps in your care plan.\n\nBest regards`,
                    `Hello ${firstName},\n\nI hope this message finds you well. Following our last consultation, I wanted to provide you with an update on your test results.\n\nSincerely`,
                    `Dear ${firstName},\n\nThis is a reminder about your upcoming appointment scheduled for next week. Please confirm your availability at your earliest convenience.\n\nRegards`
                ],
                sms: [
                    `Hi ${firstName}, your test results are ready. Please call us to discuss. - Dr. Smith`,
                    `Reminder: Your appointment is tomorrow at 2 PM. Reply YES to confirm.`,
                    `${firstName}, your prescription is ready for pickup at the pharmacy.`
                ],
                whatsapp: [
                    `Hello ${firstName}! ðŸ‘‹ Your appointment is confirmed for tomorrow. See you then!`,
                    `Hi ${firstName}, just checking in on how you're feeling after your last visit.`,
                    `${firstName}, your lab results are in. Everything looks good! ðŸŽ‰`
                ]
            },
            friendly: {
                email: [
                    `Hi ${firstName}!\n\nHope you're doing well! I wanted to touch base about your recent visit and see how you're feeling.\n\nTake care!`,
                    `Hey ${firstName},\n\nJust wanted to send a quick note to remind you about your upcoming appointment. Looking forward to seeing you!\n\nCheers`,
                    `Hello ${firstName}!\n\nGreat news - your test results came back and everything looks fantastic! Keep up the good work!\n\nBest`
                ],
                sms: [
                    `Hey ${firstName}! Hope you're feeling better. Let me know if you need anything! ðŸ˜Š`,
                    `Hi ${firstName}! Your appointment is all set for next week. Can't wait to catch up!`,
                    `${firstName}, just a friendly reminder to take your medication as prescribed. You've got this! ðŸ’ª`
                ],
                whatsapp: [
                    `Hi ${firstName}! ðŸŒŸ How are you feeling today? Let me know if you have any questions!`,
                    `Hey ${firstName}! Your prescription refill is ready. Swing by whenever you can! ðŸ˜Š`,
                    `${firstName}, great job on following your treatment plan! Keep it up! ðŸŽ¯`
                ]
            },
            urgent: {
                email: [
                    `URGENT: ${firstName},\n\nPlease contact our office immediately regarding your recent test results. This requires prompt attention.\n\nCall us at: (555) 123-4567`,
                    `${firstName},\n\nIMPORTANT: We need to reschedule your appointment to an earlier date due to your recent symptoms. Please call us today.\n\nUrgent`,
                    `ATTENTION ${firstName},\n\nYour prescription requires immediate renewal. Please contact the pharmacy or our office within 24 hours.\n\nTime-sensitive`
                ],
                sms: [
                    `URGENT ${firstName}: Please call our office immediately at (555) 123-4567. Important medical matter.`,
                    `${firstName} - IMPORTANT: Appointment rescheduled to tomorrow 10 AM. Please confirm ASAP.`,
                    `ALERT ${firstName}: Medication interaction detected. Stop taking [medication] and call us now.`
                ],
                whatsapp: [
                    `âš ï¸ URGENT ${firstName}: Please call the office immediately. Important update on your care.`,
                    `ðŸš¨ ${firstName}, we need to see you today. Please respond or call (555) 123-4567.`,
                    `âš ï¸ IMPORTANT ${firstName}: Your test results require immediate follow-up. Call us now.`
                ]
            },
            empathetic: {
                email: [
                    `Dear ${firstName},\n\nI understand this has been a challenging time for you. I want you to know that we're here to support you every step of the way.\n\nPlease don't hesitate to reach out if you need anything.\n\nWith care`,
                    `Hello ${firstName},\n\nI know receiving difficult news can be overwhelming. Our team is committed to providing you with the best possible care and support during this journey.\n\nYou're not alone in this.\n\nWarmly`,
                    `Dear ${firstName},\n\nI wanted to check in and see how you're coping with your recent diagnosis. Remember, we're here for you and will work together to find the best path forward.\n\nThinking of you`
                ],
                sms: [
                    `${firstName}, I know this is tough. We're here for you. Please call if you need to talk.`,
                    `Thinking of you ${firstName}. Remember to take things one day at a time. We're in this together.`,
                    `${firstName}, your strength is inspiring. Don't hesitate to reach out if you need support. ðŸ’™`
                ],
                whatsapp: [
                    `${firstName}, sending you positive thoughts today. ðŸ’™ Remember, we're here to help you through this.`,
                    `Hi ${firstName}, just wanted to let you know I'm thinking of you. You're doing great! ðŸŒŸ`,
                    `${firstName}, please know that you have our full support. We're here whenever you need us. ðŸ’›`
                ]
            }
        }

        const channelKey = channel === "in-app" ? "sms" : channel
        const templates = suggestionTemplates[tone]?.[channelKey] || suggestionTemplates.professional.email

        return templates.map((text, index) => ({
            id: `${tone}-${channel}-${index}`,
            text,
            tone,
            confidence: 0.85 + (Math.random() * 0.15)
        }))
    }

    const handleCopy = (suggestion: Suggestion) => {
        navigator.clipboard.writeText(suggestion.text)
        setCopiedId(suggestion.id)
        toast.success("Copied to clipboard")
        setTimeout(() => setCopiedId(null), 2000)
    }

    const handleUse = (suggestion: Suggestion) => {
        onSelectSuggestion(suggestion.text)
        toast.success("Suggestion applied")
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-500" />
                    AI Suggestions
                </CardTitle>
                <div className="mt-3">
                    <Select value={tone} onValueChange={(val) => setTone(val as Tone)}>
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="professional">Professional</SelectItem>
                            <SelectItem value="friendly">Friendly</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                            <SelectItem value="empathetic">Empathetic</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto space-y-3">
                {loading ? (
                    <div className="text-center py-8 text-muted-foreground">
                        <Sparkles className="h-6 w-6 animate-pulse mx-auto mb-2" />
                        <p className="text-sm">Generating suggestions...</p>
                    </div>
                ) : (
                    suggestions.map((suggestion) => (
                        <div key={suggestion.id} className="p-3 border rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                            <div className="flex items-start justify-between mb-2">
                                <Badge variant="secondary" className="text-xs">
                                    {Math.round(suggestion.confidence * 100)}% match
                                </Badge>
                            </div>
                            <p className="text-sm mb-3 whitespace-pre-wrap">{suggestion.text}</p>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleCopy(suggestion)}
                                    className="flex-1"
                                >
                                    {copiedId === suggestion.id ? (
                                        <>
                                            <Check className="h-3 w-3 mr-1" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3 w-3 mr-1" />
                                            Copy
                                        </>
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => handleUse(suggestion)}
                                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                                >
                                    Use This
                                </Button>
                            </div>
                        </div>
                    ))
                )}
            </CardContent>
        </Card>
    )
}

