import * as React from "react";
import { cn } from "@/lib/utils";
import { Textarea } from "./textarea";

export interface TextareaWithCounterProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength: number;
  helperText?: string;
  showCounter?: boolean;
}

const TextareaWithCounter = React.forwardRef<
  HTMLTextAreaElement,
  TextareaWithCounterProps
>(({ className, maxLength, helperText, showCounter = true, value, ...props }, ref) => {
  const charCount = typeof value === "string" ? value.length : 0;
  const isNearLimit = charCount >= maxLength * 0.9;
  const isAtLimit = charCount >= maxLength;

  return (
    <div className="relative">
      <Textarea
        className={cn(className)}
        ref={ref}
        maxLength={maxLength}
        value={value}
        {...props}
      />
      <div className="flex items-center justify-between mt-1.5">
        {helperText && (
          <p className="text-xs text-muted-foreground">{helperText}</p>
        )}
        {showCounter && (
          <span
            className={cn(
              "text-xs ml-auto",
              isAtLimit
                ? "text-destructive font-medium"
                : isNearLimit
                ? "text-warning"
                : "text-muted-foreground"
            )}
          >
            {charCount}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
});

TextareaWithCounter.displayName = "TextareaWithCounter";

export { TextareaWithCounter };
