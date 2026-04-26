import { StyleSheet } from 'react-native'

export const typography = StyleSheet.create({
  h1:      { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  h2:      { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  h3:      { fontSize: 18, fontWeight: '600' },
  h4:      { fontSize: 15, fontWeight: '600' },
  body:    { fontSize: 14, fontWeight: '400', lineHeight: 22 },
  bodyMd:  { fontSize: 15, fontWeight: '400', lineHeight: 23 },
  small:   { fontSize: 12, fontWeight: '400' },
  caption: { fontSize: 11, fontWeight: '500', letterSpacing: 0.3 },
  score:   { fontSize: 52, fontWeight: '900', letterSpacing: -2 },
  mono:    { fontSize: 13, fontFamily: 'monospace' },
})

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const

export const radius = {
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  full: 9999,
} as const
