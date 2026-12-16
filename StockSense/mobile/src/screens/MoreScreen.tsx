import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  ChevronRight,
  ClipboardList,
  FileBarChart2,
  RefreshCw,
  Settings,
  TrendingUp,
  Truck,
} from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { t } from '../shared/i18n/translations';

export type MoreStackParamList = {
  MoreMenu: undefined;
  Forecasting: undefined;
  Restocking: undefined;
  Suppliers: undefined;
  PurchaseOrders: undefined;
  Reports: undefined;
  Notifications: undefined;
  Settings: undefined;
};

type Props = NativeStackScreenProps<MoreStackParamList, 'MoreMenu'>;

export const MoreScreen: React.FC<Props> = ({ navigation }) => {
  const { theme, language, unreadNotificationsCount } = useMobileApp();
  const palette = getPalette(theme);

  const items: {
    route: Exclude<keyof MoreStackParamList, 'MoreMenu'>;
    label: string;
    sub: string;
    icon: React.ComponentType<{ size?: number; color?: string }>;
    badge?: number;
  }[] = [
    {
      route: 'Forecasting',
      label: t(language, 'nav_forecasting'),
      sub: '7/14/30-day SMA + Regression & What-If simulator',
      icon: TrendingUp,
    },
    {
      route: 'Restocking',
      label: t(language, 'nav_restocking'),
      sub: 'Reorder points, stockout ETA & Draft POs',
      icon: RefreshCw,
    },
    {
      route: 'PurchaseOrders',
      label: t(language, 'nav_purchase_orders'),
      sub: 'Draft, approve & receive supplier shipments',
      icon: ClipboardList,
    },
    {
      route: 'Suppliers',
      label: t(language, 'nav_suppliers'),
      sub: 'Vendor directory & delivery lead times',
      icon: Truck,
    },
    {
      route: 'Reports',
      label: t(language, 'nav_reports'),
      sub: 'Valuation, fast/slow movers & CSV export',
      icon: FileBarChart2,
    },
    {
      route: 'Notifications',
      label: t(language, 'nav_notifications'),
      sub: 'Low-stock, out-of-stock & excess alerts',
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    {
      route: 'Settings',
      label: t(language, 'nav_settings'),
      sub: 'Dark mode, English/Telugu/Hindi, Firebase & Demo',
      icon: Settings,
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <TouchableOpacity
            key={item.route}
            onPress={() => navigation.navigate(item.route)}
            style={[
              styles.row,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: palette.cardAlt }]}>
              <Icon size={20} color={palette.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: palette.text }]}>
                {item.label}
              </Text>
              <Text style={{ fontSize: 11.5, color: palette.textMuted }}>
                {item.sub}
              </Text>
            </View>
            {item.badge && item.badge > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            ) : null}
            <ChevronRight size={18} color={palette.textMuted} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 10, paddingBottom: 28 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { fontSize: 14.5, fontWeight: '700' },
  badge: {
    backgroundColor: '#e11d48',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
});
