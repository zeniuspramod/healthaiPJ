"use client";

import { useState, useEffect, useRef } from "react";
import { Search, Plus, UserPlus } from "lucide-react";
import { Input, Button } from "@healthai/ui";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@healthai/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { AddProviderDialog } from "@/components/referring-providers/add-provider-dialog";

interface ReferringProvider {
  id: string;
  name: string;
  type: string;
  phone: string;
  hospitalName?: string;
}

interface ReferringDoctorAutocompleteProps {
  onSelect: (
    provider:
      | ReferringProvider
      | { name: string; phone?: string; email?: string },
  ) => void;
  selectedProvider?: ReferringProvider | null;
}

export function ReferringDoctorAutocomplete({
  onSelect,
  selectedProvider,
}: ReferringDoctorAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [providers, setProviders] = useState<ReferringProvider[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const addProviderButtonRef = useRef<HTMLButtonElement>(null);

  const debouncedQuery = useDebounce(query, 300);

  // Search providers when query changes
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 3) {
      setProviders([]);
      return;
    }

    setIsLoading(true);
    fetch(`/api/referring-providers?q=${encodeURIComponent(debouncedQuery)}`)
      .then((res) => res.json())
      .then((data) => {
        setProviders(data);
      })
      .catch((err) => {
        console.error("Error searching providers:", err);
        setProviders([]);
      })
      .finally(() => setIsLoading(false));
  }, [debouncedQuery]);

  const handleSelectProvider = (provider: ReferringProvider) => {
    onSelect(provider);
    setOpen(false);
    setQuery("");
  };

  const handleOpenAddDialog = () => {
    // Close the popover first
    setOpen(false);
    // Trigger the AddProviderDialog
    setTimeout(() => {
      addProviderButtonRef.current?.click();
    }, 100);
  };

  const handleProviderCreated = async () => {
    // Refresh the provider list after creating a new one
    if (query.length >= 3) {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/referring-providers?q=${encodeURIComponent(query)}`,
        );
        const data = await res.json();
        setProviders(data);

        // If only one provider matches, auto-select it
        if (data.length === 1) {
          handleSelectProvider(data[0]);
        }
      } catch (err) {
        console.error("Error refreshing providers:", err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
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
              <span className="text-muted-foreground">
                Select referring doctor...
              </span>
            )}
            <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[400px] p-0"
          align="start"
          sideOffset={4}
          avoidCollisions={true}
          onOpenAutoFocus={(e: Event) => {
            // Prevent default auto-focus behavior and manually focus the input
            e.preventDefault();
            if (e.currentTarget) {
              const input = (e.currentTarget as HTMLElement).querySelector(
                "input",
              );
              if (input) {
                setTimeout(() => input.focus(), 0);
              }
            }
          }}
          onInteractOutside={(e) => {
            // Prevent closing when clicking inside the Dialog
            e.preventDefault();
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
                      onClick={handleOpenAddDialog}
                      className="w-full"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add new doctor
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
                    onSelect={handleOpenAddDialog}
                    className="cursor-pointer border-t"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    <span>Add new doctor</span>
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

      {/* Hidden Add Provider Dialog - triggered programmatically */}
      <div style={{ display: "none" }}>
        <AddProviderDialog
          onSuccess={handleProviderCreated}
          trigger={<button ref={addProviderButtonRef} />}
        />
      </div>
    </div>
  );
}
