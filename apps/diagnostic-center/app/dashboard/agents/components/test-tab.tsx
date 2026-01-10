'use client'

import { useState } from 'react'
import {
    Button,
    Input,
    ScrollArea,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Progress,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent
} from '@healthai/ui'
import { Send, Trash2, Loader2 } from 'lucide-react'
import { useToast } from '@healthai/ui'
import { VoiceTestPanel } from './voice-test-panel'

type Message = {
    role: 'user' | 'agent'
    content: string
    debug?: any
}

export function TestTab({ agent, tenantId }: { agent: any; tenantId: string }) {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [selectedDebug, setSelectedDebug] = useState<any>(null)
    const { toast } = useToast()

    const sendMessage = async () => {
        if (!input.trim() || loading) return

        setLoading(true)

        // Add user message
        const userMessage: Message = { role: 'user', content: input }
        setMessages(prev => [...prev, userMessage])
        const currentInput = input
        setInput('')

        try {
            // Call test API
            const response = await fetch(`/api/agents/${agent.id}/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: currentInput,
                    history: messages
                })
            })

            const data = await response.json()

            if (response.ok) {
                // Add agent response
                const agentMessage: Message = {
                    role: 'agent',
                    content: data.response,
                    debug: data.debug
                }
                setMessages(prev => [...prev, agentMessage])
                setSelectedDebug(data.debug)
            } else {
                toast({
                    title: 'Test Error',
                    description: data.error || 'Failed to get response',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            console.error('Test error:', error)
            toast({
                title: 'Error',
                description: 'Failed to send test message',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    const runScenario = (scenario: string) => {
        const scenarios: Record<string, string> = {
            appointment: "I want to book an appointment for tomorrow",
            billing: "I have a question about my bill",
            results: "Are my test results ready?",
            greeting: "Hello, how are you?"
        }

        setInput(scenarios[scenario] || '')
    }

    const clearConversation = () => {
        setMessages([])
        setSelectedDebug(null)
        setInput('')
    }

    return (
        <Tabs defaultValue="text" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="text">💬 Text Testing</TabsTrigger>
                <TabsTrigger value="voice">🎤 Voice Testing</TabsTrigger>
            </TabsList>

            {/* Text Testing Tab */}
            <TabsContent value="text">
                <div className="grid grid-cols-2 gap-6">
                    {/* Chat Interface */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="font-medium text-lg">Test Conversation</h3>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={clearConversation}
                                disabled={messages.length === 0}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Clear
                            </Button>
                        </div>

                        <ScrollArea className="h-[400px] border rounded-lg p-4 bg-muted/20">
                            {messages.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-center text-muted-foreground">
                                    <div>
                                        <p className="mb-2">Start a test conversation</p>
                                        <p className="text-sm">Try the quick scenarios below or type your own message</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {messages.map((msg, i) => (
                                        <div
                                            key={i}
                                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div
                                                className={`max-w-[80%] p-3 rounded-lg cursor-pointer transition-all ${msg.role === 'user'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-background border shadow-sm hover:shadow-md'
                                                    }`}
                                                onClick={() => msg.debug && setSelectedDebug(msg.debug)}
                                            >
                                                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                                {msg.debug && (
                                                    <p className="text-xs mt-1 opacity-70">
                                                        Click to see debug info
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {loading && (
                                        <div className="flex justify-start">
                                            <div className="bg-background border p-3 rounded-lg">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </ScrollArea>

                        <div className="flex gap-2">
                            <Input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                                placeholder="Type a test message..."
                                disabled={loading}
                                className="flex-1"
                            />
                            <Button onClick={sendMessage} disabled={loading || !input.trim()}>
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Send className="h-4 w-4" />
                                )}
                            </Button>
                        </div>

                        {/* Quick Scenarios */}
                        <div>
                            <p className="text-sm text-muted-foreground mb-2">Quick Test Scenarios:</p>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => runScenario('greeting')}
                                    disabled={loading}
                                >
                                    👋 Greeting
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => runScenario('appointment')}
                                    disabled={loading}
                                >
                                    📅 Book Appointment
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => runScenario('billing')}
                                    disabled={loading}
                                >
                                    💳 Billing Inquiry
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => runScenario('results')}
                                    disabled={loading}
                                >
                                    📋 Test Results
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Debug Panel */}
                    <div>
                        <h3 className="font-medium text-lg mb-4">Debug Information</h3>

                        {selectedDebug ? (
                            <div className="space-y-4">
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-sm font-medium">Intent Detection</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div>
                                            <p className="text-sm text-muted-foreground">Detected Intent</p>
                                            <p className="text-lg font-medium capitalize">{selectedDebug.intent}</p>
                                        </div>

                                        <div>
                                            <p className="text-sm text-muted-foreground mb-1">Confidence Score</p>
                                            <div className="flex items-center gap-2">
                                                <Progress value={selectedDebug.confidence * 100} className="flex-1" />
                                                <span className="text-sm font-medium w-12 text-right">
                                                    {(selectedDebug.confidence * 100).toFixed(0)}%
                                                </span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-sm font-medium">Tools Called</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        {selectedDebug.toolCalls && selectedDebug.toolCalls.length > 0 ? (
                                            <ul className="space-y-2">
                                                {selectedDebug.toolCalls.map((tool: any, i: number) => (
                                                    <li key={i} className="border-l-2 border-primary pl-3">
                                                        <p className="text-sm font-mono font-medium">
                                                            ✓ {tool.name}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground font-mono">
                                                            Args: {JSON.stringify(tool.args)}
                                                        </p>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No tools called</p>
                                        )}
                                    </CardContent>
                                </Card>

                                {selectedDebug.handoffDecision && (
                                    <Card className="border-yellow-200 bg-yellow-50">
                                        <CardHeader className="pb-3">
                                            <CardTitle className="text-sm font-medium text-yellow-900">
                                                Handoff Decision
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-2">
                                                <div>
                                                    <p className="text-sm text-yellow-700">Transfer to:</p>
                                                    <p className="font-medium text-yellow-900">
                                                        {selectedDebug.handoffDecision.targetAgent}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-yellow-700">Reason:</p>
                                                    <p className="text-sm text-yellow-900">
                                                        {selectedDebug.handoffDecision.reason}
                                                    </p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}

                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-sm font-medium">Performance</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground">Processing Time</p>
                                        <p className="text-lg font-medium">{selectedDebug.processingTime}ms</p>
                                    </CardContent>
                                </Card>
                            </div>
                        ) : (
                            <Card>
                                <CardContent className="py-12">
                                    <div className="text-center text-muted-foreground">
                                        <p className="mb-2">No debug information</p>
                                        <p className="text-sm">Send a message to see debug details</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </TabsContent>

            {/* Voice Testing Tab */}
            <TabsContent value="voice">
                <VoiceTestPanel agent={agent} tenantId={tenantId} />
            </TabsContent>
        </Tabs>
    )
}
