-- Add new values to attendance_status enum
ALTER TYPE attendance_status ADD VALUE IF NOT EXISTS 'early';
ALTER TYPE attendance_status ADD VALUE IF NOT EXISTS 'informed_leave';
ALTER TYPE attendance_status ADD VALUE IF NOT EXISTS 'wfh';
ALTER TYPE attendance_status ADD VALUE IF NOT EXISTS 'half_day';
ALTER TYPE attendance_status ADD VALUE IF NOT EXISTS 'not_arrived';

-- Add front_desk to department_type enum
ALTER TYPE department_type ADD VALUE IF NOT EXISTS 'front_desk';