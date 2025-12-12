import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2, Upload } from "lucide-react"

interface DocumentsFormProps {
    formData: any
    setFormData: (data: any) => void
}

export function DocumentsForm({ formData, setFormData }: DocumentsFormProps) {
    const addDocument = () => {
        setFormData({
            ...formData,
            documents: [
                ...(formData.documents || []),
                {
                    title: "",
                    type: "report",
                    fileUrl: "", // In a real app, this would be populated after upload
                    fileType: "application/pdf",
                    size: 0,
                    description: ""
                }
            ]
        })
    }

    const removeDocument = (index: number) => {
        const newDocs = [...(formData.documents || [])]
        newDocs.splice(index, 1)
        setFormData({ ...formData, documents: newDocs })
    }

    const updateDocument = (index: number, field: string, value: any) => {
        const newDocs = [...(formData.documents || [])]
        newDocs[index] = { ...newDocs[index], [field]: value }
        setFormData({ ...formData, documents: newDocs })
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-[#1E3A5F]">Patient Documents</h3>
                <Button type="button" variant="outline" size="sm" onClick={addDocument}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Document
                </Button>
            </div>

            {(formData.documents || []).length === 0 && (
                <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                    No documents added. Click "Add Document" to add existing reports.
                </div>
            )}

            <div className="space-y-4">
                {(formData.documents || []).map((doc: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg bg-gray-50 relative">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => removeDocument(index)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Document Title *</Label>
                                <Input
                                    value={doc.title}
                                    onChange={(e) => updateDocument(index, "title", e.target.value)}
                                    placeholder="e.g. Blood Test Results"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <Select
                                    value={doc.type}
                                    onValueChange={(value) => updateDocument(index, "type", value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="report">Lab Report</SelectItem>
                                        <SelectItem value="scan">Imaging/Scan</SelectItem>
                                        <SelectItem value="prescription">Prescription</SelectItem>
                                        <SelectItem value="letter">Referral Letter</SelectItem>
                                        <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2 mb-4">
                            <Label>File Upload</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="file"
                                    className="hidden"
                                    id={`file-upload-${index}`}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0]
                                        if (file) {
                                            const newDocs = [...(formData.documents || [])]
                                            newDocs[index] = {
                                                ...newDocs[index],
                                                title: file.name,
                                                fileUrl: URL.createObjectURL(file), // Local preview URL
                                                fileType: file.type,
                                                size: file.size
                                            }
                                            setFormData({ ...formData, documents: newDocs })
                                        }
                                    }}
                                />
                                <Label
                                    htmlFor={`file-upload-${index}`}
                                    className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9"
                                >
                                    <Upload className="h-4 w-4" />
                                </Label>
                                {doc.fileUrl ? (
                                    <span className="text-xs text-green-600 flex items-center gap-1">
                                        Uploaded: {doc.title}
                                    </span>
                                ) : (
                                    <span className="text-xs text-gray-500">No file chosen</span>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Input
                                value={doc.description}
                                onChange={(e) => updateDocument(index, "description", e.target.value)}
                                placeholder="Brief description..."
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
