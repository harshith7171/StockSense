import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Layers,
  PackageX,
} from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export const NotificationsScreen: React.FC = () => {
  const {
    theme,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useMobileApp();
  const palette = getPalette(theme);

  const renderIcon = (type: string) => {
    if (type === 'out_of_stock') return <PackageX size={18} color={palette.danger} />;
    if (type === 'critical_stock' || type === 'low_stock')
      return <AlertTriangle size={18} color={palette.warning} />;
    if (type === 'excess_stock') return <Layers size={18} color={palette.indigo} />;
    return <Bell size={18} color={palette.accent} />;
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.topRow}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: palette.textMuted }}>
          {notifications.filter((n) => !n.read).length} Unread
        </Text>
        <TouchableOpacity
          onPress={markAllNotificationsRead}
          style={[
            styles.markBtn,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <CheckCheck size={15} color={palette.success} />
          <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
            Mark all read
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: n }) => (
          <TouchableOpacity
            onPress={() => !n.read && markNotificationRead(n.id)}
            style={[
              styles.card,
              {
                backgroundColor: palette.card,
                borderColor: n.read ? palette.border : palette.accent,
                opacity: n.read ? 0.72 : 1,
              },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: palette.cardAlt }]}>
              {renderIcon(n.type)}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.titleRow}>
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: '700',
                    color: palette.text,
                    flex: 1,
                  }}
                >
                  {n.title}
                </Text>
                {!n.read && (
                  <View
                    style={[styles.unreadDot, { backgroundColor: palette.accent }]}
                  />
                )}
              </View>
              <Text style={{ fontSize: 12, color: palette.textMuted, lineHeight: 17 }}>
                {n.message}
              </Text>
              <Text style={{ fontSize: 10.5, color: palette.textMuted }}>
                {new Date(n.createdAt).toLocaleString()}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  list: { padding: 14, gap: 10, paddingBottom: 28 },
  card: {
    flexDirection: 'row',
    gap: 11,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
});
