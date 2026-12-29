import * as React from "react"
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group"
import { type VariantProps } from "class-variance-authority"
import { motion } from "framer-motion"

import { cn } from "@/lib/utils"
import { toggleVariants } from "@/components/ui/toggle"

type ToggleGroupExtras = {
  /** Single choice only: the chosen fill slides from the old item to the new one. Give each group its own id. */
  glide?: string
}

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & ToggleGroupExtras & { value?: string }
>({
  size: "default",
  variant: "default",
})

const ToggleGroup = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> &
    VariantProps<typeof toggleVariants> & ToggleGroupExtras
>(({ className, variant, size, glide, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn("flex items-center justify-center gap-1", className)}
    {...props}
  >
    <ToggleGroupContext.Provider value={{ variant, size, glide, value: typeof props.value === "string" ? props.value : undefined }}>
      {children}
    </ToggleGroupContext.Provider>
  </ToggleGroupPrimitive.Root>
))

ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName

const ToggleGroupItem = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> &
    VariantProps<typeof toggleVariants>
>(({ className, children, variant, size, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext)
  const gliding = Boolean(context.glide)

  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={cn(
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        gliding && "relative isolate data-[state=on]:bg-transparent",
        className
      )}
      {...props}
    >
      {gliding && context.value === props.value && (
        <motion.span
          layoutId={context.glide}
          className="absolute inset-0 -z-10 rounded-md bg-accent"
          transition={{ type: "spring", bounce: 0.15, duration: 0.3 }}
          aria-hidden="true"
        />
      )}
      {children}
    </ToggleGroupPrimitive.Item>
  )
})

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName

export { ToggleGroup, ToggleGroupItem }
