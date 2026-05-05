import React, { useState, useContext, useEffect } from 'react';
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
  ScrollView,
  Dimensions,
  TextInput,
} from 'react-native';
import { Eye, TrendingUp, Search } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const dummyTransactions = [
  {
    id: '1',
    name: 'Kwame Mensah',
    product: 'Nasco Fridge',
    phone: '0244123456',
    paid: 1200,
    remaining: 3800,
    total: 5000,
    date: '2023-10-25',
    nextDate: '2023-11-25',
    status: 'Ongoing',
    progress: 0.24,
  },
  {
    id: '2',
    name: 'Abena Selorm',
    product: 'Air Condition',
    phone: '0505987654',
    paid: 2000,
    remaining: 0,
    total: 2000,
    date: '2023-10-26',
    nextDate: 'Finished',
    status: 'Complete',
    progress: 1.0,
  },
  {
    id: '3',
    name: 'John Dumelo',
    product: 'Pressure Cooker',
    phone: '0244111222',
    paid: 100,
    remaining: 900,
    total: 1000,
    date: '2023-10-26',
    nextDate: 'N/A',
    status: 'Cancelled',
    progress: 0.1,
  },
];

const ProductTransactionView = ({ navigation }) => {
  // 1. Pull data directly from Context
  // const { ProcessGetAllTransaction, transactions, stats, loadingTransactions } =
  //   useContext(ServiceApiData);
  const {
    ProcessGetAllProductTransaction,
    productTransactions,
    productStats,
    productLoadingTrans,
  } = useContext(ProductApiData);
  const { isStaff } = useContext(AuthApiData);
  const [period, setPeriod] = useState('Day');
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTransactions, setFilteredTransactions] = useState([]);

  // 2. Fetch on mount
  useEffect(() => {
    ProcessGetAllProductTransaction();
  }, []);

  const sortDesc = arr =>
    [...(arr || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

  // 3. Keep filtered list in sync with context data, newest first
  useEffect(() => {
    setFilteredTransactions(sortDesc(productTransactions));
  }, [productTransactions]);

  const handleSearch = text => {
    setSearchQuery(text);
    if (text.trim() === '') {
      setFilteredTransactions(sortDesc(productTransactions));
    } else {
      const filtered = productTransactions.filter(
        item =>
          item.name.toLowerCase().includes(text.toLowerCase()) ||
          item.phone.includes(text),
      );
      setFilteredTransactions(sortDesc(filtered));
    }
  };

  const getStats = () => {
    if (!productStats) return { amount: 'GHS 0.00', growth: '0%' };
    return productStats[period] || { amount: 'GHS 0.00', growth: '0%' };
  };

  const getStatusStyle = status => {
    switch (status) {
      case 'Complete':
        return { bg: '#dcfce7', text: '#15803d' };
      case 'Ongoing':
        return { bg: '#e0f2fe', text: '#0369a1' };
      case 'Cancelled':
        return { bg: '#fee2e2', text: '#b91c1c' };
      default:
        return { bg: '#f1f5f9', text: '#64748b' };
    }
  };

  const renderItem = ({ item }) => {
    const statusStyle = getStatusStyle(item.status);
    return (
      <View style={styles.tableRow}>
        <View style={[styles.column, { width: 140 }]}>
          <Text style={styles.clientName}>{item.name}</Text>
          <Text style={styles.phoneSubText}>{item.phone}</Text>
        </View>

        <View style={[styles.column, { width: 100 }]}>
          <Text style={styles.policyText}>{item.product}</Text>
        </View>

        <View style={[styles.column, { width: 100 }]}>
          <View
            style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}
          >
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={[styles.column, { width: 120 }]}>
          <Text style={styles.progressLabel}>
            {(item.progress * 100).toFixed(0)}%
          </Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${item.progress * 100}%`,
                  backgroundColor: statusStyle.text,
                },
              ]}
            />
          </View>
        </View>

        <Text style={[styles.column, { width: 100, fontWeight: '700' }]}>
          GHS {item.paid}
        </Text>
        <Text style={[styles.column, { width: 100 }]}>
          GHS {item.remaining}
        </Text>
        <Text style={[styles.column, { width: 100 }]}>{item.date}</Text>
        <Text
          style={[
            styles.column,
            { width: 120, color: '#6366f1', fontWeight: '600' },
          ]}
        >
          {item.nextDate}
        </Text>

        <TouchableOpacity
          style={[styles.column, styles.viewBtn, { width: 60 }]}
          onPress={() =>
            navigation.navigate('ProductTransactionDetails', { client: item })
          }
        >
          <Eye size={18} color="#6366f1" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* SUMMARY SECTION — hidden for Staff */}
        {!isStaff && <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View>
              <Text style={styles.summaryLabel}>Total Revenue ({period})</Text>
              <Text style={styles.summaryAmount}>{getStats().amount}</Text>
            </View>
            <View style={styles.growthBadge}>
              <TrendingUp size={14} color="#10b981" />
              <Text style={styles.growthText}>{getStats().growth}</Text>
            </View>
          </View>
          <View style={styles.selectorContainer}>
            {['Day', 'Week', 'Month'].map(p => (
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
          <View style={styles.graphContainer}>
            {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
              <View
                key={i}
                style={[
                  styles.graphBar,
                  {
                    height: h,
                    backgroundColor: i === 3 ? '#3b82f6' : '#e2e8f0',
                  },
                ]}
              />
            ))}
          </View>
        </View>}

        {/* SEARCH BAR */}
        <View style={styles.searchSection}>
          <View style={styles.searchBox}>
            <Search color="#94a3b8" size={20} />
            <TextInput
              placeholder="Search by client or phone..."
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={handleSearch}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {/* TRANSACTION TABLE - YOUR REQUESTED STRUCTURE */}
        <View style={styles.tableSection}>
          <Text style={styles.sectionTitle}>Product Transactions</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View>
              <View style={styles.tableHeader}>
                <Text style={[styles.headerLabel, { width: 140 }]}>
                  Client / Phone
                </Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>
                  Product
                </Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>Status</Text>
                <Text style={[styles.headerLabel, { width: 120 }]}>
                  Progress
                </Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>Paid</Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>
                  Remaining
                </Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>Date</Text>
                <Text style={[styles.headerLabel, { width: 120 }]}>
                  Next Deduction
                </Text>
                <Text style={[styles.headerLabel, { width: 60 }]}>View</Text>
              </View>

              <FlatList
                data={filteredTransactions}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                ListEmptyComponent={() => (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>
                      No transactions found for "{searchQuery}"
                    </Text>
                  </View>
                )}
              />
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  summaryCard: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 24,
    padding: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryLabel: { color: '#64748b', fontSize: 14, fontWeight: '600' },
  summaryAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    marginTop: 4,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  growthText: { color: '#10b981', fontWeight: 'bold', fontSize: 12 },
  selectorContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
    marginTop: 20,
  },
  selectorBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  selectorActive: { backgroundColor: '#fff', elevation: 2 },
  selectorText: { color: '#64748b', fontWeight: '700', fontSize: 13 },
  selectorTextActive: { color: '#0f172a' },
  graphContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 100,
    marginTop: 20,
    paddingHorizontal: 10,
  },
  graphBar: { width: 30, borderRadius: 6 },

  searchSection: { paddingHorizontal: 20, marginBottom: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: '#0f172a' },

  tableSection: { marginTop: 10 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginLeft: 20,
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },

  column: { fontSize: 14, color: '#334155' },
  clientName: { fontWeight: '700', color: '#0f172a', fontSize: 14 },
  phoneSubText: { fontSize: 12, color: '#94a3b8' },
  policyText: { fontSize: 14, color: '#334155', fontWeight: '500' },

  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 4,
  },
  progressBarBg: {
    height: 6,
    width: 80,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: { height: '100%', borderRadius: 3 },

  viewBtn: { alignItems: 'center', justifyContent: 'center' },
  emptyBox: { width: 840, padding: 40, alignItems: 'center' },
  emptyText: { color: '#94a3b8', fontSize: 14 },
});

export default ProductTransactionView;
