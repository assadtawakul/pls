-- Insert seed data for employees
INSERT INTO public.employees (organization_id, employee_code, first_name, last_name, email, department, designation, status)
SELECT 
  org.id,
  'EMP' || LPAD(ROW_NUMBER() OVER ()::text, 4, '0'),
  seed.first_name,
  seed.last_name,
  LOWER(seed.first_name || '.' || seed.last_name || '@company.com'),
  seed.department,
  seed.designation,
  seed.emp_status
FROM public.organizations org
CROSS JOIN (
  VALUES 
    ('John', 'Smith', 'ops'::department_type, 'Operations Manager', 'active'::employee_status),
    ('Sarah', 'Johnson', 'ops'::department_type, 'Operations Lead', 'active'::employee_status),
    ('Michael', 'Brown', 'hr'::department_type, 'HR Manager', 'active'::employee_status),
    ('Emily', 'Davis', 'hr'::department_type, 'HR Specialist', 'active'::employee_status),
    ('David', 'Wilson', 'accounts'::department_type, 'Accountant', 'active'::employee_status),
    ('Lisa', 'Anderson', 'accounts'::department_type, 'Senior Accountant', 'active'::employee_status),
    ('James', 'Taylor', 'finance'::department_type, 'Finance Manager', 'active'::employee_status),
    ('Jennifer', 'Thomas', 'finance'::department_type, 'Financial Analyst', 'active'::employee_status),
    ('Robert', 'Jackson', 'ops'::department_type, 'Operations Specialist', 'on_leave'::employee_status),
    ('Amanda', 'White', 'hr'::department_type, 'Recruiter', 'inactive'::employee_status)
) AS seed(first_name, last_name, department, designation, emp_status)
ON CONFLICT DO NOTHING;

-- Insert seed data for attendance (today's attendance)
INSERT INTO public.attendance (organization_id, employee_id, date, status, check_in, check_out, notes)
SELECT 
  e.organization_id,
  e.id,
  CURRENT_DATE,
  CASE 
    WHEN e.status = 'on_leave' THEN 'absent'::attendance_status
    WHEN e.status = 'inactive' THEN 'absent'::attendance_status
    WHEN random() < 0.7 THEN 'checked_in'::attendance_status
    WHEN random() < 0.85 THEN 'on_break'::attendance_status
    WHEN random() < 0.95 THEN 'late'::attendance_status
    ELSE 'absent'::attendance_status
  END,
  CASE 
    WHEN e.status IN ('on_leave', 'inactive') THEN NULL
    ELSE (CURRENT_DATE + TIME '08:30:00' + (random() * INTERVAL '90 minutes'))::timestamptz
  END,
  NULL,
  CASE 
    WHEN e.status = 'on_leave' THEN 'On approved leave'
    WHEN e.status = 'inactive' THEN NULL
    ELSE NULL
  END
FROM public.employees e
WHERE e.status != 'inactive'
ON CONFLICT DO NOTHING;

-- Insert seed data for clients
INSERT INTO public.clients (organization_id, name, company, email, phone, industry, status, notes)
SELECT 
  org.id,
  seed.client_name,
  seed.company,
  seed.email,
  seed.phone,
  seed.industry,
  seed.client_status,
  seed.notes
FROM public.organizations org
CROSS JOIN (
  VALUES 
    ('John Carter', 'TechCorp Inc.', 'contact@techcorp.com', '+1 234 567 890', 'Technology', 'active'::client_status, 'Enterprise client'),
    ('Sarah Miller', 'GlobalTrade Ltd.', 'info@globaltrade.com', '+1 345 678 901', 'Finance', 'active'::client_status, 'Key account'),
    ('Alex Chen', 'StartupXYZ', 'hello@startupxyz.com', '+1 456 789 012', 'Technology', 'prospect'::client_status, 'Potential partner'),
    ('Maria Garcia', 'Healthcare Plus', 'admin@healthcareplus.com', '+1 567 890 123', 'Healthcare', 'active'::client_status, NULL),
    ('Tom Wilson', 'RetailMax', 'support@retailmax.com', '+1 678 901 234', 'Retail', 'active'::client_status, 'Regional distributor'),
    ('Emma Brown', 'FinanceHub', 'emma@financehub.com', '+1 789 012 345', 'Finance', 'inactive'::client_status, 'Contract ended'),
    ('Chris Lee', 'MedTech Solutions', 'chris@medtech.com', '+1 890 123 456', 'Healthcare', 'prospect'::client_status, 'Demo scheduled')
) AS seed(client_name, company, email, phone, industry, client_status, notes)
ON CONFLICT DO NOTHING;

-- Insert seed data for projects
INSERT INTO public.projects (organization_id, client_id, name, description, status, progress, start_date, end_date, capacity_required, allocated_employees)
SELECT 
  c.organization_id,
  c.id,
  seed.project_name,
  seed.description,
  seed.project_status,
  seed.progress,
  seed.start_date::date,
  seed.end_date::date,
  seed.capacity_required,
  seed.allocated_employees
FROM public.clients c
CROSS JOIN (
  VALUES 
    ('Platform Migration', 'Migrate legacy systems to cloud infrastructure', 'active'::project_status, 65, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE + INTERVAL '60 days', 5, 4),
    ('Mobile App Development', 'Build cross-platform mobile application', 'active'::project_status, 40, CURRENT_DATE - INTERVAL '14 days', CURRENT_DATE + INTERVAL '90 days', 3, 3),
    ('Data Analytics Dashboard', 'Implement real-time analytics dashboard', 'planning'::project_status, 10, CURRENT_DATE + INTERVAL '7 days', CURRENT_DATE + INTERVAL '45 days', 2, 0),
    ('Security Audit', 'Comprehensive security assessment', 'completed'::project_status, 100, CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE - INTERVAL '10 days', 2, 2)
) AS seed(project_name, description, project_status, progress, start_date, end_date, capacity_required, allocated_employees)
WHERE c.status = 'active'
LIMIT 4
ON CONFLICT DO NOTHING;

-- Insert seed activity feed entries
INSERT INTO public.activity_feed (organization_id, activity_type, description, metadata)
SELECT 
  org.id,
  seed.activity_type,
  seed.description,
  seed.metadata::jsonb
FROM public.organizations org
CROSS JOIN (
  VALUES 
    ('employee_joined', 'New employee John Smith joined Operations', '{"department": "ops"}'),
    ('project_started', 'Platform Migration project kicked off', '{"project": "Platform Migration"}'),
    ('attendance_alert', '3 employees marked late today', '{"count": 3}'),
    ('client_added', 'New client TechCorp Inc. added', '{"client": "TechCorp Inc."}'),
    ('project_milestone', 'Mobile App Development reached 40% completion', '{"progress": 40}')
) AS seed(activity_type, description, metadata)
ON CONFLICT DO NOTHING;