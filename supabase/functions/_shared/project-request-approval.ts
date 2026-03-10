import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

interface ApproveProjectCreationRequestParams {
  requestId: string;
  reviewerId?: string | null;
}

export interface ApproveProjectCreationRequestResult {
  success: boolean;
  status: number;
  body: Record<string, unknown>;
}

export async function approveProjectCreationRequest(
  supabase: SupabaseClient,
  { requestId, reviewerId }: ApproveProjectCreationRequestParams,
): Promise<ApproveProjectCreationRequestResult> {
  const { data: request, error: fetchError } = await supabase
    .from("project_creation_requests")
    .select("*")
    .eq("id", requestId)
    .eq("status", "pending")
    .single();

  if (fetchError || !request) {
    return {
      success: false,
      status: 404,
      body: {
        error: "Request not found or already processed",
        details: fetchError?.message,
      },
    };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      organization_id: request.organization_id,
      name: request.project_name,
      description: request.project_description,
      client_id: request.client_id,
      start_date: request.start_date,
      end_date: request.end_date,
      status: "active",
    })
    .select()
    .single();

  if (projectError || !project) {
    console.error("Project creation error:", projectError);
    return {
      success: false,
      status: 500,
      body: {
        error: "Failed to create project",
        details: projectError?.message,
      },
    };
  }

  const { error: assignmentError } = await supabase
    .from("project_assignments")
    .insert({
      project_id: project.id,
      employee_id: request.requested_by,
      role: "project_manager",
      assigned_at: new Date().toISOString(),
    });

  if (assignmentError) {
    console.error("Project assignment error:", assignmentError);
  }

  const requestUpdates: Record<string, unknown> = {
    status: "approved",
    reviewed_at: new Date().toISOString(),
    created_project_id: project.id,
  };

  if (reviewerId) {
    requestUpdates.reviewed_by = reviewerId;
  }

  const { error: updateError } = await supabase
    .from("project_creation_requests")
    .update(requestUpdates)
    .eq("id", requestId)
    .eq("status", "pending");

  if (updateError) {
    console.error("Request update error:", updateError);
    await supabase.from("projects").delete().eq("id", project.id);

    return {
      success: false,
      status: 500,
      body: {
        error: "Failed to update request status",
        details: updateError.message,
      },
    };
  }

  return {
    success: true,
    status: 200,
    body: {
      success: true,
      project: {
        id: project.id,
        name: project.name,
      },
    },
  };
}
