
-- Add activity feed entries
INSERT INTO activity_feed (organization_id, employee_id, activity_type, description, created_at)
SELECT e.organization_id, e.id,
    CASE floor(random() * 5)::int WHEN 0 THEN 'check_in' WHEN 1 THEN 'check_out' WHEN 2 THEN 'leave_request' WHEN 3 THEN 'project_assigned' ELSE 'profile_updated' END,
    e.first_name || ' ' || e.last_name || ' performed an activity', now() - (random() * INTERVAL '30 days')
FROM employees e WHERE e.status = 'active' AND random() > 0.5;

-- More project assignments
INSERT INTO project_assignments (project_id, employee_id, role, assigned_at)
SELECT p.id, e.id, e.employee_role, now() - (random() * INTERVAL '120 days')
FROM employees e CROSS JOIN LATERAL (SELECT id FROM projects WHERE organization_id = e.organization_id ORDER BY random() LIMIT 1) p
WHERE e.status = 'active' AND NOT EXISTS (SELECT 1 FROM project_assignments pa WHERE pa.employee_id = e.id AND pa.project_id = p.id)
ON CONFLICT DO NOTHING;

-- Marriage bonuses
INSERT INTO marriage_bonuses (organization_id, employee_id, marriage_date, bonus_amount, status)
SELECT e.organization_id, e.id, CURRENT_DATE - floor(random() * 365)::int, 15000,
    CASE floor(random() * 3)::int WHEN 0 THEN 'pending' WHEN 1 THEN 'approved' ELSE 'paid' END
FROM employees e JOIN employee_personal_info epi ON epi.employee_id = e.id
WHERE epi.marital_status = 'married' AND random() > 0.6 ON CONFLICT DO NOTHING;

-- Offboarding for inactive
INSERT INTO offboarding_requests (organization_id, employee_id, reason, status, last_working_day)
SELECT e.organization_id, e.id, 'Resignation', 'pending', CURRENT_DATE + 30
FROM employees e WHERE e.status = 'inactive' ON CONFLICT DO NOTHING;
