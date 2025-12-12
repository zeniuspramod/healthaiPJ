"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Bot, Send, Sparkles, FileText, Calendar, Users, Activity } from "lucide-react"
import { useState } from "react"

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI healthcare assistant. I can help you with patient insights, appointment scheduling, medical record summaries, and clinical decision support. How can I assist you today?",
    },
  ])
  const [input, setInput] = useState("")

  const handleSend = () => {
    if (!input.trim()) return

    const userMessage = { role: "user", content: input }
    setMessages([...messages, userMessage])

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = {
        role: "assistant",
        content:
          "I understand your request. In a production environment, I would analyze patient data, provide clinical insights, and assist with medical decision-making. This is a prototype demonstration.",
      }
      setMessages((prev) => [...prev, aiResponse])
    }, 1000)

    setInput("")
  }

  const quickActions = [
    { icon: Users, label: "Analyze Patient Trends", color: "bg-blue-100 text-blue-700" },
    { icon: Calendar, label: "Optimize Schedule", color: "bg-green-100 text-green-700" },
    { icon: FileText, label: "Summarize Records", color: "bg-purple-100 text-purple-700" },
    { icon: Activity, label: "Clinical Insights", color: "bg-orange-100 text-orange-700" },
  ]

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F] flex items-center gap-2">
                <Bot className="h-8 w-8 text-[#FF6B35]" />
                AI Assistant
              </h1>
              <p className="text-muted-foreground">Intelligent healthcare support powered by AI</p>
            </div>
            <Badge className="bg-[#FF6B35] hover:bg-[#FF6B35]">
              <Sparkles className="mr-1 h-3 w-3" />
              AI Powered
            </Badge>
          </div>

          {/* Quick Actions */}
          <div className="grid gap-4 md:grid-cols-4">
            {quickActions.map((action) => (
              <Card key={action.label} className="cursor-pointer hover:border-[#FF6B35] transition-colors">
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className={`p-3 rounded-lg ${action.color}`}>
                      <action.icon className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-medium">{action.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Chat Interface */}
          <Card className="h-[600px] flex flex-col">
            <CardHeader>
              <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                <Bot className="h-5 w-5 text-[#FF6B35]" />
                AI Chat Assistant
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {message.role === "assistant" && (
                      <Avatar className="h-8 w-8 bg-[#FF6B35]">
                        <AvatarFallback className="bg-[#FF6B35] text-white">
                          <Bot className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-[80%] p-4 rounded-lg ${
                        message.role === "user" ? "bg-[#FF6B35] text-white" : "bg-muted"
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                    </div>
                    {message.role === "user" && (
                      <Avatar className="h-8 w-8 bg-[#1E3A5F]">
                        <AvatarFallback className="bg-[#1E3A5F] text-white">U</AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
              </div>

              {/* Input */}
              <div className="flex gap-2">
                <Input
                  placeholder="Ask me anything about patients, schedules, or clinical insights..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSend()}
                />
                <Button onClick={handleSend} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* AI Capabilities */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Clinical Decision Support</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  AI-powered recommendations based on patient history, symptoms, and latest medical research.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Predictive Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Identify high-risk patients, predict no-shows, and optimize resource allocation.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Natural Language Processing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Extract insights from medical notes, automate documentation, and generate summaries.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
