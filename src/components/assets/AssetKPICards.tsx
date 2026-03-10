import { Package, Wrench, CalendarClock, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AssetKPICardsProps {
  checkedOut: number;
  maintenance: number;
  reservationsToday: number;
  totalValue: number;
  onCardClick?: (filter: string) => void;
}

export function AssetKPICards({
  checkedOut,
  maintenance,
  reservationsToday,
  totalValue,
  onCardClick,
}: AssetKPICardsProps) {
  const cards = [
    {
      title: "Checked Out",
      value: checkedOut,
      icon: Package,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      filter: "checked_out",
    },
    {
      title: "In Maintenance",
      value: maintenance,
      icon: Wrench,
      color: "text-amber-600",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
      filter: "maintenance",
    },
    {
      title: "Reservations Today",
      value: reservationsToday,
      icon: CalendarClock,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950/30",
      filter: "reservations",
    },
    {
      title: "Total Asset Value",
      value: `$${totalValue.toLocaleString()}`,
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-950/30",
      filter: "all",
      isMonetary: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.title}
            className={cn(
              "cursor-pointer transition-all hover:shadow-md hover:scale-[1.02]",
              card.bgColor
            )}
            onClick={() => onCardClick?.(card.filter)}
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={cn("p-3 rounded-xl", card.bgColor)}>
                  <Icon className={cn("h-6 w-6", card.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{card.value}</p>
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
