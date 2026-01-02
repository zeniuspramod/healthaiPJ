import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Skeleton } from '@healthai/ui'

interface KPICardProps {
    title: string
    value: string | number
    change?: number
    trend?: 'up' | 'down' | 'stable'
    icon: LucideIcon
    iconColor: string
    iconBgColor: string
    loading?: boolean
    onClick?: () => void
}

export function KPICard({
    title,
    value,
    change,
    trend,
    icon: Icon,
    iconColor,
    iconBgColor,
    loading,
    onClick,
}: KPICardProps) {
    return (
        <Card
            className={`transition-shadow ${onClick ? 'cursor-pointer hover:shadow-lg' : ''}`}
            onClick={onClick}
        >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    {title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${iconBgColor}`}>
                    <Icon className={`h-4 w-4 ${iconColor}`} />
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-4 w-32" />
                    </div>
                ) : (
                    <>
                        <div className="text-2xl font-bold text-[#1E3A5F]">{value}</div>
                        {change !== undefined && trend && (
                            <div className="flex items-center gap-1 text-sm mt-1">
                                {trend === 'up' && (
                                    <TrendingUp className="h-4 w-4 text-green-600" />
                                )}
                                {trend === 'down' && (
                                    <TrendingDown className="h-4 w-4 text-red-600" />
                                )}
                                {trend === 'stable' && (
                                    <Minus className="h-4 w-4 text-gray-600" />
                                )}
                                <span
                                    className={
                                        trend === 'up'
                                            ? 'text-green-600'
                                            : trend === 'down'
                                                ? 'text-red-600'
                                                : 'text-gray-600'
                                    }
                                >
                                    {Math.abs(change)}%
                                </span>
                                <span className="text-muted-foreground">vs last period</span>
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    )
}
