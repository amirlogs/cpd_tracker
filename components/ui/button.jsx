import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[8px] border border-transparent bg-clip-padding text-[13px] font-medium whitespace-nowrap transition-colors duration-120 outline-none select-none focus-visible:ring-2 focus-visible:ring-ink disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-ink text-surface hover:bg-ink/90",
        outline:
          "border-hairline bg-surface text-ink hover:bg-paper",
        secondary:
          "border-hairline bg-surface text-ink hover:bg-paper",
        ghost:
          "hover:bg-tint text-ink",
        destructive:
          "bg-danger/10 text-danger hover:bg-danger/20",
        link: "text-ink underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[34px] gap-1.5 px-3",
        xs: "h-6 gap-1 rounded-[6px] px-2 text-[12px]",
        sm: "h-8 gap-1 rounded-[6px] px-2.5 text-[12px]",
        lg: "h-9 gap-1.5 px-4",
        icon: "size-[34px]",
        "icon-xs": "size-6 rounded-[6px]",
        "icon-sm": "size-7 rounded-[6px]",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
