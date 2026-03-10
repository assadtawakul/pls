-- Insert sample tech stack for existing projects
INSERT INTO project_tech_stack (project_id, technology_name, category)
SELECT 
  p.id,
  tech.technology_name,
  tech.category
FROM projects p
CROSS JOIN (
  VALUES 
    ('React', 'Frontend'),
    ('TypeScript', 'Frontend'),
    ('Tailwind CSS', 'Frontend'),
    ('Node.js', 'Backend'),
    ('Express', 'Backend'),
    ('PostgreSQL', 'Database'),
    ('Supabase', 'Tools')
) AS tech(technology_name, category)
WHERE p.name = 'Mobile App Development'
ON CONFLICT DO NOTHING;

INSERT INTO project_tech_stack (project_id, technology_name, category)
SELECT 
  p.id,
  tech.technology_name,
  tech.category
FROM projects p
CROSS JOIN (
  VALUES 
    ('Angular', 'Frontend'),
    ('Java', 'Backend'),
    ('Spring Boot', 'Backend'),
    ('Oracle', 'Database'),
    ('Redis', 'Database'),
    ('Jenkins', 'Tools'),
    ('Docker', 'Tools')
) AS tech(technology_name, category)
WHERE p.name = 'ERP Implementation'
ON CONFLICT DO NOTHING;

INSERT INTO project_tech_stack (project_id, technology_name, category)
SELECT 
  p.id,
  tech.technology_name,
  tech.category
FROM projects p
CROSS JOIN (
  VALUES 
    ('Vue.js', 'Frontend'),
    ('Python', 'Backend'),
    ('Django', 'Backend'),
    ('PostgreSQL', 'Database'),
    ('AWS', 'Tools'),
    ('Terraform', 'Tools')
) AS tech(technology_name, category)
WHERE p.name = 'Cloud Migration Project'
ON CONFLICT DO NOTHING;

INSERT INTO project_tech_stack (project_id, technology_name, category)
SELECT 
  p.id,
  tech.technology_name,
  tech.category
FROM projects p
CROSS JOIN (
  VALUES 
    ('React', 'Frontend'),
    ('Next.js', 'Frontend'),
    ('Node.js', 'Backend'),
    ('GraphQL', 'Backend'),
    ('MongoDB', 'Database'),
    ('Vercel', 'Tools')
) AS tech(technology_name, category)
WHERE p.name = 'E-commerce Platform'
ON CONFLICT DO NOTHING;