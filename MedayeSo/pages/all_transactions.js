import React, { useState, useContext, useEffect, useCallback } from 'react';
import Header from '../components/header';
import { ServiceApiData } from '../context/services/service_context_api';
import { ProductApiData } from '../context/product/product_context_api';
import { AuthApiData } from '../context/auth/auth_context_api';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  Search,
  Eye,
  Zap,
  Briefcase,
  Refrigerator,
  ChevronLeft,
} from 'lucide-react-native';

const CATEGORY_STYLES = {
  Service: { bg: '#e0f2fe', text: '#0369a1' },
  Product: { bg: '#dcfce7', text: '#15803d' },
};

const STATUS_STYLES = {
  Complete:  { bg: '#dcfce7', text: '#15803d' },
  Ongoing:   { bg: '#e0f2fe', text: '#0369a1' },
  Cancelled: { bg: '#fee2e2', text: '#b91c1c' },
  Active:    { bg: '#e0f2fe', text: '#0369a1' },
  Completed: { bg: '#dcfce7', text: '#15803d' },
};

const getStatusStyle = status =>
  STATUS_STYLES[status] ?? { bg: '#f1f5f9', text: '#64748b' };

const mergeAndSort = (serviceList, productList) => {
  const services = (serviceList || []).map(item => ({
    _key:      `srv-${item.id}`,
    category:  'Service',
    id:        item.id,
    name:      item.name,
    reference: item.reference ?? `SRV-${String(item.id).padStart(6, '0')}`,
    amount:    item.paid,
    type:      item.policy,
    date:      item.date,
    status:    item.status,
    phone:     item.phone,
    _raw:      item,
  }));

  const products = (productList || []).map(item => ({
    _key:      `prd-${item.id}`,
    category:  'Product',
    id:        item.id,
    name:      item.name,
    reference: item.reference ?? `PRD-${String(item.id).padStart(6, '0')}`,
    amount:    item.paid,
    type:      item.product,
    date:      item.date,
    status:    item.status,
    phone:     item.phone,
    _raw:      item,
  }));

  return [...services, ...products].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );
};

