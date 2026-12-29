import * as React from "react"
import { AlertCircle } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * An error under a field. Never colour alone: an icon and the word "Error:" come first.
 * Tie it to the field: <Input aria-invalid aria-describedby="amount-error" /> <FieldError id="amount-error">…</FieldError>
 * Renders nothing without children, so it can sit in the field's reserved helper line.
 */
const FieldError = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, children, ...props }, ref) => {
    if (children === undefined || children === null || children === false || children === "") return null
    return (
      <p ref={ref} className={cn("dose-shake flex items-start gap-1.5 text-sm leading-5 text-error", className)} {...props}>
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-medium">Error:</span> {children}
        </span>
      </p>
    )
  }
)
FieldError.displayName = "FieldError"

export { FieldError }
