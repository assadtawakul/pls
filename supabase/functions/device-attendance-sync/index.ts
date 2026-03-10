import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-device-api-key',
}

async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function isValidIso8601(str: string): boolean {
  const d = new Date(str);
  return !isNaN(d.getTime());
}

interface EntryResult {
  userId: string;
  timestamp: string;
  type: number;
  status: 'success' | 'skipped';
  action: string;
  message: string;
}

interface RawLogEntry {
  organization_id: string;
  device_id: string;
  biometric_id: string;
  punch_timestamp: string;
  punch_type: string;
  raw_data: Record<string, unknown>;
  processed: boolean;
  employee_id: string;
  attendance_id: string | null;
}

interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  round: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceKey);

  // --- Authentication ---
  const apiKey = req.headers.get('x-device-api-key');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing X-Device-Api-Key header' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const keyHash = await hashApiKey(apiKey);

  const { data: apiKeyRecord, error: keyError } = await supabase
    .from('device_api_keys')
    .select('id, organization_id, device_identifier, is_active')
    .eq('key_hash', keyHash)
    .single();

  if (keyError || !apiKeyRecord || !apiKeyRecord.is_active) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Update last_used_at (fire and forget)
  supabase
    .from('device_api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', apiKeyRecord.id)
    .then(() => {});

  const orgId = apiKeyRecord.organization_id as string;
  const apiKeyId = apiKeyRecord.id as string;

  // --- Request Validation ---
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const { deviceId, entries } = body;

  if (!deviceId || typeof deviceId !== 'string') {
    return new Response(JSON.stringify({ error: 'Missing or invalid deviceId' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    return new Response(JSON.stringify({ error: 'entries must be a non-empty array' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (entries.length > 500) {
    return new Response(JSON.stringify({ error: 'Maximum 500 entries per request' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // --- Pre-fetch employees for this org (batch lookup) ---
  const userIds = [...new Set(entries.map((e: any) => e.userId).filter((u: any) => typeof u === 'string' && u.length > 0))];

  const { data: employees } = await supabase
    .from('employees')
    .select('id, biometric_id')
    .eq('organization_id', orgId)
    .in('status', ['active', 'inactive'])
    .in('biometric_id', userIds);

  const employeeMap = new Map<string, string>();
  if (employees) {
    for (const emp of employees) {
      if (emp.biometric_id) {
        employeeMap.set(emp.biometric_id, emp.id);
      }
    }
  }

  // --- Validate all entries first, collect valid ones ---
  interface ValidEntry {
    userId: string;
    timestamp: string;
    type: number;
    employeeId: string;
    parsedTimestamp: Date;
    punchDate: string;
  }

  const results: EntryResult[] = [];
  const validEntries: ValidEntry[] = [];
  let processed = 0;
  let skipped = 0;

  for (const entry of entries) {
    const { userId, timestamp, type } = entry;

    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      results.push({ userId: userId || '', timestamp: timestamp || '', type: type ?? null, status: 'skipped', action: 'invalid_entry', message: 'Missing or empty userId.' });
      skipped++;
      continue;
    }

    if (!timestamp || typeof timestamp !== 'string' || !isValidIso8601(timestamp)) {
      results.push({ userId, timestamp: timestamp || '', type: type ?? null, status: 'skipped', action: 'invalid_entry', message: 'Missing or invalid timestamp.' });
      skipped++;
      continue;
    }

    if (type !== 1 && type !== 2) {
      results.push({ userId, timestamp, type: type ?? null, status: 'skipped', action: 'invalid_entry', message: 'type must be 1 (check-in) or 2 (check-out).' });
      skipped++;
      continue;
    }

    const employeeId = employeeMap.get(userId);
    if (!employeeId) {
      results.push({ userId, timestamp, type, status: 'skipped', action: 'user_not_found', message: `No active employee found with biometric ID '${userId}'.` });
      skipped++;
      continue;
    }

    const parsedTimestamp = new Date(timestamp);
    const punchDate = parsedTimestamp.toISOString().split('T')[0];
    const todayDate = new Date().toISOString().split('T')[0];

    if (punchDate !== todayDate) {
      results.push({ userId, timestamp, type, status: 'skipped', action: 'not_today', message: `Entry date (${punchDate}) is not today. Only current-day entries are accepted.` });
      skipped++;
      continue;
    }

    validEntries.push({ userId, timestamp, type, employeeId, parsedTimestamp, punchDate });
  }

  // --- Pre-fetch ALL existing attendance records in bulk (multiple rounds per employee+date) ---
  const uniqueEmployeeIds = [...new Set(validEntries.map(e => e.employeeId))];
  const uniqueDates = [...new Set(validEntries.map(e => e.punchDate))];

  // Map: "employeeId|date" -> array of all attendance records for that combo
  const attendanceMultiMap = new Map<string, AttendanceRecord[]>();

  if (uniqueEmployeeIds.length > 0 && uniqueDates.length > 0) {
    const { data: existingAttendance } = await supabase
      .from('attendance')
      .select('id, employee_id, date, check_in, check_out, status, round')
      .in('employee_id', uniqueEmployeeIds)
      .in('date', uniqueDates)
      .eq('organization_id', orgId);

    if (existingAttendance) {
      for (const rec of existingAttendance) {
        const key = `${rec.employee_id}|${rec.date}`;
        const arr = attendanceMultiMap.get(key) || [];
        arr.push(rec);
        attendanceMultiMap.set(key, arr);
      }
    }
  }

  // --- Process entries using the pre-fetched data ---
  const toInsert: Array<{
    date: string;
    check_in: string;
    employee_id: string;
    organization_id: string;
    source: string;
    status: string;
    is_locked: boolean;
    round: number;
  }> = [];
  const toInsertMeta: ValidEntry[] = [];

  const toUpdate: Array<{ id: string; check_out: string; entry: ValidEntry }> = [];

  const rawLogs: RawLogEntry[] = [];

  // Track pending inserts in this batch to avoid duplicates
  const pendingInserts = new Set<string>();

  for (const ve of validEntries) {
    const key = `${ve.employeeId}|${ve.punchDate}`;
    const records = attendanceMultiMap.get(key) || [];

    if (ve.type === 1) {
      // --- CHECK-IN ---
      // Find any open record (status = checked_in)
      const openRecord = records.find(r => r.status === 'checked_in');

      if (openRecord) {
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'skipped', action: 'duplicate_check_in', message: 'Employee is already checked in. Entry ignored.' });
        skipped++;
        continue;
      }

      if (pendingInserts.has(key)) {
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'skipped', action: 'duplicate_check_in', message: 'Duplicate check-in in same batch. Entry ignored.' });
        skipped++;
        continue;
      }

      // All existing records are closed (checked_out) or no records exist → new round
      const maxRound = records.length > 0 ? Math.max(...records.map(r => r.round)) : 0;
      const newRound = maxRound + 1;

      pendingInserts.add(key);
      toInsert.push({
        date: ve.punchDate,
        check_in: ve.parsedTimestamp.toISOString(),
        employee_id: ve.employeeId,
        organization_id: orgId,
        source: 'device_utility',
        status: 'checked_in',
        is_locked: true,
        round: newRound,
      });
      toInsertMeta.push(ve);

    } else {
      // --- CHECK-OUT (type === 2) ---
      // Find the open record (status = checked_in)
      const openRecord = records.find(r => r.status === 'checked_in');

      if (!openRecord || !openRecord.check_in) {
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'skipped', action: 'no_active_check_in', message: 'No open check-in found for this employee.' });
        skipped++;
        continue;
      }

      const checkInTime = new Date(openRecord.check_in);
      if (ve.parsedTimestamp <= checkInTime) {
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'skipped', action: 'invalid_entry', message: 'Check-out time must be after check-in time.' });
        skipped++;
        continue;
      }

      toUpdate.push({ id: openRecord.id, check_out: ve.parsedTimestamp.toISOString(), entry: ve });
      // Mark as checked out in our local data so subsequent entries in same batch see it
      openRecord.check_out = ve.parsedTimestamp.toISOString();
      openRecord.status = 'checked_out';
    }
  }

  // --- Batch INSERT new attendance records ---
  if (toInsert.length > 0) {
    const { data: insertedRows, error: insertErr } = await supabase
      .from('attendance')
      .insert(toInsert)
      .select('id, employee_id, date');

    if (insertErr) {
      console.error('Batch attendance insert error:', insertErr);
      for (const ve of toInsertMeta) {
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'skipped', action: 'invalid_entry', message: `Database error: ${insertErr.message}` });
        skipped++;
      }
    } else {
      const insertedMap = new Map<string, string>();
      if (insertedRows) {
        for (const row of insertedRows) {
          insertedMap.set(`${row.employee_id}|${row.date}`, row.id);
        }
      }

      for (const ve of toInsertMeta) {
        const attendanceId = insertedMap.get(`${ve.employeeId}|${ve.punchDate}`) || null;
        results.push({ userId: ve.userId, timestamp: ve.timestamp, type: ve.type, status: 'success', action: 'check_in_created', message: 'Check-in recorded successfully.' });
        processed++;

        rawLogs.push({
          organization_id: orgId,
          device_id: deviceId,
          biometric_id: ve.userId,
          punch_timestamp: ve.parsedTimestamp.toISOString(),
          punch_type: 'check_in',
          raw_data: { original_timestamp: ve.timestamp, device_id: deviceId, type: ve.type },
          processed: true,
          employee_id: ve.employeeId,
          attendance_id: attendanceId,
        });
      }
    }
  }

  // --- Batch UPDATE check-outs ---
  if (toUpdate.length > 0) {
    const updatePromises = toUpdate.map(async (u) => {
      const { error: updateErr } = await supabase
        .from('attendance')
        .update({ check_out: u.check_out, status: 'checked_out' })
        .eq('id', u.id);

      if (updateErr) {
        console.error('Attendance update error:', updateErr);
        results.push({ userId: u.entry.userId, timestamp: u.entry.timestamp, type: u.entry.type, status: 'skipped', action: 'invalid_entry', message: `Database error: ${updateErr.message}` });
        skipped++;
      } else {
        results.push({ userId: u.entry.userId, timestamp: u.entry.timestamp, type: u.entry.type, status: 'success', action: 'check_out_updated', message: 'Check-out recorded successfully.' });
        processed++;

        rawLogs.push({
          organization_id: orgId,
          device_id: deviceId,
          biometric_id: u.entry.userId,
          punch_timestamp: u.entry.parsedTimestamp.toISOString(),
          punch_type: 'check_out',
          raw_data: { original_timestamp: u.entry.timestamp, device_id: deviceId, type: u.entry.type },
          processed: true,
          employee_id: u.entry.employeeId,
          attendance_id: u.id,
        });
      }
    });

    await Promise.all(updatePromises);
  }

  // --- Batch INSERT raw logs ---
  if (rawLogs.length > 0) {
    const { error: logErr } = await supabase
      .from('biometric_raw_logs')
      .insert(rawLogs);

    if (logErr) {
      console.error('Batch raw log insert error:', logErr);
    }
  }

  // --- Build Response ---
  const responseBody = {
    received: entries.length,
    processed,
    skipped,
    results,
  };

  // --- Log to device_sync_logs ---
  const callerIp = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
  const sanitizedRequest = { deviceId, entriesCount: entries.length };

  await supabase
    .from('device_sync_logs')
    .insert({
      organization_id: orgId,
      api_key_id: apiKeyId,
      device_identifier: deviceId,
      request_payload: sanitizedRequest,
      response_payload: responseBody,
      entries_received: entries.length,
      entries_processed: processed,
      entries_skipped: skipped,
      ip_address: callerIp,
    })
    .then(() => {});

  return new Response(JSON.stringify(responseBody), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});