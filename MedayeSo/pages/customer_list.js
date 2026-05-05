import React, { useState, useContext, useEffect } from 'react';
import Header from '../components/header';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  TextInput,
  ActivityIndicator,
  RefreshControl, // Added for pull-to-refresh
} from 'react-native';
// Added Trash2 to imports
import {
  ArrowLeft,
  Eye,
  UserX,
  Trash2,
  Search,
  Filter,
} from 'lucide-react-native';
import { InitiateApiData } from '../context/initiate/initiate_context_api';
import { AuthApiData } from '../context/auth/auth_context_api';

const CustomerList = ({ navigation }) => {
  // 1. Destructure 'users' (real data) from context
  const { ProcessGetAllUsers, ProcessDeleteUser, users, loading } =
    useContext(InitiateApiData);
  const { isStaff } = useContext(AuthApiData);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // 2. Fetch data on mount
  useEffect(() => {
    ProcessGetAllUsers();
  }, []);

  // 3. Sync filteredCustomers whenever the context 'users' update
  useEffect(() => {
    if (users) {
      setFilteredCustomers(users);
    }
  }, [users]);

  // 4. Update Search Logic for real database fields
  const handleSearch = text => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFilteredCustomers(users);
    } else {
      const filteredData = users.filter(item => {
        // Match against real DB fields: client_name and client_phone
        const itemData = `${item.client_name?.toLowerCase()} ${
          item.client_phone
        }`;
        const textData = text.toLowerCase();
        return itemData.includes(textData);
      });
      setFilteredCustomers(filteredData);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await ProcessGetAllUsers();
    setRefreshing(false);
  };

  const getStatusStyle = status => {
    const s = status?.toLowerCase();
    if (s === 'active' || s === 'approved')
      return { color: '#10b981', bg: '#ecfdf5' };
    if (s === 'deactivated' || s === 'reject')
      return { color: '#ef4444', bg: '#fef2f2' };
    if (s?.includes('pending')) return { color: '#f59e0b', bg: '#fffbeb' };
    return { color: '#64748b', bg: '#f1f5f9' };
  };

  // Updated to handle both action types
  const handleAction = (id, name, isApproved) => {
    if (isApproved) {
      // Logic for Deactivating an Approved user
      Alert.alert(
        'Deactivate Customer',
        `Are you sure you want to deactivate approved customer ${name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Deactivate',
            style: 'destructive',
            // Call your deactivate API here
            onPress: () => console.log(`Api Call: Deactivating ${id}`),
          },
        ],
      );
    } else {
      // Logic for Deleting a non-approved user
      Alert.alert(
        'Delete Record',
        `Are you sure you want to permanently delete the record for ${name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            // Call your delete API here
            onPress: () => ProcessDeleteUser(id),
          },
        ],
      );
    }
  };

  const renderItem = ({ item }) => {
    const statusStyle = getStatusStyle(item.status);

    // Check if status is approved (case-insensitive)
    const isApproved =
      item.status?.toLowerCase() === 'approved' ||
      item.status?.toLowerCase() === 'active';

    return (
      <View style={styles.tableRow}>
        <Text style={[styles.column, { width: 140 }]} numberOfLines={1}>
          {item.client_name}
        </Text>
        <Text style={[styles.column, { width: 110 }]}>{item.client_phone}</Text>
        <View style={[styles.column, { width: 100 }]}>
          <View
            style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}
          >
            <Text style={[styles.statusText, { color: statusStyle.color }]}>
              {item.status?.toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={[styles.column, styles.actionColumn, { width: 100 }]}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigation.navigate('CustomerProfile', { customer: item })
            }
          >
            <Eye size={18} color="#0369a1" />
          </TouchableOpacity>

          {/* Deactivate/Delete — hidden for Staff (role 2) */}
          {!isStaff && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isApproved ? '#fff1f2' : '#f1f5f9',
                  borderColor: isApproved ? '#fecdd3' : '#e2e8f0',
                },
              ]}
              onPress={() => handleAction(item.id, item.client_name, isApproved)}
            >
              {isApproved ? (
                <UserX size={18} color="#ef4444" />
              ) : (
                <Trash2 size={18} color="#64748b" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Customers</Text>
        <TouchableOpacity>
          <Filter color="#0f172a" size={22} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Search color="#94a3b8" size={20} />
          <TextInput
            placeholder="Search by name or phone..."
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      {loading && !refreshing ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#0369a1" />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
            <View style={styles.tableHeader}>
              <Text style={[styles.headerLabel, { width: 140 }]}>Name</Text>
              <Text style={[styles.headerLabel, { width: 110 }]}>Phone</Text>
              <Text style={[styles.headerLabel, { width: 100 }]}>Status</Text>
              <Text
                style={[
                  styles.headerLabel,
                  { width: 100, textAlign: 'center' },
                ]}
              >
                Actions
              </Text>
            </View>

            <FlatList
              data={filteredCustomers}
              renderItem={renderItem}
              keyExtractor={item => item.id.toString()}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              ListEmptyComponent={() => (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    {searchQuery
                      ? `No results for "${searchQuery}"`
                      : 'No customers found.'}
                  </Text>
                </View>
              )}
            />
          </View>
        </ScrollView>
      )}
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
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },

  // Search Styles
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 45,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: '#0f172a',
  },

  // Table Styles
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  headerLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  column: { fontSize: 14, color: '#334155', fontWeight: '500' },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: 12, fontWeight: '700' },
  actionColumn: { flexDirection: 'row', justifyContent: 'center', gap: 15 },
  actionBtn: {
    padding: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listContent: { paddingBottom: 20 },
  emptyContainer: { padding: 40, alignItems: 'center', width: 450 },
  emptyText: { color: '#94a3b8', fontSize: 15 },
});

export default CustomerList;
