import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUserOrganization } from "./useUserOrganization";

interface Penalty {
  id: string;
  name: string;
  description: string;
  penalty_type: string;
  deduction_amount: number | null;
  deduction_percentage: number | null;
  late_threshold_minutes: number | null;
  applies_to: string | null;
  is_active: boolean;
  organization_id: string;
  created_at: string;
}

// Note: Uses localStorage as penalties table doesn't exist yet

export function usePenalties() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["penalties", organization?.id],
    queryFn: async () => {
      const storageKey = `penalties_${organization?.id}`;
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        return JSON.parse(stored) as Penalty[];
      }
      // Default penalties with PKR values
      return [
        {
          id: "1",
          name: "Late Arrival (30 mins)",
          description: "Penalty for arriving 30+ minutes late to office",
          penalty_type: "attendance",
          deduction_amount: null,
          deduction_percentage: 1,
          late_threshold_minutes: 30,
          applies_to: "all",
          is_active: true,
          organization_id: organization?.id || "",
          created_at: new Date().toISOString(),
        },
        {
          id: "2",
          name: "Late Arrival (60 mins)",
          description: "Penalty for arriving 60+ minutes late to office",
          penalty_type: "attendance",
          deduction_amount: null,
          deduction_percentage: 2,
          late_threshold_minutes: 60,
          applies_to: "all",
          is_active: true,
          organization_id: organization?.id || "",
          created_at: new Date().toISOString(),
        },
        {
          id: "3",
          name: "Unauthorized Absence",
          description: "Penalty for absence without prior approval",
          penalty_type: "attendance",
          deduction_amount: null,
          deduction_percentage: 5,
          late_threshold_minutes: null,
          applies_to: "all",
          is_active: true,
          organization_id: organization?.id || "",
          created_at: new Date().toISOString(),
        },
        {
          id: "4",
          name: "Early Departure",
          description: "Penalty for leaving office before scheduled time without approval",
          penalty_type: "attendance",
          deduction_amount: null,
          deduction_percentage: 1,
          late_threshold_minutes: null,
          applies_to: "all",
          is_active: true,
          organization_id: organization?.id || "",
          created_at: new Date().toISOString(),
        },
        {
          id: "5",
          name: "Policy Violation",
          description: "Penalty for violating company policies",
          penalty_type: "conduct",
          deduction_amount: 1000,
          deduction_percentage: null,
          late_threshold_minutes: null,
          applies_to: "all",
          is_active: false,
          organization_id: organization?.id || "",
          created_at: new Date().toISOString(),
        },
      ];
    },
    enabled: !!organization?.id,
  });

  const createPenalty = useMutation({
    mutationFn: async (data: {
      name: string;
      description?: string;
      penalty_type?: string;
      deduction_amount?: number | null;
      deduction_percentage?: number | null;
      late_threshold_minutes?: number | null;
      applies_to?: string | null;
      is_active?: boolean;
    }) => {
      if (!organization?.id) throw new Error("No organization");
      
      const penalties = query.data || [];
      const newPenalty: Penalty = {
        id: crypto.randomUUID(),
        name: data.name,
        description: data.description || "",
        penalty_type: data.penalty_type || "attendance",
        deduction_amount: data.deduction_amount ?? null,
        deduction_percentage: data.deduction_percentage ?? null,
        late_threshold_minutes: data.late_threshold_minutes ?? null,
        applies_to: data.applies_to ?? "all",
        is_active: data.is_active ?? true,
        organization_id: organization.id,
        created_at: new Date().toISOString(),
      };
      
      const updated = [...penalties, newPenalty];
      localStorage.setItem(`penalties_${organization.id}`, JSON.stringify(updated));
      return newPenalty;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["penalties"] });
    },
  });

  const updatePenalty = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Penalty> & { id: string }) => {
      if (!organization?.id) throw new Error("No organization");
      
      const penalties = query.data || [];
      const updated = penalties.map(p => p.id === id ? { ...p, ...data } : p);
      localStorage.setItem(`penalties_${organization.id}`, JSON.stringify(updated));
      return updated.find(p => p.id === id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["penalties"] });
    },
  });

  const deletePenalty = useMutation({
    mutationFn: async (id: string) => {
      if (!organization?.id) throw new Error("No organization");
      
      const penalties = query.data || [];
      const updated = penalties.filter(p => p.id !== id);
      localStorage.setItem(`penalties_${organization.id}`, JSON.stringify(updated));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["penalties"] });
    },
  });

  return {
    penalties: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createPenalty,
    updatePenalty,
    deletePenalty,
  };
}

export const PENALTY_TYPES = [
  { value: "attendance", label: "Attendance" },
  { value: "performance", label: "Performance" },
  { value: "conduct", label: "Conduct" },
  { value: "adherence", label: "Adherence" },
  { value: "other", label: "Other" },
];
