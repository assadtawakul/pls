import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useEmailNotifications } from "./useEmailNotifications";

interface DailyReportItem {
  id?: string;
  project_id?: string | null;
  project_name: string;
  hours: number;
  is_productive: boolean;
  description?: string;
}

interface DailyReport {
  id: string;
  organization_id: string;
  employee_id: string;
  title: string;
  report_date: string;
  total_work_hours: number;
  break_minutes: number;
  net_work_hours: number;
  status: string;
  notes?: string;
  created_at: string;
  items?: DailyReportItem[];
}

interface CreateDailyReportInput {
  title: string;
  report_date: string;
  total_work_hours: number;
  break_minutes: number;
  net_work_hours: number;
  notes?: string;
  items: DailyReportItem[];
}

export function useDailyReports(targetDate?: string) {
  const { organization } = useUserOrganization();
  const { employee } = useCurrentEmployee();
  const queryClient = useQueryClient();
  const { sendReportSubmittedNotification } = useEmailNotifications();

  const effectiveDate = targetDate || new Date().toISOString().split("T")[0];

  // Get the report for the target date for the current employee
  const todayReportQuery = useQuery({
    queryKey: ["daily-report-date", employee?.id, effectiveDate],
    queryFn: async () => {
      if (!employee?.id) return null;

      const { data, error } = await supabase
        .from("daily_reports")
        .select("*")
        .eq("employee_id", employee.id)
        .eq("report_date", effectiveDate)
        .maybeSingle();

      if (error) throw error;
      return data as DailyReport | null;
    },
    enabled: !!employee?.id,
  });

  // Get all reports for the current employee
  const myReportsQuery = useQuery({
    queryKey: ["daily-reports-mine", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];

      const { data, error } = await supabase
        .from("daily_reports")
        .select("*")
        .eq("employee_id", employee.id)
        .order("report_date", { ascending: false })
        .limit(30);

      if (error) throw error;
      return data as DailyReport[];
    },
    enabled: !!employee?.id,
  });

  // Create a new daily report with items
  const createReport = useMutation({
    mutationFn: async (input: CreateDailyReportInput) => {
      if (!employee?.id || !organization?.id) {
        throw new Error("Missing employee or organization");
      }

      // First create the report
      const { data: report, error: reportError } = await supabase
        .from("daily_reports")
        .insert({
          organization_id: organization.id,
          employee_id: employee.id,
          title: input.title,
          report_date: input.report_date,
          total_work_hours: input.total_work_hours,
          break_minutes: input.break_minutes,
          net_work_hours: input.net_work_hours,
          notes: input.notes,
          status: "submitted",
        })
        .select()
        .single();

      if (reportError) throw reportError;

      // Then create the report items
      if (input.items.length > 0) {
        const itemsToInsert = input.items.map((item) => ({
          report_id: report.id,
          project_id: item.project_id,
          project_name: item.project_name,
          hours: item.hours,
          is_productive: item.is_productive,
          description: item.description,
        }));

        const { error: itemsError } = await supabase
          .from("daily_report_items")
          .insert(itemsToInsert);

        if (itemsError) throw itemsError;
      }

      // Get employee details for email notification
      const { data: employeeData } = await supabase
        .from("employees")
        .select("first_name, last_name, email")
        .eq("id", employee.id)
        .single();

      // Send report notification (server resolves manager + project owners)
      if (employeeData?.email) {
        sendReportSubmittedNotification({
          employeeId: employee.id,
          employeeName: `${employeeData.first_name} ${employeeData.last_name}`,
          employeeEmail: employeeData.email,
          date: input.report_date,
          title: input.title,
          totalHours: input.total_work_hours,
          projects: input.items.map(item => ({
            name: item.project_name,
            hours: item.hours,
            description: item.description,
          })),
        }).catch(console.error);
      }

      // Project-specific PM notifications are now handled server-side
      // by the send-notification edge function in the report_submitted case

      // Persist no_report tag if report is submitted for a past date
      const todayStr = new Date().toISOString().split("T")[0];
      if (input.report_date < todayStr && organization?.id && employee?.id) {
        const { error: tagError } = await supabase
          .from("employee_daily_tags")
          .upsert(
            {
              organization_id: organization.id,
              employee_id: employee.id,
              tag_type: "no_report",
              tag_date: input.report_date,
              notes: "Auto-tagged: late report submission",
            },
            { onConflict: "employee_id,tag_date,tag_type" }
          );
        if (tagError) console.error("Failed to persist no_report tag:", tagError);
      }

      // Persist working-hours adherence tags for the submitted date
      if (organization?.id && employee?.id) {
        const { error: cleanupHoursTagError } = await supabase
          .from("employee_daily_tags")
          .delete()
          .eq("organization_id", organization.id)
          .eq("employee_id", employee.id)
          .eq("tag_date", input.report_date)
          .in("tag_type", ["non_working_day", "incomplete_hours"]);

        if (cleanupHoursTagError) {
          console.error("Failed to clean up hours-based tags:", cleanupHoursTagError);
        } else {
          const hoursTagType = input.net_work_hours < 4
            ? "non_working_day"
            : input.net_work_hours < 8
              ? "incomplete_hours"
              : null;

          if (hoursTagType) {
            const { error: hoursTagError } = await supabase
              .from("employee_daily_tags")
              .upsert(
                {
                  organization_id: organization.id,
                  employee_id: employee.id,
                  tag_type: hoursTagType,
                  tag_date: input.report_date,
                  notes: hoursTagType === "non_working_day"
                    ? "Auto-tagged: logged project hours below 4 hours"
                    : "Auto-tagged: logged project hours below 8 hours",
                },
                { onConflict: "employee_id,tag_date,tag_type" }
              );

            if (hoursTagError) console.error("Failed to persist hours-based tag:", hoursTagError);
          }
        }
      }

      return report;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-report-date"] });
      queryClient.invalidateQueries({ queryKey: ["daily-reports-mine"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-own-tags"] });
      queryClient.invalidateQueries({ queryKey: ["home-tag-stored"] });
      queryClient.invalidateQueries({ queryKey: ["adherence-stored-tags"] });
      queryClient.invalidateQueries({ queryKey: ["missed-reports-banner"] });
    },
  });

  return {
    todayReport: todayReportQuery.data,
    myReports: myReportsQuery.data || [],
    isLoading: todayReportQuery.isLoading || myReportsQuery.isLoading,
    createReport,
  };
}
