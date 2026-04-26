import React, { useEffect, useState } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createStackNavigator } from '@react-navigation/stack'
import AsyncStorage from '@react-native-async-storage/async-storage'
import useStore from '../store/useStore'
import TabNavigator from './TabNavigator'
import LoginScreen from '../screens/auth/LoginScreen'
import OnboardingScreen from '../screens/auth/OnboardingScreen'
import { colors } from '../theme/colors'
import { View, ActivityIndicator } from 'react-native'

export type RootStackParamList = {
  Onboarding: undefined
  Login:      undefined
  Main:       undefined
}

const Stack = createStackNavigator<RootStackParamList>()

export default function RootNavigator() {
  const { accessToken, setToken, setUser } = useStore()
  const [loading, setLoading] = useState(true)
  const [hasOnboarded, setHasOnboarded] = useState(false)

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [token, onboarded] = await Promise.all([
          AsyncStorage.getItem('access_token'),
          AsyncStorage.getItem('onboarded'),
        ])
        if (token) {
          setToken(token)
          // Optionally validate token with /api/auth/me here
        }
        setHasOnboarded(onboarded === 'true')
      } catch (e) {
        console.warn('Bootstrap error', e)
      } finally {
        setLoading(false)
      }
    }
    bootstrap()
  }, [])

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    )
  }

  return (
    <NavigationContainer theme={{ dark: true, colors: {
      primary:        colors.accent,
      background:     colors.bg,
      card:           colors.surface,
      text:           colors.text,
      border:         colors.border,
      notification:   colors.danger,
    }, fonts: { regular: { fontFamily: 'System', fontWeight: '400' }, medium: { fontFamily: 'System', fontWeight: '500' }, bold: { fontFamily: 'System', fontWeight: '700' }, heavy: { fontFamily: 'System', fontWeight: '900' } } }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!hasOnboarded ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : !accessToken ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="Main" component={TabNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}
