
import * as React from "react"
import { Check, ChevronsUpDown, Search } from "lucide-react"
import { cn } from "../lib/utils"
import { Button } from "./button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "./command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "./popover"
import { Badge } from "./badge"

interface TestOption {
    id: string
    name: string
    code: string
    price: number
    type: "TEST" | "PACKAGE"
}

interface TestSelectorProps {
    options: TestOption[]
    selectedValues: string[] // Array of test IDs
    onSelect: (values: string[]) => void
    className?: string
}

export function TestSelector({ options, selectedValues, onSelect, className }: TestSelectorProps) {
    const [open, setOpen] = React.useState(false)

    const handleSelect = (currentValue: string) => {
        const isSelected = selectedValues.includes(currentValue)
        if (isSelected) {
            onSelect(selectedValues.filter((value) => value !== currentValue))
        } else {
            onSelect([...selectedValues, currentValue])
        }
    }

    const selectedOptions = options.filter(opt => selectedValues.includes(opt.id))

    return (
        <div className={cn("space-y-4", className)}>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between"
                    >
                        {selectedValues.length > 0
                            ? `${selectedValues.length} tests selected`
                            : "Select tests or packages..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0">
                    <Command>
                        <CommandInput placeholder="Search tests..." />
                        <CommandList>
                            <CommandEmpty>No test found.</CommandEmpty>
                            <CommandGroup heading="Suggestions">
                                {options.map((option) => (
                                    <CommandItem
                                        key={option.id}
                                        value={option.name}
                                        onSelect={() => handleSelect(option.id)}
                                    >
                                        <Check
                                            className={cn(
                                                "mr-2 h-4 w-4",
                                                selectedValues.includes(option.id) ? "opacity-100" : "opacity-0"
                                            )}
                                        />
                                        <div className="flex flex-col flex-1">
                                            <div className="flex justify-between">
                                                <span>{option.name}</span>
                                                <span className="font-mono text-muted-foreground">₹{option.price}</span>
                                            </div>
                                            <div className="flex gap-2 text-xs text-muted-foreground">
                                                <span>{option.code}</span>
                                                {option.type === "PACKAGE" && <Badge variant="secondary" className="h-4 text-[10px]">Pkg</Badge>}
                                            </div>
                                        </div>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {/* Selected Items Summary */}
            {selectedOptions.length > 0 && (
                <div className="border rounded-md p-4 bg-muted/50">
                    <h4 className="text-sm font-medium mb-2">Selected Items</h4>
                    <div className="space-y-2">
                        {selectedOptions.map(opt => (
                            <div key={opt.id} className="flex justify-between text-sm">
                                <span>{opt.name}</span>
                                <span>₹{opt.price}</span>
                            </div>
                        ))}
                        <div className="border-t pt-2 mt-2 flex justify-between font-bold">
                            <span>Total</span>
                            <span>₹{selectedOptions.reduce((acc, curr) => acc + curr.price, 0)}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
