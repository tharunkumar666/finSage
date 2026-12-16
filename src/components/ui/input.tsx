import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-control border border-input bg-card px-3 py-2 text-base text-foreground outline outline-2 -outline-offset-[3px] outline-transparent transition-[background-color,border-color] duration-micro placeholder:text-muted-foreground hover:bg-secondary focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[invalid=true]:border-error md:text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
