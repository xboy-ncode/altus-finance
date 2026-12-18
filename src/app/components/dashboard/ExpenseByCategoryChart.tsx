"use client"

import * as React from "react"
import { Pie, PieChart } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/app/components/ui/chart"

interface ExpenseData {
  name?: string
  value?: number
  category?: string
  amount?: number
}

export function ExpenseByCategoryChart({ data = [] }: { data?: ExpenseData[] }) {
  // 1. Procesamos los datos y la configuración
  const { chartConfig, processedData } = React.useMemo(() => {
    const config: ChartConfig = {
      amount: { label: "Gasto" }
    }

    const validItems = (data || [])
      .map((item) => ({
        categoryName: item.name || item.category || "Sin categoría",
        amount: Number(item.value ?? item.amount ?? 0),
      }))
      .filter((item) => item.amount > 0)

    const processed = validItems.map((item, index) => {
      const configKey = item.categoryName.toLowerCase().replace(/\s+/g, "_")
      const colorIndex = (index % 5) + 1

      config[configKey] = {
        label: item.categoryName,
        color: `var(--chart-${colorIndex})`,
      }

      return {
        categoryName: item.categoryName,
        amount: item.amount,
        fill: `var(--chart-${colorIndex})`,
        configKey,
      }
    })

    return { chartConfig: config, processedData: processed }
  }, [data])

  if (processedData.length === 0) {
    return (
      <div className="h-full min-h-[260px] flex items-center justify-center text-sm text-muted-foreground text-center px-4">
        No hay gastos registrados en este período.
      </div>
    )
  }

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto aspect-square max-h-[400px] w-full pb-0"
    >
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie 
          data={processedData} 
          dataKey="amount" 
          nameKey="configKey"
          stroke="hsl(var(--background))"
          strokeWidth={2}
        />
        <ChartLegend
          content={<ChartLegendContent nameKey="configKey" />}
          className="-translate-y-2 flex-wrap gap-2 *:basis-1/4 *:justify-center"
        />
      </PieChart>
    </ChartContainer>
  )
}

export default ExpenseByCategoryChart;