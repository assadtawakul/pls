
-- Step 1: Link newer employee to existing auth user and activate
UPDATE public.employees 
SET user_id = '922fcc3a-596d-41ae-b2ab-d79f1859675d', 
    status = 'active'
WHERE id = '71b57388-893d-4981-a81a-6b992583e442';

-- Step 2: Archive old duplicate employee (clear user_id to avoid conflicts)
UPDATE public.employees 
SET status = 'terminated', 
    user_id = NULL
WHERE id = '1d3861b8-7e99-4f69-8a4b-87ab4a892fcc';

-- Step 3: Delete duplicate attendance records for new employee on Mar 5 (keep only round 1)
DELETE FROM public.attendance 
WHERE employee_id = '71b57388-893d-4981-a81a-6b992583e442' 
  AND date = '2026-03-05' 
  AND round > 1;

-- Step 4: Delete duplicate attendance records for Mar 6 if any exist with round > 1
DELETE FROM public.attendance 
WHERE employee_id = '71b57388-893d-4981-a81a-6b992583e442' 
  AND date = '2026-03-06' 
  AND round > 1;
