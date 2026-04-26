/**
 * Sensor bridge for Xiaomi (no Google Fit / Samsung Health)
 *
 * Uses ONLY:
 *   1. StepCounterModule  — hardware TYPE_STEP_COUNTER sensor (always available)
 *   2. UsageStatsModule   — Android UsageStatsManager (works on MIUI/HyperOS)
 *
 * Sleep is NOT auto-detected (no health app) — collected via manual slider.
 */
import { NativeModules, Platform } from 'react-native'

const { StepCounterModule, UsageStatsModule } = NativeModules

// ── Steps (hardware sensor — works on all Xiaomi) ────────────────────────────

/**
 * Returns today's step count from the hardware pedometer chip.
 * Returns null if sensor unavailable.
 */
export async function fetchTodaySteps(): Promise<number | null> {
  if (Platform.OS !== 'android') return null

  try {
    const available: boolean = await StepCounterModule.isAvailable()
    if (!available) return null

    const steps: number = await StepCounterModule.getTodaySteps()
    return steps >= 0 ? steps : null
  } catch (e) {
    console.warn('[Sensors] Step counter error:', e)
    return null
  }
}

// ── Screen Time (UsageStatsManager — works on MIUI/HyperOS) ─────────────────

/**
 * Returns today's total screen time in hours.
 * Returns null if the Usage Access permission hasn't been granted.
 *
 * To grant: Settings → Special App Access → Usage Access → LifeLens → toggle ON
 */
export async function fetchTodayScreenTime(): Promise<number | null> {
  if (Platform.OS !== 'android') return null

  try {
    const hasPermission: boolean = await UsageStatsModule.hasPermission()
    if (!hasPermission) {
      console.info('[Sensors] Usage Access not granted — screen time unavailable')
      return null
    }

    const hours: number = await UsageStatsModule.getTodayScreenTime()
    return hours > 0 ? hours : null
  } catch (e) {
    console.warn('[Sensors] UsageStats error:', e)
    return null
  }
}

/**
 * Check if Usage Access permission is granted (for UI permission prompt).
 */
export async function hasUsageAccessPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false
  try {
    return await UsageStatsModule.hasPermission()
  } catch {
    return false
  }
}

// ── Collected data shape ─────────────────────────────────────────────────────

export interface AutoCollectedData {
  steps:             number | null   // hardware sensor
  screen_time_hours: number | null   // UsageStatsManager
  // sleep_hours: null — Xiaomi has no auto-sleep source
}

/**
 * Collect all available sensor data in parallel.
 * Any failure returns null for that field (graceful).
 */
export async function collectAllSensorData(): Promise<AutoCollectedData> {
  const [steps, screenTime] = await Promise.allSettled([
    fetchTodaySteps(),
    fetchTodayScreenTime(),
  ])

  return {
    steps:             steps.status      === 'fulfilled' ? steps.value      : null,
    screen_time_hours: screenTime.status === 'fulfilled' ? screenTime.value : null,
  }
}
