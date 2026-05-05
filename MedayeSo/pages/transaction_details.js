import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  TextInput,
  FlatList,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  ChevronLeft,
  Receipt,
  ArrowDownLeft,
  Search,
  RefreshCcw,
  XCircle,
  CreditCard,
  CheckCircle2,
  Calendar as CalendarIcon, // Renamed for clarity
} from 'lucide-react-native';
import { ServiceApiData } from '../context/services/service_context_api';
import { AuthApiData } from '../context/auth/auth_context_api';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width, height } = Dimensions.get('window');

// Mock Data
const AVAILABLE_PRODUCTS = [
  {
    id: 'p1',
    name: 'Samsung Double Door Fridge',
    price: 4500,
    type: 'Appliance',
  },
  { id: 'p2', name: 'Dell 24" Monitor', price: 1200, type: 'Electronics' },
  { id: 'p3', name: 'Office Ergonomic Chair', price: 850, type: 'Furniture' },
  { id: 'p4', name: 'HP Spectre x360', price: 9500, type: 'Electronics' },
];

const TRANSACTION_HISTORY = [
  {
    id: 1,
    reference: 'TXN-9901',
    date: '2023-10-25',
    amount: 400,
    status: 'Success',
  },
  {
    id: 2,
    reference: 'TXN-8822',
    date: '2023-09-25',
    amount: 400,
    status: 'Success',
  },
  {
    id: 3,
    reference: 'TXN-7733',
    date: '2023-08-25',
    amount: 400,
    status: 'Success',
  },
];

