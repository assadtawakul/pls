// Complete list of designations (deduplicated)
export const DESIGNATIONS = [
  // Engineering
  "Head of Engineering",
  "Sr. Solutions Architect",
  "Solutions Architect",
  "Assoc. Solutions Architect",
  "Sr. Principal Software Engineer",
  "Principal Software Engineer",
  "Sr. Software Engineer",
  "Software Engineer",
  "Assoc. Software Engineer",
  "Intern Software Engineer",
  
  // QA
  "Head of Quality Assurance",
  "Sr. Architect Software QA Engineer",
  "Architect Software QA Engineer",
  "Assoc. Architect Software QA Engineer",
  "Sr. Principal Software QA Engineer",
  "Principal Software QA Engineer",
  "Sr. Software QA Engineer",
  "Software QA Engineer",
  "Assoc. Software QA Engineer",
  "Intern Software QA Engineer",
  
  // Leadership
  "Chief Technical Officer",
  "Director Of Professional Services",
  "Head of Engagement",
  "Sr. Engagement Manager",
  "Engagement Manager",
  "Sr. Project Manager",
  "Project Manager",
  "Assoc. Project Manager",
  
  // Design
  "Head of Graphic, UIUX, Web Design",
  "Sr. Graphic, UIUX, Web Design Architect",
  "Graphic, UIUX, Web Design Architect",
  "Assoc. Graphic, UIUX, Web Design Architect",
  "Sr. Principal Graphic, UIUX, Web Designer",
  "Principal Graphic, UIUX, Web Designer",
  "Sr. Graphic, UIUX, Web Designer",
  "Graphic, UIUX, Web Designer",
  "Assoc. Graphic, UIUX, Web Designer",
  "Intern Graphic, UIUX, Web Designer",
  "Jr. UIUX Designer",
  
  // Business Development
  "Director - Business Development",
  "Head of Business Development",
  "Sr. Business Development Manager",
  "Business Development Manager",
  "Assoc. Business Development Manager",
  "Sr. Business Development Executive",
  "Business Development Executive",
  "Assoc. Business Development",
  "Intern Business Development",
  
  // HR
  "Director - HR (OPS & TA)",
  "HOD - HR (OPS & TA)",
  "Sr. HR Manager (OPS & TA)",
  "HR Manager (OPS & TA)",
  "Assoc. HR Manager (OPS & TA)",
  "Sr. HR Ops, TA Executive",
  "HR Ops, TA Executive",
  "Assoc. HR Ops, TA",
  "Intern HR Ops, TA",
  
  // DevOps
  "Head of DevOps",
  "Sr. Architect DevOps Engineer",
  "Architect DevOps Engineer",
  "Assoc. Architect DevOps Engineer",
  "Sr. Principal DevOps Engineer",
  "Principal DevOps Engineer",
  "Sr. DevOps Engineer",
  "DevOps Engineer",
  "Assoc. DevOps Engineer",
  "Intern DevOps",
  
  // Product
  "Chief Product Officer",
  "Director - Product",
  "Head of Product",
  "Sr. Lead Product Manager",
  "Lead Product Manager",
  "Sr. Product Manager",
  "Product Manager",
  "Assoc. Product Manager",
  "Sr. Principal Product Owner",
  "Principal Product Owner",
  "Sr Product Owner",
  "Product Owner",
  "Assoc. Product Owner",
  "Sr Prod Executive",
  "Product Executive",
  "Assoc. Product",
  
  // Marketing
  "Director - Marketing",
  "Head of Marketing",
  "Sr. Marketing Manager",
  "Marketing Manager",
  "Assoc. Marketing Manager",
  "Sr. Marketing Executive",
  "Marketing Executive",
  "Assoc. Marketer",
  "Intern Marketer",
  
  // IT Assets
  "Director - IT Assets, Infrastructure",
  "HOD - IT Assets, Infrastructure",
  "Sr. IT Assets, Infrastructure Manager",
  "IT Assets, Infrastructure Manager",
  "Assoc. IT Assets, Infrastructure Manager",
  "Sr. IT Assets, Infrastructure Executive",
  "IT Assets, Infrastructure Executive",
  "Assoc. IT Assets, Infrastructure",
  "Intern IT Assets, Infrastructure",
  
  // Animation
  "Head of Animation",
  "Sr. Animation Architect",
  "Animation Architect",
  "Assoc. Animation Architect",
  "Sr. Principal Animator",
  "Principal Animator",
  "Sr. Animator",
  "Animator",
  "Assoc. Animator",
  "Intern Animator",
  
  // Sales
  "Director - Sales",
  "Head of Sales",
  "Sr. Sales Development Manager",
  "Sales Development Manager",
  "Assoc. Sales Development Manager",
  "Sr. Sales Development Representative",
  "Sales Development Representative",
  "Assoc. Sales Development Representative",
  "Intern Sales Development Representative",
  "Sr. Account Executive",
  "Account Executive",
  
  // Finance & Accounts
  "Director - Finance, Accounts",
  "HOD - Finance, Accounts",
  "Sr. Finance, Accounts Manager",
  "Finance, Accounts Manager",
  "Assoc. Finance, Accounts Manager",
  "Sr. Finance, Accounts Executive",
  "Finance, Accounts Executive",
  "Assoc. Finance, Accounts",
  "Intern Finance, Accounts",
  
  // Content
  "Sr. Content Writer",
  "Content Writer",
  "Assoc. Content Writer",
  "Intern Content Writer",
  
  // Admin
  "Director - Admin",
  "HOD - Admin",
  "Sr. Admin Manager",
  "Admin Manager",
  "Assoc. Admin Manager",
  "Sr. Admin Executive",
  "Admin Executive",
  "Assoc. Admin",
  "Intern Admin",
  
  // Operations
  "Director - Operations",
  "HOD - Operations",
  "Sr. Operations Manager",
  "Operations Manager",
  "Assoc. Operations Manager",
  "Sr. Operations Executive",
  "Operations Executive",
  "Assoc. Operations",
  "Intern Operations",
  
  // L&D
  "Director - L&D",
  "HOD - L&D",
  "Sr. L&D Manager",
  "L&D Manager",
  "Assoc. L&D Manager",
  "Sr. L&D Executive",
  "L&D Executive",
  "Assoc. L&D",
  "Intern L&D",
  
  // PMO
  "Director - PMO",
  "HOD - PMO",
  "Sr. PMO Manager",
  "PMO Manager",
  "Assoc. PMO Manager",
  "Sr. PMO Executive",
  "PMO Executive",
  "Assoc. PMO",
  "Intern PMO",
  
  // RP (Resource Planning)
  "Director - RP",
  "HOD - RP",
  "Sr. RP Manager",
  "RP Manager",
  "Assoc. RP Manager",
  "Sr. RP Executive",
  "RP Executive",
  "Assoc. RP",
  "Intern RP",
  
  // DE/FD
  "Sr. DE, FD Executive",
  "DE, FD Executive",
  "Assoc. DE, FD",
  "Intern DE, FD",
] as const;

