"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import { Plus, Search, Edit, Trash2, TestTube, Clock, Upload, Download } from "lucide-react"
import { TestFormDialog } from "@/components/tests/test-form-dialog"
import { useToast } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"

interface LabTest {
    id: string
    code: string
    name: string
    category: string
    mrp: number
    turnaroundTime: number
    sampleType: string
    equipmentId?: string
    equipment?: { name: string }
    isActive: boolean
}

const ITEMS_PER_PAGE = 10

export default function LabTestsPage() {
    const [tests, setTests] = useState<LabTest[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
    const [selectedTest, setSelectedTest] = useState<LabTest | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [importing, setImporting] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { toast } = useToast()

    useEffect(() => {
        fetchTests()
    }, [])

    const fetchTests = async () => {
        try {
            const res = await fetch("/api/lab-tests")
            if (res.ok) {
                const data = await res.json()
                setTests(data)
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch lab tests",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        await fetchTests()
        setIsDialogOpen(false)
        setSelectedTest(null)
    }

    const handleEdit = (test: LabTest) => {
        setSelectedTest(test)
        setIsDialogOpen(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this test?")) return

        try {
            const res = await fetch(`/api/lab-tests/${id}`, { method: "DELETE" })
            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Test deleted successfully",
                })
                fetchTests()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete test",
                variant: "destructive",
            })
        }
    }

    const handleDownloadSample = () => {
        const link = document.createElement('a')
        link.href = '/sample-lab-tests.csv'
        link.download = 'sample-lab-tests.csv'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        setImporting(true)
        const formData = new FormData()
        formData.append('file', file)

        try {
            const res = await fetch('/api/lab-tests/import', {
                method: 'POST',
                body: formData
            })

            if (res.ok) {
                const result = await res.json()
                toast({
                    title: "Import Successful",
                    description: `Imported ${result.imported} tests. ${result.errors > 0 ? `${result.errors} errors.` : ''}`,
                })
                fetchTests()
                setIsImportDialogOpen(false)
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Import Failed",
                description: "Failed to import lab tests. Please check the file format.",
                variant: "destructive",
            })
        } finally {
            setImporting(false)
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
        }
    }

    const filteredTests = tests.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const totalPages = Math.ceil(filteredTests.length / ITEMS_PER_PAGE)
    const paginatedTests = filteredTests.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    )

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Lab Tests Management</h1>
                    <p className="text-muted-foreground">Manage laboratory test catalog</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setIsImportDialogOpen(true)}
                        className="gap-2"
                    >
                        <Upload className="h-4 w-4" />
                        Import Tests
                    </Button>
                    <Button onClick={() => { setSelectedTest(null); setIsDialogOpen(true) }} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Add Test
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, code, or category..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                                setCurrentPage(1)
                            }}
                            className="pl-10"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-muted-foreground">Loading tests...</div>
                        </div>
                    ) : paginatedTests.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <TestTube className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                            <p className="text-muted-foreground">
                                {searchQuery ? "No tests found matching your search" : "No tests added yet"}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                {paginatedTests.map((test) => (
                                    <div
                                        key={test.id}
                                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="p-2 bg-muted rounded-lg">
                                                <TestTube className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-semibold">{test.name}</p>
                                                    <Badge variant="outline" className="text-xs">
                                                        {test.code}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                                    <span>{test.category}</span>
                                                    <span>•</span>
                                                    <span>{test.sampleType}</span>
                                                    {test.equipment && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{test.equipment.name}</span>
                                                        </>
                                                    )}
                                                    <span>•</span>
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {test.turnaroundTime}h
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-lg font-bold">₹{test.mrp.toLocaleString('en-IN')}</p>
                                                <Badge variant={test.isActive ? "default" : "outline"} className="text-xs">
                                                    {test.isActive ? "Active" : "Inactive"}
                                                </Badge>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(test)}
                                                    title="Edit"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(test.id)}
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                pageSize={ITEMS_PER_PAGE}
                                pageSizeOptions={[10, 25, 50]}
                                total={filteredTests.length}
                                itemName="tests"
                                onPageChange={setCurrentPage}
                                onPageSizeChange={() => { }}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            <TestFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                test={selectedTest}
                onSave={handleSave}
            />

            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Import Lab Tests</DialogTitle>
                        <DialogDescription>
                            Upload a CSV file to import multiple lab tests at once
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
                            <div>
                                <p className="font-medium">Download Sample CSV</p>
                                <p className="text-sm text-muted-foreground">
                                    Get a template with example data
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleDownloadSample}
                                className="gap-2"
                            >
                                <Download className="h-4 w-4" />
                                Download
                            </Button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Upload CSV File</label>
                            <div className="flex items-center gap-2">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv"
                                    onChange={handleFileSelect}
                                    className="hidden"
                                    id="csv-upload"
                                />
                                <Button
                                    variant="outline"
                                    className="w-full gap-2"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={importing}
                                >
                                    <Upload className="h-4 w-4" />
                                    {importing ? 'Importing...' : 'Choose File'}
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                CSV file with lab test data. Maximum file size: 5MB
                            </p>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-lg">
                            <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                                📋 CSV Format Requirements
                            </p>
                            <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1">
                                <li>• First row must contain column headers</li>
                                <li>• Required fields: code, name, category, mrp, sampleType, turnaroundTime</li>
                                <li>• Boolean fields: use "true" or "false"</li>
                                <li>• Numeric fields: use numbers without currency symbols</li>
                            </ul>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
