import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BiometricDevice {
  id: string
  organization_id: string
  device_name: string
  device_brand: string
  ip_address: string
  port: number
  serial_number: string | null
  connection_mode: 'direct_lan' | 'middleware'
  status: 'connected' | 'disconnected' | 'error'
}

interface BiometricLog {
  biometric_id: string
  punch_timestamp: string
  punch_type: 'check_in' | 'check_out' | 'break_start' | 'break_end'
  raw_data?: Record<string, unknown>
}

// Simulated ZKTeco SDK response - In production, this would connect to actual device
// This abstraction layer allows for easy integration with real SDK later
async function connectToDevice(device: BiometricDevice): Promise<{ success: boolean; error?: string }> {
  console.log(`Attempting connection to ${device.device_brand} device at ${device.ip_address}:${device.port}`)
  
  // Simulate network check - In production, this would be actual TCP/IP connection
  // For ZKTeco devices, you'd use their SDK or zklib equivalent
  try {
    // Simulate connection attempt with timeout
    await new Promise((resolve) => setTimeout(resolve, 500))
    
    // For demo purposes, we'll simulate success for valid IP patterns
    const ipParts = device.ip_address.split('.')
    if (ipParts.length !== 4) {
      return { success: false, error: 'Invalid IP address format' }
    }
    
    // Simulate occasional connection failures for realism
    if (device.ip_address === '0.0.0.0') {
      return { success: false, error: 'Device unreachable - Invalid IP' }
    }
    
    return { success: true }
  } catch (error) {
    return { success: false, error: `Connection timeout: ${error}` }
  }
}

// Fetch attendance logs from device - abstracted for multiple device brands
async function fetchDeviceLogs(
  device: BiometricDevice, 
  startDate?: string, 
  endDate?: string
): Promise<{ logs: BiometricLog[]; error?: string }> {
  console.log(`Fetching logs from ${device.device_name} (${device.ip_address})`)
  console.log(`Date range: ${startDate || 'beginning'} to ${endDate || 'now'}`)
  
  // In production, this would use device-specific SDK
  // For ZKTeco: zklib.getAttendance() or similar
  // For other brands: implement their specific protocol
  
  try {
    // Simulate fetching logs
    await new Promise((resolve) => setTimeout(resolve, 300))
    
    // Generate simulated logs for demo purposes
    // In production, these would come from the actual device
    const now = new Date()
    const logs: BiometricLog[] = []
    
    // Create sample logs for the past few days
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const date = new Date(now)
      date.setDate(date.getDate() - dayOffset)
      
      // Generate 5-10 random employee punches per day
      const punchCount = Math.floor(Math.random() * 6) + 5
      
      for (let i = 0; i < punchCount; i++) {
        const employeeBioId = `BIO${String(Math.floor(Math.random() * 200) + 1).padStart(4, '0')}`
        
        // Check-in between 8-10 AM
        const checkInHour = 8 + Math.floor(Math.random() * 2)
        const checkInMinute = Math.floor(Math.random() * 60)
        const checkInTime = new Date(date)
        checkInTime.setHours(checkInHour, checkInMinute, 0, 0)
        
        logs.push({
          biometric_id: employeeBioId,
          punch_timestamp: checkInTime.toISOString(),
          punch_type: 'check_in',
          raw_data: { device_id: device.id, verify_mode: 1 }
        })
        
        // Check-out between 5-7 PM
        const checkOutHour = 17 + Math.floor(Math.random() * 2)
        const checkOutMinute = Math.floor(Math.random() * 60)
        const checkOutTime = new Date(date)
        checkOutTime.setHours(checkOutHour, checkOutMinute, 0, 0)
        
        logs.push({
          biometric_id: employeeBioId,
          punch_timestamp: checkOutTime.toISOString(),
          punch_type: 'check_out',
          raw_data: { device_id: device.id, verify_mode: 1 }
        })
      }
    }
    
    // Filter by date range if provided
    let filteredLogs = logs
    if (startDate) {
      const start = new Date(startDate)
      filteredLogs = filteredLogs.filter(log => new Date(log.punch_timestamp) >= start)
    }
    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      filteredLogs = filteredLogs.filter(log => new Date(log.punch_timestamp) <= end)
    }
    
    return { logs: filteredLogs }
  } catch (error) {
    return { logs: [], error: `Failed to fetch logs: ${error}` }
  }
}

