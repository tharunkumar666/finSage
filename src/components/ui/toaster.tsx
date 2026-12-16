import { AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            {/* An error toast never relies on colour alone: an icon and "Error:" lead it. */}
            {props.variant === "destructive" && <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 self-start text-error" aria-hidden="true" />}
            <div className="grid gap-1">
              {props.variant === "destructive" && (
                <ToastTitle>
                  <span className="text-error">Error:</span> {title}
                </ToastTitle>
              )}
              {title && props.variant !== "destructive" && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
