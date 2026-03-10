-- Normalize the default research project label to the requested name
UPDATE public.projects p
SET name = 'R&D',
    updated_at = now()
WHERE lower(p.name) = 'research & development'
  AND NOT EXISTS (
    SELECT 1
    FROM public.projects p2
    WHERE p2.organization_id = p.organization_id
      AND lower(p2.name) = 'r&d'
      AND p2.id <> p.id
  );