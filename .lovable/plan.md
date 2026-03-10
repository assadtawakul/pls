

# Fix Plan: Employee Panel Issues

## Issues Identified

1. **Late fine logic** -- currently shows "500 fine" label on every late after 2nd, but the summary calculation counts `summary.lateFine` by detecting "500 fine" in the tag label. This is correct per the spec (2 lates allowed, 500 fine per late after that).

2. **My Reports -- no detail/description visible** -- The report detail modal (Dialog at line 562-585 of Reports.tsx) shows total hours, break, net hours, and notes, but does NOT show the actual daily_report_items (project name, hours, description per project). Users cannot see what they actually logged.

3. **My Adherence -- Status column is meaningless** -- The table at line 448-488 has a "Status" column showing badges like "Present", "Late", "Absent" which duplicates info already in the Tags column. Remove it.

4. **My Adherence -- Lates display** -- The late fine logic in `getAdherenceTags` (line 231-238) correctly shows "Late (500 fine)" for lates after the 2nd. The `lateIndexByDate` calculation uses the full `attendanceByDate` which could span outside current month if the date range is cross-month. Need to ensure fine calculation is always scoped to the calendar month of each late, not the filtered date range. Current code at line 181-191 calculates `lateCountThisMonth` from the *current* month only, but `lateIndexByDate` at line 194-213 groups by `record.date.substring(0, 7)` (month key) which is correct. So the actual per-month logic is fine. The issue is the summary at lines 501-504 counts `summary.lateFine` by checking `tag.label.includes("500 fine")` -- this is correct. No actual bug here.

5. **My Timesheet -- shows no data, wrong stats** -- The page uses `useTimeEntries(employee?.id)` with NO date range params, so it fetches ALL time entries for the employee. The `time_entries` table may be empty (this is separate from `daily_reports`/`daily_report_items`). The Timesheet page shows time_entries data, but the employee's actual work logging goes through daily_reports. The stats (totalEntries, totalHours, etc.) are based on time_entries which may have no data. The page needs to show data from `attendance` + `daily_report_items` for the current month, not from `time_entries`.

6. **My Timesheet -- Calendar is too big** -- The full-month calendar grid (lines 286-382) takes up too much space. Replace with a compact date range filter similar to what Reports and Adherence pages use.

## Implementation Plan

### 1. Reports Detail Modal -- Show report items (src/pages/employee/Reports.tsx)
- Fetch `daily_report_items` for the selected report when the modal opens
- Add a query or use existing `myReports` data to get items
- In the Dialog, add a table/list showing: Project Name, Hours, Description for each item
- Check if `useDailyReports` already returns items -- if not, fetch on-demand

### 2. Adherence -- Remove Status column (src/pages/employee/Adherence.tsx)
- Remove `<TableHead>Status</TableHead>` from line 449
- Remove the Status `<TableCell>` with Badge from lines 476
- Keep only Date and Tags columns

### 3. Timesheet Rewrite (src/pages/employee/Timesheet.tsx)
- Replace the calendar with a date range filter (quick filter dropdown + from/to date pickers)
- Default to current month
- Fetch attendance data for the date range (already done in existing code)
- Fetch daily_report_items for the date range to show logged hours per project
- Stats should show: Total Working Days, Total Hours Worked (from attendance), Total Hours Logged (from daily reports), Average Daily Hours
- Replace the calendar grid with a table view of daily entries showing: Date, Check-in, Check-out, Hours Worked, Hours Logged, Projects
- Keep the weekly insights bar chart but base it on the selected week within the range
- Keep the selected-date detail view but trigger it from clicking a table row

### Technical Details

**Reports.tsx changes:**
- Add a query inside the Dialog to fetch `daily_report_items` for `selectedReport.id`
- Render items as a small table: Project | Hours | Description

**Adherence.tsx changes:**
- Remove Status column from table header and body (lines 449, 476)

**Timesheet.tsx changes:**
- Add `dateRange` state defaulting to current month
- Add `quickFilter` state with This Week/This Month/Last Month/Custom
- Replace calendar card with date range picker + table of daily attendance+report data
- Compute stats from attendance data within the date range
- Show a daily breakdown table: Date | Check-in | Check-out | Working Hours | Logged Hours | Projects

