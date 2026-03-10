import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useOnboardingTour } from "@/hooks/useOnboardingTour";
import { toast } from "sonner";
import { CheckCircle, User, Briefcase, Sparkles, ChevronRight, ChevronLeft, ClipboardList, Bell, HelpCircle } from "lucide-react";

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const steps: OnboardingStep[] = [
  {
    id: "welcome",
    title: "Welcome to PLS Suite",
    description: "Your workspace for everything",
    icon: <Sparkles className="h-6 w-6" />,
  },
  {
    id: "profile",
    title: "Your Profile",
    description: "Review your information",
    icon: <User className="h-6 w-6" />,
  },
  {
    id: "features",
    title: "Key Features",
    description: "What you can do here",
    icon: <Briefcase className="h-6 w-6" />,
  },
  {
    id: "complete",
    title: "All Set!",
    description: "You're ready to start",
    icon: <CheckCircle className="h-6 w-6" />,
  },
];

export function OnboardingTourModal() {
  const { employee } = useCurrentEmployee();
  const { needsOnboardingTour, completeOnboardingTour } = useOnboardingTour();
  const [currentStep, setCurrentStep] = useState(0);

  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleNext = async () => {
    if (currentStep === steps.length - 1) {
      // Complete onboarding
      try {
        await completeOnboardingTour.mutateAsync();
        toast.success("Welcome aboard! 🎉");
      } catch (error) {
        toast.error("Failed to complete onboarding");
      }
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!needsOnboardingTour) return null;

  return (
    <Dialog open={true}>
      <DialogContent className="sm:max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary">
              {steps[currentStep].icon}
            </div>
            <div>
              <DialogTitle>{steps[currentStep].title}</DialogTitle>
              <DialogDescription>{steps[currentStep].description}</DialogDescription>
            </div>
          </div>
          <Progress value={progress} className="h-2 mt-4" />
        </DialogHeader>

        <div className="py-6">
          {currentStep === 0 && (
            <div className="space-y-4 text-center">
              <p className="text-lg">
                Hi <span className="font-semibold text-primary">{employee?.first_name}</span>! 👋
              </p>
              <p className="text-muted-foreground">
                We're excited to have you join our team. Let's take a quick tour to help you get
                familiar with the system.
              </p>
              <div className="bg-muted/50 rounded-lg p-4 mt-4">
                <p className="text-sm text-muted-foreground">
                  This quick tour will only take a minute. Once completed, you'll have full access to all system features.
                </p>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center mb-4">
                Your profile has been set up by HR. Please verify your details below:
              </p>
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium">{employee?.first_name} {employee?.last_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{employee?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Department</span>
                  <span className="font-medium capitalize">{employee?.department || "Not assigned"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Designation</span>
                  <span className="font-medium">{employee?.designation || "Not assigned"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Employee Code</span>
                  <span className="font-medium">{employee?.employee_code || "—"}</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                If any information is incorrect, please contact HR to update it.
              </p>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center mb-4">
                Here's what you can do in the system:
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <ClipboardList className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium">Submit Daily Reports</p>
                    <p className="text-sm text-muted-foreground">Log your work activities and project hours</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <Bell className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium">View Announcements</p>
                    <p className="text-sm text-muted-foreground">Stay updated with company news and updates</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <HelpCircle className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium">Raise Helpdesk Tickets</p>
                    <p className="text-sm text-muted-foreground">Get support for IT and operational issues</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="h-10 w-10 text-primary" />
                </div>
              </div>
              <p className="text-lg font-medium">You're all set!</p>
              <p className="text-muted-foreground">
                You now have full access to the system. Don't forget to submit your daily reports
                and check announcements regularly.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {currentStep > 0 && currentStep < steps.length - 1 && (
            <Button variant="outline" onClick={handlePrevious}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
          )}
          <Button 
            onClick={handleNext}
            disabled={completeOnboardingTour.isPending}
          >
            {currentStep === steps.length - 1 ? (
              "Get Started"
            ) : (
              <>
                Continue
                <ChevronRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
