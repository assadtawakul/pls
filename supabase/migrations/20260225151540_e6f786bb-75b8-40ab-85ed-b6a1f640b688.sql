-- Fix corrupted attendance records where check_out is before check_in
-- These are from the old system where round 2 check-in overwrote round 1 data
UPDATE public.attendance SET check_out = NULL WHERE check_out IS NOT NULL AND check_in IS NOT NULL AND check_out <= check_in;