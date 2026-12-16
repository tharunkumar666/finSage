import * as React from "react"

import { cn } from "@/lib/utils"

type DeltaFormat = "currency" | "percent" | "number"

export interface DeltaPillProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The change itself: positive is a gain, negative a loss, zero no change. */
  value: number
  /** Optional percentage change shown after the value, in brackets. */
  percent?: number
  /** How to set `value`: rupees (default), a percentage or a plain number. */
  format?: DeltaFormat
  /** Decimal places, 2 by default. */
  fractionDigits?: number
}

const MINUS = "\u2212"

function formatAbs(n: number, format: DeltaFormat, digits: number) {
  const abs = Math.abs(n)
  if (format === "currency") {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(abs)
  }
  const num = new Intl.NumberFormat("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(abs)
  return format === "percent" ? `${num}%` : num
}

const signOf = (n: number) => (n > 0 ? "+" : n < 0 ? MINUS : "")

/**
 * A gain or loss as a pill: ▲/▼, the sign and the figure in IBM Plex Mono, tabular, 14px.
 * Direction is never colour alone: the arrow, the sign and an sr-only "up"/"down" carry it too.
 */
const DeltaPill = React.forwardRef<HTMLSpanElement, DeltaPillProps>(
  ({ value, percent, format = "currency", fractionDigits = 2, className, ...props }, ref) => {
    const dir = value > 0 ? "up" : value < 0 ? "down" : "flat"
    return (
      <span
        ref={ref}
        data-direction={dir}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-pill px-2 py-0.5 font-figure text-sm font-medium leading-5",
          dir === "up" && "bg-gain-soft text-gain",
          dir === "down" && "bg-loss-soft text-loss",
          dir === "flat" && "bg-muted text-muted-foreground",
          className
        )}
        {...props}
      >
        {dir !== "flat" && (
          <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <path d={dir === "up" ? "M5 1.5 9 8.5H1z" : "M5 8.5 1 1.5h8z"} fill="currentColor" />
          </svg>
        )}
        <span className="sr-only">{dir === "up" ? "up" : dir === "down" ? "down" : "no change"}</span>
        <span>
          {signOf(value)}
          {formatAbs(value, format, fractionDigits)}
          {percent !== undefined && Number.isFinite(percent) && (
            <> ({signOf(percent)}{formatAbs(percent, "percent", fractionDigits)})</>
          )}
        </span>
      </span>
    )
  }
)
DeltaPill.displayName = "DeltaPill"

export { DeltaPill }
