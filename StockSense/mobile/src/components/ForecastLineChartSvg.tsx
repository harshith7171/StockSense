import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { DailyDemandPoint } from '../shared/types';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export const ForecastLineChartSvg: React.FC<{
  series: DailyDemandPoint[];
  height?: number;
}> = ({ series, height = 190 }) => {
  const { theme } = useMobileApp();
  const palette = getPalette(theme);

  const width = 320;
  const padLeft = 28;
  const padBottom = 22;
  const padTop = 10;
  const chartW = width - padLeft - 8;
  const chartH = height - padBottom - padTop;

  const maxVal = Math.max(
    5,
    ...series.map((p) =>
      Math.max(p.actual ?? 0, p.movingAverage ?? 0, p.predicted ?? 0)
    )
  );

  const toX = (i: number) =>
    padLeft + (i / Math.max(1, series.length - 1)) * chartW;
  const toY = (v: number) => padTop + chartH - (v / maxVal) * chartH;

  const buildPath = (extractor: (p: DailyDemandPoint) => number | null) => {
    let d = '';
    let started = false;
    series.forEach((pt, idx) => {
      const val = extractor(pt);
      if (val === null) {
        started = false;
        return;
      }
      const x = toX(idx).toFixed(1);
      const y = toY(val).toFixed(1);
      d += started ? ` L ${x} ${y}` : ` M ${x} ${y}`;
      started = true;
    });
    return d.trim();
  };

  const actualPath = buildPath((p) => p.actual);
  const maPath = buildPath((p) => p.movingAverage);
  const predPath = buildPath((p) => p.predicted);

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
              <SvgText x={2} y={y + 3} fontSize={9} fill={palette.textMuted}>
                {Math.round(maxVal * frac)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {actualPath ? (
          <Path d={actualPath} fill="none" stroke="#3b82f6" strokeWidth={1.8} />
        ) : null}
        {maPath ? (
          <Path d={maPath} fill="none" stroke="#10b981" strokeWidth={2} />
        ) : null}
        {predPath ? (
          <Path
            d={predPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={2.2}
            strokeDasharray="5 4"
          />
        ) : null}

        {series.length > 0 && (
          <>
            <SvgText
              x={padLeft}
              y={height - 6}
              fontSize={8}
              fill={palette.textMuted}
            >
              {series[0].date.slice(5)}
            </SvgText>
            <SvgText
              x={padLeft + chartW / 2}
              y={height - 6}
              fontSize={8}
              fill={palette.textMuted}
              textAnchor="middle"
            >
              Today
            </SvgText>
            <SvgText
              x={width - 8}
              y={height - 6}
              fontSize={8}
              fill={palette.textMuted}
              textAnchor="end"
            >
              {series[series.length - 1].date.slice(5)}
            </SvgText>
          </>
        )}
      </Svg>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#3b82f6' }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>
            Actual
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#10b981' }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>
            7d SMA
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#f59e0b' }]} />
          <Text style={[styles.legendText, { color: palette.textMuted }]}>
            Predicted (Est.)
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
    gap: 14,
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
