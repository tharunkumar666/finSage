import * as React from "react"
import { Info } from "lucide-react"

import { cn } from "@/lib/utils"

export const AI_DISCLOSURE_TEXT = "Summary written by AI. Educational, not financial advice."

/**
 * Place on every surface that shows AI-written text (market summaries, AI answers, AI notes), directly below it.
 * The wording is fixed; never reword it.
 */
const AIDisclosure = React.forwardRef<HTMLParagraphElement, Omit<React.HTMLAttributes<HTMLParagraphElement>, "children">>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("flex items-start gap-1.5 text-sm leading-5 text-muted-foreground", className)} {...props}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{AI_DISCLOSURE_TEXT}</span>
    </p>
  )
)
AIDisclosure.displayName = "AIDisclosure"

export { AIDisclosure }
