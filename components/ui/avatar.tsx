import * as React from "react"

import { cn } from "@/lib/utils"

function Avatar({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"span"> & { size?: "sm" | "default" | "lg" }) {
  const sizeClass =
    size === "sm" ? "size-6" : size === "lg" ? "size-10" : "size-8"
  return (
    <span
      data-slot="avatar"
      data-size={size}
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full bg-muted",
        sizeClass,
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({ className, ...props }: React.ComponentProps<"img">) {
  return (
    <img
      data-slot="avatar-image"
      alt=""
      className={cn("aspect-square h-full w-full object-cover", className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-fallback"
      className={cn(
        "flex h-full w-full items-center justify-center bg-muted text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({
  className,
  spacing = "default",
  ...props
}: React.ComponentProps<"div"> & { spacing?: "tight" | "default" }) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "flex items-center",
        spacing === "tight"
          ? "[&>[data-slot=avatar]]:-ml-1.5 [&>[data-slot=avatar]:first-child]:ml-0"
          : "[&>[data-slot=avatar]]:-ml-2 [&>[data-slot=avatar]:first-child]:ml-0",
        "[&>[data-slot=avatar]]:ring-2 [&>[data-slot=avatar]]:ring-background",
        className
      )}
      {...props}
    />
  )
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup }
