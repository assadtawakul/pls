-- Add avatar_url column to employees table
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Update existing employees with placeholder avatars using their email as seed
UPDATE public.employees 
SET avatar_url = 'https://i.pravatar.cc/150?u=' || email
WHERE avatar_url IS NULL;