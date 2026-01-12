"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, Badge } from "@healthai/ui"
import { Volume2, VolumeX } from "lucide-react"

interface Token {
    id: string
    tokenNumber: string
    status: string // WAITING, CALLED, IN_PROGRESS
    station?: string
    updatedAt: string
}

export function QueueMonitor() {
    const [tokens, setTokens] = useState<Token[]>([])
    const [lastCalledToken, setLastCalledToken] = useState<string | null>(null)
    const [isMuted, setIsMuted] = useState(false)
    const [currentTime, setCurrentTime] = useState(new Date())

    // Clock
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    // Poll for tokens
    useEffect(() => {
        fetchTokens()
        const interval = setInterval(fetchTokens, 5000)
        return () => clearInterval(interval)
    }, [])

    const fetchTokens = async () => {
        try {
            const res = await fetch("/api/queue/tokens")
            if (res.ok) {
                const data = await res.json()
                setTokens(data)
                announceNewCalls(data)
            }
        } catch (e) {
            console.error(e)
        }
    }

    const announceNewCalls = (currentTokens: Token[]) => {
        const called = currentTokens.find(t => t.status === 'CALLED')
        if (called && called.tokenNumber !== lastCalledToken) {
            setLastCalledToken(called.tokenNumber)
            if (!isMuted) {
                speak(`Token Number ${called.tokenNumber}, please proceed to ${called.station || 'the counter'}`)
            }
        }
    }

    const speak = (text: string) => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text)
            window.speechSynthesis.speak(utterance)
        }
    }

    const callingTokens = tokens.filter(t => t.status === 'CALLED')
    const waitingTokens = tokens.filter(t => t.status === 'WAITING')

    return (
        <div className="min-h-screen bg-slate-950 text-white p-6 flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                    Queue Status
                </h1>
                <div className="flex items-center gap-6">
                    <div className="text-3xl font-mono text-slate-400">
                        {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <button onClick={() => setIsMuted(!isMuted)} className="p-2 hover:bg-slate-800 rounded-full">
                        {isMuted ? <VolumeX className="h-8 w-8 text-red-400" /> : <Volume2 className="h-8 w-8 text-green-400" />}
                    </button>
                </div>
            </div>

            <div className="flex-1 grid grid-cols-12 gap-8">
                {/* Left: Current Calling (Big) */}
                <div className="col-span-12 lg:col-span-7 flex flex-col gap-6">
                    <h2 className="text-2xl font-semibold text-slate-300 uppercase tracking-wider mb-2">Now Calling</h2>
                    {callingTokens.length > 0 ? (
                        callingTokens.map(token => (
                            <Card key={token.id} className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 border-blue-500/50 overflow-hidden relative">
                                <div className="absolute left-0 top-0 bottom-0 w-3 bg-blue-500 animate-pulse" />
                                <CardContent className="p-8 flex justify-between items-center">
                                    <div>
                                        <div className="text-xl text-blue-200 mb-2">Token Number</div>
                                        <div className="text-8xl font-black text-white">{token.tokenNumber}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xl text-purple-200 mb-2">Proceed To</div>
                                        <div className="text-5xl font-bold text-white">{token.station || "Counter 1"}</div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    ) : (
                        <div className="h-64 flex items-center justify-center border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50 text-slate-500 text-2xl">
                            Please wait for your number...
                        </div>
                    )}
                </div>

                {/* Right: Waiting List (Grid) */}
                <div className="col-span-12 lg:col-span-5 flex flex-col">
                    <h2 className="text-2xl font-semibold text-slate-300 uppercase tracking-wider mb-4">Waiting List</h2>
                    <div className="grid grid-cols-2 gap-4 auto-rows-min">
                        {waitingTokens.slice(0, 10).map(token => (
                            <div key={token.id} className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex justify-between items-center">
                                <span className="text-3xl font-bold text-slate-200">{token.tokenNumber}</span>
                                <Badge variant="outline" className="text-slate-400 border-slate-700">Waiting</Badge>
                            </div>
                        ))}
                    </div>
                    {waitingTokens.length > 10 && (
                        <div className="mt-4 text-center text-slate-500 text-lg">
                            + {waitingTokens.length - 10} more waiting
                        </div>
                    )}
                </div>
            </div>

            {/* Ticker / Footer */}
            <div className="mt-auto pt-6 border-t border-slate-800 text-center text-slate-500 text-sm uppercase tracking-widest">
                Diagnostic Center Operations • Please keep your token ready
            </div>
        </div>
    )
}
