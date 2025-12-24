
import { Skeleton } from "./skeleton"

interface TableSkeletonProps {
    rows?: number
    columns?: number
}

export function TableSkeleton({ rows = 5, columns = 4 }: TableSkeletonProps) {
    return (
        <div className="space-y-3 p-4">
            <div className="flex gap-4 mb-4">
                {Array.from({ length: columns }).map((_, i) => (
                    <Skeleton key={`header-${i}`} className="h-4 w-full" />
                ))}
            </div>
            {Array.from({ length: rows }).map((_, i) => (
                <div key={`row-${i}`} className="flex gap-4">
                    {Array.from({ length: columns }).map((_, j) => (
                        <Skeleton key={`cell-${i}-${j}`} className="h-8 w-full" />
                    ))}
                </div>
            ))}
        </div>
    )
}
