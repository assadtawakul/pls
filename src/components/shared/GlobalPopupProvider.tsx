import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useAnnouncementAcknowledgments } from "@/hooks/useAnnouncementAcknowledgments";
import { useStarAcknowledgments } from "@/hooks/useStarAcknowledgments";
import { AnnouncementPopup } from "./AnnouncementPopup";
import { StarOfMonthPopup } from "./StarOfMonthPopup";
import { useQuery } from "@tanstack/react-query";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "info" | "warning" | "critical";
  publish_date: string;
  is_active: boolean;
}

interface StarOfMonth {
  id: string;
  employee_name: string;
  department: string;
  month: string;
  reason: string;
  awarded_at: string;
}

type PopupItem = 
  | { type: "announcement"; data: Announcement }
  | { type: "star"; data: StarOfMonth };

interface GlobalPopupContextType {
  pendingCount: number;
}

const GlobalPopupContext = createContext<GlobalPopupContextType>({ pendingCount: 0 });

export function useGlobalPopup() {
  return useContext(GlobalPopupContext);
}

interface GlobalPopupProviderProps {
  children: ReactNode;
}

export function GlobalPopupProvider({ children }: GlobalPopupProviderProps) {
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();

  const { announcements } = useAnnouncements();
  const { 
    acknowledgedIds: acknowledgedAnnouncementIds, 
    acknowledgeAnnouncement,
    isLoading: announcementAcksLoading 
  } = useAnnouncementAcknowledgments();
  const { 
    acknowledgedIds: acknowledgedStarIds, 
    acknowledgeStar,
    isLoading: starAcksLoading 
  } = useStarAcknowledgments();

  // Query stars of month with employee details
  const { data: stars } = useQuery({
    queryKey: ["stars-of-month", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("stars_of_month")
        .select(`
          id,
          month,
          reason,
          created_at,
          employee:employees!stars_of_month_employee_id_fkey (
            id,
            first_name,
            last_name,
            department
          )
        `)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Transform to expected format
      return data.map((item) => ({
        id: item.id,
        employee_name: item.employee 
          ? `${item.employee.first_name} ${item.employee.last_name}` 
          : "Unknown Employee",
        department: item.employee?.department || "Unknown",
        month: typeof item.month === 'string' ? item.month.substring(0, 7) : String(item.month).substring(0, 7),
        reason: item.reason,
        awarded_at: item.created_at,
      })) as StarOfMonth[];
    },
    enabled: !!organizationId,
  });

  const [popupQueue, setPopupQueue] = useState<PopupItem[]>([]);
  const [isAcknowledging, setIsAcknowledging] = useState(false);
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set());

  // Calculate unacknowledged items when data is ready
  useEffect(() => {
    if (employeeLoading || announcementAcksLoading || starAcksLoading) return;
    if (!employee?.id) return;

    const unacknowledgedAnnouncements = (announcements || [])
      .filter((a) => a.is_active && !acknowledgedAnnouncementIds.includes(a.id))
      .filter((a) => !processedIds.has(a.id))
      .map((a) => ({ type: "announcement" as const, data: a as Announcement }));

    const unacknowledgedStars = (stars || [])
      .filter((s) => !acknowledgedStarIds.includes(s.id))
      .filter((s) => !processedIds.has(s.id))
      .map((s) => ({ type: "star" as const, data: s }));

    const newItems = [...unacknowledgedAnnouncements, ...unacknowledgedStars];
    
    if (newItems.length > 0) {
      setPopupQueue((prev) => {
        const existingIds = new Set(prev.map((item) => item.data.id));
        const trulyNew = newItems.filter((item) => !existingIds.has(item.data.id));
        return [...prev, ...trulyNew];
      });
    }
  }, [
    announcements, 
    stars, 
    acknowledgedAnnouncementIds, 
    acknowledgedStarIds, 
    employeeLoading, 
    announcementAcksLoading, 
    starAcksLoading,
    employee?.id,
    processedIds
  ]);

  // Subscribe to realtime changes for new announcements
  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("global-popup-announcements")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "announcements",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const newAnnouncement = payload.new as Announcement;
          if (newAnnouncement.is_active && !processedIds.has(newAnnouncement.id)) {
            setPopupQueue((prev) => {
              if (prev.some((item) => item.data.id === newAnnouncement.id)) {
                return prev;
              }
              return [...prev, { type: "announcement", data: newAnnouncement }];
            });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "stars_of_month",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          const newStar = payload.new as StarOfMonth;
          if (!processedIds.has(newStar.id)) {
            setPopupQueue((prev) => {
              if (prev.some((item) => item.data.id === newStar.id)) {
                return prev;
              }
              return [...prev, { type: "star", data: newStar }];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, processedIds]);

  const handleAcknowledge = async () => {
    if (popupQueue.length === 0) return;
    
    const currentItem = popupQueue[0];
    setIsAcknowledging(true);

    try {
      if (currentItem.type === "announcement") {
        await acknowledgeAnnouncement.mutateAsync(currentItem.data.id);
      } else {
        await acknowledgeStar.mutateAsync(currentItem.data.id);
      }
      
      // Mark as processed and remove from queue
      setProcessedIds((prev) => new Set(prev).add(currentItem.data.id));
      setPopupQueue((prev) => prev.slice(1));
    } catch (error) {
      console.error("Failed to acknowledge:", error);
    } finally {
      setIsAcknowledging(false);
    }
  };

  const currentPopup = popupQueue[0];

  return (
    <GlobalPopupContext.Provider value={{ pendingCount: popupQueue.length }}>
      {children}

      {currentPopup?.type === "announcement" && (
        <AnnouncementPopup
          announcement={currentPopup.data}
          open={true}
          onAcknowledge={handleAcknowledge}
          isLoading={isAcknowledging}
        />
      )}

      {currentPopup?.type === "star" && (
        <StarOfMonthPopup
          star={currentPopup.data}
          open={true}
          onAcknowledge={handleAcknowledge}
          isLoading={isAcknowledging}
        />
      )}
    </GlobalPopupContext.Provider>
  );
}
