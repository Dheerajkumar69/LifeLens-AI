import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native'
import { colors } from '../theme/colors'
import { radius, spacing } from '../theme/typography'
import DashboardScreen from '../screens/dashboard/DashboardScreen'
import QuickLogScreen from '../screens/log/QuickLogScreen'
import HistoryScreen from '../screens/history/HistoryScreen'
import ProfileScreen from '../screens/settings/ProfileScreen'

// Tab icons (simple SVG-free approach with emoji or text icons)
const ICONS = {
  Dashboard: '⬡',
  Log:        '+',
  History:   '◷',
  Profile:   '◉',
}

export type TabParamList = {
  Dashboard: undefined
  Log:       undefined
  History:   undefined
  Profile:   undefined
}

const Tab = createBottomTabNavigator<TabParamList>()

function CustomTabBar({ state, descriptors, navigation }: any) {
  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key]
          const label  = route.name
          const isFocused = state.index === index
          const isLog  = route.name === 'Log'

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name)
            }
          }

          if (isLog) {
            return (
              <TouchableOpacity key={route.key} onPress={onPress} style={styles.logButton} activeOpacity={0.85}>
                <View style={styles.logInner}>
                  <Text style={styles.logPlus}>+</Text>
                </View>
              </TouchableOpacity>
            )
          }

          return (
            <TouchableOpacity key={route.key} onPress={onPress} style={styles.tab} activeOpacity={0.75}>
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                {label}
              </Text>
              {isFocused && <View style={styles.indicator} />}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: Platform.OS === 'android' ? spacing.sm : spacing.lg,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 52,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    position: 'relative',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
  },
  tabLabelActive: {
    color: colors.accentLight,
    fontWeight: '700',
  },
  indicator: {
    position: 'absolute',
    bottom: -spacing.sm,
    width: 20,
    height: 2,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  logButton: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  logInner: {
    width: '100%',
    height: '100%',
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  logPlus: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '300',
    lineHeight: 32,
  },
})

export default function TabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Log"       component={QuickLogScreen} />
      <Tab.Screen name="History"   component={HistoryScreen} />
      <Tab.Screen name="Profile"   component={ProfileScreen} />
    </Tab.Navigator>
  )
}
