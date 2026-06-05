"use client"

import { cn } from "@/lib/utils"
import React from "react"

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
}

export function GlassCard({ children, className, hover = false }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass-card p-6 rounded-2xl",
        hover && "glass-card-hover cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  )
}

export function GlassCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-card p-6 space-y-3 rounded-2xl", className)}>
      <div className="skeleton h-6 w-3/4 rounded-md" />
      <div className="skeleton h-4 w-1/2 rounded-md" />
      <div className="skeleton h-32 w-full rounded-lg" />
    </div>
  )
}

export function GlassCardSkeletonHorizontal({ className }: { className?: string }) {
  return (
    <div className={cn("glass-card flex gap-4 p-4 rounded-2xl", className)}>
      <div className="skeleton h-48 w-48 rounded-xl flex-shrink-0" />
      <div className="flex-1 space-y-3 py-2">
        <div className="skeleton h-6 w-3/4 rounded-md" />
        <div className="skeleton h-4 w-1/2 rounded-md" />
        <div className="skeleton h-4 w-full rounded-md" />
        <div className="skeleton h-4 w-2/3 rounded-md" />
      </div>
    </div>
  )
}