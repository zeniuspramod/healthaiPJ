"use client"

import { useState, useEffect } from "react"
import { Search, Plus, X, Package, TestTube, CheckCircle2, Camera } from "lucide-react"
import { Button, Input, Badge } from "@healthai/ui"
import { ScrollArea } from "@healthai/ui"

interface TestItem {
    id: string
    type: "TEST" | "PACKAGE" | "IMAGING"
    name: string
    code: string
    price: number
    tat: string // Turn around time
    category?: string
}

interface TestSelectionProps {
    onSelectionChange: (items: TestItem[]) => void
}

export function TestSelection({ onSelectionChange }: TestSelectionProps) {
    const [query, setQuery] = useState("")
    const [selectedItems, setSelectedItems] = useState<TestItem[]>([])
    const [availableItems, setAvailableItems] = useState<TestItem[]>([])

    // Fetch tests and packages from API
    useEffect(() => {
        const fetchItems = async () => {
            try {
                const res = await fetch("/api/tests")
                if (res.ok) {
                    const data = await res.json()
                    setAvailableItems(data)
                }
            } catch (error) {
                console.error("Failed to fetch tests:", error)
            }
        }
        fetchItems()
    }, [])

    const filteredItems = query
        ? availableItems.filter(item =>
            item.name.toLowerCase().includes(query.toLowerCase()) ||
            item.code.toLowerCase().includes(query.toLowerCase())
        )
        : []

    const handleAddItem = (item: TestItem) => {
        if (selectedItems.find(i => i.id === item.id)) return
        const newSelection = [...selectedItems, item]
        setSelectedItems(newSelection)
        onSelectionChange(newSelection)
        setQuery("") // Clear search after adding
    }

    const handleRemoveItem = (id: string) => {
        const newSelection = selectedItems.filter(i => i.id !== id)
        setSelectedItems(newSelection)
        onSelectionChange(newSelection)
    }

    const totalAmount = selectedItems.reduce((sum, item) => sum + item.price, 0)

    return (
        <div className="space-y-4">
            {/* Search */}
            <div className="relative z-20">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search tests or packages..."
                    className="pl-9"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />

                {/* Search Results Dropdown */}
                {query && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-popover border rounded-md shadow-lg max-h-[300px] overflow-y-auto w-full z-50">
                        {filteredItems.length > 0 ? (
                            filteredItems.map(item => {
                                const isSelected = selectedItems.find(i => i.id === item.id)
                                return (
                                    <div
                                        key={item.id}
                                        className={`flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50 ${isSelected ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        onClick={() => !isSelected && handleAddItem(item)}
                                    >
                                        <div className="flex items-center gap-2">
                                            {item.type === "PACKAGE" ?
                                                <Package className="h-4 w-4 text-orange-500" /> :
                                                item.type === "IMAGING" ?
                                                    <Camera className="h-4 w-4 text-purple-500" /> :
                                                    <TestTube className="h-4 w-4 text-blue-500" />
                                            }
                                            <div>
                                                <p className="text-sm font-medium">{item.name}</p>
                                                <p className="text-xs text-muted-foreground">{item.code} • {item.tat}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-semibold text-sm">₹{item.price}</span>
                                            {isSelected ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Plus className="h-4 w-4 text-muted-foreground" />}
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                                No tests found.
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Selected Items List */}
            <div className="border rounded-lg bg-muted/10 min-h-[200px] flex flex-col">
                <div className="p-3 border-b bg-muted/20 text-xs font-semibold text-muted-foreground flex justify-between">
                    <span>SELECTED TESTS ({selectedItems.length})</span>
                    <span>AMOUNT</span>
                </div>

                <ScrollArea className="flex-1 p-2 max-h-[240px]">
                    {selectedItems.length > 0 ? (
                        <div className="space-y-2">
                            {selectedItems.map(item => (
                                <div key={item.id} className="flex items-center justify-between p-2 bg-background rounded border shadow-sm group">
                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => handleRemoveItem(item.id)}
                                        >
                                            <X className="h-3 w-3" />
                                        </Button>
                                        <div>
                                            <p className="text-sm font-medium flex items-center gap-2">
                                                {item.name}
                                                <Badge variant="secondary" className="text-[10px] px-1 h-4">
                                                    {item.type}
                                                </Badge>
                                            </p>
                                            <p className="text-xs text-muted-foreground">{item.code}</p>
                                        </div>
                                    </div>
                                    <span className="font-medium text-sm">₹{item.price}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm opacity-50 py-10">
                            <TestTube className="h-8 w-8 mb-2" />
                            <p>No tests selected</p>
                            <p className="text-xs">Search and add tests above</p>
                        </div>
                    )}
                </ScrollArea>

                <div className="p-3 border-t bg-muted/20 flex justify-between items-center">
                    <span className="font-semibold text-sm">Total Amount</span>
                    <span className="text-lg font-bold text-primary">₹{totalAmount}</span>
                </div>
            </div>
        </div>
    )
}
