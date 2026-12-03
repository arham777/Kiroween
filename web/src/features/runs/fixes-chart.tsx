'use client'
import { EvilAreaChart } from '@/components/evilcharts/charts/recharts-area-chart'
import type { ChartConfig } from '@/components/evilcharts/ui/recharts-chart'

export type FixesPoint = { run: string; fixed: number; open: number }

// Stacked, so the top edge is everything found: the blue band passed the sandbox, the amber band did not.
const config = {
  fixed: { label: 'Fixed in sandbox', colors: { light: ['var(--chart-2)'] } },
  open: { label: 'Not fixed', colors: { light: ['var(--chart-1)'] } },
} satisfies ChartConfig

/** Violations fixed and not fixed per run, oldest on the left (ui-design §11.2a). */
export function FixesChart({ points }: { points: FixesPoint[] }) {
  const summary = points
    .map((p) => `Run ${p.run}: ${p.fixed} of ${p.fixed + p.open} fixed`)
    .join('; ')
  return (
    <div className="fixes-chart" role="img" aria-label={`Fixes per run. ${summary}`}>
      <EvilAreaChart config={config} data={points} curveType="monotone" stackType="stacked">
        <EvilAreaChart.Grid />
        <EvilAreaChart.XAxis dataKey="run" />
        <EvilAreaChart.YAxis allowDecimals={false} />
        <EvilAreaChart.Tooltip />
        <EvilAreaChart.Legend />
        <EvilAreaChart.Area
          dataKey="fixed"
          variant="gradient"
          strokeVariant="solid"
          strokeWidth={1.5}
        />
        <EvilAreaChart.Area
          dataKey="open"
          variant="gradient"
          strokeVariant="solid"
          strokeWidth={1.5}
        />
      </EvilAreaChart>
    </div>
  )
}
