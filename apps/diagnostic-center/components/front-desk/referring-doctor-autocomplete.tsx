"use client"

import { useState, useEffect } from "react"
import { Search, Plus, UserPlus } from "lucide-react"
import { Input, Button } from "@healthai/ui"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { useDebounce } from "@/lib/hooks/use-debounce"

interface ReferringProvider {
    id: string
    name: string
    type: string
    phone: string
    hospitalName?: string
}

interface ReferringDoctorAutocompleteProps {
    onSelect: (provider: ReferringProvider | { name: string; phone?: string; email?: string }) => void
    selectedProvider?: ReferringProvider | null
}

export function ReferringDoctorAutocomplete({ onSelect, selectedProvider }: ReferringDoctorAutocompleteProps) {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState("")
    const [providers, setProviders] = useState<ReferringProvider[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [showAddNew, setShowAddNew] = useState(false)
    const [newProviderName, setNewProviderName] = useState("")

    const debouncedQuery = useDebounce(query, 300)

    // Search providers when query changes
    useEffect(() => {
        if (!debouncedQuery || debouncedQuery.length < 3) {
            setProviders([])
            setShowAddNew(false)
            return
        }

        setIsLoading(true)
        fetch(`/api/referring-providers?q=${encodeURIComponent(debouncedQuery)}`)
            .then(res => res.json())
            .then(data => {
                setProviders(data)
                setShowAddNew(data.length === 0)
            })
            .catch(err => {
                console.error('Error searching providers:', err)
                setProviders([])
            })
            .finally(() => setIsLoading(false))
    }, [debouncedQuery])

    const handleSelectProvider = (provider: ReferringProvider) => {
        onSelect(provider)
        setOpen(false)
        setQuery("")
    }

    const handleAddNew = async () => {
        if (!query.trim()) return

        try {
            // Create the provider in the database
            const res = await fetch('/api/referring-providers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'doctor',
                    name: query.trim(),
                    phone: '', // Will be filled later if needed
                    email: '',
                    hospitalName: '',
                    commissionType: 'percentage',
                    commissionValue: 0
                })
            })

            if (!res.ok) {
                throw new Error('Failed to create provider')
            }

            const newProvider = await res.json()

            // Pass the created provider to the parent
            onSelect(newProvider)
            setOpen(false)
            setQuery("")
        } catch (error) {
            console.error('Error creating provider:', error)
            // Fallback to just passing the name if API fails
            onSelect({ name: query.trim() })
            setOpen(false)
            setQuery("")
        }
    }

    return (
        <div className="space-y-2">
            <Popover open={open} onOpenChange={setOpen} modal={true}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between"
                    >
                        {selectedProvider ? (
                            <span className="flex items-center gap-2">
                                <UserPlus className="h-4 w-4" />
                                {selectedProvider.name}
                                {selectedProvider.hospitalName && (
                                    <span className="text-muted-foreground text-sm">
                                        ({selectedProvider.hospitalName})
                                    </span>
                                )}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">Select referring doctor...</span>
                        )}
                        <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    className="w-[400px] p-0"
                    align="start"
                    onOpenAutoFocus={(e) => {
                        // Prevent default auto-focus behavior and manually focus the input
                        e.preventDefault();
                        const input = e.currentTarget.querySelector('input');
                        if (input) {
                            setTimeout(() => input.focus(), 0);
                        }
                    }}
                >
                    <Command shouldFilter={false}>
                        <CommandInput
                            placeholder="Type doctor name (min 3 letters)..."
                            value={query}
                            onValueChange={setQuery}
                        />
                        <CommandList>
                            {isLoading && (
                                <div className="py-6 text-center text-sm text-muted-foreground">
                                    Searching...
                                </div>
                            )}
                            {!isLoading && query.length >= 3 && providers.length === 0 && (
                                <CommandEmpty>
                                    <div className="space-y-3 py-4">
                                        <p className="text-sm text-muted-foreground">
                                            No doctors found with name "{query}"
                                        </p>
                                        <Button
                                            size="sm"
                                            onClick={handleAddNew}
                                            className="w-full"
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Add "{query}" as new doctor
                                        </Button>
                                    </div>
                                </CommandEmpty>
                            )}
                            {providers.length > 0 && (
                                <CommandGroup heading="Existing Doctors">
                                    {providers.map((provider) => (
                                        <CommandItem
                                            key={provider.id}
                                            value={provider.id}
                                            onSelect={() => handleSelectProvider(provider)}
                                            className="cursor-pointer"
                                        >
                                            <div className="flex flex-col gap-1">
                                                <div className="font-medium">{provider.name}</div>
                                                <div className="text-sm text-muted-foreground">
                                                    {provider.hospitalName && (
                                                        <span>{provider.hospitalName} • </span>
                                                    )}
                                                    <span>{provider.phone}</span>
                                                </div>
                                            </div>
                                        </CommandItem>
                                    ))}
                                    <CommandItem
                                        value="add-new"
                                        onSelect={handleAddNew}
                                        className="cursor-pointer border-t"
                                    >
                                        <Plus className="mr-2 h-4 w-4" />
                                        <span>Add "{query}" as new doctor</span>
                                    </CommandItem>
                                </CommandGroup>
                            )}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
            {selectedProvider && (
                <p className="text-sm text-muted-foreground">
                    {selectedProvider.phone && `Phone: ${selectedProvider.phone}`}
                </p>
            )}
        </div>
    )
}
