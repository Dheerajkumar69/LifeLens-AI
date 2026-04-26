import React, { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert,
  TextInput, Linking,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { colors } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'
import { collectAllSensorData, hasUsageAccessPermission } from '../../sensors/sensors'
import { entriesApi } from '../../api/entries'
import { format } from 'date-fns'

// ── Slider component (native RN doesn't have one — use a simple step strip) ──
interface SliderProps {
  label: string; min: number; max: number; value: number
  onChange: (v: number) => void; color?: string
}
function StepSlider({ label, min, max, value, onChange, color = colors.accent }: SliderProps) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => i + min)
  return (
    <View style={sl.wrap}>
      <View style={sl.labelRow}>
        <Text style={sl.label}>{label}</Text>
        <Text style={[sl.val, { color }]}>{value}</Text>
      </View>
      <View style={sl.track}>
        {steps.map(s => (
          <TouchableOpacity
            key={s}
            style={[sl.step, { backgroundColor: s <= value ? color : colors.surfaceHigh }]}
            onPress={() => onChange(s)}
            activeOpacity={0.7}
          />
        ))}
      </View>
      <View style={sl.rangeLine}>
        <Text style={sl.rangeText}>{min}</Text>
        <Text style={sl.rangeText}>{max}</Text>
      </View>
    </View>
  )
}

