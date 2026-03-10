import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { StepIndicator } from "@/components/auth/StepIndicator";
import { PersonalInfoStep } from "@/components/auth/PersonalInfoStep";
import { CompanyInfoStep } from "@/components/auth/CompanyInfoStep";
import { ReviewStep } from "@/components/auth/ReviewStep";
import type { PersonalInfoFormData, CompanyInfoFormData } from "@/lib/auth-schemas";
import { supabase } from "@/integrations/supabase/client";

const steps = [
  { id: 1, title: "Personal Info", description: "Your details" },
  { id: 2, title: "Company Info", description: "Organization" },
  { id: 3, title: "Review", description: "Confirm" },
];

export default function SignupPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [personalInfo, setPersonalInfo] = useState<PersonalInfoFormData | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfoFormData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { signUp, user, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Handle invite links
  const orgId = searchParams.get("org");
  const role = searchParams.get("role") || "member";

  // Redirect if already logged in
  useEffect(() => {
    if (!isLoading && user) {
      navigate("/director/dashboard");
    }
  }, [user, isLoading, navigate]);

  const handlePersonalInfoSubmit = (data: PersonalInfoFormData) => {
    setPersonalInfo(data);
    // If invited, skip company info step
    if (orgId) {
      setCurrentStep(3);
    } else {
      setCurrentStep(2);
    }
  };

  const handleCompanyInfoSubmit = (data: CompanyInfoFormData) => {
    setCompanyInfo(data);
    setCurrentStep(3);
  };

  const handleFinalSubmit = async () => {
    if (!personalInfo) return;

    setIsSubmitting(true);
    
    try {
      // Sign up the user
      const { error: signUpError } = await signUp(
        personalInfo.email,
        personalInfo.password,
        {
          first_name: personalInfo.firstName,
          last_name: personalInfo.lastName,
          phone: personalInfo.phone,
          invited_org_id: orgId,
          invited_role: role,
        }
      );

      if (signUpError) {
        if (signUpError.message.includes("already registered")) {
          toast({
            title: "Account exists",
            description: "An account with this email already exists. Please sign in instead.",
            variant: "destructive",
          });
        } else {
          throw signUpError;
        }
        return;
      }

      // If not invited (creating new org), create the organization
      if (!orgId && companyInfo) {
        // We need to wait for the user to be created before creating the org
        // For now, store company info in localStorage and create org after email verification
        localStorage.setItem('pendingOrganization', JSON.stringify(companyInfo));
      }

      toast({
        title: "Account created successfully!",
        description: "Please check your email to verify your account before signing in.",
      });
      
      navigate("/login");
    } catch (error: any) {
      toast({
        title: "Signup Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // For invited users, show only 2 steps
  const displaySteps = orgId 
    ? [
        { id: 1, title: "Personal Info", description: "Your details" },
        { id: 3, title: "Review", description: "Confirm" },
      ]
    : steps;

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-secondary relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-secondary via-secondary to-primary/20" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-secondary-foreground">
          <Logo variant="light" width={160} height={45} />
          
          <div className="space-y-6">
            <h1 className="text-4xl font-bold leading-tight">
              {orgId ? (
                <>
                  Join Your<br />
                  <span className="text-primary">Team</span>
                </>
              ) : (
                <>
                  Empower Your<br />
                  Organization's<br />
                  <span className="text-primary">Productivity</span>
                </>
              )}
            </h1>
            <p className="text-secondary-foreground/80 text-lg max-w-md">
              {orgId 
                ? "You've been invited to join an organization. Create your account to get started."
                : "Complete productivity suite for managing attendance, projects, teams, and performance all in one place."
              }
            </p>
          </div>

          <p className="text-sm text-secondary-foreground/50">
            © {new Date().getFullYear()} Purelogics. All rights reserved.
          </p>
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute -right-10 top-20 w-40 h-40 bg-primary/5 rounded-full blur-2xl" />
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col">
        <div className="p-6 lg:hidden">
          <Logo variant="dark" width={120} height={35} />
        </div>

        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <div className="w-full max-w-lg space-y-8">
            {/* Header */}
            <div className="text-center lg:text-left">
              <h2 className="text-2xl font-bold text-foreground">
                {orgId ? "Accept your invitation" : "Create your account"}
              </h2>
              <p className="text-muted-foreground mt-1">
                {orgId 
                  ? "Complete your profile to join the team"
                  : "Get started with PLS Suite"
                }
              </p>
            </div>

            {/* Step Indicator */}
            <StepIndicator steps={displaySteps} currentStep={currentStep} />

            {/* Step Content */}
            {currentStep === 1 && (
              <PersonalInfoStep
                defaultValues={personalInfo || undefined}
                onNext={handlePersonalInfoSubmit}
                isInvited={!!orgId}
              />
            )}

            {currentStep === 2 && !orgId && (
              <CompanyInfoStep
                defaultValues={companyInfo || undefined}
                onNext={handleCompanyInfoSubmit}
                onBack={() => setCurrentStep(1)}
              />
            )}

            {currentStep === 3 && personalInfo && (
              <ReviewStep
                personalInfo={personalInfo}
                companyInfo={companyInfo || {
                  companyName: "Joining existing organization",
                  industry: "",
                  companySize: "",
                  timezone: "",
                  country: "",
                }}
                onSubmit={handleFinalSubmit}
                onBack={() => setCurrentStep(orgId ? 1 : 2)}
                isSubmitting={isSubmitting}
              />
            )}

            {/* Login Link */}
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
