import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { colors, scoreColor } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'
import { analyticsApi, DashboardResponse, InsightResponse } from '../../api/analytics'
import LifeScoreRing from '../../components/ui/LifeScoreRing'

// Metric chip data
interface Chip { icon: string; label: string; value: string; color?: string }

function MetricChip({ icon, label, value, color }: Chip) {
  return (
    <View style={[styles.chip, color ? { borderColor: color + '30' } : {}]}>
      <Text style={styles.chipIcon}>{icon}</Text>
      <Text style={[styles.chipValue, color ? { color } : {}]}>{value}</Text>
      <Text style={styles.chipLabel}>{label}</Text>
    </View>
  )
}

// Severity colour map
const SEV_COLOR: Record<string, string> = {
  CRITICAL: colors.danger,
  WARNING:  colors.warning,
  INFO:     colors.accent,
}

function InsightCard({ item }: { item: InsightResponse }) {
  const c = SEV_COLOR[item.severity] ?? colors.accent
  return (
    <View style={[styles.insightCard, { borderLeftColor: c }]}>
      <View style={styles.insightHeader}>
        <Text style={[styles.insightTitle, { color: c }]}>{item.title}</Text>
        <View style={[styles.sevBadge, { backgroundColor: c + '20' }]}>
          <Text style={[styles.sevText, { color: c }]}>{item.severity}</Text>
        </View>
      </View>
      <Text style={styles.insightMsg}>{item.message}</Text>
    </View>
  )
}

// ML progress bar
function MLProgress({ days }: { days: number }) {
  if (days >= 14) return null
  const pct = Math.round((days / 14) * 100)
  return (
    <View style={styles.mlBar}>
      <View style={styles.mlBarRow}>
        <Text style={styles.mlBarLabel}>🤖 AI Intelligence unlocks in {14 - days} days</Text>
        <Text style={styles.mlBarPct}>{pct}%</Text>
      </View>
      <View style={styles.mlTrack}>
        <View style={[styles.mlFill, { width: `${pct}%` as any }]} />
      </View>
    </View>
  )
}

