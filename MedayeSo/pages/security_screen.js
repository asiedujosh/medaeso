import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  ChevronLeft,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  Database,
  Users,
  Package,
  XCircle,
} from 'lucide-react-native';
import axios from 'axios';
import { AuthApiData } from '../context/auth/auth_context_api';
import { URL } from '../constants/constant';

const CONFIRM_WORD = 'RESET';

const SecurityScreen = ({ navigation }) => {
  const { userData } = useContext(AuthApiData);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmInput, setConfirmInput]         = useState('');
  const [isResetting, setIsResetting]           = useState(false);
  const [resetDone, setResetDone]               = useState(false);

  // ── Step 1: standard Alert ───────────────────────────────────────────────────
  const handleResetPress = () => {
    Alert.alert(
      'System Reset',
      'This will permanently wipe all transactions, customer records, and staff accounts.\n\nProducts and categories will be preserved.\n\nThis action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            setConfirmInput('');
            setShowConfirmModal(true);
          },
        },
      ],
    );
  };

  // ── Step 2: text-entry confirmation ─────────────────────────────────────────
  const handleFinalConfirm = async () => {
    if (confirmInput.trim() !== CONFIRM_WORD) {
      Alert.alert('Incorrect', `You must type exactly "${CONFIRM_WORD}" to proceed.`);
      return;
    }

    setIsResetting(true);
    try {
      const response = await axios.post(`${URL}/api/system/reset`, {
        admin_id: userData.id,
      });

      setShowConfirmModal(false);

      if (response.data?.success) {
        setResetDone(true);
        Alert.alert(
          'Reset Complete',
          'The system has been wiped successfully. A backup was saved on the server.',
        );
      } else {
        Alert.alert('Failed', response.data?.message ?? 'Reset failed. Please try again.');
      }
    } catch (err) {
      const msg = err?.response?.data?.message ?? 'Could not connect to the server.';
      Alert.alert('Error', msg);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={28} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Security</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* ICON + TITLE */}
        <View style={styles.heroSection}>
          <View style={styles.heroIconBox}>
            <ShieldAlert size={48} color="#dc2626" />
          </View>
          <Text style={styles.heroTitle}>System Administration</Text>
          <Text style={styles.heroSubtitle}>
            Destructive operations for System Admins only. These actions are
            irreversible.
          </Text>
        </View>

        {/* WHAT WILL BE DELETED */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>What gets wiped</Text>
          {[
            { icon: Users,    label: 'All customer (client) records' },
            { icon: Trash2,   label: 'All service & product transactions' },
            { icon: Users,    label: 'All staff accounts (except you)' },
            { icon: Database, label: 'All session tokens for other users' },
          ].map(({ icon: Icon, label }, i) => (
            <View key={i} style={styles.infoRow}>
              <Icon size={16} color="#dc2626" />
              <Text style={styles.infoRowText}>{label}</Text>
            </View>
          ))}
        </View>

        {/* WHAT IS PRESERVED */}
        <View style={[styles.infoCard, styles.safeCard]}>
          <Text style={[styles.infoTitle, { color: '#15803d' }]}>What is preserved</Text>
          {[
            { icon: Package,      label: 'Product catalog' },
            { icon: Database,     label: 'Product categories' },
            { icon: CheckCircle2, label: 'Your admin account' },
          ].map(({ icon: Icon, label }, i) => (
            <View key={i} style={styles.infoRow}>
              <Icon size={16} color="#15803d" />
              <Text style={[styles.infoRowText, { color: '#15803d' }]}>{label}</Text>
            </View>
          ))}
        </View>

        {/* RESET BUTTON */}
        {resetDone ? (
          <View style={styles.doneBox}>
            <CheckCircle2 size={28} color="#15803d" />
            <Text style={styles.doneText}>System has been reset.</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.resetBtn} onPress={handleResetPress}>
            <XCircle size={20} color="#fff" />
            <Text style={styles.resetBtnText}>Reset System</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* STEP 2 MODAL — text entry confirmation */}
      <Modal visible={showConfirmModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ShieldAlert size={36} color="#dc2626" style={{ marginBottom: 12 }} />

            <Text style={styles.modalTitle}>Final Confirmation</Text>
            <Text style={styles.modalBody}>
              Type{' '}
              <Text style={styles.modalWord}>{CONFIRM_WORD}</Text>
              {' '}below to permanently wipe the system.
            </Text>

            <TextInput
              style={[
                styles.confirmInput,
                confirmInput === CONFIRM_WORD && styles.confirmInputValid,
              ]}
              placeholder={`Type ${CONFIRM_WORD} here`}
              placeholderTextColor="#94a3b8"
              autoCapitalize="characters"
              autoCorrect={false}
              value={confirmInput}
              onChangeText={setConfirmInput}
              editable={!isResetting}
            />

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                (confirmInput !== CONFIRM_WORD || isResetting) && styles.confirmBtnDisabled,
              ]}
              onPress={handleFinalConfirm}
              disabled={confirmInput !== CONFIRM_WORD || isResetting}
            >
              {isResetting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmBtnText}>Wipe System Now</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelLink}
              onPress={() => setShowConfirmModal(false)}
              disabled={isResetting}
            >
              <Text style={styles.cancelLinkText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn:     { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },

  scroll: { padding: 20, paddingBottom: 40 },

  heroSection: { alignItems: 'center', marginBottom: 28 },
  heroIconBox: {
    width:           88,
    height:          88,
    borderRadius:    44,
    backgroundColor: '#fee2e2',
    justifyContent:  'center',
    alignItems:      'center',
    marginBottom:    16,
  },
  heroTitle:    { fontSize: 22, fontWeight: '800', color: '#0f172a', marginBottom: 8, textAlign: 'center' },
  heroSubtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22 },

  infoCard: {
    backgroundColor: '#fff',
    borderRadius:    16,
    padding:         18,
    marginBottom:    16,
    borderWidth:     1,
    borderColor:     '#fee2e2',
    elevation:       2,
  },
  safeCard:    { borderColor: '#bbf7d0' },
  infoTitle: {
    fontSize:     13,
    fontWeight:   '800',
    color:        '#dc2626',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  infoRow:     { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  infoRowText: { fontSize: 14, color: '#334155' },

  resetBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    backgroundColor: '#dc2626',
    borderRadius:    14,
    paddingVertical: 16,
    gap:             10,
    marginTop:       8,
    elevation:       3,
  },
  resetBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  doneBox: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            10,
    paddingVertical: 20,
  },
  doneText: { fontSize: 16, fontWeight: '700', color: '#15803d' },

  modalOverlay: {
    flex:            1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent:  'center',
    alignItems:      'center',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius:    24,
    padding:         28,
    width:           '88%',
    alignItems:      'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  modalBody:  { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  modalWord:  { fontWeight: '900', color: '#dc2626', fontFamily: 'monospace' },

  confirmInput: {
    width:             '100%',
    backgroundColor:   '#f8fafc',
    borderRadius:      12,
    paddingHorizontal: 16,
    paddingVertical:   14,
    fontSize:          18,
    fontWeight:        '700',
    textAlign:         'center',
    letterSpacing:     4,
    color:             '#0f172a',
    borderWidth:       2,
    borderColor:       '#e2e8f0',
    marginBottom:      20,
  },
  confirmInputValid: { borderColor: '#dc2626', backgroundColor: '#fff5f5' },

  confirmBtn: {
    width:           '100%',
    backgroundColor: '#dc2626',
    borderRadius:    12,
    paddingVertical: 14,
    alignItems:      'center',
    marginBottom:    12,
  },
  confirmBtnDisabled: { opacity: 0.4 },
  confirmBtnText:     { color: '#fff', fontWeight: '800', fontSize: 15 },

  cancelLink:     { paddingVertical: 8 },
  cancelLinkText: { color: '#94a3b8', fontWeight: '600', fontSize: 14 },
});

export default SecurityScreen;
