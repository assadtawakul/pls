
-- Add score columns to PM sessions
ALTER TABLE pmo_pm_audit_sessions
  ADD COLUMN IF NOT EXISTS process_eval_score numeric,
  ADD COLUMN IF NOT EXISTS report_eval_score numeric,
  ADD COLUMN IF NOT EXISTS health_score numeric,
  ADD COLUMN IF NOT EXISTS violation_penalty numeric,
  ADD COLUMN IF NOT EXISTS final_score numeric;

-- Add score column to QA sessions
ALTER TABLE pmo_qa_audit_sessions
  ADD COLUMN IF NOT EXISTS final_score numeric;

-- Health answers table
CREATE TABLE IF NOT EXISTS pmo_pm_health_answers (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  audit_session_id uuid NOT NULL REFERENCES pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES pmo_pm_project_health_questions(id) ON DELETE CASCADE,
  score integer,
  created_at timestamptz DEFAULT now()
);

-- Violations table
CREATE TABLE IF NOT EXISTS pmo_pm_violations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  audit_session_id uuid NOT NULL REFERENCES pmo_pm_audit_sessions(id) ON DELETE CASCADE,
  violation_def_id uuid NOT NULL REFERENCES pmo_pm_critical_violation_defs(id) ON DELETE CASCADE,
  is_triggered boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- RLS policies for new tables
ALTER TABLE pmo_pm_health_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE pmo_pm_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage health answers" ON pmo_pm_health_answers FOR ALL USING (true);
CREATE POLICY "Users can manage violations" ON pmo_pm_violations FOR ALL USING (true);
