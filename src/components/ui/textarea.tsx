import * as React from "react"

import { cn } from "@/lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-24 w-full resize-y rounded-control border border-input bg-card px-3 py-2.5 text-base text-foreground outline outline-2 -outline-offset-[3px] outline-transparent transition-[background-color,border-color] duration-micro placeholder:text-muted-foreground hover:bg-secondary focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[invalid=true]:border-error md:text-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