export type Designation = typeof DESIGNATIONS[number];

// KPI category types
export type KpiCategory = 
  | "engineering" 
  | "qa" 
  | "design" 
  | "product" 
  | "management" 
  | "sales" 
  | "recruitment" 
  | "support"
  | "marketing"
  | "it_infrastructure"
  | "content"
  | "finance_accounts"
  | "l_and_d"
  | "animation"
  | "admin"
  | "operations"
  | "pmo";

// Get KPI category for a designation
export function getKpiCategoryForDesignation(designation: string): KpiCategory {
  const lower = designation.toLowerCase();
  
  // QA - must check before engineering since some titles have both
  if (lower.includes('qa') || lower.includes('quality assurance')) 
    return 'qa';
  
  // Engineering
  if (lower.includes('software engineer') || lower.includes('devops') || lower.includes('solutions architect'))
    return 'engineering';
  
  // Design - includes animation
  if (lower.includes('graphic') || lower.includes('uiux') || lower.includes('web design'))
    return 'design';
  
  // Animation
  if (lower.includes('animation') || lower.includes('animator'))
    return 'animation';
  
  // Product
  if ((lower.includes('product') && (lower.includes('manager') || lower.includes('owner') || lower.includes('executive'))) || lower.includes('apm'))
    return 'product';
  
  // Management - Engagement/Project managers
  if (lower.includes('engagement') || lower.includes('project manager') || lower.includes('director of professional'))
    return 'management';
  
  // Sales - includes SDR, Account Executive, Business Development
  if (lower.includes('business development') || lower.includes('sales') || lower.includes('sdr') || lower.includes('account executive'))
    return 'sales';
  
  // Recruitment / HR
  if (lower.includes('recruitment') || lower.includes('talent') || lower.includes('ta') || lower.includes('hr'))
    return 'recruitment';
  
  // Marketing
  if (lower.includes('marketing') || lower.includes('marketer'))
    return 'marketing';
  
  // IT Infrastructure
  if (lower.includes('it assets') || lower.includes('infrastructure'))
    return 'it_infrastructure';
  
  // Content
  if (lower.includes('content') || lower.includes('writer'))
    return 'content';
  
  // Finance & Accounts
  if (lower.includes('finance') || lower.includes('accounts'))
    return 'finance_accounts';
  
  // L&D
  if (lower.includes('l&d'))
    return 'l_and_d';
  
  // Admin
  if (lower.includes('admin') && !lower.includes('system'))
    return 'admin';
  
  // Operations
  if (lower.includes('operations') || lower.includes('ops'))
    return 'operations';
  
  // PMO
  if (lower.includes('pmo'))
    return 'pmo';
  
  // RP (Resource Planning)
  if (lower.includes(' rp') || lower.includes('resource planning'))
    return 'operations';
  
  // DE/FD
  if (lower.includes('de,') || lower.includes('fd'))
    return 'support';
    
  // Default fallback
  return 'support';
}

