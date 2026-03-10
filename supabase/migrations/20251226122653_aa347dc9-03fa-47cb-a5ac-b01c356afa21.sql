-- Create employee personal information table
CREATE TABLE public.employee_personal_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name_on_cnic text,
  father_name text,
  personal_email text,
  cnic_number text,
  cnic_expiry_date date,
  date_of_birth date,
  gender text,
  marital_status text,
  blood_group text,
  primary_mobile text,
  secondary_mobile text,
  home_number text,
  vehicle_type text,
  vehicle_number text,
  ntn text,
  bank_account_number text,
  city text,
  permanent_address text,
  current_address text,
  emergency_contact_name text,
  emergency_contact_relationship text,
  emergency_contact_number text,
  marriage_date date,
  mobile_verified boolean DEFAULT false,
  address_verified boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create employee professional information table
CREATE TABLE public.employee_professional_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL UNIQUE,
  line_project_manager_id uuid REFERENCES public.employees(id),
  line_engagement_manager_id uuid REFERENCES public.employees(id),
  line_director_id uuid REFERENCES public.employees(id),
  employment_status text DEFAULT 'permanent', -- permanent, contract, probation
  permanent_date date,
  experience_before_pl numeric(4,1) DEFAULT 0,
  experience_at_pl numeric(4,1) DEFAULT 0,
  reporting_office text,
  reporting_office_location text,
  office_start_time time,
  required_working_hours numeric(4,1) DEFAULT 8,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create employee education table
CREATE TABLE public.employee_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  university text NOT NULL,
  degree text NOT NULL,
  field_of_study text,
  cgpa numeric(3,2),
  completion_year integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create employee career history table
CREATE TABLE public.employee_career_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  role_title text NOT NULL,
  department text,
  start_date date NOT NULL,
  end_date date,
  location text,
  is_current boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create employee perks eligibility table
CREATE TABLE public.employee_perks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL UNIQUE,
  insurance_eligible boolean DEFAULT false,
  star_of_month_eligible boolean DEFAULT true,
  marriage_bonus_eligible boolean DEFAULT false,
  weekend_compensation_eligible boolean DEFAULT false,
  leave_encashment_eligible boolean DEFAULT false,
  provident_fund_eligible boolean DEFAULT false,
  late_sitting_compensation_eligible boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create change requests table for employee profile updates
CREATE TABLE public.employee_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  requested_by uuid NOT NULL,
  field_name text NOT NULL,
  current_value text,
  requested_value text NOT NULL,
  reason text,
  status text DEFAULT 'pending', -- pending, approved, rejected
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.employee_personal_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_professional_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_career_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_perks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_change_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for employee_personal_info
CREATE POLICY "Org members can view personal info"
ON public.employee_personal_info FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_personal_info.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage personal info"
ON public.employee_personal_info FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_personal_info.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_professional_info
CREATE POLICY "Org members can view professional info"
ON public.employee_professional_info FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_professional_info.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage professional info"
ON public.employee_professional_info FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_professional_info.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_education
CREATE POLICY "Org members can view education"
ON public.employee_education FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_education.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage education"
ON public.employee_education FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_education.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_career_history
CREATE POLICY "Org members can view career history"
ON public.employee_career_history FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_career_history.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage career history"
ON public.employee_career_history FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_career_history.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_perks
CREATE POLICY "Org members can view perks"
ON public.employee_perks FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_perks.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage perks"
ON public.employee_perks FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_perks.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_change_requests
CREATE POLICY "Employees can view their own change requests"
ON public.employee_change_requests FOR SELECT
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_change_requests.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Employees can create change requests"
ON public.employee_change_requests FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_change_requests.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

CREATE POLICY "Org admins can manage change requests"
ON public.employee_change_requests FOR ALL
USING (EXISTS (
  SELECT 1 FROM employees e 
  WHERE e.id = employee_change_requests.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

-- Create updated_at triggers for new tables
CREATE TRIGGER update_employee_personal_info_updated_at
BEFORE UPDATE ON public.employee_personal_info
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_professional_info_updated_at
BEFORE UPDATE ON public.employee_professional_info
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_education_updated_at
BEFORE UPDATE ON public.employee_education
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_career_history_updated_at
BEFORE UPDATE ON public.employee_career_history
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_perks_updated_at
BEFORE UPDATE ON public.employee_perks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_change_requests_updated_at
BEFORE UPDATE ON public.employee_change_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_employee_personal_info_employee ON public.employee_personal_info(employee_id);
CREATE INDEX idx_employee_professional_info_employee ON public.employee_professional_info(employee_id);
CREATE INDEX idx_employee_education_employee ON public.employee_education(employee_id);
CREATE INDEX idx_employee_career_history_employee ON public.employee_career_history(employee_id);
CREATE INDEX idx_employee_perks_employee ON public.employee_perks(employee_id);
CREATE INDEX idx_employee_change_requests_employee ON public.employee_change_requests(employee_id);
CREATE INDEX idx_employee_change_requests_status ON public.employee_change_requests(status);