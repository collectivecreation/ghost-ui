import "./foundation.css";
import "./button.css";
import * as React from "react"
import { Button as BaseButton } from "@base-ui/react/button"
import { mergeProps } from "@base-ui/react/merge-props"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Loader } from "./loader"

/** Style native links with this recipe. BaseButton's render/asChild keeps button semantics. */
const buttonVariants = cva(
  "ui-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-normal transition-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none",
  {
    variants: {
      variant: {
        ghost: "ui-button--ghost",
        text: "ui-button--text",
        subtle: "ui-button--subtle",
        solid: "ui-button--solid",
        glass: "ui-button--glass",
        outline: "ui-button--outline",
        destructive: "ui-button--destructive",
      },
      size: {
        xs: "ui-button--xs",
        sm: "ui-button--sm",
        base: "ui-button--base",
        lg: "ui-button--lg",
        touch: "ui-button--touch",
        icon: "ui-button--icon-base",
        "icon-xs": "ui-button--icon-xs",
        "icon-sm": "ui-button--icon-sm",
        "icon-lg": "ui-button--icon-lg",
      },
      shape: {
        base: "",
        square: "ui-button--square",
        circle: "ui-button--circle",
      },
    },
    defaultVariants: {
      variant: "subtle",
      size: "base",
      shape: "base",
    },
  }
)

type SharedButtonProps = Omit<React.ComponentProps<typeof BaseButton>, "className" | "children"> &
  Omit<VariantProps<typeof buttonVariants>, "size"> & {
    className?: string
    loading?: boolean
  }

type ButtonProps = SharedButtonProps & {
    size?: "xs" | "sm" | "base" | "lg" | "touch"
    asChild?: boolean
    leadingIcon?: React.ReactNode
    trailingIcon?: React.ReactNode
    children?: React.ReactNode
  }

type IconButtonProps = SharedButtonProps & {
  size?: "icon" | "icon-xs" | "icon-sm" | "icon-lg"
  icon: React.ReactNode
  children?: never
} & (
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-labelledby": string; "aria-label"?: string }
)

function ButtonSpinner({ className = "ui-button-spinner" }: { className?: string }) {
  return (
    <Loader size="sm" className={className}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke)" strokeDasharray="42 15" />
    </Loader>
  )
}

const touchPress = {
  onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary || event.defaultPrevented) return
    const { currentTarget: button, pointerId } = event
    if (!button.matches("button:not(:disabled, [data-disabled], [aria-disabled='true'])")) return

    // Touch browsers can defer :active while deciding whether to scroll.
    button.setAttribute("data-touch-pressed", "")
    const controller = new window.AbortController()
    const clear = () => {
      button.removeAttribute("data-touch-pressed")
      controller.abort()
    }
    const finish = (event: PointerEvent) => {
      if (event.pointerId === pointerId) clear()
    }
    const options = { capture: true, signal: controller.signal }
    button.ownerDocument.addEventListener("pointerup", finish, options)
    button.ownerDocument.addEventListener("pointercancel", finish, options)
    button.ownerDocument.defaultView?.addEventListener("blur", clear, options)
  },
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  className,
  variant = "subtle",
  size = "base",
  shape = "base",
  asChild = false,
  loading = false,
  leadingIcon,
  trailingIcon,
  disabled = false,
  children,
  ...props
}: ButtonProps, ref) {
  const isDisabled = disabled || loading
  const child = asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children : undefined
  const content = child ? child.props.children : children
  const buttonContent = loading ? (
    <><ButtonSpinner /><span>{content}</span></>
  ) : (
    <>
      {leadingIcon && <span className="ui-button-icon" aria-hidden="true">{leadingIcon}</span>}
      {content}
      {trailingIcon && <span className="ui-button-icon" aria-hidden="true">{trailingIcon}</span>}
    </>
  )

  return (
    <BaseButton
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      className={cn(buttonVariants({ variant, size, shape, className }))}
      render={child ? React.cloneElement(child, {children: buttonContent}) : undefined}
      nativeButton={child ? false : true}
      disabled={isDisabled}
      focusableWhenDisabled={loading}
      aria-busy={loading || undefined}
      {...mergeProps(touchPress, props)}
    >
      {buttonContent}
    </BaseButton>
  )
})

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({
  className,
  variant = "subtle",
  size = "icon",
  shape = "base",
  icon,
  loading = false,
  disabled = false,
  ...props
}: IconButtonProps, ref) {
  const isDisabled = disabled || loading

  return (
    <BaseButton
      ref={ref}
      data-slot="icon-button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-icon-only="true"
      className={cn(buttonVariants({ variant, size, shape, className }))}
      disabled={isDisabled}
      focusableWhenDisabled={loading}
      aria-busy={loading || undefined}
      {...mergeProps(touchPress, props)}
    >
      {loading ? <ButtonSpinner className="ui-icon-button-spinner" /> : <span className="ui-icon-button-icon" aria-hidden="true">{icon}</span>}
    </BaseButton>
  )
})

export { Button, IconButton, buttonVariants }
export type { ButtonProps, IconButtonProps }
