import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { assetTypeCategories } from "@/lib/asset-types";

interface AssetTypeSelectProps {
  value: string;
  onValueChange: (value: string) => void;
}

export function AssetTypeSelect({ value, onValueChange }: AssetTypeSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filteredCategories = useMemo(() => {
    if (!search) return assetTypeCategories;
    const lower = search.toLowerCase();
    const result: Record<string, typeof assetTypeCategories[string]> = {};
    for (const [category, items] of Object.entries(assetTypeCategories)) {
      const filtered = items.filter(item => item.label.toLowerCase().includes(lower));
      if (filtered.length > 0) result[category] = filtered;
    }
    return result;
  }, [search]);

  const totalCount = Object.values(filteredCategories).reduce((s, items) => s + items.length, 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className={cn(!value && "text-muted-foreground")}>
            {value || "Select asset type..."}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start">
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search asset types..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>
        </div>
        <ScrollArea className="h-[300px]">
          {totalCount === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No types found</p>
          ) : (
            <div className="p-1">
              {Object.entries(filteredCategories).map(([category, items]) => (
                <div key={category}>
                  <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {category}
                  </p>
                  {items.map((item) => (
                    <button
                      key={item.label}
                      className={cn(
                        "flex items-center gap-2 w-full px-2 py-1.5 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground cursor-pointer",
                        value === item.label && "bg-accent"
                      )}
                      onClick={() => {
                        onValueChange(item.label);
                        setOpen(false);
                        setSearch("");
                      }}
                    >
                      <Check
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          value === item.label ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
