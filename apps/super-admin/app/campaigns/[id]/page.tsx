
"use client"

import { useParams, useRouter } from 'next/navigation'
import useSWR, { mutate } from 'swr'
import { toast } from 'sonner'
import {
    Badge,
    Button,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from '@healthai/ui'
import {
    Loader2,
    ArrowLeft,
    PauseCircle,
    PlayCircle,
    StopCircle,
    Trash2,
    Settings,
    LayoutDashboard,
    Users
} from 'lucide-react'
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { CampaignStats } from '@/components/campaigns/campaign-stats'
import { CampaignEnrollmentList } from '@/components/campaigns/campaign-enrollment-list'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function CampaignDetailsPage() {
    const params = useParams()
    const router = useRouter()
    const id = params.id as string

    const { data, error, isLoading } = useSWR(`/api/campaigns/${id}`, fetcher)
    const { data: statsData } = useSWR(`/api/campaigns/${id}/stats`, fetcher, { refreshInterval: 10000 })

    const campaign = data?.campaign
    const stats = statsData?.stats

    const handleStatusChange = async (newStatus: string) => {
        try {
            const res = await fetch(`/api/campaigns/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            })

            if (!res.ok) throw new Error('Failed to update status')

            toast.success(`Campaign ${newStatus}`)
            mutate(`/api/campaigns/${id}`) // Refresh data
        } catch (error) {
            toast.error('Failed to update campaign status')
        }
    }

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this campaign? This action cannot be undone.')) return

        try {
            const res = await fetch(`/api/campaigns/${id}`, {
                method: 'DELETE'
            })

            if (!res.ok) throw new Error('Failed to delete campaign')

            toast.success('Campaign deleted')
            router.push('/campaigns')
        } catch (error) {
            toast.error('Failed to delete campaign')
        }
    }

    if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
    if (error || !campaign) return <div className="p-8 text-center text-red-500">Failed to load campaign</div>

    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="outline" size="icon" onClick={() => router.back()}>
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">{campaign.name}</h1>
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Badge variant={
                                    campaign.status === 'active' ? 'default' :
                                        campaign.status === 'completed' ? 'secondary' :
                                            'outline'
                                }>
                                    {campaign.status.toUpperCase()}
                                </Badge>
                                <span className="text-sm">Created {new Date(campaign.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {campaign.status === 'active' && (
                            <Button variant="outline" size="sm" onClick={() => handleStatusChange('paused')}>
                                <PauseCircle className="h-4 w-4 mr-2" />
                                Pause
                            </Button>
                        )}
                        {(campaign.status === 'paused' || campaign.status === 'draft') && (
                            <Button variant="outline" size="sm" onClick={() => handleStatusChange('active')}>
                                <PlayCircle className="h-4 w-4 mr-2" />
                                Start / Resume
                            </Button>
                        )}
                        {campaign.status !== 'completed' && campaign.status !== 'stopped' && (
                            <Button variant="outline" size="sm" onClick={() => handleStatusChange('stopped')}>
                                <StopCircle className="h-4 w-4 mr-2" />
                                Stop
                            </Button>
                        )}

                        <div className="h-6 w-px bg-border mx-2" />

                        <Button variant="destructive" size="icon" onClick={handleDelete} title="Delete Campaign">
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Content Tabs */}
                <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="overview">
                            <LayoutDashboard className="h-4 w-4 mr-2" />
                            Overview
                        </TabsTrigger>
                        <TabsTrigger value="enrollments">
                            <Users className="h-4 w-4 mr-2" />
                            Enrollments
                        </TabsTrigger>
                        <TabsTrigger value="configuration">
                            <Settings className="h-4 w-4 mr-2" />
                            Configuration
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                        {stats && <CampaignStats stats={stats} />}

                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                            <Card className="col-span-4">
                                <CardHeader>
                                    <CardTitle>Recent Activity</CardTitle>
                                    <CardDescription>Latest enrollments and updates</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <CampaignEnrollmentList campaignId={id} />
                                </CardContent>
                            </Card>
                            <Card className="col-span-3">
                                <CardHeader>
                                    <CardTitle>Campaign Steps</CardTitle>
                                    <CardDescription>Sequence of actions</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {campaign.steps?.map((step: any, idx: number) => (
                                            <div key={step.id} className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                                                    {idx + 1}
                                                </div>
                                                <div className="grid gap-1">
                                                    <p className="text-sm font-medium leading-none">
                                                        {step.type}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Wait {step.delayMinutes} min
                                                    </p>
                                                    {step.subject && (
                                                        <p className="text-xs text-muted-foreground font-medium">
                                                            "{step.subject}"
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="enrollments" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Enrollment History</CardTitle>
                                <CardDescription>
                                    View all leads and tenants enrolled in this campaign.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <CampaignEnrollmentList campaignId={id} />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="configuration" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Campaign Configuration</CardTitle>
                                <CardDescription>Current settings (Read-only)</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <span className="font-semibold">Type:</span> {campaign.type}
                                    </div>
                                    <div>
                                        <span className="font-semibold">Target Type:</span> {campaign.targetType}
                                    </div>
                                    <div>
                                        <span className="font-semibold">Trigger:</span> {campaign.triggerType}
                                    </div>
                                    {campaign.triggerEvent && (
                                        <div>
                                            <span className="font-semibold">Event:</span> {campaign.triggerEvent}
                                        </div>
                                    )}
                                    <div>
                                        <span className="font-semibold">Start Date:</span> {new Date(campaign.startDate).toLocaleDateString()}
                                    </div>
                                    {campaign.endDate && (
                                        <div>
                                            <span className="font-semibold">End Date:</span> {new Date(campaign.endDate).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </SuperAdminLayout>
    )
}