// KPIs by category - comprehensive for all 200+ designations
export const KPI_BY_CATEGORY: Record<KpiCategory, { name: string; weight: number }[]> = {
  engineering: [
    { name: "Client / Manager Feedback", weight: 25 },
    { name: "Quality", weight: 15 },
    { name: "Responsibility / Ownership", weight: 15 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration / Reporting", weight: 15 },
    { name: "Estimation", weight: 15 },
  ],
  qa: [
    { name: "Bugless Build", weight: 40 },
    { name: "Time Management", weight: 10 },
    { name: "Collaboration / Reporting / Communication", weight: 20 },
    { name: "Adherence", weight: 10 },
    { name: "QA Audit", weight: 20 },
  ],
  design: [
    { name: "Client / Manager Feedback", weight: 25 },
    { name: "Design Sense & Design Quality", weight: 25 },
    { name: "Innovation / Creativity", weight: 15 },
    { name: "Adherence", weight: 10 },
    { name: "Collaboration / Reporting / Communication", weight: 15 },
    { name: "Time Management", weight: 10 },
  ],
  animation: [
    { name: "Client / Manager Feedback", weight: 25 },
    { name: "Animation Quality & Fluidity", weight: 25 },
    { name: "Innovation / Creativity", weight: 15 },
    { name: "Adherence", weight: 10 },
    { name: "Collaboration / Reporting", weight: 15 },
    { name: "Time Management", weight: 10 },
  ],
  product: [
    { name: "Billable Wastage", weight: 15 },
    { name: "Application Audit", weight: 20 },
    { name: "Stakeholders Feedback", weight: 15 },
    { name: "Adherence", weight: 10 },
    { name: "PAR (Project Audit Report)", weight: 15 },
    { name: "Client Churn / Attrition Rate", weight: 25 },
  ],
  management: [
    { name: "Customer Churn / Attrition Rate", weight: 30 },
    { name: "Billable Hours", weight: 30 },
    { name: "Team Management", weight: 20 },
    { name: "Adherence", weight: 10 },
    { name: "Upselling Opportunities", weight: 10 },
  ],
  sales: [
    { name: "Projects / Deals Closed", weight: 40 },
    { name: "Lead Generation", weight: 20 },
    { name: "Conversion Rate", weight: 20 },
    { name: "Adherence", weight: 20 },
  ],
  recruitment: [
    { name: "Manager Feedback", weight: 20 },
    { name: "Recruitment Score", weight: 20 },
    { name: "Responsibility / Ownership", weight: 15 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration / Reporting", weight: 10 },
    { name: "ATS Management", weight: 20 },
  ],
  marketing: [
    { name: "Campaign Performance", weight: 25 },
    { name: "Lead Quality & Volume", weight: 20 },
    { name: "Content Engagement", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Creativity & Innovation", weight: 20 },
  ],
  it_infrastructure: [
    { name: "System Uptime & Reliability", weight: 30 },
    { name: "Ticket Resolution Time", weight: 25 },
    { name: "Asset Management", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Documentation & Compliance", weight: 10 },
  ],
  content: [
    { name: "Content Quality", weight: 30 },
    { name: "Publication Timeliness", weight: 20 },
    { name: "SEO & Engagement Metrics", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration", weight: 15 },
  ],
  finance_accounts: [
    { name: "Accuracy & Compliance", weight: 30 },
    { name: "Timeliness of Reports", weight: 25 },
    { name: "Process Efficiency", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration", weight: 10 },
  ],
  l_and_d: [
    { name: "Training Effectiveness", weight: 30 },
    { name: "Program Completion Rate", weight: 25 },
    { name: "Learner Feedback", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Content Development", weight: 10 },
  ],
  admin: [
    { name: "Manager Feedback", weight: 30 },
    { name: "Task Completion Quality", weight: 20 },
    { name: "Responsibility / Ownership", weight: 15 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration / Reporting", weight: 20 },
  ],
  operations: [
    { name: "Process Efficiency", weight: 25 },
    { name: "Issue Resolution Time", weight: 20 },
    { name: "Quality & Accuracy", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration / Reporting", weight: 20 },
  ],
  pmo: [
    { name: "Project Delivery Rate", weight: 25 },
    { name: "Resource Utilization", weight: 20 },
    { name: "Stakeholder Satisfaction", weight: 20 },
    { name: "Adherence", weight: 15 },
    { name: "Documentation & Reporting", weight: 20 },
  ],
  support: [
    { name: "Manager Feedback", weight: 30 },
    { name: "Quality", weight: 20 },
    { name: "Responsibility / Ownership", weight: 15 },
    { name: "Adherence", weight: 15 },
    { name: "Collaboration / Reporting", weight: 20 },
  ],
};

// Get KPIs for a specific designation
export function getKpisForDesignation(designation: string): { name: string; weight: number }[] {
  if (!designation) return KPI_BY_CATEGORY.support;
  const category = getKpiCategoryForDesignation(designation);
  return KPI_BY_CATEGORY[category];
}