// Process and store attendance logs
async function processLogs(
  supabase: any,
  device: BiometricDevice,
  logs: BiometricLog[],
  syncLogId: string
): Promise<{ processed: number; failed: number; errors: string[] }> {
  let processed = 0
  let failed = 0
  const errors: string[] = []
  
  // Get all employees with biometric IDs for this organization
  const { data: employees, error: empError } = await supabase
    .from('employees')
    .select('id, biometric_id, first_name, last_name')
    .eq('organization_id', device.organization_id)
    .not('biometric_id', 'is', null) as { data: Array<{ id: string; biometric_id: string; first_name: string; last_name: string }> | null; error: any }
  
  if (empError) {
    console.error('Error fetching employees:', empError)
    return { processed: 0, failed: logs.length, errors: ['Failed to fetch employee mapping'] }
  }
  
  const employeeMap = new Map<string, { id: string; biometric_id: string; first_name: string; last_name: string }>(
    employees?.map(e => [e.biometric_id, e]) || []
  )
  
  for (const log of logs) {
    try {
      // Check for duplicate
      const { data: existing } = await supabase
        .from('biometric_raw_logs')
        .select('id')
        .eq('device_id', device.id)
        .eq('biometric_id', log.biometric_id)
        .eq('punch_timestamp', log.punch_timestamp)
        .single()
      
      if (existing) {
        console.log(`Duplicate punch detected: ${log.biometric_id} at ${log.punch_timestamp}`)
        continue // Skip duplicates
      }
      
      // Find matching employee
      const employee = employeeMap.get(log.biometric_id)
      
      // Insert raw log
      const { data: rawLog, error: insertError } = await supabase
        .from('biometric_raw_logs')
        .insert({
          organization_id: device.organization_id,
          device_id: device.id,
          biometric_id: log.biometric_id,
          punch_timestamp: log.punch_timestamp,
          punch_type: log.punch_type,
          raw_data: log.raw_data,
          processed: !!employee,
          employee_id: employee?.id || null
        })
        .select('id')
        .single()
      
      if (insertError) {
        if (insertError.code === '23505') { // Unique violation
          console.log(`Duplicate entry skipped: ${log.biometric_id}`)
          continue
        }
        throw insertError
      }
      
      if (!employee) {
        errors.push(`Unmapped biometric ID: ${log.biometric_id}`)
        failed++
        continue
      }
      
      // Process into attendance record
      const punchDate = new Date(log.punch_timestamp).toISOString().split('T')[0]
      
      // Get or create attendance record for this date
      const { data: existingAttendance } = await supabase
        .from('attendance')
        .select('*')
        .eq('employee_id', employee.id)
        .eq('date', punchDate)
        .single() as { data: any }
      
      if (log.punch_type === 'check_in') {
        if (existingAttendance) {
          // Update check-in if earlier than existing
          const existingCheckIn = existingAttendance.check_in as string | null
          if (!existingCheckIn || new Date(log.punch_timestamp) < new Date(existingCheckIn)) {
            await supabase
              .from('attendance')
              .update({ 
                check_in: log.punch_timestamp, 
                status: 'checked_in',
                source: 'biometric',
                is_locked: true,
                biometric_raw_log_id: rawLog?.id
              })
              .eq('id', existingAttendance.id as string)
          }
        } else {
          // Create new attendance record
          await supabase
            .from('attendance')
            .insert({
              organization_id: device.organization_id,
              employee_id: employee.id,
              date: punchDate,
              check_in: log.punch_timestamp,
              status: 'checked_in',
              source: 'biometric',
              is_locked: true,
              biometric_raw_log_id: rawLog?.id
            })
        }
      } else if (log.punch_type === 'check_out') {
        if (existingAttendance) {
          // Update check-out if later than existing
          const existingCheckOut = existingAttendance.check_out as string | null
          if (!existingCheckOut || new Date(log.punch_timestamp) > new Date(existingCheckOut)) {
            await supabase
              .from('attendance')
              .update({ 
                check_out: log.punch_timestamp,
                status: 'checked_out',
                source: 'biometric',
                is_locked: true
              })
              .eq('id', existingAttendance.id as string)
          }
        } else {
          // Create attendance with just check-out (unusual but possible)
          await supabase
            .from('attendance')
            .insert({
              organization_id: device.organization_id,
              employee_id: employee.id,
              date: punchDate,
              check_out: log.punch_timestamp,
              status: 'checked_out',
              source: 'biometric',
              is_locked: true,
              biometric_raw_log_id: rawLog?.id
            })
        }
      }
      
      // Mark raw log as processed
      await supabase
        .from('biometric_raw_logs')
        .update({ processed: true })
        .eq('id', rawLog?.id)
      
      processed++
    } catch (error) {
      console.error(`Error processing log:`, error)
      errors.push(`Error processing ${log.biometric_id}: ${error}`)
      failed++
    }
  }
  
  return { processed, failed, errors }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const { action, device_id, organization_id, start_date, end_date } = await req.json()

    console.log(`Biometric sync action: ${action}`)

    if (action === 'test_connection') {
      // Test connection to a specific device
      const { data: device, error } = await supabase
        .from('biometric_devices')
        .select('*')
        .eq('id', device_id)
        .single()

      if (error || !device) {
        return new Response(
          JSON.stringify({ success: false, error: 'Device not found' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const result = await connectToDevice(device)

      // Update device status
      await supabase
        .from('biometric_devices')
        .update({ 
          status: result.success ? 'connected' : 'error',
          last_connected_at: result.success ? new Date().toISOString() : null
        })
        .eq('id', device_id)

      return new Response(
        JSON.stringify(result),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'sync_device') {
      // Sync a specific device
      const { data: device, error } = await supabase
        .from('biometric_devices')
        .select('*')
        .eq('id', device_id)
        .single()

      if (error || !device) {
        return new Response(
          JSON.stringify({ success: false, error: 'Device not found' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Create sync log entry
      const { data: syncLog, error: syncLogError } = await supabase
        .from('biometric_sync_logs')
        .insert({
          organization_id: device.organization_id,
          device_id: device.id,
          device_name: device.device_name,
          sync_type: 'manual',
          date_range_start: start_date || null,
          date_range_end: end_date || null
        })
        .select('id')
        .single()

      if (syncLogError) {
        console.error('Error creating sync log:', syncLogError)
      }

      // Test connection first
      const connectionResult = await connectToDevice(device)
      if (!connectionResult.success) {
        await supabase
          .from('biometric_sync_logs')
          .update({
            sync_ended_at: new Date().toISOString(),
            status: 'failed',
            error_message: connectionResult.error
          })
          .eq('id', syncLog?.id)

        await supabase
          .from('biometric_devices')
          .update({ status: 'error' })
          .eq('id', device_id)

        return new Response(
          JSON.stringify({ success: false, error: connectionResult.error }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Fetch logs from device
      const { logs, error: fetchError } = await fetchDeviceLogs(device, start_date, end_date)

      if (fetchError) {
        await supabase
          .from('biometric_sync_logs')
          .update({
            sync_ended_at: new Date().toISOString(),
            status: 'failed',
            error_message: fetchError
          })
          .eq('id', syncLog?.id)

        return new Response(
          JSON.stringify({ success: false, error: fetchError }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Process logs
      const result = await processLogs(supabase, device, logs, syncLog?.id || '')

      // Update sync log
      const finalStatus = result.failed === 0 ? 'success' : result.processed > 0 ? 'partial' : 'failed'
      await supabase
        .from('biometric_sync_logs')
        .update({
          sync_ended_at: new Date().toISOString(),
          status: finalStatus,
          records_fetched: logs.length,
          records_processed: result.processed,
          records_failed: result.failed,
          error_message: result.errors.length > 0 ? result.errors.slice(0, 5).join('; ') : null,
          error_details: result.errors.length > 0 ? { errors: result.errors } : null
        })
        .eq('id', syncLog?.id)

      // Update device status
      await supabase
        .from('biometric_devices')
        .update({ 
          status: 'connected',
          last_connected_at: new Date().toISOString()
        })
        .eq('id', device_id)

      // Update sync settings last sync time
      await supabase
        .from('biometric_sync_settings')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('organization_id', device.organization_id)

      return new Response(
        JSON.stringify({
          success: true,
          fetched: logs.length,
          processed: result.processed,
          failed: result.failed,
          errors: result.errors.slice(0, 10)
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'sync_all') {
      // Sync all active devices for an organization
      const { data: devices, error } = await supabase
        .from('biometric_devices')
        .select('*')
        .eq('organization_id', organization_id)
        .eq('is_active', true)

      if (error || !devices?.length) {
        return new Response(
          JSON.stringify({ success: false, error: 'No active devices found' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const results = []
      for (const device of devices) {
        // Create sync log
        const { data: syncLog } = await supabase
          .from('biometric_sync_logs')
          .insert({
            organization_id: device.organization_id,
            device_id: device.id,
            device_name: device.device_name,
            sync_type: 'auto',
            date_range_start: start_date || null,
            date_range_end: end_date || null
          })
          .select('id')
          .single()

        const connectionResult = await connectToDevice(device)
        if (!connectionResult.success) {
          await supabase
            .from('biometric_sync_logs')
            .update({
              sync_ended_at: new Date().toISOString(),
              status: 'failed',
              error_message: connectionResult.error
            })
            .eq('id', syncLog?.id)

          results.push({ device: device.device_name, success: false, error: connectionResult.error })
          continue
        }

        const { logs, error: fetchError } = await fetchDeviceLogs(device, start_date, end_date)
        if (fetchError) {
          await supabase
            .from('biometric_sync_logs')
            .update({
              sync_ended_at: new Date().toISOString(),
              status: 'failed',
              error_message: fetchError
            })
            .eq('id', syncLog?.id)

          results.push({ device: device.device_name, success: false, error: fetchError })
          continue
        }

        const result = await processLogs(supabase, device, logs, syncLog?.id || '')

        const finalStatus = result.failed === 0 ? 'success' : result.processed > 0 ? 'partial' : 'failed'
        await supabase
          .from('biometric_sync_logs')
          .update({
            sync_ended_at: new Date().toISOString(),
            status: finalStatus,
            records_fetched: logs.length,
            records_processed: result.processed,
            records_failed: result.failed,
            error_message: result.errors.length > 0 ? result.errors.slice(0, 5).join('; ') : null
          })
          .eq('id', syncLog?.id)

        await supabase
          .from('biometric_devices')
          .update({ 
            status: 'connected',
            last_connected_at: new Date().toISOString()
          })
          .eq('id', device.id)

        results.push({
          device: device.device_name,
          success: true,
          fetched: logs.length,
          processed: result.processed,
          failed: result.failed
        })
      }

      // Update last sync time
      await supabase
        .from('biometric_sync_settings')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('organization_id', organization_id)

      return new Response(
        JSON.stringify({ success: true, results }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: unknown) {
    console.error('Biometric sync error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
