"use client"

import { useState } from "react"
import { Patient } from "@/lib/types"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Mail, MessageSquare, MessageCircle, Inbox } from "lucide-react"
import { EmailEditor } from "./email-editor"
import { SMSEditor } from "./sms-editor"
import { WhatsAppEditor } from "./whatsapp-editor"
import { AISuggestions } from "./ai-suggestions"
import { MessageInbox } from "./message-inbox"
import { CommunicationHub as InAppChat } from "../profile/communication-hub"

interface CommunicationHubEnhancedProps {
    patient: Patient
}

type Channel = "email" | "sms" | "whatsapp" | "in-app"

export function CommunicationHubEnhanced({ patient }: CommunicationHubEnhancedProps) {
    const [selectedChannel, setSelectedChannel] = useState<Channel>("email")
    const [editorContent, setEditorContent] = useState("")

    const handleSuggestionSelect = (text: string) => {
        setEditorContent(text)
    }

    return (
        <div className="h-full">
            <Tabs value={selectedChannel} onValueChange={(val) => setSelectedChannel(val as Channel)} className="h-full flex flex-col">
                <TabsList className="grid w-full grid-cols-4 mb-4">
                    <TabsTrigger value="email" className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email
                    </TabsTrigger>
                    <TabsTrigger value="sms" className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        SMS
                    </TabsTrigger>
                    <TabsTrigger value="whatsapp" className="flex items-center gap-2">
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                    </TabsTrigger>
                    <TabsTrigger value="in-app" className="flex items-center gap-2">
                        <Inbox className="h-4 w-4" />
                        In-App
                    </TabsTrigger>
                </TabsList>

                <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
                    {/* Message Inbox Sidebar */}
                    <div className="lg:col-span-1 min-h-0 max-h-[600px]">
                        <MessageInbox patient={patient} />
                    </div>

                    {/* Main Editor Area */}
                    <div className="lg:col-span-2 min-h-0">
                        <TabsContent value="email" className="h-full mt-0">
                            <EmailEditor
                                patient={patient}
                                initialContent={editorContent}
                                onSend={() => setEditorContent("")}
                            />
                        </TabsContent>

                        <TabsContent value="sms" className="h-full mt-0">
                            <SMSEditor
                                patient={patient}
                                initialContent={editorContent}
                                onSend={() => setEditorContent("")}
                            />
                        </TabsContent>

                        <TabsContent value="whatsapp" className="h-full mt-0">
                            <WhatsAppEditor
                                patient={patient}
                                initialContent={editorContent}
                                onSend={() => setEditorContent("")}
                            />
                        </TabsContent>

                        <TabsContent value="in-app" className="h-full mt-0">
                            <div className="h-[600px]">
                                <InAppChat patient={patient} />
                            </div>
                        </TabsContent>
                    </div>

                    {/* AI Suggestions Sidebar */}
                    <div className="lg:col-span-1 min-h-0 max-h-[600px]">
                        <AISuggestions
                            patient={patient}
                            channel={selectedChannel}
                            onSelectSuggestion={handleSuggestionSelect}
                        />
                    </div>
                </div>
            </Tabs>
        </div>
    )
}
