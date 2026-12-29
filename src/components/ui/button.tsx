import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

// Dose moulded plastic. default = green plastic (the one primary per region), secondary = clear plastic,
// outline and ghost stay neutral, destructive is clear plastic in --error. Sizes keep a 44px target:
// sm is 40px tall with a 44px hit area from ::after.
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-medium transition-[transform,background-color,color] duration-micro ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-disabled:cursor-not-allowed aria-disabled:opacity-[0.55] aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "dose-btn dose-btn--primary",
        secondary: "dose-btn",
        destructive: "dose-btn dose-btn--danger",
        outline:
          "border border-border bg-card text-foreground hover:bg-accent active:translate-y-px disabled:active:translate-y-0",
        ghost: "text-foreground hover:bg-accent active:translate-y-px disabled:active:translate-y-0",
        link: "px-1 text-foreground underline decoration-border decoration-1 underline-offset-4 hover:decoration-signal hover:decoration-2",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-10 px-3 after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']",
        lg: "h-[52px] px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** Busy while a request runs: disables the button, sets aria-busy and shows an inline spinner after 150ms. Not available with asChild. */
  loading?: boolean
  /** Just saved: a tick draws in before the label. Pair it with useSavedFlash and a "Saved" label. Not available with asChild. */
  done?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, done = false, disabled, children, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Slot>
      )
    }
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <span className="dose-spinner" aria-hidden="true" />}
        {done && !loading && <Check className="dose-tick" strokeWidth={2.25} aria-hidden="true" />}
        {children}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
