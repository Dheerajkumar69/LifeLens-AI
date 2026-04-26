import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, TextInput, Linking, ActivityIndicator,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useNavigation } from '@react-navigation/native'
import { colors } from '../../theme/colors'
import { typography, spacing, radius } from '../../theme/typography'
import { authApi } from '../../api/auth'
import useStore from '../../store/useStore'

function SettingsRow({ label, emoji, onPress, danger = false }: {
  label: string; emoji: string; onPress: () => void; danger?: boolean
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.rowEmoji}>{emoji}</Text>
      <Text style={[styles.rowLabel, danger && { color: colors.danger }]}>{label}</Text>
      <Text style={styles.rowArrow}>›</Text>
    </TouchableOpacity>
  )
}

export default function ProfileScreen() {
  const { user, logout, usageStatsGranted, healthConnectGranted } = useStore()
  const navigation = useNavigation<any>()

  const [changingPw,      setChangingPw]      = useState(false)
  const [currentPw,       setCurrentPw]       = useState('')
  const [newPw,           setNewPw]           = useState('')
  const [confirmPw,       setConfirmPw]       = useState('')
  const [pwLoading,       setPwLoading]       = useState(false)

  const initials = user?.full_name
    ?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'LL'

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        await authApi.clearToken()
        logout()
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] })
      }},
    ])
  }

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) {
      Alert.alert('Error', 'Please fill in all fields.'); return
    }
    if (newPw !== confirmPw) {
      Alert.alert('Error', "New passwords don't match."); return
    }
    if (newPw.length < 8) {
      Alert.alert('Error', 'New password must be at least 8 characters.'); return
    }
    setPwLoading(true)
    try {
      await authApi.changePassword(currentPw, newPw)
      setChangingPw(false)
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
      Alert.alert('✅ Success', 'Password updated successfully.')
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Failed to update password.')
    } finally {
      setPwLoading(false)
    }
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user?.full_name ?? 'LifeLens User'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      {/* Sensor status */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Data Sources</Text>
        {[
          { icon: '👟', label: 'Step Counter', status: 'Active (hardware)', ok: true },
          { icon: '📱', label: 'Screen Time',  status: usageStatsGranted ? 'Active' : 'Permission needed', ok: usageStatsGranted },
          { icon: '🌙', label: 'Sleep',        status: 'Manual input', ok: 'partial' },
        ].map(s => (
          <View key={s.label} style={styles.sourceRow}>
            <Text style={styles.sourceIcon}>{s.icon}</Text>
            <Text style={styles.sourceLabel}>{s.label}</Text>
            <Text style={[styles.sourceStatus,
              s.ok === true ? { color: colors.success } :
              s.ok === 'partial' ? { color: colors.warning } :
              { color: colors.danger }
            ]}>{s.status}</Text>
          </View>
        ))}
        {!usageStatsGranted && (
          <TouchableOpacity
            style={styles.grantBtn}
            onPress={() => Linking.sendIntent('android.settings.USAGE_ACCESS_SETTINGS')}
          >
            <Text style={styles.grantBtnText}>Grant Usage Access →</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Change password */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Security</Text>
        {!changingPw ? (
          <SettingsRow label="Change Password" emoji="🔒" onPress={() => setChangingPw(true)} />
        ) : (
          <View style={styles.pwForm}>
            {[
              { placeholder: 'Current password', value: currentPw, onChange: setCurrentPw },
              { placeholder: 'New password', value: newPw, onChange: setNewPw },
              { placeholder: 'Confirm new password', value: confirmPw, onChange: setConfirmPw },
            ].map(f => (
              <TextInput
                key={f.placeholder}
                style={styles.pwInput}
                value={f.value}
                onChangeText={f.onChange}
                placeholder={f.placeholder}
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />
            ))}
            <View style={styles.pwBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setChangingPw(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleChangePassword} disabled={pwLoading}>
                {pwLoading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* About */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>About</Text>
        <SettingsRow label="Privacy Policy"     emoji="📋" onPress={() => {}} />
        <SettingsRow label="App Version 1.0.0"  emoji="ℹ️"  onPress={() => {}} />
      </View>

      {/* Danger */}
      <View style={[styles.card, styles.dangerCard]}>
        <SettingsRow label="Sign Out" emoji="🚪" onPress={handleLogout} danger />
      </View>

      <View style={{ height: 48 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: 56 },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl },
  avatar:  { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  avatarText: { fontSize: 28, fontWeight: '800', color: '#fff' },
  name:    { ...typography.h3, color: colors.text, marginBottom: 4 },
  email:   { ...typography.body, color: colors.textSub },
  card:    { backgroundColor: colors.surface, borderRadius: radius.xl, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  dangerCard: { borderColor: colors.danger + '30' },
  cardTitle:  { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  sourceRow:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  sourceIcon:   { fontSize: 18, width: 28 },
  sourceLabel:  { ...typography.body, color: colors.text, flex: 1 },
  sourceStatus: { ...typography.small, fontWeight: '600' },
  grantBtn:     { margin: spacing.md, backgroundColor: colors.accent, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center' },
  grantBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  row:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 16 },
  rowEmoji: { fontSize: 18, width: 32 },
  rowLabel: { ...typography.body, color: colors.text, flex: 1 },
  rowArrow: { fontSize: 20, color: colors.textMuted },
  pwForm:   { padding: spacing.md, gap: spacing.sm },
  pwInput:  { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, color: colors.text },
  pwBtns:   { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  cancelBtn:{ flex: 1, backgroundColor: colors.surfaceHigh, borderRadius: radius.md, padding: spacing.sm + 2, alignItems: 'center' },
  cancelText:{ color: colors.textSub, fontWeight: '600' },
  saveBtn:  { flex: 1, backgroundColor: colors.accent, borderRadius: radius.md, padding: spacing.sm + 2, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700' },
})
