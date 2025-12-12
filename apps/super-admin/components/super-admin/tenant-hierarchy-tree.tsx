"use client"

import { useState } from "react"
import { ChevronRight, ChevronDown, Building2, Users } from "lucide-react"
import { Badge } from "@/components/ui"
import { Button } from "@/components/ui"
import { cn } from "@/lib/utils"

interface TenantNode {
  id: string
  name: string
  type: string
  childCount: number
  children?: TenantNode[]
}

interface TenantHierarchyTreeProps {
  nodes: TenantNode[]
  selectedTenantId?: string
  onSelectTenant: (tenantId: string) => void
}

interface TreeNodeProps {
  node: TenantNode
  level: number
  selectedTenantId?: string
  onSelectTenant: (tenantId: string) => void
}

function TreeNode({ node, level, selectedTenantId, onSelectTenant }: TreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const hasChildren = node.childCount > 0 || (node.children && node.children.length > 0)
  const isSelected = selectedTenantId === node.id

  const getTypeIcon = (type: string) => {
    const icons: Record<string, { icon: typeof Building2; color: string }> = {
      hospital: { icon: Building2, color: "text-blue-600" },
      clinic: { icon: Building2, color: "text-purple-600" },
      practice: { icon: Building2, color: "text-indigo-600" },
    }
    const config = icons[type] || icons.clinic
    const Icon = config.icon
    return <Icon className={cn("h-4 w-4", config.color)} />
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      hospital: "bg-blue-100 text-blue-800",
      clinic: "bg-purple-100 text-purple-800",
      practice: "bg-indigo-100 text-indigo-800",
    }
    return (
      <Badge variant="outline" className={cn("text-xs", colors[type] || "bg-gray-100 text-gray-800")}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    )
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-2 px-3 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors",
          isSelected && "bg-secondary/10 hover:bg-secondary/15"
        )}
        style={{ paddingLeft: `${level * 24 + 12}px` }}
        onClick={() => onSelectTenant(node.id)}
      >
        {/* Expand/Collapse Button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0"
          onClick={(e) => {
            e.stopPropagation()
            if (hasChildren) {
              setIsExpanded(!isExpanded)
            }
          }}
          disabled={!hasChildren}
        >
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )
          ) : (
            <div className="h-4 w-4" />
          )}
        </Button>

        {/* Organization Icon */}
        {getTypeIcon(node.type)}

        {/* Tenant Name */}
        <span className={cn("font-medium text-sm flex-1", isSelected && "text-secondary")}>
          {node.name}
        </span>

        {/* Type Badge */}
        {getTypeBadge(node.type)}

        {/* Child Count */}
        {hasChildren && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3 w-3" />
            <span>{node.childCount}</span>
          </div>
        )}
      </div>

      {/* Children */}
      {isExpanded && node.children && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              selectedTenantId={selectedTenantId}
              onSelectTenant={onSelectTenant}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function TenantHierarchyTree({
  nodes,
  selectedTenantId,
  onSelectTenant,
}: TenantHierarchyTreeProps) {
  if (!nodes || nodes.length === 0) {
    return (
      <div className="text-center py-12">
        <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No tenants found</p>
        <p className="text-sm text-muted-foreground mt-1">
          Create your first tenant to get started
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          level={0}
          selectedTenantId={selectedTenantId}
          onSelectTenant={onSelectTenant}
        />
      ))}
    </div>
  )
}

