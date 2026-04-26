import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  RefreshControl, TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { subDays, format, parseISO } from 'date-fns'
import { colors, scoreColor } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'
import { entriesApi } from '../../api/entries'
import { analyticsApi, LifeScorePoint } from '../../api/analytics'

const RANGES = [
  { label: '7d',  days: 7  },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
]

export default function HistoryScreen() {
  const [rangeDays, setRangeDays] = useState(30)
  const [entries,   setEntries]   = useState<any[]>([])
  const [scores,    setScores]    = useState<Record<string, number>>({})
  const [loading,   setLoading]   = useState(true)
  const [refreshing,setRefreshing]= useState(false)
  const [expanded,  setExpanded]  = useState<string | null>(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    const end   = format(new Date(), 'yyyy-MM-dd')
    const start = format(subDays(new Date(), rangeDays), 'yyyy-MM-dd')
    const [ents, hist] = await Promise.allSettled([
      entriesApi.list(start, end),
      analyticsApi.getLifeScoreHistory(rangeDays),
    ])
    if (ents.status === 'fulfilled') {
      setEntries(ents.value.slice().reverse()) // newest first
    }
    if (hist.status === 'fulfilled') {
      const map: Record<string, number> = {}
      hist.value.forEach((h: LifeScorePoint) => { map[h.date] = h.life_score })
      setScores(map)
    }
    setLoading(false)
    setRefreshing(false)
  }, [rangeDays])

  useFocusEffect(useCallback(() => { load() }, [rangeDays]))

  const onRefresh = () => { setRefreshing(true); load(true) }

  // Summary stats
  const avgSleep = entries.length
    ? (entries.reduce((s, e) => s + Number(e.sleep_hours), 0) / entries.length).toFixed(1)
    : null
  const avgSteps = entries.length && entries.some(e => e.steps)
    ? Math.round(entries.filter(e => e.steps).reduce((s, e) => s + e.steps, 0) / entries.filter(e => e.steps).length)
    : null
  const scoreList = Object.values(scores)
  const avgScore  = scoreList.length
    ? (scoreList.reduce((s, v) => s + v, 0) / scoreList.length).toFixed(0)
    : null

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    )
  }

  return (
    <View style={styles.root}>
      {/* Header + range selector */}
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <View style={styles.rangeRow}>
          {RANGES.map(r => (
            <TouchableOpacity
              key={r.days}
              style={[styles.rangeBtn, rangeDays === r.days && styles.rangeBtnActive]}
              onPress={() => setRangeDays(r.days)}
            >
              <Text style={[styles.rangeBtnText, rangeDays === r.days && { color: '#fff' }]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Summary strip */}
      {entries.length > 0 && (
        <View style={styles.summaryRow}>
          {[
            { label: 'Avg Score', value: avgScore ?? '—', emoji: '⬡' },
            { label: 'Avg Sleep', value: avgSleep ? `${avgSleep}h` : '—', emoji: '🌙' },
            { label: 'Avg Steps', value: avgSteps ? avgSteps.toLocaleString() : '—', emoji: '👟' },
          ].map(s => (
            <View key={s.label} style={styles.summaryChip}>
              <Text style={styles.summaryEmoji}>{s.emoji}</Text>
              <Text style={styles.summaryValue}>{s.value}</Text>
              <Text style={styles.summaryLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* List */}
      <FlatList
        data={entries}
        keyExtractor={e => e.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Text style={{ fontSize: 40, marginBottom: 12 }}>📭</Text>
            <Text style={[typography.body, { color: colors.textSub, textAlign: 'center' }]}>
              No entries in this range. Start logging with the + button!
            </Text>
          </View>
        )}
        renderItem={({ item: entry }) => {
          const lifeScore = scores[entry.date]
          const isOpen    = expanded === entry.id
          const sc        = lifeScore !== undefined ? scoreColor(lifeScore) : colors.textMuted

          return (
            <TouchableOpacity
              style={styles.entryCard}
              onPress={() => setExpanded(isOpen ? null : entry.id)}
              activeOpacity={0.8}
            >
              {/* Left: colour indicator */}
              <View style={[styles.indicator, { backgroundColor: sc }]} />

              {/* Date */}
              <View style={styles.dateCol}>
                <Text style={styles.dateDay}>{format(parseISO(entry.date), 'd')}</Text>
                <Text style={styles.dateMon}>{format(parseISO(entry.date), 'MMM')}</Text>
              </View>

              {/* Main row */}
              <View style={styles.entryMain}>
                <View style={styles.entryTopRow}>
                  {lifeScore !== undefined && (
                    <View style={[styles.scoreBadge, { backgroundColor: sc + '20', borderColor: sc + '40' }]}>
                      <Text style={[styles.scoreText, { color: sc }]}>{lifeScore.toFixed(0)}</Text>
                    </View>
                  )}
                  <Text style={styles.dayName}>
                    {format(parseISO(entry.date), 'EEEE')}
                  </Text>
                </View>
                <View style={styles.entryMeta}>
                  <Text style={styles.metaItem}>🌙 {entry.sleep_hours}h</Text>
                  {entry.steps && <Text style={styles.metaItem}>👟 {entry.steps.toLocaleString()}</Text>}
                  <Text style={styles.metaItem}>📱 {entry.screen_time_hours}h</Text>
                  {entry.mood_score && <Text style={styles.metaItem}>😊 {entry.mood_score}/10</Text>}
                </View>

                {/* Expanded detail */}
                {isOpen && (
                  <View style={styles.detail}>
                    <View style={styles.detailGrid}>
                      {[
                        ['Sleep Quality', entry.sleep_quality ? `${entry.sleep_quality}/5` : '—'],
                        ['Deep Work', entry.deep_work_hours ? `${entry.deep_work_hours}h` : '—'],
                        ['Active Min', entry.active_minutes ? `${entry.active_minutes}m` : '—'],
                        ['Spend', entry.daily_spend !== undefined ? `₹${entry.daily_spend}` : '—'],
                        ['Energy', entry.energy_level ? `${entry.energy_level}/5` : '—'],
                        ['Tasks', entry.tasks_completed ?? '—'],
                      ].map(([k, v]) => (
                        <View key={k} style={styles.detailCell}>
                          <Text style={styles.detailKey}>{k}</Text>
                          <Text style={styles.detailVal}>{String(v)}</Text>
                        </View>
                      ))}
                    </View>
                    {entry.notes && (
                      <View style={styles.notesBox}>
                        <Text style={styles.notesText}>"{entry.notes}"</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* Chevron */}
              <Text style={styles.chevron}>{isOpen ? '︿' : '﹀'}</Text>
            </TouchableOpacity>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root:      { flex: 1, backgroundColor: colors.bg },
  center:    { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  header:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: 56, paddingBottom: spacing.md },
  title:     { ...typography.h2, color: colors.text },
  rangeRow:  { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 3 },
  rangeBtn:  { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.md },
  rangeBtnActive: { backgroundColor: colors.accent },
  rangeBtnText:   { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  summaryRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.sm },
  summaryChip:{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  summaryEmoji:  { fontSize: 16, marginBottom: 2 },
  summaryValue:  { fontSize: 14, fontWeight: '800', color: colors.text },
  summaryLabel:  { fontSize: 10, color: colors.textMuted, marginTop: 2 },
  listContent:   { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  empty:         { alignItems: 'center', paddingTop: 80 },
  entryCard:     { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.sm, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  indicator:     { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  dateCol:       { width: 48, alignItems: 'center', paddingTop: spacing.md, paddingLeft: spacing.sm },
  dateDay:       { fontSize: 20, fontWeight: '800', color: colors.text, lineHeight: 24 },
  dateMon:       { fontSize: 10, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  entryMain:     { flex: 1, padding: spacing.md, paddingLeft: spacing.sm },
  entryTopRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  scoreBadge:    { borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1 },
  scoreText:     { fontSize: 12, fontWeight: '800' },
  dayName:       { ...typography.small, color: colors.textSub, fontWeight: '600' },
  entryMeta:     { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  metaItem:      { fontSize: 12, color: colors.textMuted },
  chevron:       { padding: spacing.md, color: colors.textMuted },
  detail:        { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  detailGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  detailCell:    { width: '45%' },
  detailKey:     { fontSize: 11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailVal:     { fontSize: 14, color: colors.text, fontWeight: '600', marginTop: 2 },
  notesBox:      { marginTop: spacing.sm, backgroundColor: colors.bg, borderRadius: radius.sm, padding: spacing.sm },
  notesText:     { ...typography.small, color: colors.textSub, fontStyle: 'italic', lineHeight: 18 },
})
