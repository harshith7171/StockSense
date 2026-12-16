import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bot, Send, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';
import { askMobileInventoryAssistant } from '../services/mobileAiService';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export const AIAssistantModal: React.FC<{
  visible: boolean;
  onClose: () => void;
}> = ({ visible, onClose }) => {
  const {
    theme,
    business,
    products,
    recommendations,
    healthSummary,
    settings,
  } = useMobileApp();
  const palette = getPalette(theme);

  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'init',
      role: 'assistant',
      text: 'Hello! Ask me about critical stock, excess inventory, or a specific product. All answers use only your authorized live inventory data.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const totalValue = products.reduce(
    (sum, p) => sum + p.quantity * p.purchasePrice,
    0
  );

  const handleSend = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: q },
    ]);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      const reply = await askMobileInventoryAssistant(
        q,
        {
          businessName: business?.name ?? settings.businessName,
          currency: settings.currency,
          totalProducts: products.length,
          totalValue,
          healthScore: healthSummary.score,
          recommendations,
        },
        settings.geminiApiKey
      );
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: reply },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View style={[styles.container, { backgroundColor: palette.bg }]}>
        <View style={[styles.header, { backgroundColor: palette.navy }]}>
          <View style={styles.headerLeft}>
            <Sparkles size={20} color="#60a5fa" />
            <View>
              <Text style={styles.headerTitle}>StockSense AI Assistant</Text>
              <View style={styles.groundedRow}>
                <ShieldCheck size={12} color="#34d399" />
                <Text style={styles.groundedText}>
                  Grounded in authorized inventory
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.chatArea}
          contentContainerStyle={styles.chatContent}
        >
          {messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.bubble,
                m.role === 'user'
                  ? {
                      alignSelf: 'flex-end',
                      backgroundColor: palette.primary,
                    }
                  : {
                      alignSelf: 'flex-start',
                      backgroundColor: palette.card,
                      borderColor: palette.border,
                      borderWidth: 1,
                    },
              ]}
            >
              {m.role === 'assistant' && (
                <View style={styles.botLabelRow}>
                  <Bot size={13} color={palette.accent} />
                  <Text style={[styles.botLabel, { color: palette.accent }]}>
                    StockSense AI
                  </Text>
                </View>
              )}
              <Text
                style={{
                  color: m.role === 'user' ? '#ffffff' : palette.text,
                  fontSize: 13.5,
                  lineHeight: 19,
                }}
              >
                {m.text}
              </Text>
            </View>
          ))}
          {loading && (
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              Analyzing live inventory...
            </Text>
          )}
        </ScrollView>

        <View
          style={[
            styles.footer,
            { backgroundColor: palette.card, borderTopColor: palette.border },
          ]}
        >
          <View style={styles.chipsRow}>
            {['Critical items?', 'Excess stock?', 'Basmati Rice'].map((chip) => (
              <TouchableOpacity
                key={chip}
                onPress={() => handleSend(chip)}
                style={[
                  styles.chip,
                  { backgroundColor: palette.cardAlt, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.chipText, { color: palette.text }]}>
                  {chip}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about stock, demand, or restocking..."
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
              onPress={() => handleSend()}
              style={[styles.sendBtn, { backgroundColor: palette.primary }]}
            >
              <Send size={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  groundedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  groundedText: { color: '#cbd5e1', fontSize: 11 },
  closeBtn: { padding: 4 },
  chatArea: { flex: 1 },
  chatContent: { padding: 14, gap: 10 },
  bubble: {
    maxWidth: '86%',
    borderRadius: 16,
    padding: 12,
  },
  botLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  botLabel: { fontSize: 11, fontWeight: '700' },
  footer: {
    padding: 12,
    borderTopWidth: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 11.5, fontWeight: '500' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
