import { Card, CardContent } from "@/components/ui/card";
import { 
  Shield, Star, Heart, Clock, DollarSign, 
  PiggyBank, Moon, AlertCircle, CheckCircle2, XCircle
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Perks = Database["public"]["Tables"]["employee_perks"]["Row"];

interface PerksTabProps {
  data: Perks | null;
}

function PerkItem({ 
  label, 
  icon: Icon, 
  eligible 
}: { 
  label: string; 
  icon: any; 
  eligible: boolean | null;
}) {
  return (
    <Card className={eligible ? "border-success/30 bg-success/5" : ""}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
            eligible 
              ? "bg-success/10 text-success" 
              : "bg-muted text-muted-foreground"
          }`}>
            <Icon className="h-5 w-5" />
          </div>
          
          <div className="flex-1">
            <h4 className="font-medium text-foreground">{label}</h4>
          </div>
          
          <div>
            {eligible ? (
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-medium">Eligible</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <XCircle className="h-5 w-5" />
                <span className="text-sm">Not Eligible</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PerksTab({ data }: PerksTabProps) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No perks information available</p>
        <p className="text-sm">HR will configure your eligibility</p>
      </div>
    );
  }

  const perksList = [
    {
      label: "Insurance Coverage",
      icon: Shield,
      eligible: data.insurance_eligible,
    },
    {
      label: "Star of the Month Recognition",
      icon: Star,
      eligible: data.star_of_month_eligible,
    },
    {
      label: "Marriage Bonus",
      icon: Heart,
      eligible: data.marriage_bonus_eligible,
    },
    {
      label: "Weekend Work Compensation",
      icon: Clock,
      eligible: data.weekend_compensation_eligible,
    },
    {
      label: "Leave Encashment",
      icon: DollarSign,
      eligible: data.leave_encashment_eligible,
    },
    {
      label: "Provident Fund",
      icon: PiggyBank,
      eligible: data.provident_fund_eligible,
    },
    {
      label: "Late Sitting Compensation",
      icon: Moon,
      eligible: data.late_sitting_compensation_eligible,
    },
  ];

  const eligibleCount = perksList.filter(p => p.eligible).length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Star className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {eligibleCount} of {perksList.length} Perks Active
              </h3>
              <p className="text-sm text-muted-foreground">
                Your eligibility is managed by HR and Finance
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Perks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {perksList.map((perk) => (
          <PerkItem
            key={perk.label}
            label={perk.label}
            icon={perk.icon}
            eligible={perk.eligible}
          />
        ))}
      </div>
    </div>
  );
}
