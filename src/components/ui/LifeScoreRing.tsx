/**
 * LifeScoreRing — animated SVG arc showing the life score 0–100.
 * The arc fills from 0 to score using Reanimated 3 on mount.
 */
import React, { useEffect } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg'
import Animated, {
  useSharedValue, useAnimatedProps, withTiming, Easing,
} from 'react-native-reanimated'
import { scoreColor } from '../../theme/colors'
import { colors } from '../../theme/colors'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

interface LifeScoreRingProps {
  score:      number
  size?:      number
  strokeWidth?: number
  showLabel?: boolean
}

export default function LifeScoreRing({
  score,
  size        = 200,
  strokeWidth = 14,
  showLabel   = true,
}: LifeScoreRingProps) {
  const radius      = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const progress    = useSharedValue(0)

  useEffect(() => {
    progress.value = withTiming(score / 100, {
      duration: 1400,
      easing: Easing.out(Easing.cubic),
    })
  }, [score])

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }))

  const color = scoreColor(score)

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%"   stopColor={colors.accent} stopOpacity="1" />
            <Stop offset="100%" stopColor={colors.teal}   stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.surfaceHigh}
          strokeWidth={strokeWidth}
        />

        {/* Animated fill arc */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {/* Center text */}
      {showLabel && (
        <View style={styles.center}>
          <Text style={[styles.score, { color }]}>{score.toFixed(0)}</Text>
          <Text style={styles.label}>Life Score</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  score: {
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: -2,
    lineHeight: 56,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 2,
  },
})
