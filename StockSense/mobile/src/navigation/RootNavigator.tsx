import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Package,
  RefreshCw,
} from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { t } from '../shared/i18n/translations';
import { AuthScreen } from '../screens/AuthScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { StockScreen } from '../screens/StockScreen';
import { RestockingScreen } from '../screens/RestockingScreen';
import { MoreScreen, MoreStackParamList } from '../screens/MoreScreen';
import { ForecastingScreen } from '../screens/ForecastingScreen';
import { SuppliersScreen } from '../screens/SuppliersScreen';
import { PurchaseOrdersScreen } from '../screens/PurchaseOrdersScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();

const MoreStackNavigator: React.FC = () => {
  const { theme, language } = useMobileApp();
  const palette = getPalette(theme);

  return (
    <MoreStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: palette.navy },
        headerTintColor: '#ffffff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <MoreStack.Screen
        name="MoreMenu"
        component={MoreScreen}
        options={{ title: 'Supply Chain & Tools' }}
      />
      <MoreStack.Screen
        name="Forecasting"
        component={ForecastingScreen}
        options={{ title: t(language, 'nav_forecasting') }}
      />
      <MoreStack.Screen
        name="Restocking"
        component={RestockingScreen}
        options={{ title: t(language, 'nav_restocking') }}
      />
      <MoreStack.Screen
        name="Suppliers"
        component={SuppliersScreen}
        options={{ title: t(language, 'nav_suppliers') }}
      />
      <MoreStack.Screen
        name="PurchaseOrders"
        component={PurchaseOrdersScreen}
        options={{ title: t(language, 'nav_purchase_orders') }}
      />
      <MoreStack.Screen
        name="Reports"
        component={ReportsScreen}
        options={{ title: t(language, 'nav_reports') }}
      />
      <MoreStack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: t(language, 'nav_notifications') }}
      />
      <MoreStack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: t(language, 'nav_settings') }}
      />
    </MoreStack.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { user, authLoading, theme, language, unreadNotificationsCount } =
    useMobileApp();
  const palette = getPalette(theme);

  if (authLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: palette.bg,
          gap: 10,
        }}
      >
        <ActivityIndicator size="large" color={palette.accent} />
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          Loading StockSense AI...
        </Text>
      </View>
    );
  }

  const navTheme = theme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer theme={navTheme}>
      {!user ? (
        <AuthScreen />
      ) : (
        <Tab.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: palette.navy },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: '700' },
            tabBarStyle: {
              backgroundColor: palette.card,
              borderTopColor: palette.border,
              height: 62,
              paddingBottom: 8,
              paddingTop: 6,
            },
            tabBarActiveTintColor: palette.accent,
            tabBarInactiveTintColor: palette.textMuted,
          }}
        >
          <Tab.Screen
            name="DashboardTab"
            component={DashboardScreen}
            options={{
              title: t(language, 'nav_dashboard'),
              tabBarIcon: ({ color, size }) => (
                <LayoutDashboard size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="ProductsTab"
            component={ProductsScreen}
            options={{
              title: t(language, 'nav_products'),
              tabBarIcon: ({ color, size }) => (
                <Package size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="StockTab"
            component={StockScreen}
            options={{
              title: 'Stock',
              tabBarIcon: ({ color, size }) => (
                <ArrowLeftRight size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="RestockTab"
            component={RestockingScreen}
            options={{
              title: 'Restock',
              tabBarIcon: ({ color, size }) => (
                <RefreshCw size={size} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="MoreTab"
            component={MoreStackNavigator}
            options={{
              headerShown: false,
              title: 'More',
              tabBarBadge:
                unreadNotificationsCount > 0
                  ? unreadNotificationsCount
                  : undefined,
              tabBarIcon: ({ color, size }) => <Menu size={size} color={color} />,
            }}
          />
        </Tab.Navigator>
      )}
    </NavigationContainer>
  );
};
