import { useState, memo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import type { TrendDataPoint } from '../../types/api.types'

interface Props {
  data: TrendDataPoint[]
  isLoading: boolean
}

const RANGE_OPTIONS = [
  { label: '7d', days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
]

function TrendChart({ data, isLoading }: Props) {
  const [range, setRange] = useState(30)

  if (isLoading) {
    return (
      <div className="h-72 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
      </div>
    )
  }

  if (data.length < 2) {
    return (
      <div className="h-72 flex items-center justify-center text-slate-500">
        Track at least 2 days to see your trend chart.
      </div>
    )
  }

  const filteredData = data.slice(-range)

  return (
    <div>
      {/* Range selector */}
      <div className="flex items-center gap-1 mb-4">
        {RANGE_OPTIONS.map(({ label, days }) => (
          <button
            key={days}
            onClick={() => setRange(days)}
            className={`px-3 py-1 text-xs rounded-lg transition-colors ${
              range === days
                ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={filteredData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickFormatter={(val) => {
              const d = new Date(val)
              return `${d.getMonth() + 1}/${d.getDate()}`
            }}
            axisLine={{ stroke: '#334155' }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={{ stroke: '#334155' }}
            width={35}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b',
              border: '1px solid #475569',
              borderRadius: '12px',
              padding: '12px',
            }}
            labelFormatter={(label) => `Date: ${label}`}
            formatter={(value: number, name: string) => [
              `${value.toFixed(1)}`,
              name.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()),
            ]}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          />
          <Line
            type="monotone"
            dataKey="life_score"
            name="Life Score"
            stroke="#5c7cfa"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, fill: '#5c7cfa' }}
          />
          <Line
            type="monotone"
            dataKey="sleep_score"
            name="Sleep"
            stroke="#14b8a6"
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="5 5"
          />
          <Line
            type="monotone"
            dataKey="productivity_score"
            name="Productivity"
            stroke="#3b82f6"
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="5 5"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default memo(TrendChart)
