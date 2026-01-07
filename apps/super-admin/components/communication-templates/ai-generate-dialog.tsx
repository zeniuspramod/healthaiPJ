"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    Button,
    Label,
    Textarea,
} from "@healthai/ui"
import { Sparkles, Loader2, FileText, Check } from "lucide-react"

interface AIGenerateDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onGenerate: (prompt: string) => Promise<string | null>
    onApply: (content: string) => void
    context?: any
}

export function AIGenerateDialog({ open, onOpenChange, onGenerate, onApply, context }: AIGenerateDialogProps) {
    const [prompt, setPrompt] = useState("")
    const [isGenerating, setIsGenerating] = useState(false)
    const [result, setResult] = useState<string | null>(null)

    const handleGenerate = async () => {
        if (!prompt.trim()) return

        setIsGenerating(true)
        try {
            const content = await onGenerate(prompt)
            if (content) {
                setResult(content)
            }
        } finally {
            setIsGenerating(false)
        }
    }

    const handleApply = () => {
        if (result) {
            onApply(result)
            onOpenChange(false)
            setResult(null)
            setPrompt("")
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-purple-500" />
                        AI Content Generator
                    </DialogTitle>
                    <DialogDescription>
                        Describe the message you want to create, and the AI will draft it for you.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>What is this message about?</Label>
                        <Textarea
                            placeholder="e.g. Write a friendly appointment reminder for next Tuesday, asking the patient to bring their ID and insurance card."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="h-24"
                        />
                        <div className="flex gap-2 text-xs text-muted-foreground">
                            <button onClick={() => setPrompt("Write a polite payment reminder for an overdue invoice.")} className="hover:underline">Examples: Payment Reminder</button>
                            <span>|</span>
                            <button onClick={() => setPrompt("Create a welcome message for a new patient including clinic hours.")} className="hover:underline">Welcome Message</button>
                        </div>
                    </div>

                    {result && (
                        <div className="space-y-2 pt-2 animate-in fade-in slide-in-from-top-2">
                            <Label className="flex items-center gap-2 text-purple-600">
                                <Sparkles className="h-3 w-3" /> Generated Draft
                            </Label>
                            <div className="bg-purple-50 p-4 rounded-md border border-purple-100 text-sm whitespace-pre-wrap">
                                {result}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>

                    {!result ? (
                        <Button
                            onClick={handleGenerate}
                            disabled={!prompt.trim() || isGenerating}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                            {isGenerating ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="mr-2 h-4 w-4" />
                                    Generate Draft
                                </>
                            )}
                        </Button>
                    ) : (
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={handleGenerate}
                                disabled={isGenerating}
                            >
                                <Loader2 className={`mr-2 h-4 w-4 ${isGenerating ? 'animate-spin' : 'hidden'}`} />
                                Try Again
                            </Button>
                            <Button onClick={handleApply} className="bg-green-600 hover:bg-green-700 text-white">
                                <Check className="mr-2 h-4 w-4" />
                                Use This Draft
                            </Button>
                        </div>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
