"use client"

import {
    Card,
    CardContent,
    Button,
    Badge,
    Input,
    Tabs,
    TabsList,
    TabsTrigger,
    Pagination,
    ScrollArea
} from "@healthai/ui"
import { Plus, Search, Mail, MessageSquare, Phone, Smartphone, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface TemplateListSidebarProps {
    templates: any[]
    activeTab: string
    onTabChange: (val: string) => void
    selectedId: string | null
    onSelect: (id: string) => void
    onCreate: () => void
    isLoading: boolean

    // Pagination props
    page: number
    totalPages: number
    pageSize: number
    total: number
    onPageChange: (page: number) => void
    onPageSizeChange: (size: number) => void
}

export function TemplateListSidebar({
    templates,
    activeTab,
    onTabChange,
    selectedId,
    onSelect,
    onCreate,
    isLoading,
    page,
    totalPages,
    pageSize,
    total,
    onPageChange,
    onPageSizeChange
}: TemplateListSidebarProps) {

    const getIcon = (type: string) => {
        switch (type) {
            case 'EMAIL': return <Mail className="h-4 w-4" />
            case 'SMS': return <MessageSquare className="h-4 w-4" />
            case 'WHATSAPP': return <Smartphone className="h-4 w-4" />
            case 'VOICE': return <Phone className="h-4 w-4" />
            default: return <Mail className="h-4 w-4" />
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] border-r bg-white/50 w-[350px] min-w-[350px]">
            {/* Header Actions */}
            <div className="p-4 border-b space-y-4">
                <Button onClick={onCreate} className="w-full bg-[#1E3A5F] hover:bg-[#1E3A5F]/90">
                    <Plus className="mr-2 h-4 w-4" />
                    New Template
                </Button>

                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Search templates..."
                        className="pl-9 bg-background"
                    />
                </div>

                <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
                    <TabsList className="grid w-full grid-cols-4 h-9">
                        <TabsTrigger value="EMAIL" title="Email"><Mail className="h-4 w-4" /></TabsTrigger>
                        <TabsTrigger value="SMS" title="SMS"><MessageSquare className="h-4 w-4" /></TabsTrigger>
                        <TabsTrigger value="WHATSAPP" title="WhatsApp"><Smartphone className="h-4 w-4" /></TabsTrigger>
                        <TabsTrigger value="VOICE" title="Voice"><Phone className="h-4 w-4" /></TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* List */}
            <ScrollArea className="flex-1">
                <div className="flex flex-col">
                    {isLoading ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : templates.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                            No templates found.
                        </div>
                    ) : (
                        templates.map((template) => (
                            <button
                                key={template.id}
                                onClick={() => onSelect(template.id)}
                                className={cn(
                                    "flex flex-col items-start gap-2 p-4 text-left hover:bg-muted/50 transition-colors border-b",
                                    selectedId === template.id && "bg-blue-50/50 border-l-4 border-l-[#1E3A5F]"
                                )}
                            >
                                <div className="flex w-full flex-col gap-1">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 font-semibold text-sm truncate max-w-[200px]">
                                            {getIcon(template.type)}
                                            <span className={cn(selectedId === template.id ? "text-[#1E3A5F]" : "")}>
                                                {template.name}
                                            </span>
                                        </div>
                                        {template.isSystem && (
                                            <Badge variant="secondary" className="text-[10px] h-5">Sys</Badge>
                                        )}
                                    </div>

                                    <div className="text-xs text-muted-foreground line-clamp-2 w-full">
                                        {template.subject || template.content || "No content"}
                                    </div>

                                    <div className="flex items-center gap-2 mt-1">
                                        <Badge variant="outline" className="text-[10px] h-5 px-1 font-normal text-muted-foreground">
                                            {template.language}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground ml-auto">
                                            {new Date(template.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </ScrollArea>

            {/* Usage of Shared Pagination Component */}
            <div className="p-2 border-t bg-background">
                <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    pageSize={pageSize}
                    pageSizeOptions={[10, 25, 50]}
                    total={total}
                    itemName="items"
                    onPageChange={onPageChange}
                    onPageSizeChange={onPageSizeChange}
                    compact={true} // Assuming compact mode exists or standard is small enough
                />
            </div>
        </div>
    )
}
