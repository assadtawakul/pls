
-- PMO Audit System Tables

-- 1. Audit Months - track audit periods
CREATE TABLE public.pmo_audit_months (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month integer NOT NULL CHECK (month >= 1 AND month <= 12),
  year integer NOT NULL CHECK (year >= 2020),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(organization_id, month, year)
);

-- 2. PM Milestones - reference table for 10 milestones
CREATE TABLE public.pmo_pm_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  weight numeric NOT NULL,
  display_order integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. PM Audit Sessions
CREATE TABLE public.pmo_pm_audit_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  audit_month_id uuid NOT NULL REFERENCES public.pmo_audit_months(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id),
  pm_employee_id uuid REFERENCES public.employees(id),
  audit_by text,
  audit_date date,
  next_audit_date date,
  meeting_attendees text,
  project_start_date date,
  planned_completion_date date,
  current_phase text,
  remarks text,
  project_related_issues text,
  client_related_issues text,
  resource_related_issues text,
  timeline_issues text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'finalized')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. PM Questions - question bank per milestone
CREATE TABLE public.pmo_pm_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  milestone_id uuid NOT NULL REFERENCES public.pmo_pm_milestones(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  reference_doc text,
  policy_reference text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. PM Answers - scores per question per audit session
CREATE TABLE public.pmo_pm_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_session_id uuid NOT NULL REFERENCES public.pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.pmo_pm_questions(id) ON DELETE CASCADE,
  applicable boolean NOT NULL DEFAULT true,
  weight numeric NOT NULL DEFAULT 0,
  attained_score integer CHECK (attained_score >= 1 AND attained_score <= 5),
  comments text,
  resolution text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(audit_session_id, question_id)
);

-- 6. PM Report Evaluations - 12-document scores
CREATE TABLE public.pmo_pm_report_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_session_id uuid NOT NULL REFERENCES public.pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  document_name text NOT NULL,
  max_score integer NOT NULL DEFAULT 5,
  weight numeric NOT NULL,
  attained_score integer CHECK (attained_score >= 1 AND attained_score <= 5),
  remarks text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. PM Critical Violation Definitions
CREATE TABLE public.pmo_pm_critical_violation_defs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  milestone_id uuid NOT NULL REFERENCES public.pmo_pm_milestones(id) ON DELETE CASCADE,
  violation_description text NOT NULL,
  threshold_percentage numeric NOT NULL DEFAULT 75,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. PM Critical Violations per session
CREATE TABLE public.pmo_pm_critical_violations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_session_id uuid NOT NULL REFERENCES public.pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  violation_def_id uuid NOT NULL REFERENCES public.pmo_pm_critical_violation_defs(id) ON DELETE CASCADE,
  is_triggered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(audit_session_id, violation_def_id)
);

-- 9. PM Project Health Areas
CREATE TABLE public.pmo_pm_project_health_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  area_name text NOT NULL,
  weight numeric NOT NULL,
  evidence_description text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. PM Project Health Questions
CREATE TABLE public.pmo_pm_project_health_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES public.pmo_pm_project_health_areas(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. PM Project Health Answers
CREATE TABLE public.pmo_pm_project_health_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_session_id uuid NOT NULL REFERENCES public.pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.pmo_pm_project_health_questions(id) ON DELETE CASCADE,
  score integer CHECK (score >= 1 AND score <= 5),
  comments text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(audit_session_id, question_id)
);

-- 12. QA Questions - reference table
CREATE TABLE public.pmo_qa_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  max_weight numeric NOT NULL,
  reference_doc text,
  policy_reference text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 13. QA Audit Sessions
CREATE TABLE public.pmo_qa_audit_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  audit_month_id uuid NOT NULL REFERENCES public.pmo_audit_months(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id),
  qa_employee_id uuid REFERENCES public.employees(id),
  audit_by text,
  audit_date date,
  next_audit_date date,
  meeting_attendees text,
  project_start_date date,
  planned_completion_date date,
  current_phase text,
  remarks text,
  issues_feedback text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'finalized')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 14. QA Answers
CREATE TABLE public.pmo_qa_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_session_id uuid NOT NULL REFERENCES public.pmo_qa_audit_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.pmo_qa_questions(id) ON DELETE CASCADE,
  applicable boolean NOT NULL DEFAULT true,
  weight numeric NOT NULL DEFAULT 0,
  score integer CHECK (score >= 1 AND score <= 5),
  comments text,
  resolution text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(audit_session_id, question_id)
);

-- Enable RLS on all tables
ALTER TABLE public.pmo_audit_months ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_audit_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_report_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_critical_violation_defs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_critical_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_project_health_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_project_health_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_pm_project_health_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_qa_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_qa_audit_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmo_qa_answers ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Organization members can read, admins/PMO can write
-- Read policies for all tables (org members)
CREATE POLICY "Org members can read pmo_audit_months" ON public.pmo_audit_months FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_audit_months" ON public.pmo_audit_months FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_milestones" ON public.pmo_pm_milestones FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_pm_milestones" ON public.pmo_pm_milestones FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_audit_sessions" ON public.pmo_pm_audit_sessions FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_pm_audit_sessions" ON public.pmo_pm_audit_sessions FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_questions" ON public.pmo_pm_questions FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_pm_questions" ON public.pmo_pm_questions FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_answers" ON public.pmo_pm_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_member(auth.uid(), s.organization_id))
);
CREATE POLICY "Org admins can manage pmo_pm_answers" ON public.pmo_pm_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_admin(auth.uid(), s.organization_id))
);