const sl = StyleSheet.create({
  wrap:      { marginBottom: spacing.lg },
  labelRow:  { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  label:     { ...typography.body, color: colors.text, fontWeight: '600' },
  val:       { fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  track:     { flexDirection: 'row', gap: 4, marginBottom: 4 },
  step:      { flex: 1, height: 8, borderRadius: 4 },
  rangeLine: { flexDirection: 'row', justifyContent: 'space-between' },
  rangeText: { ...typography.caption, color: colors.textMuted },
})

// ── Auto-collected row chip ───────────────────────────────────────────────────
function AutoRow({ icon, label, value, available }: { icon: string; label: string; value: string | null; available: boolean }) {
  return (
    <View style={ar.row}>
      <Text style={ar.icon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={ar.label}>{label}</Text>
        <Text style={[ar.value, !value && { color: colors.textMuted, fontStyle: 'italic' }]}>
          {value ?? (available ? 'Collecting…' : 'Not available')}
        </Text>
      </View>
      <View style={[ar.badge, { backgroundColor: value ? colors.successFaint : colors.warningFaint }]}>
        <Text style={{ fontSize: 12 }}>{value ? '✓ Auto' : available ? '⏳' : '—'}</Text>
      </View>
    </View>
  )
}
const ar = StyleSheet.create({
  row:   { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  icon:  { fontSize: 22 },
  label: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { ...typography.body, color: colors.text, fontWeight: '600', marginTop: 2 },
  badge: { borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 4 },
})

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function QuickLogScreen() {
  const today = format(new Date(), 'yyyy-MM-dd')

  // Auto-collected from sensors
  const [steps,       setSteps]       = useState<number | null>(null)
  const [screenTime,  setScreenTime]  = useState<number | null>(null)
  const [usageGranted, setUsageGranted] = useState(false)
  const [sensorsLoading, setSensorsLoading] = useState(true)

  // Manual inputs
  const [sleepHours,   setSleepHours]   = useState(7.0)
  const [sleepQuality, setSleepQuality] = useState(3)
  const [mood,         setMood]         = useState(7)
  const [energy,       setEnergy]       = useState(3)
  const [deepWork,     setDeepWork]     = useState(3.0)
  const [spend,        setSpend]        = useState('')
  const [notes,        setNotes]        = useState('')

  // UI state
  const [submitting,  setSubmitting]  = useState(false)
  const [submitted,   setSubmitted]   = useState(false)
  const [alreadyDone, setAlreadyDone] = useState(false)

  // Load sensors on screen focus
  useFocusEffect(useCallback(() => {
    const load = async () => {
      setSensorsLoading(true)
      const [granted, sensorData] = await Promise.all([
        hasUsageAccessPermission(),
        collectAllSensorData(),
      ])
      setUsageGranted(granted)
      if (sensorData.steps !== null)             setSteps(sensorData.steps)
      if (sensorData.screen_time_hours !== null) setScreenTime(sensorData.screen_time_hours)
      setSensorsLoading(false)

      // Check if today's entry already exists
      const done = await entriesApi.todayExists()
      setAlreadyDone(done)
    }
    load()
  }, []))

  const handleSubmit = async () => {
    if (!spend || isNaN(Number(spend))) {
      Alert.alert('Missing', 'Please enter your spend for today (₹0 if nothing was spent).')
      return
    }

    setSubmitting(true)
    try {
      await entriesApi.submit({
        date:               today,
        sleep_hours:        sleepHours,
        sleep_quality:      sleepQuality,
        screen_time_hours:  screenTime ?? 3.0,
        steps:              steps ?? undefined,
        deep_work_hours:    deepWork,
        daily_spend:        Number(spend),
        mood_score:         mood,
        energy_level:       energy,
        notes:              notes.trim() || undefined,
      })
      setSubmitted(true)
    } catch (e: any) {
      const detail = e?.response?.data?.detail
      if (typeof detail === 'string' && detail.includes('already')) {
        setAlreadyDone(true)
      } else {
        Alert.alert('Error', detail || 'Failed to submit. Check your connection.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted || alreadyDone) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 64, marginBottom: spacing.lg }}>✅</Text>
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.sm }]}>
          {submitted ? 'Day Logged!' : 'Already done today'}
        </Text>
        <Text style={[typography.body, { color: colors.textSub, textAlign: 'center' }]}>
          {submitted
            ? 'Your Life Score is being calculated.\nCheck the Dashboard!'
            : 'You already logged today. Come back tomorrow.'}
        </Text>
      </View>
    )
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Log Your Day</Text>
        <Text style={styles.date}>{format(new Date(), 'EEEE, d MMM')}</Text>
      </View>

      {/* Auto-collected section */}
      <Text style={styles.sectionTitle}>🤖 Auto-Collected</Text>
      {sensorsLoading ? (
        <View style={styles.sensorLoading}>
          <ActivityIndicator color={colors.accent} size="small" />
          <Text style={styles.sensorLoadingText}>Reading sensors…</Text>
        </View>
      ) : (
        <>
          <AutoRow icon="👟" label="Steps Today" value={steps !== null ? steps.toLocaleString() : null} available />
          <AutoRow
            icon="📱"
            label="Screen Time"
            value={screenTime !== null ? `${screenTime.toFixed(1)} hours` : null}
            available={usageGranted}
          />
          {!usageGranted && (
            <TouchableOpacity
              style={styles.permPrompt}
              onPress={() => Linking.sendIntent('android.settings.USAGE_ACCESS_SETTINGS')}
            >
              <Text style={styles.permPromptText}>
                ⚙️ Enable Usage Access to auto-detect screen time →
              </Text>
            </TouchableOpacity>
          )}
        </>
      )}

      {/* Manual inputs */}
      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>✏️ Your Input</Text>

      {/* Sleep */}
      <View style={styles.card}>
        <View style={sl.labelRow}>
          <Text style={sl.label}>🌙 Sleep Duration</Text>
          <Text style={[sl.val, { color: colors.teal }]}>{sleepHours.toFixed(1)}h</Text>
        </View>
        <View style={styles.sleepBtns}>
          {[4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(h => (
            <TouchableOpacity
              key={h}
              style={[styles.sleepBtn, sleepHours === h && styles.sleepBtnActive]}
              onPress={() => setSleepHours(h)}
              activeOpacity={0.7}
            >
              <Text style={[styles.sleepBtnText, sleepHours === h && { color: '#fff' }]}>
                {h}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <StepSlider label="😴 Sleep Quality" min={1} max={5} value={sleepQuality} onChange={setSleepQuality} color={colors.teal} />
      </View>

      <View style={styles.card}>
        <StepSlider label="😊 Mood" min={1} max={10} value={mood} onChange={setMood} color={colors.accent} />
      </View>

      <View style={styles.card}>
        <StepSlider label="⚡ Energy" min={1} max={5} value={energy} onChange={setEnergy} color={colors.warning} />
      </View>

      <View style={styles.card}>
        <StepSlider label="💼 Deep Work Hours" min={0} max={10} value={deepWork} onChange={setDeepWork} color={colors.teal} />
      </View>

      {/* Spend */}
      <View style={styles.card}>
        <Text style={[sl.label, { marginBottom: spacing.sm }]}>💸 Money Spent Today (₹)</Text>
        <TextInput
          style={styles.spendInput}
          value={spend}
          onChangeText={setSpend}
          placeholder="e.g. 650"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
        />
      </View>

      {/* Notes */}
      <View style={styles.card}>
        <Text style={[sl.label, { marginBottom: spacing.sm }]}>📝 Notes (optional)</Text>
        <TextInput
          style={styles.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="Anything notable about today?"
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>

      {/* Submit */}
      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
        onPress={handleSubmit}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.submitText}>Submit Day →</Text>
        }
      </TouchableOpacity>

      <View style={{ height: 48 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
  center:  { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  header:  { marginBottom: spacing.xl },
  title:   { ...typography.h1, color: colors.text },
  date:    { ...typography.body, color: colors.textSub, marginTop: 4 },
  sectionTitle: { ...typography.h4, color: colors.textSub, marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 1, fontSize: 11 },
  sensorLoading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  sensorLoadingText: { ...typography.body, color: colors.textMuted },
  permPrompt: { backgroundColor: colors.warningFaint, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.warning + '40' },
  permPromptText: { ...typography.small, color: colors.warning, lineHeight: 18 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  sleepBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sleepBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.surfaceHigh },
  sleepBtnActive: { backgroundColor: colors.teal },
  sleepBtnText: { fontSize: 12, color: colors.textSub, fontWeight: '600' },
  spendInput: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 20, fontWeight: '700' },
  notesInput: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text, fontSize: 14, minHeight: 80 },
  submitBtn: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingVertical: 18, alignItems: 'center', shadowColor: colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 6 },
  submitText: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
})
