import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Shield, Sparkles, UserCheck } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export const AuthScreen: React.FC = () => {
  const {
    theme,
    isFirebaseReady,
    loginDemo,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
  } = useMobileApp();
  const palette = getPalette(theme);

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
      } else if (mode === 'register') {
        await registerWithEmail(
          email.trim(),
          password,
          displayName.trim(),
          businessName.trim()
        );
      } else {
        await resetPassword(email.trim());
        Alert.alert(
          'Password Reset Sent',
          'Check your email inbox for recovery instructions.'
        );
        setMode('login');
      }
    } catch (err) {
      Alert.alert(
        'Authentication Error',
        err instanceof Error ? err.message : 'Unable to authenticate.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>S</Text>
          </View>
          <View>
            <Text style={[styles.brandTitle, { color: palette.text }]}>
              StockSense AI
            </Text>
            <Text style={[styles.brandSub, { color: palette.textMuted }]}>
              Android Inventory & Supply Intelligence
            </Text>
          </View>
        </View>

        {/* Instant Offline Demo Card */}
        <View
          style={[
            styles.demoCard,
            {
              backgroundColor: palette.indigoBg,
              borderColor: palette.accent + '44',
            },
          ]}
        >
          <View style={styles.demoHeader}>
            <Sparkles size={15} color={palette.accent} />
            <Text style={[styles.demoTitle, { color: palette.accent }]}>
              INSTANT OFFLINE DEMO MODE
            </Text>
          </View>
          <Text style={[styles.demoDesc, { color: palette.textMuted }]}>
            Explore 34 sample products, 90-day demand history, barcode scanning,
            and restocking offline without Firebase credentials.
          </Text>
          <View style={styles.demoBtnRow}>
            <TouchableOpacity
              onPress={() => loginDemo('admin')}
              style={[styles.demoBtn, { backgroundColor: palette.navy }]}
            >
              <Shield size={15} color="#ffffff" />
              <Text style={styles.demoBtnText}>Demo Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => loginDemo('employee')}
              style={[
                styles.demoBtn,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  borderWidth: 1,
                },
              ]}
            >
              <UserCheck size={15} color={palette.text} />
              <Text style={[styles.demoBtnText, { color: palette.text }]}>
                Demo Staff
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Firebase Login Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            {mode === 'login'
              ? 'Sign In to Shared Workspace'
              : mode === 'register'
                ? 'Create Business Account'
                : 'Reset Password'}
          </Text>

          {!isFirebaseReady && (
            <View
              style={[
                styles.notice,
                {
                  backgroundColor: palette.warningBg,
                  borderColor: palette.warning + '44',
                },
              ]}
            >
              <Text style={{ fontSize: 12, color: palette.warning }}>
                Firebase env keys are not set in mobile/.env. Use Offline Demo
                Mode above or add EXPO_PUBLIC_FIREBASE_* keys to sync live with
                the website.
              </Text>
            </View>
          )}

          {mode === 'register' && (
            <>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Full Name"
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
              <TextInput
                value={businessName}
                onChangeText={setBusinessName}
                placeholder="Business / Store Name"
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
            </>
          )}

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email Address"
            autoCapitalize="none"
            keyboardType="email-address"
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

          {mode !== 'reset' && (
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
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
          )}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading || !isFirebaseReady}
            style={[
              styles.submitBtn,
              {
                backgroundColor: palette.primary,
                opacity: loading || !isFirebaseReady ? 0.5 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Recovery Email'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchRow}>
            {mode === 'login' ? (
              <>
                <TouchableOpacity onPress={() => setMode('register')}>
                  <Text style={[styles.link, { color: palette.accent }]}>
                    Create account
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setMode('reset')}>
                  <Text style={[styles.link, { color: palette.accent }]}>
                    Forgot password?
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity onPress={() => setMode('login')}>
                <Text style={[styles.link, { color: palette.accent }]}>
                  Back to Sign In
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { color: '#ffffff', fontSize: 20, fontWeight: '800' },
  brandTitle: { fontSize: 22, fontWeight: '800' },
  brandSub: { fontSize: 12 },
  demoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  demoTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  demoDesc: { fontSize: 12, lineHeight: 17, marginBottom: 12 },
  demoBtnRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  demoBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  notice: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  submitBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  link: { fontSize: 12.5, fontWeight: '600' },
});
