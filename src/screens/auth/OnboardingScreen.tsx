import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, Linking, Alert,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useNavigation } from '@react-navigation/native'
import { colors } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'

const { width } = Dimensions.get('window')

interface Slide {
  emoji:       string
  title:       string
  subtitle:    string
  accent:      string
}

const SLIDES: Slide[] = [
  {
    emoji:    '🔬',
    title:    'Your Life, Measured',
    subtitle: 'LifeLens automatically tracks your sleep, steps, and screen time — then uses AI to show what\'s actually affecting your wellbeing.',
    accent:   colors.accent,
  },
  {
    emoji:    '⚡',
    title:    'Automatic. Effortless.',
    subtitle: 'No manual entry for sensors. Sleep, steps, and screen time are collected automatically. You only tap two sliders: mood and energy. Done in 10 seconds.',
    accent:   colors.teal,
  },
  {
    emoji:    '🔐',
    title:    'Give LifeLens Access',
    subtitle: 'To collect your data automatically, we need a few permissions. You control exactly what we access.',
    accent:   '#8b5cf6',
  },
]

interface PermissionItem {
  icon:    string
  title:   string
  desc:    string
  color:   string
  action:  () => Promise<void>
  key:     string
}

export default function OnboardingScreen() {
  const [page,    setPage]    = useState(0)
  const [granted, setGranted] = useState<Record<string, boolean>>({})
  const navigation = useNavigation<any>()
  const isLast = page === SLIDES.length - 1

  const handleNext = async () => {
    if (isLast) {
      await AsyncStorage.setItem('onboarded', 'true')
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] })
    } else {
      setPage(p => p + 1)
    }
  }

  const permissions: PermissionItem[] = [
    {
      key:   'health',
      icon:  '🌙',
      title: 'Sleep & Steps',
      desc:  'Read from Health Connect (Samsung Health, Google Fit)',
      color: colors.teal,
      action: async () => {
        // react-native-health-connect permission request
        try {
          const { initialize, requestPermission } = require('react-native-health-connect')
          await initialize()
          const result = await requestPermission([
            { accessType: 'read', recordType: 'SleepSession' },
            { accessType: 'read', recordType: 'Steps' },
          ])
          setGranted(g => ({ ...g, health: true }))
          Alert.alert('✅ Granted', 'Sleep & Steps access enabled')
        } catch (e) {
          Alert.alert(
            'Health Connect',
            'Please install Health Connect from the Play Store, then try again.',
            [{ text: 'Open Play Store', onPress: () =>
              Linking.openURL('market://details?id=com.google.android.apps.healthdata')
            }, { text: 'Cancel' }]
          )
        }
      },
    },
    {
      key:   'usage',
      icon:  '📱',
      title: 'Screen Time',
      desc:  'Required to measure daily phone usage automatically',
      color: colors.accent,
      action: async () => {
        Alert.alert(
          'Usage Access Required',
          'LifeLens needs to monitor app usage to measure your daily screen time.\n\nTap "Open Settings" → find LifeLens → toggle ON.',
          [
            { text: 'Open Settings', onPress: () => {
              Linking.sendIntent('android.settings.USAGE_ACCESS_SETTINGS')
              // Mark as granted (user will toggle it there)
              setTimeout(() => setGranted(g => ({ ...g, usage: true })), 2000)
            }},
            { text: 'Skip for now' },
          ]
        )
      },
    },
    {
      key:   'notif',
      icon:  '🔔',
      title: 'Daily Reminder',
      desc:  'Evening notification at 9 PM to confirm your day',
      color: '#8b5cf6',
      action: async () => {
        try {
          const notifee = require('@notifee/react-native').default
          const result  = await notifee.requestPermission()
          if (result.authorizationStatus >= 1) {
            setGranted(g => ({ ...g, notif: true }))
            Alert.alert('✅ Granted', 'You\'ll get a reminder at 9 PM each evening')
          }
        } catch {
          setGranted(g => ({ ...g, notif: true }))
        }
      },
    },
  ]

  return (
    <View style={styles.root}>
      {/* Slide content */}
      <View style={styles.slideArea}>
        <Text style={styles.emoji}>{SLIDES[page].emoji}</Text>
        <Text style={[styles.title, { color: SLIDES[page].accent }]}>
          {SLIDES[page].title}
        </Text>
        <Text style={styles.subtitle}>{SLIDES[page].subtitle}</Text>

        {/* Permission cards on last slide */}
        {isLast && (
          <View style={styles.permCards}>
            {permissions.map(p => (
              <TouchableOpacity
                key={p.key}
                style={[styles.permCard, { borderColor: p.color + '40' }, granted[p.key] && styles.permCardGranted]}
                onPress={p.action}
                activeOpacity={0.8}
              >
                <Text style={styles.permIcon}>{p.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.permTitle, granted[p.key] && { color: p.color }]}>{p.title}</Text>
                  <Text style={styles.permDesc}>{p.desc}</Text>
                </View>
                <Text style={{ color: granted[p.key] ? colors.success : p.color, fontSize: 20 }}>
                  {granted[p.key] ? '✓' : '›'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>

      {/* Next / Done button */}
      <TouchableOpacity
        style={[styles.nextBtn, { backgroundColor: SLIDES[page].accent }]}
        onPress={handleNext}
        activeOpacity={0.85}
      >
        <Text style={styles.nextText}>
          {isLast ? 'Get Started →' : 'Next →'}
        </Text>
      </TouchableOpacity>

      {isLast && (
        <TouchableOpacity onPress={handleNext} style={styles.skip}>
          <Text style={styles.skipText}>Skip permissions for now</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root:      { flex: 1, backgroundColor: colors.bg, paddingHorizontal: spacing.lg, paddingTop: 80, paddingBottom: 48 },
  slideArea: { flex: 1, alignItems: 'center' },
  emoji:     { fontSize: 72, marginBottom: spacing.lg },
  title:     { fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: spacing.md, letterSpacing: -0.5 },
  subtitle:  { ...typography.bodyMd, color: colors.textSub, textAlign: 'center', lineHeight: 26, paddingHorizontal: spacing.sm },
  permCards: { width: '100%', marginTop: spacing.xl, gap: spacing.md },
  permCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  permCardGranted: { backgroundColor: colors.successFaint },
  permIcon:  { fontSize: 28 },
  permTitle: { ...typography.h4, color: colors.text, marginBottom: 2 },
  permDesc:  { ...typography.small, color: colors.textMuted },
  dots:      { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: spacing.xl, justifyContent: 'center' },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.accent },
  nextBtn:   { borderRadius: radius.lg, paddingVertical: 16, alignItems: 'center', marginBottom: spacing.md },
  nextText:  { color: '#fff', fontSize: 16, fontWeight: '700' },
  skip:      { alignItems: 'center' },
  skipText:  { color: colors.textMuted, fontSize: 13 },
})
