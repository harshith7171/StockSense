import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PurchaseOrderStatus, StockHealthStatus } from '../shared/types';
import { t } from '../shared/i18n/translations';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export const StockStatusBadge: React.FC<{ status: StockHealthStatus }> = ({
  status,
}) => {
  const { language, theme } = useMobileApp();
  const palette = getPalette(theme);

  const colorMap: Record<
    StockHealthStatus,
    { bg: string; fg: string; dot: string }
  > = {
    healthy: { bg: palette.successBg, fg: palette.success, dot: '#10b981' },
    low: { bg: palette.warningBg, fg: palette.warning, dot: '#f59e0b' },
    critical: { bg: palette.dangerBg, fg: palette.danger, dot: '#f43f5e' },
    out_of_stock: { bg: palette.dangerBg, fg: palette.danger, dot: '#dc2626' },
    excess: { bg: palette.indigoBg, fg: palette.indigo, dot: '#6366f1' },
  };

  const c = colorMap[status];

  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.fg + '44' }]}>
      <View style={[styles.dot, { backgroundColor: c.dot }]} />
      <Text style={[styles.label, { color: c.fg }]}>
        {t(language, `status_${status}`)}
      </Text>
    </View>
  );
};

export const PoStatusBadge: React.FC<{ status: PurchaseOrderStatus }> = ({
  status,
}) => {
  const { theme } = useMobileApp();
  const palette = getPalette(theme);

  const map: Record<PurchaseOrderStatus, { bg: string; fg: string; label: string }> = {
    draft: { bg: palette.cardAlt, fg: palette.textMuted, label: 'Draft' },
    pending_approval: {
      bg: palette.warningBg,
      fg: palette.warning,
      label: 'Pending Approval',
    },
    ordered: { bg: palette.indigoBg, fg: palette.accent, label: 'Ordered' },
    received: { bg: palette.successBg, fg: palette.success, label: 'Received' },
    cancelled: { bg: palette.dangerBg, fg: palette.danger, label: 'Cancelled' },
  };

  const c = map[status];

  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.fg + '44' }]}>
      <Text style={[styles.label, { color: c.fg }]}>{c.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    gap: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});
