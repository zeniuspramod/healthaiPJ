"use client"

import { useEffect, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatDateTime } from "@/lib/utils/date-utils"
import { cn } from "@/lib/utils"

interface Message {
    id: string
    senderId: string
    content: string
    sentAt: string
    status: string
}

interface MessageThreadProps {
    messages: Message[]
    currentUserId: string
}

export function MessageThread({ messages, currentUserId }: MessageThreadProps) {
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    return (
        <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
            {messages.map((message) => {
                const isMe = message.senderId === currentUserId
                return (
                    <div
                        key={message.id}
                        className={cn(
                            "flex w-full gap-2 max-w-[80%]",
                            isMe ? "ml-auto flex-row-reverse" : ""
                        )}
                    >
                        <Avatar className="h-8 w-8">
                            <AvatarFallback>{isMe ? "ME" : "U"}</AvatarFallback>
                        </Avatar>
                        <div
                            className={cn(
                                "rounded-lg p-3 text-sm",
                                isMe
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted"
                            )}
                        >
                            <p>{message.content}</p>
                            <div
                                className={cn(
                                    "text-[10px] mt-1",
                                    isMe ? "text-primary-foreground/70" : "text-muted-foreground"
                                )}
                            >
                                {formatDateTime(new Date(message.sentAt))}
                            </div>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
