import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Sparkles, Trophy } from "lucide-react";
import { format, parse } from "date-fns";

interface StarOfMonth {
  id: string;
  employee_name: string;
  department: string;
  month: string;
  reason: string;
  awarded_at: string;
}

interface StarOfMonthPopupProps {
  star: StarOfMonth;
  open: boolean;
  onAcknowledge: () => void;
  isLoading?: boolean;
}

export function StarOfMonthPopup({
  star,
  open,
  onAcknowledge,
  isLoading,
}: StarOfMonthPopupProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatMonth = (monthStr: string) => {
    try {
      const date = parse(monthStr, "yyyy-MM", new Date());
      return format(date, "MMMM yyyy");
    } catch {
      return monthStr;
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="sm:max-w-md overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {/* Decorative background */}
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 dark:from-yellow-950/20 dark:via-amber-950/20 dark:to-orange-950/20 -z-10" />
        
        {/* Decorative stars */}
        <div className="absolute top-4 right-4 text-yellow-400/50">
          <Sparkles className="h-6 w-6" />
        </div>
        <div className="absolute bottom-20 left-4 text-yellow-400/30">
          <Star className="h-4 w-4" />
        </div>
        <div className="absolute top-20 left-8 text-amber-400/40">
          <Star className="h-3 w-3" />
        </div>

        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="absolute -inset-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-400 rounded-full blur opacity-30 animate-pulse" />
              <Trophy className="relative h-12 w-12 text-yellow-500" />
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-yellow-600 via-amber-500 to-orange-500 bg-clip-text text-transparent">
            Star of the Month
          </DialogTitle>
          <DialogDescription className="text-base">
            {formatMonth(star.month)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center py-6 space-y-4">
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 to-amber-400 rounded-full blur-sm" />
            <Avatar className="relative h-24 w-24 border-4 border-white dark:border-gray-800 shadow-lg">
              <AvatarImage src="" alt={star.employee_name} />
              <AvatarFallback className="text-2xl bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900 dark:to-amber-900 text-yellow-700 dark:text-yellow-300">
                {getInitials(star.employee_name)}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-1 -right-1 bg-yellow-400 rounded-full p-1.5 shadow-lg">
              <Star className="h-4 w-4 text-white fill-white" />
            </div>
          </div>

          <div className="text-center space-y-1">
            <h3 className="text-xl font-semibold text-foreground">
              {star.employee_name}
            </h3>
            <p className="text-sm text-muted-foreground capitalize">
              {star.department} Department
            </p>
          </div>

          <div className="bg-white/80 dark:bg-gray-800/80 rounded-lg p-4 w-full border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-center italic text-muted-foreground">
              "{star.reason}"
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={onAcknowledge}
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-yellow-500 via-amber-500 to-orange-500 hover:from-yellow-600 hover:via-amber-600 hover:to-orange-600 text-white"
          >
            {isLoading ? "Acknowledging..." : "🎉 Congratulations! I have read and understood"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
