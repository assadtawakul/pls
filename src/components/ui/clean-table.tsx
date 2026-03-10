import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useState } from "react";

interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface CleanTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKey?: keyof T;
  emptyMessage?: string;
  className?: string;
  onRowClick?: (item: T) => void;
}

export function CleanTable<T extends Record<string, any>>({
  data,
  columns,
  searchable = false,
  searchPlaceholder = "Search...",
  searchKey,
  emptyMessage = "No data available",
  className,
  onRowClick,
}: CleanTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = searchable && searchKey
    ? data.filter((item) =>
        String(item[searchKey])
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      )
    : data;

  return (
    <div className={cn("space-y-4", className)}>
      {searchable && (
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-muted/30 border-0 focus-visible:ring-1 focus-visible:ring-primary/30"
          />
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-border/60">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-b from-muted/50 to-muted/30 border-b border-border/50">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider",
                    column.className
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-card">
            {filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              filteredData.map((item, index) => (
                <tr
                  key={index}
                  className={cn(
                    "border-b border-border/40 last:border-0 hover:bg-muted/30 transition-colors",
                    onRowClick && "cursor-pointer"
                  )}
                  onClick={() => onRowClick?.(item)}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn("px-4 py-3.5 text-sm", column.className)}
                    >
                      {column.render
                        ? column.render(item)
                        : item[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface AvatarCellProps {
  name: string;
  subtitle?: string;
  avatarUrl?: string;
}

export function AvatarCell({ name, subtitle, avatarUrl }: AvatarCellProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Generate a consistent color based on name
  const colors = [
    "bg-purple-100 text-purple-600",
    "bg-pink-100 text-pink-600",
    "bg-blue-100 text-blue-600",
    "bg-green-100 text-green-600",
    "bg-orange-100 text-orange-600",
    "bg-cyan-100 text-cyan-600",
  ];
  const colorIndex = name.charCodeAt(0) % colors.length;

  return (
    <div className="flex items-center gap-3">
      <div className={cn(
        "h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium",
        avatarUrl ? "" : colors[colorIndex]
      )}>
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className="h-8 w-8 rounded-full object-cover" />
        ) : (
          initials
        )}
      </div>
      <div>
        <p className="font-medium text-foreground">{name}</p>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}

interface StatusBadgeProps {
  status: string;
  variant?: "success" | "warning" | "destructive" | "info" | "muted";
}

export function StatusBadge({ status, variant = "muted" }: StatusBadgeProps) {
  const variantClasses: Record<string, string> = {
    success: "text-green-600",
    warning: "text-orange-600",
    destructive: "text-red-600",
    info: "text-blue-600",
    muted: "text-muted-foreground",
  };

  const dotClasses: Record<string, string> = {
    success: "bg-green-500",
    warning: "bg-orange-500",
    destructive: "bg-red-500",
    info: "bg-blue-500",
    muted: "bg-muted-foreground/50",
  };

  return (
    <div className={cn("flex items-center gap-1.5 text-sm", variantClasses[variant])}>
      <span className={cn("w-1.5 h-1.5 rounded-full", dotClasses[variant])} />
      {status}
    </div>
  );
}
