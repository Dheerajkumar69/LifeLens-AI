import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator, Alert,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { colors } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'
import { authApi } from '../../api/auth'
import useStore from '../../store/useStore'

type Mode = 'login' | 'register'

export default function LoginScreen() {
  const [mode,      setMode]      = useState<Mode>('login')
  const [email,     setEmail]     = useState('')
  const [password,  setPassword]  = useState('')
  const [fullName,  setFullName]  = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState<string | null>(null)

  const { setToken, setUser } = useStore()
  const navigation = useNavigation<any>()

  const handleSubmit = async () => {
    if (!email || !password) { setError('Email and password are required'); return }
    setError(null)
    setLoading(true)

    try {
      let tokenRes
      if (mode === 'login') {
        tokenRes = await authApi.login({ email, password })
      } else {
        if (!fullName) { setError('Full name is required'); setLoading(false); return }
        tokenRes = await authApi.register({ email, password, full_name: fullName })
      }

      await authApi.saveToken(tokenRes.access_token)
      setToken(tokenRes.access_token)

      const me = await authApi.me()
      setUser({ id: me.id, email: me.email, full_name: me.full_name })

      navigation.reset({ index: 0, routes: [{ name: 'Main' }] })
    } catch (err: any) {
      const detail = err?.response?.data?.detail
      setError(detail || 'Something went wrong. Check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Logo */}
        <View style={styles.logoWrap}>
          <View style={styles.logoRing}>
            <Text style={styles.logoText}>⬡</Text>
          </View>
          <Text style={[typography.h1, { color: colors.text, marginTop: spacing.md }]}>
            LifeLens AI
          </Text>
          <Text style={[typography.body, { color: colors.textSub, marginTop: spacing.xs }]}>
            Your life, measured automatically
          </Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          {/* Mode toggle */}
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}
              onPress={() => { setMode('login'); setError(null) }}
            >
              <Text style={[styles.modeBtnText, mode === 'login' && styles.modeBtnTextActive]}>
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === 'register' && styles.modeBtnActive]}
              onPress={() => { setMode('register'); setError(null) }}
            >
              <Text style={[styles.modeBtnText, mode === 'register' && styles.modeBtnTextActive]}>
                Create Account
              </Text>
            </TouchableOpacity>
          </View>

          {/* Fields */}
          {mode === 'register' && (
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.submitText}>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  scroll:  { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },
  logoWrap:{ alignItems: 'center', marginBottom: spacing.xl },
  logoRing:{
    width: 72, height: 72, borderRadius: radius.full,
    backgroundColor: colors.accent + '22',
    borderWidth: 2, borderColor: colors.accent + '55',
    alignItems: 'center', justifyContent: 'center',
  },
  logoText:{ fontSize: 32, color: colors.accent },
  card: {
    backgroundColor: colors.surface,
    borderRadius:    radius.xl,
    padding:         spacing.lg,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  modeToggle: {
    flexDirection:   'row',
    backgroundColor: colors.bg,
    borderRadius:    radius.lg,
    padding:         4,
    marginBottom:    spacing.lg,
  },
  modeBtn: {
    flex: 1, paddingVertical: spacing.sm,
    borderRadius: radius.md, alignItems: 'center',
  },
  modeBtnActive:     { backgroundColor: colors.accent },
  modeBtnText:       { ...typography.body, color: colors.textMuted, fontWeight: '600' },
  modeBtnTextActive: { color: '#fff' },
  field:  { marginBottom: spacing.md },
  label:  { ...typography.caption, color: colors.textSub, marginBottom: spacing.xs, textTransform: 'uppercase', letterSpacing: 0.8 },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: spacing.md,
    paddingVertical: 14, color: colors.text, fontSize: 15,
  },
  errorBox: {
    backgroundColor: colors.dangerFaint,
    borderRadius: radius.md, padding: spacing.md,
    marginBottom: spacing.md, borderWidth: 1,
    borderColor: colors.danger + '40',
  },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 20 },
  submitBtn: {
    backgroundColor: colors.accent, borderRadius: radius.lg,
    paddingVertical: 16, alignItems: 'center', marginTop: spacing.sm,
  },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