const TransactionDetails = ({ route, navigation }) => {
  const { client } = route.params;
  const {
    ProcessGetTransactionDetailOfPlan,
    ProcessManualDebitPlan,
    ProcessCancelPlan,
    transactionHistory,
  } = useContext(ServiceApiData);
  const { isStaff } = useContext(AuthApiData);

  const [period, setPeriod] = useState('Monthly');

  // Mirrors backend status so UI reflects cancellation without navigating away
  const [planStatus, setPlanStatus] = useState(
    (client.status ?? '').toLowerCase(),
  );
  const isCancelled = planStatus === 'cancelled';

  // Loading states
  const [isDebiting, setIsDebiting]     = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // Modal States
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [showDebitModal, setShowDebitModal] = useState(false);

  // Swap State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNewProduct, setSelectedNewProduct] = useState(null);

  // Debit State
  const [debitAmount, setDebitAmount] = useState('');
  const [nextPaymentDate, setNextPaymentDate] = useState(new Date()); // Changed to Date Object
  const [showDatePicker, setShowDatePicker] = useState(false); // Visibility of picker

  useEffect(() => {
    ProcessGetTransactionDetailOfPlan(client.id);
    //console.log(client);
  }, []);

  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || nextPaymentDate;
    setShowDatePicker(Platform.OS === 'ios'); // Keep open on iOS, close on Android
    setNextPaymentDate(currentDate);
  };

  const formatDate = date => {
    return date.toISOString().split('T')[0];
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Plan',
      `Are you sure you want to cancel the plan for ${client.name}? This cannot be undone.`,
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: confirmCancel },
      ],
    );
  };

  const confirmCancel = async () => {
    setIsCancelling(true);
    try {
      const result = await ProcessCancelPlan(client.id);
      if (result?.success) {
        setPlanStatus('cancelled');
        Alert.alert('Cancelled', `The plan for ${client.name} has been cancelled.`);
      } else {
        Alert.alert('Failed', result?.message ?? 'Could not cancel this plan. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsCancelling(false);
    }
  };

  const validateAndDebit = async () => {
    const amount = parseFloat(debitAmount);
    if (!debitAmount || isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    if (nextPaymentDate <= new Date()) {
      Alert.alert('Invalid Date', 'Next payment date must be in the future.');
      return;
    }

    setIsDebiting(true);
    try {
      const result = await ProcessManualDebitPlan(
        client.id,
        amount,
        formatDate(nextPaymentDate),
      );

      if (result?.success) {
        setShowDebitModal(false);
        Alert.alert(
          'Debit Initiated',
          `GHS ${amount.toFixed(2)} charge sent to ${client.name}.\nNext payment set for ${formatDate(nextPaymentDate)}.\n\nRef: ${result.data?.reference ?? '—'}`,
        );
      } else {
        Alert.alert('Debit Failed', result?.message ?? 'The charge could not be processed. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsDebiting(false);
    }
  };

  const filteredProducts = AVAILABLE_PRODUCTS.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const getTxnStatusStyle = status => {
    const s = status?.toLowerCase();
    if (s === 'success') return { iconColor: '#15803d', badgeBg: '#dcfce7', badgeText: '#15803d' };
    if (s === 'pending') return { iconColor: '#d97706', badgeBg: '#fef9c3', badgeText: '#b45309' };
    if (s === 'failed')  return { iconColor: '#dc2626', badgeBg: '#fee2e2', badgeText: '#b91c1c' };
    return { iconColor: '#64748b', badgeBg: '#f1f5f9', badgeText: '#64748b' };
  };

  const renderHistoryItem = ({ item }) => {
    const txnStyle = getTxnStatusStyle(item.status);
    return (
      <View style={styles.historyRow}>
        <View style={[styles.txnIconBox, { backgroundColor: txnStyle.badgeBg }]}>
          <ArrowDownLeft size={20} color={txnStyle.iconColor} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.historyId}>{item.reference}</Text>
          <Text style={styles.historyDate}>{item.date}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={styles.historyAmount}>GHS {item.amount}</Text>
          <View style={[styles.statusPill, { backgroundColor: txnStyle.badgeBg }]}>
            <Text style={[styles.statusPillText, { color: txnStyle.badgeText }]}>
              {item.status}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <ChevronLeft size={28} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Details</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        {/* CANCELLED BANNER */}
        {isCancelled && (
          <View style={styles.cancelledBanner}>
            <XCircle size={16} color="#b91c1c" />
            <Text style={styles.cancelledBannerText}>This plan has been cancelled</Text>
          </View>
        )}

        {/* CLIENT PROFILE CARD */}
        <View style={styles.profileCard}>
          <Text style={styles.clientLabel}>Client Name</Text>
          <Text style={styles.clientValue}>{client.name}</Text>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.clientLabel}>Policy Type</Text>
              <Text style={styles.policyBadgeText}>{client.policy}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.clientLabel}>Phone Number</Text>
              <Text style={styles.phoneText}>{client.phone}</Text>
            </View>
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.actionSection}>
          <Text style={styles.sectionTitle}>Manage Transaction</Text>
          <View style={styles.actionRow}>
            {/* Manual Debit — hidden for Staff and when plan is cancelled */}
            {!isStaff && !isCancelled && (
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { borderTopColor: '#10b981' },
                  isDebiting && styles.actionBtnDisabled,
                ]}
                onPress={() => setShowDebitModal(true)}
                disabled={isDebiting || isCancelling}
              >
                <View style={[styles.actionIconBox, { backgroundColor: '#10b98115' }]}>
                  {isDebiting ? (
                    <ActivityIndicator size="small" color="#10b981" />
                  ) : (
                    <CreditCard size={22} color="#10b981" />
                  )}
                </View>
                <Text style={styles.actionBtnText}>
                  {isDebiting ? 'Processing…' : 'Manual Debit'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Cancel Plan */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { borderTopColor: isCancelled ? '#94a3b8' : '#f43f5e' },
                (isCancelling || isCancelled) && styles.actionBtnDisabled,
              ]}
              onPress={handleCancel}
              disabled={isCancelling || isDebiting || isCancelled}
            >
              <View
                style={[
                  styles.actionIconBox,
                  { backgroundColor: isCancelled ? '#f1f5f9' : '#f43f5e15' },
                ]}
              >
                {isCancelling ? (
                  <ActivityIndicator size="small" color="#f43f5e" />
                ) : (
                  <XCircle size={22} color={isCancelled ? '#94a3b8' : '#f43f5e'} />
                )}
              </View>
              <Text style={styles.actionBtnText}>
                {isCancelling ? 'Cancelling…' : isCancelled ? 'Cancelled' : 'Cancel Plan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* STATS & CHART — hidden for Staff */}
        {!isStaff && <View style={styles.graphCard}>
          <View style={styles.selectorContainer}>
            {['Daily', 'Weekly', 'Monthly'].map(p => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.selectorBtn,
                  period === p && styles.selectorActive,
                ]}
                onPress={() => setPeriod(p)}
              >
                <Text
                  style={[
                    styles.selectorText,
                    period === p && styles.selectorTextActive,
                  ]}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.statContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Paid</Text>
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                GHS {client.paid}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Remaining</Text>
              <Text style={[styles.statValue, { color: '#f43f5e' }]}>
                GHS {client.remaining}
              </Text>
            </View>
          </View>

          <View style={styles.chartArea}>
            {[30, 45, 60, 25, 80, 55, 90, 40, 70, 50, 35, 65].map((h, i) => (
              <View key={i} style={styles.chartBarWrapper}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      height: h,
                      backgroundColor: i % 2 === 0 ? '#6366f1' : '#e2e8f0',
                    },
                  ]}
                />
                <Text style={styles.barLabel}>{i + 1}</Text>
              </View>
            ))}
          </View>
        </View>}

        {/* HISTORY LIST */}
        <View style={styles.tableSection}>
          <View style={styles.tableHeader}>
            <Receipt size={20} color="#1e293b" />
            <Text style={styles.tableTitle}>Payment History</Text>
          </View>
          <FlatList
            data={transactionHistory}
            keyExtractor={item => item.id}
            renderItem={renderHistoryItem}
            scrollEnabled={false}
            contentContainerStyle={styles.historyList}
          />
        </View>
      </ScrollView>

      {/* MANUAL DEBIT MODAL */}
      <Modal visible={showDebitModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manual Debit</Text>

            <Text style={styles.inputLabel}>Debit Amount (GHS)</Text>
            <TextInput
              placeholder="e.g. 500"
              keyboardType="numeric"
              style={styles.textInput}
              value={debitAmount}
              onChangeText={setDebitAmount}
            />

            <Text style={styles.inputLabel}>Next Payment Date</Text>

            {/* Clickable Area for Calendar */}
            <TouchableOpacity
              style={[
                styles.textInput,
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                },
              ]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={{ color: '#1e293b' }}>
                {formatDate(nextPaymentDate)}
              </Text>
              <CalendarIcon size={18} color="#64748b" />
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={nextPaymentDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onDateChange}
                minimumDate={new Date()}
              />
            )}

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                { marginTop: 10 },
                (!debitAmount || isDebiting) && { opacity: 0.5 },
              ]}
              onPress={validateAndDebit}
              disabled={!debitAmount || isDebiting}
            >
              {isDebiting ? (
                <ActivityIndicator color="#FFF" style={{ marginRight: 8 }} />
              ) : (
                <CheckCircle2 size={18} color="#FFF" style={{ marginRight: 8 }} />
              )}
              <Text style={styles.confirmBtnText}>
                {isDebiting ? 'Processing…' : 'Process Debit'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelLink}
              onPress={() => setShowDebitModal(false)}
            >
              <Text
                style={[
                  styles.cancelLinkText,
                  { marginTop: 15, textAlign: 'center' },
                ]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// ... styles remain the same (ensure .textInput exists as used above)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#FFF',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  profileCard: {
    backgroundColor: '#1e293b',
    margin: 20,
    borderRadius: 20,
    padding: 20,
    elevation: 5,
  },
  clientLabel: {
    color: '#94a3b8',
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  clientValue: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 15,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  policyBadgeText: {
    color: '#6366f1',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 4,
  },
  phoneText: { color: '#FFF', fontSize: 15, marginTop: 4 },
  actionSection: { marginHorizontal: 20, marginBottom: 20 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  actionBtn: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  actionIconBox: { padding: 8, borderRadius: 12, marginBottom: 8 },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
  },
  graphCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectorContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  selectorBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  selectorActive: { backgroundColor: '#FFF', elevation: 2 },
  selectorText: { color: '#64748b', fontWeight: '700', fontSize: 12 },
  selectorTextActive: { color: '#1e293b' },

  statContainer: { flexDirection: 'row', marginBottom: 25 },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: '#e2e8f0' },
  statLabel: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  statValue: { fontSize: 18, fontWeight: '800', marginTop: 4 },

  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingTop: 10,
  },
  chartBarWrapper: { alignItems: 'center' },
  chartBar: { width: 12, borderRadius: 4 },
  barLabel: { fontSize: 8, color: '#cbd5e1', marginTop: 4 },

  tableSection: { marginHorizontal: 20, marginTop: 25 },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  tableTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  historyList: { backgroundColor: '#FFF', borderRadius: 20, padding: 10 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  txnIconBox: { backgroundColor: '#f0fdf4', padding: 10, borderRadius: 12 },
  historyId: { fontWeight: 'bold', color: '#1e293b', fontSize: 14 },
  historyDate: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  historyAmount: { fontWeight: '800', color: '#1e293b', fontSize: 13 },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:      20,
    alignSelf:         'flex-end',
  },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  actionBtnDisabled: { opacity: 0.5 },
  cancelledBanner: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   '#fee2e2',
    marginHorizontal:  20,
    marginTop:         12,
    marginBottom:      -8,
    borderRadius:      12,
    paddingHorizontal: 14,
    paddingVertical:   10,
    gap:               8,
  },
  cancelledBannerText: { fontSize: 13, fontWeight: '700', color: '#b91c1c' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: width * 0.9,
    borderRadius: 24,
    padding: 25,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    marginBottom: 15,
    color: '#1e293b',
  },
  confirmBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: { color: '#FFF', fontWeight: '700' },
  cancelLinkText: { color: '#94a3b8', fontWeight: '600' },
});

export default TransactionDetails;