export default function DashboardScreen() {
  const [data,       setData]       = useState<DashboardResponse | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const d = await analyticsApi.getDashboard()
      setData(d)
    } catch (e: any) {
      setError('Could not connect to LifeLens server.\nCheck your Wi-Fi connection.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Reload every time screen is focused
  useFocusEffect(useCallback(() => { loadDashboard() }, []))

  const onRefresh = () => { setRefreshing(true); loadDashboard(true) }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.loadingText}>Loading your data…</Text>
      </View>
    )
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorEmoji}>📡</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => loadDashboard()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const score     = data?.life_score ?? 0
  const days      = data?.days_tracked ?? 0
  const insights  = data?.insights ?? []
  const cluster   = data?.cluster_name
  const pred      = data?.predicted_productivity

  // Chip values — use real data when available
  const latestTrend = data?.trend_data?.slice(-1)[0]

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good {getTimeOfDay()} 👋</Text>
          <Text style={styles.date}>{formatDate(new Date())}</Text>
        </View>
        {cluster && (
          <View style={styles.clusterBadge}>
            <Text style={styles.clusterText}>{cluster}</Text>
          </View>
        )}
      </View>

      {/* Life Score Ring */}
      <View style={styles.ringWrap}>
        <LifeScoreRing score={score} size={200} />
      </View>

      {/* Score components mini bars */}
      {data?.life_score_components && score > 0 && (
        <View style={styles.components}>
          {Object.entries(data.life_score_components).map(([k, v]) => (
            <View key={k} style={styles.compRow}>
              <Text style={styles.compLabel}>{k.charAt(0).toUpperCase() + k.slice(1)}</Text>
              <View style={styles.compTrack}>
                <View style={[styles.compFill, {
                  width: `${Math.round(v / 25 * 100)}%` as any,
                  backgroundColor: scoreColor(v / 25 * 100),
                }]} />
              </View>
              <Text style={styles.compValue}>{v.toFixed(0)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ML Progress */}
      <MLProgress days={days} />

      {/* Prediction chip */}
      {pred !== null && pred !== undefined && (
        <View style={styles.predCard}>
          <Text style={styles.predLabel}>Tomorrow's Productivity Forecast</Text>
          <Text style={[styles.predValue, { color: scoreColor(pred) }]}>
            {pred.toFixed(0)}%
          </Text>
        </View>
      )}

      {/* Today's Insights */}
      {insights.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Insights</Text>
          {insights.slice(0, 5).map(ins => (
            <InsightCard key={ins.id} item={ins} />
          ))}
        </View>
      )}

      {/* Empty state */}
      {days === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyTitle}>No data yet</Text>
          <Text style={styles.emptyMsg}>
            Tap the + button to log today. Your Life Score will appear instantly.
          </Text>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  )
}

function getTimeOfDay(): string {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  center:  { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  header:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  greeting:{ ...typography.h3, color: colors.text },
  date:    { ...typography.small, color: colors.textMuted, marginTop: 2 },
  clusterBadge: { backgroundColor: colors.accent + '20', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: colors.accent + '40' },
  clusterText:  { fontSize: 12, fontWeight: '700', color: colors.accentLight },
  ringWrap:{ alignItems: 'center', marginBottom: spacing.lg },
  // Score components
  components: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  compRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  compLabel:  { width: 100, ...typography.small, color: colors.textSub },
  compTrack:  { flex: 1, height: 6, backgroundColor: colors.surfaceHigh, borderRadius: 3, overflow: 'hidden', marginHorizontal: spacing.sm },
  compFill:   { height: '100%', borderRadius: 3 },
  compValue:  { width: 28, ...typography.small, color: colors.textMuted, textAlign: 'right' },
  // ML progress
  mlBar:    { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  mlBarRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  mlBarLabel:{ ...typography.small, color: colors.textSub },
  mlBarPct:  { ...typography.small, color: colors.accentLight, fontWeight: '700' },
  mlTrack:  { height: 6, backgroundColor: colors.surfaceHigh, borderRadius: 3, overflow: 'hidden' },
  mlFill:   { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
  // Prediction
  predCard: { backgroundColor: colors.accent + '10', borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md, borderWidth: 1, borderColor: colors.accent + '30' },
  predLabel:{ ...typography.small, color: colors.textSub, flex: 1 },
  predValue:{ fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  // Insights
  section:     { marginBottom: spacing.md },
  sectionTitle:{ ...typography.h4, color: colors.text, marginBottom: spacing.sm },
  insightCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderLeftWidth: 3, borderWidth: 1, borderColor: colors.border },
  insightHeader:{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  insightTitle: { ...typography.body, fontWeight: '600', color: colors.text, flex: 1 },
  sevBadge:    { borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, marginLeft: spacing.sm },
  sevText:     { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  insightMsg:  { ...typography.small, color: colors.textSub, lineHeight: 18 },
  // Loading / Error
  loadingText: { ...typography.body, color: colors.textMuted, marginTop: spacing.md },
  errorEmoji:  { fontSize: 48, marginBottom: spacing.md },
  errorText:   { ...typography.body, color: colors.textSub, textAlign: 'center', lineHeight: 22 },
  retryBtn:    { marginTop: spacing.lg, backgroundColor: colors.accent, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  retryText:   { color: '#fff', fontWeight: '700' },
  // Empty
  emptyCard:   { alignItems: 'center', padding: spacing.xl },
  emptyEmoji:  { fontSize: 48, marginBottom: spacing.md },
  emptyTitle:  { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  emptyMsg:    { ...typography.body, color: colors.textSub, textAlign: 'center', lineHeight: 22 },
  // Chips (kept for reference)
  chip: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', flex: 1, marginHorizontal: 4, borderWidth: 1, borderColor: colors.border },
  chipIcon:  { fontSize: 18, marginBottom: 2 },
  chipValue: { ...typography.h4, color: colors.text },
  chipLabel: { ...typography.caption, color: colors.textMuted },
})
