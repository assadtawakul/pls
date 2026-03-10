-- Update demo accounts with new roles
-- pro4@demo.com → Engagement Manager
UPDATE employees SET employee_role = 'engagement_manager', designation = 'Engagement Manager'
WHERE email = 'pro4@demo.com';

-- pro5@demo.com → Project Manager
UPDATE employees SET employee_role = 'project_manager', designation = 'Project Manager'
WHERE email = 'pro5@demo.com';

-- pro6@demo.com → Trainee Project Manager
UPDATE employees SET employee_role = 'trainee_project_manager', designation = 'Trainee Project Manager'
WHERE email = 'pro6@demo.com';