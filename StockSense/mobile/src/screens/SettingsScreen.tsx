import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LogOut, RotateCcw, Save } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { Language } from '../shared/types';

export const SettingsScreen: React.FC = () => {
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    settings,
    updateSettings,
    isDemoMode,
    resetDemoData,
    user,
    logout,
  } = useMobileApp();
  const palette = getPalette(theme);

  const [businessName, setBusinessName] = useState(settings.businessName);
  const [obsDays, setObsDays] = useState(String(settings.observationDays));
  const [targetDays, setTargetDays] = useState(String(settings.targetDaysOfStock));
  const [geminiKey, setGeminiKey] = useState(settings.geminiApiKey ?? '');

  const handleSave = async () => {
    await updateSettings({
      businessName: businessName.trim() || settings.businessName,
      observationDays: Math.max(7, Number(obsDays) || 30),
      targetDaysOfStock: Math.max(7, Number(targetDays) || 21),
      geminiApiKey: geminiKey.trim(),
    });
    Alert.alert('Saved', 'Workspace settings updated.');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
    >
      {/* Appearance & Language */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          Appearance & Language
        </Text>

        <View style={styles.switchRow}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: palette.text }}>
            Dark Mode
          </Text>
          <Switch value={theme === 'dark'} onValueChange={toggleTheme} />
        </View>

        <Text style={{ fontSize: 12, color: palette.textMuted, marginTop: 4 }}>
          App Language
        </Text>
        <View style={styles.langRow}>
          {(
            [
              { id: 'en', label: 'English' },
              { id: 'te', label: 'తెలుగు' },
              { id: 'hi', label: 'हिन्दी' },
            ] as { id: Language; label: string }[]
          ).map((l) => {
            const active = language === l.id;
            return (
              <TouchableOpacity
                key={l.id}
                onPress={() => setLanguage(l.id)}
                style={[
                  styles.langBtn,
                  {
                    backgroundColor: active ? palette.primary : palette.cardAlt,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: active ? '#ffffff' : palette.text,
                  }}
                >
                  {l.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Business & Forecasting Config */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: palette.text }]}>
          Business & Engine Settings
        </Text>
        <Text style={[styles.label, { color: palette.textMuted }]}>
          Business Name
        </Text>
        <TextInput
          value={businessName}
          onChangeText={setBusinessName}
          style={[
            styles.input,
            {
              backgroundColor: palette.cardAlt,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
        />

        <Text style={[styles.label, { color: palette.textMuted }]}>
          Observation Window (Days)
        </Text>
        <TextInput
          value={obsDays}
          onChangeText={setObsDays}
          keyboardType="numeric"
          style={[
            styles.input,
            {
              backgroundColor: palette.cardAlt,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
        />

        <Text style={[styles.label, { color: palette.textMuted }]}>
          Target Days of Stock Cover
        </Text>
        <TextInput
          value={targetDays}
          onChangeText={setTargetDays}
          keyboardType="numeric"
          style={[
            styles.input,
            {
              backgroundColor: palette.cardAlt,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
        />

        <Text style={[styles.label, { color: palette.textMuted }]}>
          Optional Gemini API Key
        </Text>
        <TextInput
          value={geminiKey}
          onChangeText={setGeminiKey}
          secureTextEntry
          placeholder="AIza..."
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: palette.cardAlt,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
        />

        <TouchableOpacity
          onPress={handleSave}
          style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
        >
          <Save size={16} color="#ffffff" />
          <Text style={styles.btnText}>Save Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Demo & Account */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={{ fontSize: 13, color: palette.textMuted }}>
          Signed in as{' '}
          <Text style={{ fontWeight: '700', color: palette.text }}>
            {user?.displayName} ({user?.role.toUpperCase()})
          </Text>
        </Text>

        {isDemoMode && (
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Reset Demo Data',
                'Restore original 34 products & 90-day transaction history?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: () => resetDemoData(),
                  },
                ]
              )
            }
            style={[styles.primaryBtn, { backgroundColor: '#d97706' }]}
          >
            <RotateCcw size={16} color="#ffffff" />
            <Text style={styles.btnText}>Reset Demo Dataset</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={logout}
          style={[styles.primaryBtn, { backgroundColor: '#e11d48' }]}
        >
          <LogOut size={16} color="#ffffff" />
          <Text style={styles.btnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, gap: 12, paddingBottom: 28 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  langRow: { flexDirection: 'row', gap: 8 },
  langBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  label: { fontSize: 11.5, fontWeight: '600' },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 13.5 },
});
