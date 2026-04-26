import Badge from './Badge'

type Severity = 'INFO' | 'WARNING' | 'CRITICAL'

const severityMap: Record<Severity, { variant: 'info' | 'warning' | 'critical'; label: string }> = {
  INFO:     { variant: 'info',     label: 'Info' },
  WARNING:  { variant: 'warning',  label: 'Warning' },
  CRITICAL: { variant: 'critical', label: 'Critical' },
}

interface SeverityBadgeProps {
  severity: Severity | string
  className?: string
}

export default function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const s = (severity as Severity) in severityMap ? (severity as Severity) : 'INFO'
  const { variant, label } = severityMap[s]
  return <Badge variant={variant} className={className}>{label}</Badge>
}
