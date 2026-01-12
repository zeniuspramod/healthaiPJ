'use client'

import { useState } from 'react'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Alert, AlertDescription, Badge, Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui'
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, Shield } from 'lucide-react'

interface ValidationResult {
    isConsistent: boolean
    issues: string[]
    recommendations: string[]
}

interface AuthFlowComparison {
    tenantPortal: {
        portal: string
        usesAuthIdentities: boolean
        supportsMfa: boolean
        sessionManagement: string
        errorHandling: string[]
        securityFeatures: string[]
    }
    diagnosticPortal: {
        portal: string
        usesAuthIdentities: boolean
        supportsMfa: boolean
        sessionManagement: string
        errorHandling: string[]
        securityFeatures: string[]
    }
    isConsistent: boolean
    differences: string[]
}

export default function ValidationPage() {
    const [loading, setLoading] = useState(false)
    const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
    const [comparison, setComparison] = useState<AuthFlowComparison | null>(null)
    const [report, setReport] = useState<string>('')
    const [error, setError] = useState('')
    const [lastRun, setLastRun] = useState<string>('')

    const runValidation = async () => {
        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/admin/validation/cross-portal-consistency')
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Validation failed')
            }

            setValidationResult(data.validation)
            setComparison(data.comparison)
            setReport(data.report)
            setLastRun(data.timestamp)
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const StatusIcon = ({ isConsistent }: { isConsistent: boolean }) => {
        return isConsistent ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
        ) : (
            <XCircle className="h-5 w-5 text-red-600" />
        )
    }

    return (
        <div className="container mx-auto p-6 max-w-6xl">
            <div className="mb-6">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Shield className="h-6 w-6" />
                    Cross-Portal Authentication Validation
                </h1>
                <p className="text-muted-foreground mt-2">
                    Validate consistency between tenant and diagnostic portal authentication flows
                </p>
            </div>

            {error && (
                <Alert className="mb-4 border-red-200 bg-red-50">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-red-800">{error}</AlertDescription>
                </Alert>
            )}

            <div className="mb-6">
                <Button onClick={runValidation} disabled={loading} className="mr-4">
                    {loading ? (
                        <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Running Validation...
                        </>
                    ) : (
                        'Run Validation'
                    )}
                </Button>
                {lastRun && (
                    <span className="text-sm text-muted-foreground">
                        Last run: {new Date(lastRun).toLocaleString()}
                    </span>
                )}
            </div>

            {validationResult && (
                <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="comparison">Portal Comparison</TabsTrigger>
                        <TabsTrigger value="report">Full Report</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview">
                        <div className="grid gap-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <StatusIcon isConsistent={validationResult.isConsistent} />
                                        Overall Status
                                        <Badge variant={validationResult.isConsistent ? "default" : "destructive"}>
                                            {validationResult.isConsistent ? 'CONSISTENT' : 'INCONSISTENT'}
                                        </Badge>
                                    </CardTitle>
                                    <CardDescription>
                                        Authentication flow consistency between portals
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {validationResult.issues.length > 0 && (
                                        <div className="mb-4">
                                            <h4 className="font-semibold text-red-600 mb-2">Issues Found</h4>
                                            <ul className="list-disc list-inside space-y-1">
                                                {validationResult.issues.map((issue, index) => (
                                                    <li key={index} className="text-sm text-red-700">{issue}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {validationResult.recommendations.length > 0 && (
                                        <div>
                                            <h4 className="font-semibold text-orange-600 mb-2">Recommendations</h4>
                                            <ul className="list-disc list-inside space-y-1">
                                                {validationResult.recommendations.map((rec, index) => (
                                                    <li key={index} className="text-sm text-orange-700">{rec}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {validationResult.isConsistent && (
                                        <p className="text-green-700">
                                            ✅ All authentication flows are consistent between portals.
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="comparison">
                        {comparison && (
                            <div className="grid md:grid-cols-2 gap-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Tenant Portal</CardTitle>
                                        <CardDescription>Current authentication implementation</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span>Uses AuthIdentities:</span>
                                            <Badge variant={comparison.tenantPortal.usesAuthIdentities ? "default" : "destructive"}>
                                                {comparison.tenantPortal.usesAuthIdentities ? 'Yes' : 'No'}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span>MFA Support:</span>
                                            <Badge variant={comparison.tenantPortal.supportsMfa ? "default" : "secondary"}>
                                                {comparison.tenantPortal.supportsMfa ? 'Yes' : 'No'}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span>Session Management:</span>
                                            <Badge variant="outline">{comparison.tenantPortal.sessionManagement}</Badge>
                                        </div>
                                        <div>
                                            <span className="font-medium">Security Features:</span>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {comparison.tenantPortal.securityFeatures.map((feature, index) => (
                                                    <Badge key={index} variant="secondary" className="text-xs">
                                                        {feature}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle>Diagnostic Portal</CardTitle>
                                        <CardDescription>Reference authentication implementation</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span>Uses AuthIdentities:</span>
                                            <Badge variant={comparison.diagnosticPortal.usesAuthIdentities ? "default" : "destructive"}>
                                                {comparison.diagnosticPortal.usesAuthIdentities ? 'Yes' : 'No'}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span>MFA Support:</span>
                                            <Badge variant={comparison.diagnosticPortal.supportsMfa ? "default" : "secondary"}>
                                                {comparison.diagnosticPortal.supportsMfa ? 'Yes' : 'No'}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span>Session Management:</span>
                                            <Badge variant="outline">{comparison.diagnosticPortal.sessionManagement}</Badge>
                                        </div>
                                        <div>
                                            <span className="font-medium">Security Features:</span>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {comparison.diagnosticPortal.securityFeatures.map((feature, index) => (
                                                    <Badge key={index} variant="secondary" className="text-xs">
                                                        {feature}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {comparison.differences.length > 0 && (
                                    <Card className="md:col-span-2">
                                        <CardHeader>
                                            <CardTitle className="text-orange-600">Key Differences</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <ul className="list-disc list-inside space-y-1">
                                                {comparison.differences.map((diff, index) => (
                                                    <li key={index} className="text-sm">{diff}</li>
                                                ))}
                                            </ul>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="report">
                        <Card>
                            <CardHeader>
                                <CardTitle>Full Validation Report</CardTitle>
                                <CardDescription>Detailed analysis and recommendations</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded border overflow-auto max-h-96">
                                    {report}
                                </pre>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            )}
        </div>
    )
}