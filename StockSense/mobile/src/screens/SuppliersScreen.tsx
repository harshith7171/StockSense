import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Mail, MapPin, Phone, Plus, Star, Trash2, Truck, X } from 'lucide-react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { getPalette } from '../theme/colors';

export const SuppliersScreen: React.FC = () => {
  const { theme, suppliers, addSupplier, deleteSupplier } = useMobileApp();
  const palette = getPalette(theme);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [leadTime, setLeadTime] = useState('3');

  const handleSave = async () => {
    if (!name.trim() || !contactPerson.trim()) {
      Alert.alert('Validation Error', 'Supplier name and contact person are required.');
      return;
    }
    await addSupplier({
      name: name.trim(),
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      leadTimeDays: Math.max(1, Number(leadTime) || 3),
      categories: ['General'],
      rating: 4.5,
    });
    setOpen(false);
    setName('');
    setContactPerson('');
    setEmail('');
    setPhone('');
    setAddress('');
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.topRow}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: palette.textMuted }}>
          {suppliers.length} Active Suppliers
        </Text>
        <TouchableOpacity
          onPress={() => setOpen(true)}
          style={[styles.addBtn, { backgroundColor: palette.primary }]}
        >
          <Plus size={16} color="#ffffff" />
          <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 12.5 }}>
            Add Supplier
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={suppliers}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: s }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.titleRow}>
                <Truck size={18} color={palette.accent} />
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: palette.text }}>
                    {s.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: palette.textMuted }}>
                    {s.contactPerson}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Remove Supplier', `Remove ${s.name}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Remove',
                      style: 'destructive',
                      onPress: () => deleteSupplier(s.id),
                    },
                  ])
                }
              >
                <Trash2 size={16} color={palette.danger} />
              </TouchableOpacity>
            </View>

            <View style={styles.metaList}>
              <View style={styles.metaRow}>
                <Mail size={13} color={palette.textMuted} />
                <Text style={{ fontSize: 12, color: palette.textMuted }}>{s.email}</Text>
              </View>
              <View style={styles.metaRow}>
                <Phone size={13} color={palette.textMuted} />
                <Text style={{ fontSize: 12, color: palette.textMuted }}>{s.phone}</Text>
              </View>
              <View style={styles.metaRow}>
                <MapPin size={13} color={palette.textMuted} />
                <Text style={{ fontSize: 12, color: palette.textMuted }}>{s.address}</Text>
              </View>
            </View>

            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: palette.text }}>
                Lead Time: {s.leadTimeDays} days
              </Text>
              <View style={styles.metaRow}>
                <Star size={13} color="#f59e0b" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: palette.text }}>
                  {s.rating}
                </Text>
              </View>
            </View>
          </View>
        )}
      />

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: palette.text }}>
                Add Supplier
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={20} color={palette.textMuted} />
              </TouchableOpacity>
            </View>

            {[
              { ph: 'Supplier Name', v: name, s: setName },
              { ph: 'Contact Person', v: contactPerson, s: setContactPerson },
              { ph: 'Email', v: email, s: setEmail },
              { ph: 'Phone', v: phone, s: setPhone },
              { ph: 'Address', v: address, s: setAddress },
              { ph: 'Lead Time (days)', v: leadTime, s: setLeadTime, num: true },
            ].map((f) => (
              <TextInput
                key={f.ph}
                value={f.v}
                onChangeText={f.s}
                placeholder={f.ph}
                keyboardType={f.num ? 'numeric' : 'default'}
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
            ))}

            <TouchableOpacity
              onPress={handleSave}
              style={[styles.saveBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={{ color: '#ffffff', fontWeight: '700' }}>
                Save Supplier
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
  },
  list: { padding: 14, gap: 10, paddingBottom: 28 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 9 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metaList: { gap: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.7)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18, gap: 10 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});
