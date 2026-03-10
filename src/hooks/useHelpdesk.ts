import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useToast } from "./use-toast";

export interface HelpdeskCategory {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  icon: string;
  is_active: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface HelpdeskTicket {
  id: string;
  organization_id: string;
  ticket_number: string;
  category_id: string | null;
  subject: string;
  description: string;
  priority: string;
  status: string;
  submitted_by: string;
  assigned_to: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
  target_department: string;
  transferred_from_department: string | null;
  transferred_at: string | null;
  transferred_by: string | null;
  transfer_notes: string | null;
  category?: HelpdeskCategory;
  submitter?: { first_name: string; last_name: string; email: string };
  assignee?: { first_name: string; last_name: string } | null;
}

export interface HelpdeskResponse {
  id: string;
  ticket_id: string;
  responder_id: string | null;
  message: string;
  is_internal: boolean;
  created_at: string;
  responder?: { first_name: string; last_name: string };
}

export function useHelpdeskCategories() {
  const { organization, isLoading: orgLoading } = useUserOrganization();
  const organizationId = organization?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories, isLoading, error, refetch } = useQuery({
    queryKey: ["helpdesk-categories", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("helpdesk_categories")
        .select("*")
        .eq("organization_id", organizationId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data as HelpdeskCategory[];
    },
    enabled: !!organizationId && !orgLoading,
  });

  const createCategory = useMutation({
    mutationFn: async (data: { name: string; description?: string; icon?: string }) => {
      if (!organizationId) throw new Error("No organization");
      const { error } = await supabase
        .from("helpdesk_categories")
        .insert({
          organization_id: organizationId,
          name: data.name,
          description: data.description,
          icon: data.icon || "HelpCircle",
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-categories"] });
      toast({ title: "Category created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error creating category", description: error.message, variant: "destructive" });
    },
  });

  const updateCategory = useMutation({
    mutationFn: async (data: { id: string; name: string; description?: string; icon?: string; is_active?: boolean }) => {
      const { error } = await supabase
        .from("helpdesk_categories")
        .update({
          name: data.name,
          description: data.description,
          icon: data.icon,
          is_active: data.is_active,
        })
        .eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-categories"] });
      toast({ title: "Category updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error updating category", description: error.message, variant: "destructive" });
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("helpdesk_categories")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-categories"] });
      toast({ title: "Category deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error deleting category", description: error.message, variant: "destructive" });
    },
  });

  return {
    categories: categories || [],
    isLoading: isLoading || orgLoading,
    error,
    refetch,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

export function useHelpdeskTickets(filter?: { status?: string; assignedToMe?: boolean; department?: string }) {
  const { organization, isLoading: orgLoading } = useUserOrganization();
  const organizationId = organization?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tickets, isLoading, error, refetch } = useQuery({
    queryKey: ["helpdesk-tickets", organizationId, filter],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("helpdesk_tickets")
        .select(`
          *,
          category:helpdesk_categories(*),
          submitter:employees!helpdesk_tickets_submitted_by_fkey(first_name, last_name, email),
          assignee:employees!helpdesk_tickets_assigned_to_fkey(first_name, last_name)
        `)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (filter?.status) {
        query = query.eq("status", filter.status);
      }

      if (filter?.department) {
        query = query.eq("target_department", filter.department);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as HelpdeskTicket[];
    },
    enabled: !!organizationId && !orgLoading,
  });

  const createTicket = useMutation({
    mutationFn: async (data: { 
      category_id?: string; 
      subject: string; 
      description: string; 
      priority?: string;
      submitted_by: string;
      target_department?: string;
    }) => {
      if (!organizationId) throw new Error("No organization");
      
      // Generate ticket number
      const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;
      
      const { error } = await supabase
        .from("helpdesk_tickets")
        .insert({
          organization_id: organizationId,
          ticket_number: ticketNumber,
          category_id: data.category_id,
          subject: data.subject,
          description: data.description,
          priority: data.priority || "medium",
          submitted_by: data.submitted_by,
          target_department: data.target_department || "ops",
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-tickets"] });
      toast({ title: "Ticket submitted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error submitting ticket", description: error.message, variant: "destructive" });
    },
  });

  const transferTicket = useMutation({
    mutationFn: async (data: { 
      id: string; 
      target_department: string;
      transferred_by: string;
      transfer_notes?: string;
    }) => {
      // First get current ticket to store previous department
      const { data: currentTicket } = await supabase
        .from("helpdesk_tickets")
        .select("target_department")
        .eq("id", data.id)
        .single();
      
      const { error } = await supabase
        .from("helpdesk_tickets")
        .update({
          target_department: data.target_department,
          transferred_from_department: currentTicket?.target_department,
          transferred_at: new Date().toISOString(),
          transferred_by: data.transferred_by,
          transfer_notes: data.transfer_notes,
          status: "open",
        })
        .eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-tickets"] });
      toast({ title: "Ticket transferred successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error transferring ticket", description: error.message, variant: "destructive" });
    },
  });

  const updateTicket = useMutation({
    mutationFn: async (data: { 
      id: string; 
      status?: string; 
      assigned_to?: string; 
      resolution_notes?: string;
      priority?: string;
      resolvedByName?: string;
    }) => {
      const updateData: Record<string, unknown> = {};
      if (data.status) updateData.status = data.status;
      if (data.assigned_to) updateData.assigned_to = data.assigned_to;
      if (data.resolution_notes) updateData.resolution_notes = data.resolution_notes;
      if (data.priority) updateData.priority = data.priority;
      if (data.status === "resolved") updateData.resolved_at = new Date().toISOString();

      // First update
      const { error } = await supabase
        .from("helpdesk_tickets")
        .update(updateData)
        .eq("id", data.id);
      if (error) throw error;

      // Then fetch updated ticket for email notification
      const { data: ticket } = await supabase
        .from("helpdesk_tickets")
        .select(`
          *,
          submitter:employees!helpdesk_tickets_submitted_by_fkey(first_name, last_name, email)
        `)
        .eq("id", data.id)
        .single();

      // Trigger email notification on resolution
      if (data.status === "resolved" && ticket.submitter?.email) {
        try {
          await supabase.functions.invoke("send-notification", {
            body: {
              type: "ticket_resolved",
              organizationId,
              data: {
                ticketNumber: ticket.ticket_number,
                title: ticket.subject,
                resolvedBy: data.resolvedByName || "Support Team",
                resolutionNotes: data.resolution_notes,
                submitterEmail: ticket.submitter.email,
                submitterName: `${ticket.submitter.first_name} ${ticket.submitter.last_name}`,
              },
            },
          });
        } catch (emailError) {
          console.error("Failed to send resolution email:", emailError);
        }
      }

      return ticket;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["helpdesk-tickets"] });
      toast({ title: "Ticket updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error updating ticket", description: error.message, variant: "destructive" });
    },
  });

  return {
    tickets: tickets || [],
    isLoading: isLoading || orgLoading,
    error,
    refetch,
    createTicket,
    updateTicket,
    transferTicket,
  };
}

export function useTicketResponses(ticketId: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: responses, isLoading, error, refetch } = useQuery({
    queryKey: ["ticket-responses", ticketId],
    queryFn: async () => {
      if (!ticketId) return [];
      const { data, error } = await supabase
        .from("helpdesk_responses")
        .select(`
          *,
          responder:employees(first_name, last_name)
        `)
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as HelpdeskResponse[];
    },
    enabled: !!ticketId,
  });

  const addResponse = useMutation({
    mutationFn: async (data: { 
      ticket_id: string; 
      responder_id: string; 
      message: string; 
      is_internal?: boolean;
    }) => {
      const { error } = await supabase
        .from("helpdesk_responses")
        .insert({
          ticket_id: data.ticket_id,
          responder_id: data.responder_id,
          message: data.message,
          is_internal: data.is_internal || false,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-responses", ticketId] });
      toast({ title: "Response added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error adding response", description: error.message, variant: "destructive" });
    },
  });

  return {
    responses: responses || [],
    isLoading,
    error,
    refetch,
    addResponse,
  };
}

export function useEmployeeAssets(employeeId?: string) {
  const { organization, isLoading: orgLoading } = useUserOrganization();
  const organizationId = organization?.id;

  const { data: assets, isLoading, error } = useQuery({
    queryKey: ["employee-assets", organizationId, employeeId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("employee_assets")
        .select("*")
        .eq("organization_id", organizationId);
      
      if (employeeId) {
        query = query.eq("employee_id", employeeId);
      }
      
      const { data, error } = await query.order("assigned_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!organizationId && !orgLoading,
  });

  return {
    assets: assets || [],
    isLoading: isLoading || orgLoading,
    error,
  };
}