CREATE POLICY "Org members can read pmo_pm_report_evaluations" ON public.pmo_pm_report_evaluations FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_member(auth.uid(), s.organization_id))
);
CREATE POLICY "Org admins can manage pmo_pm_report_evaluations" ON public.pmo_pm_report_evaluations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_admin(auth.uid(), s.organization_id))
);

CREATE POLICY "Org members can read pmo_pm_critical_violation_defs" ON public.pmo_pm_critical_violation_defs FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_pm_critical_violation_defs" ON public.pmo_pm_critical_violation_defs FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_critical_violations" ON public.pmo_pm_critical_violations FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_member(auth.uid(), s.organization_id))
);
CREATE POLICY "Org admins can manage pmo_pm_critical_violations" ON public.pmo_pm_critical_violations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_admin(auth.uid(), s.organization_id))
);

CREATE POLICY "Org members can read pmo_pm_project_health_areas" ON public.pmo_pm_project_health_areas FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_pm_project_health_areas" ON public.pmo_pm_project_health_areas FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_pm_project_health_questions" ON public.pmo_pm_project_health_questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_project_health_areas a WHERE a.id = area_id AND public.is_org_member(auth.uid(), a.organization_id))
);
CREATE POLICY "Org admins can manage pmo_pm_project_health_questions" ON public.pmo_pm_project_health_questions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_project_health_areas a WHERE a.id = area_id AND public.is_org_admin(auth.uid(), a.organization_id))
);

CREATE POLICY "Org members can read pmo_pm_project_health_answers" ON public.pmo_pm_project_health_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_member(auth.uid(), s.organization_id))
);
CREATE POLICY "Org admins can manage pmo_pm_project_health_answers" ON public.pmo_pm_project_health_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_admin(auth.uid(), s.organization_id))
);

CREATE POLICY "Org members can read pmo_qa_questions" ON public.pmo_qa_questions FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_qa_questions" ON public.pmo_qa_questions FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_qa_audit_sessions" ON public.pmo_qa_audit_sessions FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));
CREATE POLICY "Org admins can manage pmo_qa_audit_sessions" ON public.pmo_qa_audit_sessions FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can read pmo_qa_answers" ON public.pmo_qa_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.pmo_qa_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_member(auth.uid(), s.organization_id))
);
CREATE POLICY "Org admins can manage pmo_qa_answers" ON public.pmo_qa_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_qa_audit_sessions s WHERE s.id = audit_session_id AND public.is_org_admin(auth.uid(), s.organization_id))
);

-- Add PMO member check function
CREATE OR REPLACE FUNCTION public.is_pmo_member(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.employees
    WHERE user_id = _user_id
      AND organization_id = _org_id
      AND designation ILIKE '%PMO%'
      AND status = 'active'
  )
$$;

-- Add write policies for PMO members on all tables
CREATE POLICY "PMO can manage pmo_audit_months" ON public.pmo_audit_months FOR ALL USING (public.is_pmo_member(auth.uid(), organization_id));
CREATE POLICY "PMO can manage pmo_pm_audit_sessions" ON public.pmo_pm_audit_sessions FOR ALL USING (public.is_pmo_member(auth.uid(), organization_id));
CREATE POLICY "PMO can manage pmo_pm_answers" ON public.pmo_pm_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_pmo_member(auth.uid(), s.organization_id))
);
CREATE POLICY "PMO can manage pmo_pm_report_evaluations" ON public.pmo_pm_report_evaluations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_pmo_member(auth.uid(), s.organization_id))
);
CREATE POLICY "PMO can manage pmo_pm_critical_violations" ON public.pmo_pm_critical_violations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_pmo_member(auth.uid(), s.organization_id))
);
CREATE POLICY "PMO can manage pmo_pm_project_health_answers" ON public.pmo_pm_project_health_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_pm_audit_sessions s WHERE s.id = audit_session_id AND public.is_pmo_member(auth.uid(), s.organization_id))
);
CREATE POLICY "PMO can manage pmo_qa_audit_sessions" ON public.pmo_qa_audit_sessions FOR ALL USING (public.is_pmo_member(auth.uid(), organization_id));
CREATE POLICY "PMO can manage pmo_qa_answers" ON public.pmo_qa_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.pmo_qa_audit_sessions s WHERE s.id = audit_session_id AND public.is_pmo_member(auth.uid(), s.organization_id))
);

-- Updated_at triggers
CREATE TRIGGER update_pmo_audit_months_updated_at BEFORE UPDATE ON public.pmo_audit_months FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_pm_audit_sessions_updated_at BEFORE UPDATE ON public.pmo_pm_audit_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_pm_answers_updated_at BEFORE UPDATE ON public.pmo_pm_answers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_pm_report_evaluations_updated_at BEFORE UPDATE ON public.pmo_pm_report_evaluations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_pm_project_health_answers_updated_at BEFORE UPDATE ON public.pmo_pm_project_health_answers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_qa_audit_sessions_updated_at BEFORE UPDATE ON public.pmo_qa_audit_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pmo_qa_answers_updated_at BEFORE UPDATE ON public.pmo_qa_answers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
