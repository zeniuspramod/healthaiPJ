'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { AlertTriangle, Package, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface InventoryItem {
    id: string
    name: string
    sku: string
    currentStock: number
    minStock: number
    unit: string
}

export function LowStockWidget() {
    const [items, setItems] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchLowStockItems()
    }, [])

    const fetchLowStockItems = async () => {
        try {
            const response = await fetch('/api/inventory/low-stock')
            if (response.ok) {
                const data = await response.json()
                setItems(data.slice(0, 5)) // Top 5
            }
        } catch (error) {
            console.error('Failed to fetch low stock items:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-orange-600" />
                            Low Stock Alerts
                        </CardTitle>
                        <CardDescription className="text-xs">Items below minimum stock</CardDescription>
                    </div>
                    <Badge className="bg-orange-600">{items.length}</Badge>
                </div>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No low stock items</p>
                ) : (
                    <div className="space-y-3">
                        {items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between">
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{item.name}</p>
                                    <p className="text-xs text-muted-foreground">{item.sku}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-red-600">
                                        {item.currentStock} {item.unit}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Min: {item.minStock}
                                    </p>
                                </div>
                            </div>
                        ))}
                        <Link href="/dashboard/inventory?filter=low-stock">
                            <Button variant="outline" size="sm" className="w-full mt-2">
                                View All
                                <ArrowRight className="h-3 w-3 ml-2" />
                            </Button>
                        </Link>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