const TransactionCard = ({ item, onViewDetails }) => {
  const catStyle    = CATEGORY_STYLES[item.category];
  const statusStyle = getStatusStyle(item.status);
  const CategoryIcon = item.category === 'Service' ? Briefcase : Refrigerator;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardLeft}>
          <View style={[styles.catBadge, { backgroundColor: catStyle.bg }]}>
            <CategoryIcon color={catStyle.text} size={12} />
            <Text style={[styles.catText, { color: catStyle.text }]}>
              {item.category}
            </Text>
          </View>
          <Text style={styles.nameText}>{item.name}</Text>
          <Text style={styles.refText}>{item.reference}</Text>
        </View>

        <View style={styles.cardRight}>
          <Text style={styles.amountText}>GHS {item.amount.toLocaleString()}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.status}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={styles.typeLabel}>
            {item.category === 'Service' ? 'Service Type' : 'Product Type'}
          </Text>
          <Text style={styles.typeValue} numberOfLines={1} ellipsizeMode="tail">
            {item.type}
          </Text>
        </View>
        <View style={styles.cardBottomRight}>
          <Text style={styles.dateText}>{item.date}</Text>
          <TouchableOpacity style={styles.viewBtn} onPress={() => onViewDetails(item)}>
            <Eye size={14} color="#6366f1" />
            <Text style={styles.viewBtnText}>Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const AllTransactions = ({ navigation }) => {
  const {
    ProcessGetAllTransaction,
    transactions,
    loadingTransactions,
    ProcessTriggerDeductions,
  } = useContext(ServiceApiData);

  const { ProcessGetAllProductTransaction, productTransactions, productLoadingTrans } =
    useContext(ProductApiData);
  const { isStaff } = useContext(AuthApiData);

  const [merged, setMerged]           = useState([]);
  const [filtered, setFiltered]       = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat]     = useState('All');
  const [isDebiting, setIsDebiting]   = useState(false);

  const isLoading = loadingTransactions || productLoadingTrans;

  useEffect(() => {
    ProcessGetAllTransaction();
    ProcessGetAllProductTransaction();
  }, []);

  useEffect(() => {
    const list = mergeAndSort(transactions, productTransactions);
    setMerged(list);
    applyFilters(list, searchQuery, filterCat);
  }, [transactions, productTransactions]);

  const applyFilters = useCallback((list, query, cat) => {
    let result = list;

    if (cat !== 'All') {
      result = result.filter(item => item.category === cat);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        item =>
          item.name.toLowerCase().includes(q) ||
          item.reference.toLowerCase().includes(q) ||
          item.phone?.includes(query),
      );
    }

    setFiltered(result);
  }, []);

  const handleSearch = text => {
    setSearchQuery(text);
    applyFilters(merged, text, filterCat);
  };

  const handleFilterCat = cat => {
    setFilterCat(cat);
    applyFilters(merged, searchQuery, cat);
  };

  const handleViewDetails = item => {
    if (item.category === 'Service') {
      navigation.navigate('TransactionDetails', { client: item._raw });
    } else {
      navigation.navigate('ProductTransactionDetails', { client: item._raw });
    }
  };

  const handleManualDebit = () => {
    Alert.alert(
      'Manual Debit',
      'This will trigger deductions for all active plans and products that are due today. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Run Deductions',
          style: 'destructive',
          onPress: async () => {
            setIsDebiting(true);
            try {
              const result = await ProcessTriggerDeductions();
              if (result?.success) {
                const planCount    = result.plans?.processed ?? 0;
                const productCount = result.products?.processed ?? 0;
                Alert.alert(
                  'Deductions Complete',
                  `Plans processed: ${planCount}\nProducts processed: ${productCount}`,
                );
              } else {
                Alert.alert('No Dues', 'No active plans or products are due today.');
              }
            } catch {
              Alert.alert('Error', 'Failed to trigger deductions. Please try again.');
            } finally {
              setIsDebiting(false);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => (
    <TransactionCard item={item} onViewDetails={handleViewDetails} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft color="#334155" size={22} />
        </TouchableOpacity>
        <View style={styles.topBarCenter}>
          <Text style={styles.pageTitle}>All Transactions</Text>
          <Text style={styles.pageSubtitle}>{filtered.length} record(s)</Text>
        </View>
        {!isStaff && (
          <TouchableOpacity
            style={[styles.debitBtn, isDebiting && styles.debitBtnDisabled]}
            onPress={handleManualDebit}
            disabled={isDebiting}
          >
            {isDebiting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Zap color="#fff" size={14} />
                <Text style={styles.debitBtnText}>Manual Debit</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* SEARCH */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search color="#94a3b8" size={18} />
          <TextInput
            placeholder="Search by name, ref, or phone..."
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      {/* CATEGORY FILTER */}
      <View style={styles.filterRow}>
        {['All', 'Service', 'Product'].map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.filterBtn, filterCat === cat && styles.filterBtnActive]}
            onPress={() => handleFilterCat(cat)}
          >
            <Text
              style={[
                styles.filterBtnText,
                filterCat === cat && styles.filterBtnTextActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* LIST */}
      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#0369a1" />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderItem}
          keyExtractor={item => item._key}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={() => (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No transactions found.</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#f8fafc' },
  topBar: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: 16,
    paddingVertical:   12,
    backgroundColor:   '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn:            { padding: 4, marginRight: 8 },
  topBarCenter:       { flex: 1 },
  pageTitle:          { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  pageSubtitle:       { fontSize: 12, color: '#94a3b8', marginTop: 1 },
  debitBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical:    8,
    borderRadius:     10,
    gap:              4,
  },
  debitBtnDisabled:   { opacity: 0.6 },
  debitBtnText:       { color: '#fff', fontSize: 12, fontWeight: '700' },

  searchRow:          { paddingHorizontal: 16, paddingTop: 14 },
  searchBox: {
    flexDirection:  'row',
    alignItems:     'center',
    backgroundColor: '#fff',
    borderRadius:   12,
    paddingHorizontal: 14,
    height:         46,
    borderWidth:    1,
    borderColor:    '#e2e8f0',
  },
  searchInput:        { flex: 1, marginLeft: 8, fontSize: 14, color: '#0f172a' },

  filterRow: {
    flexDirection:  'row',
    paddingHorizontal: 16,
    paddingTop:     10,
    gap:            8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical:    7,
    borderRadius:      20,
    backgroundColor:   '#f1f5f9',
    borderWidth:       1,
    borderColor:       '#e2e8f0',
  },
  filterBtnActive:    { backgroundColor: '#0369a1', borderColor: '#0369a1' },
  filterBtnText:      { fontSize: 13, fontWeight: '600', color: '#64748b' },
  filterBtnTextActive:{ color: '#fff' },

  listContent:        { padding: 16, paddingTop: 12 },

  card: {
    backgroundColor: '#fff',
    borderRadius:    16,
    padding:         16,
    marginBottom:    12,
    borderWidth:     1,
    borderColor:     '#e2e8f0',
    elevation:       2,
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.05,
    shadowRadius:    6,
  },
  cardTop: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    marginBottom:   12,
  },
  cardLeft:           { flex: 1, marginRight: 12 },
  cardRight:          { alignItems: 'flex-end' },
  catBadge: {
    flexDirection:  'row',
    alignItems:     'center',
    alignSelf:      'flex-start',
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:   20,
    gap:            4,
    marginBottom:   6,
  },
  catText:            { fontSize: 11, fontWeight: '700' },
  nameText:           { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 2 },
  refText:            { fontSize: 12, color: '#94a3b8', fontFamily: 'monospace' },
  amountText:         { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 6 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical:   3,
    borderRadius:      20,
  },
  statusText:         { fontSize: 11, fontWeight: '700' },

  cardBottom: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop:     10,
  },
  typeLabel:          { fontSize: 11, color: '#94a3b8', fontWeight: '600', marginBottom: 2 },
  typeValue:          { fontSize: 13, color: '#334155', fontWeight: '600' },
  cardBottomRight:    { alignItems: 'flex-end', gap: 6 },
  dateText:           { fontSize: 12, color: '#94a3b8' },
  viewBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            4,
    backgroundColor: '#f0f0ff',
    paddingHorizontal: 10,
    paddingVertical:    5,
    borderRadius:   8,
  },
  viewBtnText:        { fontSize: 12, color: '#6366f1', fontWeight: '700' },

  loadingBox:         { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  loadingText:        { marginTop: 12, color: '#94a3b8', fontSize: 14 },
  emptyBox:           { paddingTop: 60, alignItems: 'center' },
  emptyText:          { color: '#94a3b8', fontSize: 14 },
});

export default AllTransactions;
