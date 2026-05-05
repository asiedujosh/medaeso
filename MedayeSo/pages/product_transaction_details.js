import React, { useState, useEffect, useContext } from 'react';
import { ProductApiData } from '../context/product/product_context_api';
import { AuthApiData } from '../context/auth/auth_context_api';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  FlatList,
  Modal,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  ChevronLeft,
  Receipt,
  ArrowDownLeft,
  RefreshCcw,
  XCircle,
  CreditCard,
  Search,
  CalendarDays,
  CheckCircle2,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const ProductTransactionDetails = ({ route, navigation }) => {
  const { client } = route.params;
  const {
    ProcessCancelProductTransaction,
    ProcessGetTransactionDetailOfProduct,
    ProcessGetAllProduct,
    ProcessSwapProduct,
    ProcessManualDebitProduct,
    productTransactionHistory,
    filterProductList,
  } = useContext(ProductApiData);

  const { isStaff } = useContext(AuthApiData);

  const [period, setPeriod] = useState('Monthly');

  // Mirrors backend status so UI updates without navigating away
  const [planStatus, setPlanStatus] = useState(
    (client.status ?? '').toLowerCase(),
  );
  const isCancelled = planStatus === 'cancelled';

  // Loading states — one per action so buttons disable independently
  const [isSwapping, setIsSwapping]     = useState(false);
  const [isDebiting, setIsDebiting]     = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  // Modal visibility
  const [showSwapModal,  setShowSwapModal]  = useState(false);
  const [showDebitModal, setShowDebitModal] = useState(false);

  // Swap state
  const [searchQuery,        setSearchQuery]        = useState('');
  const [selectedNewProduct, setSelectedNewProduct] = useState(null);

  // Debit form state
  const tomorrow = new Date(Date.now() + 86_400_000);
  const [debitAmount,      setDebitAmount]      = useState('');
  const [nextPaymentDate,  setNextPaymentDate]  = useState(tomorrow);
  const [showDatePicker,   setShowDatePicker]   = useState(false);

  useEffect(() => {
    ProcessGetTransactionDetailOfProduct(client.id);
  }, []);

  // ─── Swap ────────────────────────────────────────────────────────────────────

  const handleOpenSwapModal = async () => {
    setShowSwapModal(true);
    setIsLoadingProducts(true);
    try {
      await ProcessGetAllProduct();
    } catch {
      Alert.alert('Error', 'Could not load available products.');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleCloseSwapModal = () => {
    if (isSwapping) return;
    setShowSwapModal(false);
    setSelectedNewProduct(null);
    setSearchQuery('');
  };

  const handleConfirmSwap = async () => {
    if (!selectedNewProduct) {
      Alert.alert('Selection Required', 'Please select a product to swap to.');
      return;
    }

    setIsSwapping(true);
    try {
      const payload = {
        new_product_id: selectedNewProduct.id,
        product_amount: selectedNewProduct.price,
        goal_amount:    selectedNewProduct.hp_price,
      };

      const result = await ProcessSwapProduct(client.id, payload);

      if (result?.success) {
        setShowSwapModal(false);
        setSelectedNewProduct(null);
        setSearchQuery('');
        Alert.alert(
          'Swap Complete',
          `Plan updated to "${selectedNewProduct.name}" successfully.`,
        );
      } else {
        Alert.alert('Swap Failed', 'The server could not process this swap. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsSwapping(false);
    }
  };

  // ─── Manual Debit ────────────────────────────────────────────────────────────

  const formatDate = d => {
    const y   = d.getFullYear();
    const m   = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const handleOpenDebitModal = () => {
    setDebitAmount('');
    setNextPaymentDate(tomorrow);
    setShowDebitModal(true);
  };

  const handleCloseDebitModal = () => {
    if (isDebiting) return;
    setShowDebitModal(false);
  };

  const onDateChange = (event, date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (date) setNextPaymentDate(date);
  };

  const handleSubmitDebit = async () => {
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
      console.log('[ManualDebit] payload →', {
        product_transaction_id: client.id,
        amount,
        next_payment_date: formatDate(nextPaymentDate),
      });

      const result = await ProcessManualDebitProduct(
        client.id,
        amount,
        formatDate(nextPaymentDate),
      );

      if (result?.success) {
        setShowDebitModal(false);
        Alert.alert(
          'Debit Initiated',
          `GHS ${amount.toFixed(2)} charge sent to ${client.name}.\nNext payment date set to ${formatDate(nextPaymentDate)}.\n\nRef: ${result.data?.reference ?? '—'}`,
        );
      } else {
        Alert.alert(
          'Debit Failed',
          result?.message ?? 'The charge could not be processed. Please try again.',
        );
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsDebiting(false);
    }
  };

  // ─── Cancel Plan ─────────────────────────────────────────────────────────────

  const handleCancel = () => {
    Alert.alert(
      'Cancel Plan',
      `Are you sure you want to cancel the product plan for ${client.name}? This cannot be undone.`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: confirmCancel,
        },
      ],
    );
  };

  const confirmCancel = async () => {
    setIsCancelling(true);
    try {
      const result = await ProcessCancelProductTransaction(client.id);
      if (result) {
        setPlanStatus('cancelled');
        Alert.alert(
          'Plan Cancelled',
          `The product plan for ${client.name} has been cancelled.`,
        );
      } else {
        Alert.alert('Failed', 'Could not cancel this plan. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsCancelling(false);
    }
  };

  // ─── Render helpers ──────────────────────────────────────────────────────────

  const filteredProducts = filterProductList.filter(p =>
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

  // ─── UI ──────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={28} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction Details</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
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
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text style={styles.clientLabel}>Current Product</Text>
              <TouchableOpacity
                onPress={() => Alert.alert('Product Name', client.product)}
                activeOpacity={0.7}
              >
                <Text
                  style={styles.policyBadgeText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {client.product}
                </Text>
              </TouchableOpacity>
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
            {/* Swap Product */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { borderTopColor: '#6366f1' },
                isCancelled && styles.actionBtnDisabled,
              ]}
              onPress={handleOpenSwapModal}
              disabled={isSwapping || isCancelling || isCancelled}
            >
              <View style={[styles.actionIconBox, { backgroundColor: '#6366f115' }]}>
                <RefreshCcw size={22} color="#6366f1" />
              </View>
              <Text style={styles.actionBtnText}>Swap Product</Text>
            </TouchableOpacity>

            {/* Manual Debit — hidden for Staff (role 2) */}
            {!isStaff && (
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  { borderTopColor: '#10b981' },
                  (isDebiting || isCancelled) && styles.actionBtnDisabled,
                ]}
                onPress={handleOpenDebitModal}
                disabled={isDebiting || isCancelling || isCancelled}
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
              disabled={isCancelling || isDebiting || isSwapping || isCancelled}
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

        {/* STATS & CHART */}
        <View style={styles.graphCard}>
          <View style={styles.selectorContainer}>
            {['Daily', 'Weekly', 'Monthly'].map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.selectorBtn, period === p && styles.selectorActive]}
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
                    { height: h, backgroundColor: i % 2 === 0 ? '#6366f1' : '#e2e8f0' },
                  ]}
                />
                <Text style={styles.barLabel}>{i + 1}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* PAYMENT HISTORY */}
        <View style={styles.tableSection}>
          <View style={styles.tableHeader}>
            <Receipt size={20} color="#1e293b" />
            <Text style={styles.tableTitle}>Payment History</Text>
          </View>
          <FlatList
            data={productTransactionHistory}
            keyExtractor={item => String(item.id)}
            renderItem={renderHistoryItem}
            scrollEnabled={false}
            contentContainerStyle={styles.historyList}
            ListEmptyComponent={
              <Text style={styles.emptyHistory}>No payment records yet.</Text>
            }
          />
        </View>
      </ScrollView>

      {/* ── MANUAL DEBIT MODAL ────────────────────────────────────────────────── */}
      <Modal visible={showDebitModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manual Debit</Text>
            <Text style={styles.inputLabel}>Client: {client.name}</Text>

            {/* Amount */}
            <Text style={styles.fieldLabel}>Debit Amount (GHS)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 500"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              value={debitAmount}
              onChangeText={setDebitAmount}
              editable={!isDebiting}
            />

            {/* Date picker trigger */}
            <Text style={styles.fieldLabel}>Next Payment Date</Text>
            <TouchableOpacity
              style={styles.dateTrigger}
              onPress={() => setShowDatePicker(true)}
              disabled={isDebiting}
            >
              <CalendarDays size={18} color="#6366f1" />
              <Text style={styles.dateTriggerText}>{formatDate(nextPaymentDate)}</Text>
            </TouchableOpacity>

            {/* Native date picker (Android: dialog; iOS: inline wheel) */}
            {showDatePicker && (
              <DateTimePicker
                value={nextPaymentDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={tomorrow}
                onChange={onDateChange}
              />
            )}

            <View style={[styles.modalActions, { marginTop: 20 }]}>
              <TouchableOpacity
                style={styles.cancelLink}
                onPress={handleCloseDebitModal}
                disabled={isDebiting}
              >
                <Text style={styles.cancelLinkText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  { backgroundColor: '#10b981' },
                  (!debitAmount || isDebiting) && styles.confirmBtnDisabled,
                ]}
                onPress={handleSubmitDebit}
                disabled={!debitAmount || isDebiting}
              >
                {isDebiting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <CheckCircle2 size={16} color="#FFF" style={{ marginRight: 6 }} />
                    <Text style={styles.confirmBtnText}>Process Debit</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── SWAP PRODUCT MODAL ─────────────────────────────────────────────────── */}
      <Modal visible={showSwapModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Swap Product</Text>
            <Text style={styles.inputLabel}>
              Current: {client.product}
            </Text>

            <View style={styles.searchBox}>
              <Search size={18} color="#94a3b8" />
              <TextInput
                placeholder="Search new product..."
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                editable={!isLoadingProducts && !isSwapping}
                placeholderTextColor="#94a3b8"
              />
            </View>

            <View style={styles.productListContainer}>
              {isLoadingProducts ? (
                <View style={styles.centeredLoader}>
                  <ActivityIndicator size="large" color="#6366f1" />
                  <Text style={styles.loaderText}>Loading products…</Text>
                </View>
              ) : (
                <FlatList
                  data={filteredProducts}
                  keyExtractor={item => String(item.id)}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <Text style={styles.emptyList}>No products found.</Text>
                  }
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.productItem,
                        selectedNewProduct?.id === item.id && styles.selectedItem,
                      ]}
                      onPress={() => setSelectedNewProduct(item)}
                      disabled={isSwapping}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.productItemText}>{item.name}</Text>
                        <Text style={styles.productItemCategory}>{item.category}</Text>
                      </View>
                      <Text style={styles.productItemPrice}>
                        GHS {item.hp_price}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>

            {selectedNewProduct && (
              <View style={styles.selectionPreview}>
                <Text style={styles.previewLabel}>New Selection</Text>
                <Text style={styles.previewValue}>
                  {selectedNewProduct.name} — GHS {selectedNewProduct.hp_price}
                </Text>
              </View>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelLink}
                onPress={handleCloseSwapModal}
                disabled={isSwapping}
              >
                <Text style={styles.cancelLinkText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  (!selectedNewProduct || isSwapping) && styles.confirmBtnDisabled,
                ]}
                onPress={handleConfirmSwap}
                disabled={!selectedNewProduct || isSwapping}
              >
                {isSwapping ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirm Swap</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        15,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },

  profileCard: {
    backgroundColor: '#1e293b',
    margin:          20,
    borderRadius:    20,
    padding:         20,
    elevation:       5,
  },
  clientLabel: {
    color:         '#94a3b8',
    fontSize:      12,
    textTransform: 'uppercase',
    fontWeight:    '600',
  },
  clientValue: { color: '#FFF', fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  divider: {
    height:          1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical:  15,
  },
  rowBetween:     { flexDirection: 'row', justifyContent: 'space-between' },
  policyBadgeText: { color: '#6366f1', fontWeight: 'bold', fontSize: 16, marginTop: 4 },
  phoneText:       { color: '#FFF', fontSize: 15, marginTop: 4 },

  actionSection:  { marginHorizontal: 20, marginBottom: 20 },
  sectionTitle: {
    fontSize:      14,
    fontWeight:    '700',
    color:         '#64748b',
    marginBottom:  12,
    textTransform: 'uppercase',
  },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  actionBtn: {
    flex:            1,
    backgroundColor: '#FFF',
    borderRadius:    16,
    padding:         12,
    alignItems:      'center',
    borderTopWidth:  4,
    elevation:       2,
  },
  actionBtnDisabled: { opacity: 0.5 },
  actionIconBox:  { padding: 8, borderRadius: 12, marginBottom: 8 },
  actionBtnText: {
    fontSize:   11,
    fontWeight: '700',
    color:      '#1e293b',
    textAlign:  'center',
  },

  graphCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    borderRadius:     20,
    padding:          20,
    borderWidth:      1,
    borderColor:      '#e2e8f0',
  },
  selectorContainer: {
    flexDirection:   'row',
    backgroundColor: '#f1f5f9',
    borderRadius:    12,
    padding:         4,
    marginBottom:    20,
  },
  selectorBtn:        { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  selectorActive:     { backgroundColor: '#FFF', elevation: 2 },
  selectorText:       { color: '#64748b', fontWeight: '700', fontSize: 12 },
  selectorTextActive: { color: '#1e293b' },

  statContainer: { flexDirection: 'row', marginBottom: 25 },
  statItem:      { flex: 1, alignItems: 'center' },
  statDivider:   { width: 1, backgroundColor: '#e2e8f0' },
  statLabel:     { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  statValue:     { fontSize: 18, fontWeight: '800', marginTop: 4 },

  chartArea: {
    flexDirection:  'row',
    alignItems:     'flex-end',
    justifyContent: 'space-between',
    height:         120,
    paddingTop:     10,
  },
  chartBarWrapper: { alignItems: 'center' },
  chartBar:        { width: 12, borderRadius: 4 },
  barLabel:        { fontSize: 8, color: '#cbd5e1', marginTop: 4 },

  tableSection: { marginHorizontal: 20, marginTop: 25 },
  tableHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    marginBottom:  15,
    gap:           10,
  },
  tableTitle:   { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  historyList:  { backgroundColor: '#FFF', borderRadius: 20, padding: 10 },
  historyRow: {
    flexDirection:     'row',
    alignItems:        'center',
    paddingVertical:   15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  txnIconBox:    { backgroundColor: '#f0fdf4', padding: 10, borderRadius: 12 },
  historyId:     { fontWeight: 'bold', color: '#1e293b', fontSize: 14 },
  historyDate:   { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  historyAmount: { fontWeight: '800', color: '#1e293b' },
  emptyHistory:  { textAlign: 'center', color: '#94a3b8', padding: 20, fontSize: 14 },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:      20,
    alignSelf:         'flex-end',
  },
  statusPillText: { fontSize: 11, fontWeight: '700' },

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
  cancelledBannerText: {
    fontSize:   13,
    fontWeight: '700',
    color:      '#b91c1c',
  },

  modalOverlay: {
    flex:            1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent:  'center',
    alignItems:      'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    width:           width * 0.9,
    borderRadius:    24,
    padding:         25,
  },
  modalTitle: {
    fontSize:     20,
    fontWeight:   '800',
    color:        '#1e293b',
    marginBottom: 4,
  },
  inputLabel: {
    fontSize:     13,
    fontWeight:   '600',
    color:        '#64748b',
    marginBottom: 12,
  },
  searchBox: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: '#f1f5f9',
    borderRadius:    12,
    paddingHorizontal: 12,
    height:          45,
    marginBottom:    8,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: '#1e293b' },

  productListContainer: { height: 200, marginVertical: 8 },
  centeredLoader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText:     { marginTop: 10, color: '#94a3b8', fontSize: 12 },
  emptyList:      { textAlign: 'center', marginTop: 30, color: '#94a3b8', fontSize: 14 },

  productItem: {
    flexDirection:     'row',
    alignItems:        'center',
    paddingVertical:   12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  selectedItem: {
    backgroundColor: '#eef2ff',
    borderRadius:    8,
    paddingHorizontal: 8,
  },
  productItemText:     { fontSize: 14, color: '#1e293b', fontWeight: '600' },
  productItemCategory: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  productItemPrice:    { fontSize: 14, fontWeight: '700', color: '#6366f1' },

  selectionPreview: {
    backgroundColor: '#f8fafc',
    padding:         12,
    borderRadius:    12,
    borderLeftWidth: 4,
    borderLeftColor: '#6366f1',
    marginBottom:    16,
    marginTop:       4,
  },
  previewLabel: { fontSize: 11, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 },
  previewValue: { fontSize: 14, fontWeight: '700', color: '#1e293b' },

  modalActions: {
    flexDirection:  'row',
    justifyContent: 'flex-end',
    alignItems:     'center',
    gap:            20,
  },
  confirmBtn: {
    backgroundColor: '#1e293b',
    paddingVertical:   12,
    paddingHorizontal: 20,
    borderRadius:    12,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    minWidth:        120,
  },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmBtnText:     { color: '#FFF', fontWeight: '700' },
  cancelLink:         { paddingVertical: 10 },
  cancelLinkText:     { color: '#94a3b8', fontWeight: '600' },

  fieldLabel: {
    fontSize:     13,
    fontWeight:   '600',
    color:        '#64748b',
    marginBottom: 6,
    marginTop:    4,
  },
  textInput: {
    backgroundColor:   '#f1f5f9',
    borderRadius:      12,
    paddingHorizontal: 14,
    paddingVertical:   12,
    fontSize:          15,
    color:             '#1e293b',
    marginBottom:      12,
  },
  dateTrigger: {
    flexDirection:     'row',
    alignItems:        'center',
    backgroundColor:   '#f1f5f9',
    borderRadius:      12,
    paddingHorizontal: 14,
    paddingVertical:   13,
    gap:               10,
    marginBottom:      4,
  },
  dateTriggerText: {
    fontSize:   15,
    color:      '#1e293b',
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});

export default ProductTransactionDetails;
