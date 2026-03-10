import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const { organization_id, employee_ids } = await req.json();

    if (!organization_id) {
      throw new Error('organization_id is required');
    }

    // Fetch employees without avatars or with specific IDs
    let query = supabase
      .from('employees')
      .select('id, first_name, last_name, department, designation')
      .eq('organization_id', organization_id);

    if (employee_ids && employee_ids.length > 0) {
      query = query.in('id', employee_ids);
    } else {
      query = query.is('avatar_url', null);
    }

    const { data: employees, error: fetchError } = await query.limit(10);

    if (fetchError) {
      throw new Error(`Failed to fetch employees: ${fetchError.message}`);
    }

    if (!employees || employees.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No employees to generate avatars for', generated: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Generating avatars for ${employees.length} employees`);

    const results = [];

    for (const employee of employees) {
      try {
        // Create a descriptive prompt for the avatar
        const prompt = `Professional corporate headshot portrait of a friendly ${employee.department} department employee, modern office background, soft lighting, high quality, photorealistic style, neutral expression with slight smile, business casual attire, clean and professional look. Ultra high resolution.`;

        console.log(`Generating avatar for ${employee.first_name} ${employee.last_name}`);

        // Generate image using Lovable AI Gateway with Gemini image model
        const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash-image-preview',
            messages: [
              {
                role: 'user',
                content: prompt
              }
            ],
            modalities: ['image', 'text']
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Failed to generate image for ${employee.id}: ${errorText}`);
          results.push({ id: employee.id, success: false, error: errorText });
          continue;
        }

        const data = await response.json();
        const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

        if (!imageUrl) {
          console.error(`No image URL in response for ${employee.id}`);
          results.push({ id: employee.id, success: false, error: 'No image URL in response' });
          continue;
        }

        // Update employee with the base64 image URL
        const { error: updateError } = await supabase
          .from('employees')
          .update({ avatar_url: imageUrl })
          .eq('id', employee.id);

        if (updateError) {
          console.error(`Failed to update employee ${employee.id}: ${updateError.message}`);
          results.push({ id: employee.id, success: false, error: updateError.message });
        } else {
          console.log(`Successfully generated avatar for ${employee.first_name} ${employee.last_name}`);
          results.push({ id: employee.id, success: true, name: `${employee.first_name} ${employee.last_name}` });
        }

        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (empError) {
        console.error(`Error processing employee ${employee.id}:`, empError);
        results.push({ id: employee.id, success: false, error: String(empError) });
      }
    }

    const successCount = results.filter(r => r.success).length;

    return new Response(
      JSON.stringify({ 
        message: `Generated ${successCount} of ${employees.length} avatars`,
        generated: successCount,
        results 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-employee-avatars:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
