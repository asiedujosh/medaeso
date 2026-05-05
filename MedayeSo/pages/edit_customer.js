import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { ArrowLeft, User, Phone, Wifi } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { InitiateApiData } from '../context/initiate/initiate_context_api';

const NETWORKS = ['MTN', 'Telecel'];

const EditCustomer = ({ route, navigation }) => {
  const { customer } = route.params;
  const { ProcessUpdateCustomer } = useContext(InitiateApiData);

  const initialNetwork =
    customer.network === 'mtn'
      ? 'MTN'
      : customer.network === 'vodafone'
      ? 'Telecel'
      : customer.network;

  const [form, setForm] = useState({
    client_name: customer.client_name ?? '',
    client_phone: customer.client_phone ?? '',
    network: initialNetwork ?? '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    if (!form.client_name.trim() || !form.client_phone.trim() || !form.network) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please fill in all fields.',
      });
      return;
    }

    const payload = {
      client_name: form.client_name.trim(),
      client_phone: form.client_phone.trim(),
      network: form.network === 'MTN' ? 'mtn' : 'vodafone',
    };

    setIsSubmitting(true);
    try {
      const result = await ProcessUpdateCustomer(customer.id, payload);
      if (result?.success) {
        Toast.show({
          type: 'success',
          text1: 'Updated',
          text2: 'Customer details saved successfully.',
        });
        navigation.goBack();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Update Failed',
          text2: result?.message || 'Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Customer</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {form.client_name.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={styles.avatarSubtitle}>Editing customer record</Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {/* Full Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}>
                <User size={18} color="#6366f1" />
              </View>
              <TextInput
                style={styles.input}
                value={form.client_name}
                onChangeText={val => setForm({ ...form, client_name: val })}
                placeholder="e.g. John Doe"
                placeholderTextColor="#94a3b8"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputIcon}>
                <Phone size={18} color="#10b981" />
              </View>
              <TextInput
                style={styles.input}
                value={form.client_phone}
                onChangeText={val => setForm({ ...form, client_phone: val })}
                placeholder="054 XXX XXXX"
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Network */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Network Provider</Text>
            <View style={styles.networkRow}>
              {NETWORKS.map(net => {
                const isSelected = form.network === net;
                const accentColor = net === 'MTN' ? '#fbbf24' : '#ef4444';
                return (
                  <TouchableOpacity
                    key={net}
                    style={[
                      styles.networkOption,
                      isSelected && {
                        borderColor: accentColor,
                        backgroundColor: '#fff',
                      },
                    ]}
                    onPress={() => setForm({ ...form, network: net })}
                  >
                    <View style={styles.networkIconBox}>
                      <Wifi size={16} color={isSelected ? accentColor : '#94a3b8'} />
                    </View>
                    <Text
                      style={[
                        styles.networkText,
                        isSelected && { color: '#0f172a', fontWeight: '700' },
                      ]}
                    >
                      {net}
                    </Text>
                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && { backgroundColor: accentColor, borderColor: accentColor },
                      ]}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, isSubmitting && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
      <Toast />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  avatarSection: { alignItems: 'center', paddingVertical: 28 },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  avatarSubtitle: { fontSize: 13, color: '#94a3b8', fontWeight: '500' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    marginBottom: 24,
  },

  fieldGroup: { marginBottom: 20 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    marginLeft: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
  },
  inputIcon: {
    paddingRight: 10,
    paddingVertical: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    paddingVertical: 14,
  },

  networkRow: { flexDirection: 'row', gap: 12 },
  networkOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    gap: 8,
  },
  networkIconBox: { marginRight: 2 },
  networkText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#64748b' },
  radioCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#cbd5e1',
  },

  saveBtn: {
    backgroundColor: '#0369a1',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default EditCustomer;
