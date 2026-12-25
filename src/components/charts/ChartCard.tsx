import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'

interface ChartCardProps {
  title: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

export function ChartCard({ title, description, actions, children }: ChartCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {actions}
      </CardHeader>
      <CardContent className="h-72 w-full pt-4">{children}</CardContent>
    </Card>
  )
}
