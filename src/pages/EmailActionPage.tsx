import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

type EmailActionType = "approve" | "reject";
type ActionStatus = "processing" | "success" | "error";

function isEmailActionType(value: string | null): value is EmailActionType {
  return value === "approve" || value === "reject";
}

export default function EmailActionPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<ActionStatus>("processing");
  const [message, setMessage] = useState("We are processing your request...");
  const [redirectUrl, setRedirectUrl] = useState<string>("/");

  const token = searchParams.get("token");
  const actionParam = searchParams.get("action");

  const action = useMemo<EmailActionType | null>(() => {
    return isEmailActionType(actionParam) ? actionParam : null;
  }, [actionParam]);

  useEffect(() => {
    let active = true;

    const processAction = async () => {
      if (!token || !action) {
        if (!active) return;
        setStatus("error");
        setMessage("Invalid email action link. Please open the request from your dashboard.");
        return;
      }

      try {
        const { data, error } = await supabase.functions.invoke("handle-email-action", {
          body: { token, action },
        });

        if (error) {
          throw new Error(error.message || "Unable to process email action.");
        }

        if (!active) return;

        const success = Boolean(data?.success);
        const responseMessage =
          typeof data?.message === "string" && data.message.trim().length > 0
            ? data.message
            : success
              ? "Your action was completed successfully."
              : "This email link has already been used or is no longer valid.";

        setStatus(success ? "success" : "error");
        setMessage(responseMessage);

        if (typeof data?.dashboardUrl === "string" && data.dashboardUrl) {
          setRedirectUrl(data.dashboardUrl);
        }
      } catch (err) {
        if (!active) return;
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Unable to process the request.");
      }
    };

    processAction();

    return () => {
      active = false;
    };
  }, [token, action]);

  const actionLabel = action === "reject" ? "reject" : "approve";

  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {status === "processing" ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : status === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-primary" />
            ) : (
              <XCircle className="h-5 w-5 text-destructive" />
            )}
            Email {actionLabel} action
          </CardTitle>
          <CardDescription>
            {status === "processing"
              ? "Please wait while we complete this action for you."
              : "You can continue in PLS using the button below."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{message}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              {redirectUrl.startsWith("http") ? (
                <a href={redirectUrl}>Open PLS</a>
              ) : (
                <Link to={redirectUrl}>Open PLS</Link>
              )}
            </Button>
            <Button asChild variant="outline">
              <Link to="/login">Go to login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
