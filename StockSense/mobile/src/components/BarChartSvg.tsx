import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export interface BarDatum {
  label: string;
  incoming: number;
  outgoing: number;
}

export const BarChartSvg: React.FC<{ data: BarDatum[]; height?: number }> = ({
  data,
  height = 170,
}) => {
  const { theme } = useMobileApp();
  const palette = getPalette(theme);

  const width = 320;
  const padLeft = 28;
  const padBottom = 22;
  const padTop = 10;
  const chartW = width - padLeft - 8;
  const chartH = height - padBottom - padTop;

  const maxVal = Math.max(
    10,
    ...data.map((d) => Math.max(d.incoming, d.outgoing))
  );
  const groupW = chartW / Math.max(1, data.length);
  const barW = Math.max(3, Math.min(10, groupW * 0.35));

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + chartH * (1 - frac);
          return (
            <React.Fragment key={frac}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - 8}
                y2={y}
                stroke={palette.border}
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <SvgText
                x={2}
                y={y + 3}
                fontSize={9}
                fill={palette.textMuted}
              >
                {Math.round(maxVal * frac)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {data.map((d, idx) => {
          const baseX = padLeft + idx * groupW + groupW * 0.15;
          const inH = (d.incoming / maxVal) * chartH;
          const outH = (d.outgoing / maxVal) * chartH;
          const showLabel =
            data.length <= 7 || idx % 3 === 0 || idx === data.length - 1;

          return (
            <React.Fragment key={`${d.label}-${idx}`}>
              <Rect
                x={baseX}
                y={padTop + chartH - inH}
                width={barW}
                height={Math.max(1, inH)}
                rx={2}
                fill="#10b981"
              />
              <Rect
                x={baseX + barW + 2}
                y={padTop + chartH - outH}
                width={barW}
                height={Math.max(1, outH)}
                rx={2}
                fill="#3b82f6"
              />
              {showLabel && (
                <SvgText
                  x={baseX + barW}
                  y={height - 6}
                  fontSize={8}
                  fill={palette.textMuted}
                  textAnchor="middle"
                >
                  {d.label}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#10b981' }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>
            Incoming
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#3b82f6' }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>
            Outgoing
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
