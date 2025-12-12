"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileSignature, CheckCircle, XCircle } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface ConsentsListProps {
    consents: any[]
}

export function ConsentsList({ consents }: ConsentsListProps) {
    if (!consents || consents.length === 0) {
        return (
            <Card>
                <CardContent className="py-12 text-center">
                    <FileSignature className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No consents recorded</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {consents.map((consent: any) => (
                <Card key={consent.id}>
                    <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                            <div className="space-y-1">
                                <CardTitle className="text-base text-[#1E3A5F]">{consent.title}</CardTitle>
                                <Badge variant={consent.status === 'granted' ? 'default' : 'destructive'}>
                                    {consent.status}
                                </Badge>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="ghost" size="sm" onClick={() => alert("Edit consent functionality")}>
                                    Edit
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => alert("Delete consent functionality")}>
                                    Delete
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2 text-sm">
                            <p className="text-muted-foreground">{consent.description}</p>
                            <div className="flex items-center gap-2 pt-2 border-t">
                                {consent.status === 'granted' ? (
                                    <CheckCircle className="h-4 w-4 text-green-500" />
                                ) : (
                                    <XCircle className="h-4 w-4 text-red-500" />
                                )}
                                <span>
                                    {consent.status === 'granted' ? 'Granted on' : 'Revoked on'}{' '}
                                    {formatDate(new Date(consent.grantedDate))}
                                </span>
                            </div>
                            {consent.expiryDate && (
                                <p className="text-xs text-muted-foreground">
                                    Expires: {formatDate(new Date(consent.expiryDate))}
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    )
}
