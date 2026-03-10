
-- Generate 200 demo employees with comprehensive data

DO $$
DECLARE
    org_id uuid;
    emp_id uuid;
    i integer;
    first_names text[] := ARRAY['James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Christopher', 'Charles', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul', 'Andrew', 'Joshua', 'Kenneth', 'Kevin', 'Brian', 'George', 'Timothy', 'Ronald', 'Edward', 'Jason', 'Jeffrey', 'Ryan', 'Mary', 'Patricia', 'Jennifer', 'Linda', 'Barbara', 'Elizabeth', 'Susan', 'Jessica', 'Sarah', 'Karen', 'Lisa', 'Nancy', 'Betty', 'Margaret', 'Sandra', 'Ashley', 'Kimberly', 'Emily', 'Donna', 'Michelle', 'Dorothy', 'Carol', 'Amanda', 'Melissa', 'Deborah', 'Stephanie', 'Rebecca', 'Sharon', 'Laura', 'Cynthia', 'Kathleen', 'Amy', 'Angela', 'Shirley', 'Anna', 'Brenda', 'Pamela', 'Emma', 'Nicole', 'Helen', 'Samantha', 'Katherine', 'Christine', 'Debra', 'Rachel', 'Carolyn', 'Janet', 'Catherine', 'Maria', 'Heather'];
    last_names text[] := ARRAY['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores', 'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts'];
    departments text[] := ARRAY['ops', 'hr', 'accounts', 'finance'];
    designations text[] := ARRAY['Software Engineer', 'Senior Software Engineer', 'Lead Developer', 'Business Analyst', 'QA Engineer', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager', 'Data Analyst', 'System Administrator'];
    roles text[] := ARRAY['professional', 'project_manager', 'engagement_manager'];
    statuses text[] := ARRAY['active', 'active', 'active', 'active', 'active', 'active', 'active', 'on_leave', 'inactive'];
    cities text[] := ARRAY['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar'];
    universities text[] := ARRAY['LUMS', 'NUST', 'IBA Karachi', 'FAST-NUCES', 'COMSATS', 'UET Lahore', 'NED University'];
    degrees text[] := ARRAY['BS Computer Science', 'BS Software Engineering', 'MS Computer Science', 'MBA', 'BS Data Science'];
    blood_groups text[] := ARRAY['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
    fname text; lname text; dept text; desig text; role_val text; status_val text;
BEGIN
    SELECT id INTO org_id FROM organizations LIMIT 1;
    IF org_id IS NULL THEN RAISE EXCEPTION 'No organization found'; END IF;

    FOR i IN 1..200 LOOP
        fname := first_names[1 + floor(random() * array_length(first_names, 1))::int];
        lname := last_names[1 + floor(random() * array_length(last_names, 1))::int];
        dept := departments[1 + floor(random() * 4)::int];
        desig := designations[1 + floor(random() * 10)::int];
        role_val := roles[1 + floor(random() * 3)::int];
        status_val := statuses[1 + floor(random() * 9)::int];

        INSERT INTO employees (organization_id, first_name, last_name, email, employee_code, department, designation, employee_role, status, hire_date, onboarding_status)
        VALUES (org_id, fname, lname, lower(fname || '.' || lname || i || '@company.com'), 'EMP' || lpad(i::text, 4, '0'), dept::department_type, desig, role_val::employee_role, status_val::employee_status, CURRENT_DATE - (random() * 1500)::int, CASE WHEN random() > 0.1 THEN 'completed' ELSE 'in_progress' END::onboarding_status)
        RETURNING id INTO emp_id;

        INSERT INTO employee_personal_info (employee_id, father_name, gender, date_of_birth, blood_group, cnic_number, primary_mobile, personal_email, current_address, city, emergency_contact_name, emergency_contact_number, bank_account_number)
        VALUES (emp_id, first_names[1 + floor(random() * 80)::int] || ' ' || lname, CASE WHEN random() > 0.5 THEN 'male' ELSE 'female' END, CURRENT_DATE - (8000 + random() * 10000)::int, blood_groups[1 + floor(random() * 8)::int], lpad((random() * 99999)::bigint::text, 5, '0') || '-' || lpad((random() * 9999999)::bigint::text, 7, '0') || '-' || floor(random() * 10)::int, '03' || lpad((random() * 999999999)::bigint::text, 9, '0'), lower(fname || lname || '@gmail.com'), 'House ' || floor(random() * 500)::int || ', ' || cities[1 + floor(random() * 7)::int], cities[1 + floor(random() * 7)::int], 'Contact Person', '03' || lpad((random() * 999999999)::bigint::text, 9, '0'), 'PK' || lpad((random() * 999999999)::bigint::text, 16, '0'));

        INSERT INTO employee_professional_info (employee_id, employment_status, reporting_office, office_start_time, required_working_hours, experience_before_pl, experience_at_pl)
        VALUES (emp_id, CASE WHEN random() > 0.3 THEN 'permanent' ELSE 'probation' END, CASE WHEN random() > 0.5 THEN 'Head Office' ELSE 'Remote' END, TIME '09:00:00', 8, floor(random() * 10), floor(random() * 5));

        INSERT INTO employee_education (employee_id, degree, university, field_of_study, completion_year, cgpa)
        VALUES (emp_id, degrees[1 + floor(random() * 5)::int], universities[1 + floor(random() * 7)::int], 'Computer Science', 2010 + floor(random() * 14)::int, 2.5 + random() * 1.5);

        INSERT INTO employee_perks (employee_id, insurance_eligible, provident_fund_eligible, marriage_bonus_eligible, star_of_month_eligible)
        VALUES (emp_id, random() > 0.2, random() > 0.3, random() > 0.4, true);

        INSERT INTO employee_career_history (employee_id, role_title, department, start_date, is_current, location)
        VALUES (emp_id, desig, dept, CURRENT_DATE - (random() * 1500)::int, true, cities[1 + floor(random() * 7)::int]);
    END LOOP;
END $$;

-- Add project assignments
INSERT INTO project_assignments (project_id, employee_id, role, assigned_at)
SELECT p.id, e.id, e.employee_role, now() - (random() * INTERVAL '180 days')
FROM projects p CROSS JOIN LATERAL (SELECT id, employee_role FROM employees WHERE organization_id = p.organization_id AND status = 'active' ORDER BY random() LIMIT 8) e
ON CONFLICT DO NOTHING;

-- Add attendance records
INSERT INTO attendance (employee_id, organization_id, date, status, check_in, check_out)
SELECT e.id, e.organization_id, d.date, CASE floor(random() * 3)::int WHEN 0 THEN 'checked_out' WHEN 1 THEN 'late' ELSE 'absent' END::attendance_status, d.date + TIME '09:00:00', d.date + TIME '18:00:00'
FROM employees e CROSS JOIN generate_series(CURRENT_DATE - 30, CURRENT_DATE - 1, '1 day'::interval) AS d(date)
WHERE e.status = 'active' AND EXTRACT(DOW FROM d.date) NOT IN (0, 6) ON CONFLICT DO NOTHING;

-- Add leave quota
INSERT INTO leave_quota (employee_id, organization_id, year, annual_leaves, casual_leaves, sick_leaves, used_annual, used_casual, used_sick)
SELECT e.id, e.organization_id, 2025, 20, 5, 10, floor(random() * 10)::int, floor(random() * 3)::int, floor(random() * 5)::int
FROM employees e WHERE NOT EXISTS (SELECT 1 FROM leave_quota lq WHERE lq.employee_id = e.id AND lq.year = 2025);

-- Add helpdesk tickets
INSERT INTO helpdesk_tickets (organization_id, submitted_by, ticket_number, subject, description, priority, status)
SELECT e.organization_id, e.id, 'TKT-' || lpad((row_number() OVER())::text, 5, '0'), 'Support Request', 'Need assistance.', 'medium', 'open'
FROM employees e WHERE random() > 0.9 AND e.status = 'active';

-- Add incidents
INSERT INTO incidents (organization_id, title, description, severity, status)
SELECT o.id, 'Incident Report ' || s.i, 'Investigation required.', CASE floor(random() * 3)::int WHEN 0 THEN 'low' WHEN 1 THEN 'medium' ELSE 'high' END::incident_severity, 'open'::incident_status
FROM organizations o CROSS JOIN generate_series(1, 15) AS s(i);

-- Add announcements
INSERT INTO announcements (organization_id, title, content, priority, is_active)
SELECT o.id, 'Announcement ' || s.i, 'Important notice for all employees.', 'info', true
FROM organizations o CROSS JOIN generate_series(1, 20) AS s(i);
