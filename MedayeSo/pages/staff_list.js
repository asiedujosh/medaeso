import React, { useState, useContext, useEffect } from 'react';
import { StaffApiData } from '../context/staff/staff_context_api';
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
  RefreshControl,
} from 'react-native';
import {
  ArrowLeft,
  UserX,
  Search,
  ShieldCheck,
  Calendar,
  Eye,
} from 'lucide-react-native';

const StaffList = ({ navigation }) => {
  // 1. Destructure from Context
  const { ProcessGetAllStaff, staff, loading } = useContext(StaffApiData);

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // 2. Fetch data on mount
  useEffect(() => {
    ProcessGetAllStaff();
  }, []);

  // 3. Keep filtered list in sync with context data
  useEffect(() => {
    if (staff) {
      setFilteredStaff(staff);
    }
  }, [staff]);

  // 4. Update Search Logic for real fields
  const handleSearch = text => {
    setSearchQuery(text);
    if (text.trim() === '') {
      setFilteredStaff(staff);
    } else {
      const filteredData = staff.filter(item => {
        const itemData = `${item.user_name?.toLowerCase()} ${
          item.phone_number
        }`;
        const textData = text.toLowerCase();
        return itemData.includes(textData);
      });
      setFilteredStaff(filteredData);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await ProcessGetAllStaff();
    setRefreshing(false);
  };

  const handleDeactivate = (id, name) => {
    Alert.alert(
      'Confirm Deactivation',
      `Are you sure you want to remove access for ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: () => {
            // Call your context deactivation method here
            console.log('Deactivating ID:', id);
            Alert.alert('Success', 'Staff member deactivated.');
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.tableRow}>
      <View style={[styles.column, { width: 100 }]}>
        {/* Formatting date from Laravel (Y-m-d H:i) to a simpler view */}
        <Text style={styles.dateText}>
          {item.created_at?.split('T')[0] || 'N/A'}
        </Text>
      </View>
      <Text
        style={[styles.column, { width: 140, fontWeight: '700' }]}
        numberOfLines={1}
      >
        {item.user_name}
      </Text>
      <Text style={[styles.column, { width: 110 }]}>{item.phone_number}</Text>
      <View style={[styles.column, { width: 90 }]}>
        <View
          style={[
            styles.statusBadge,
            item.status?.toLowerCase() === 'active'
              ? styles.bgActive
              : styles.bgInactive,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              item.status?.toLowerCase() === 'active'
                ? styles.textActive
                : styles.textInactive,
            ]}
          >
            {item.status}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.column,
          {
            width: 120,
            flexDirection: 'row',
            gap: 10,
            justifyContent: 'center',
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.deactivateBtn,
            { backgroundColor: '#f0f9ff', borderColor: '#bae6fd' },
          ]}
          onPress={() =>
            navigation.navigate('StaffInfo', { staffMember: item })
          }
        >
          <Eye size={18} color="#0369a1" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deactivateBtn}
          onPress={() => handleDeactivate(item.id, item.user_name)}
        >
          <UserX size={18} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <ShieldCheck color="#6366f1" size={20} />
          <Text style={styles.headerTitle}>Staff Management</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <Search color="#94a3b8" size={18} />
          <TextInput
            placeholder="Search staff..."
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      {loading && !refreshing ? (
        <View
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
        >
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
            <View style={styles.tableHeader}>
              <View
                style={[
                  styles.headerLabel,
                  {
                    width: 100,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  },
                ]}
              >
                <Calendar size={12} color="#64748b" />
                <Text style={styles.labelText}>DATE</Text>
              </View>
              <Text style={[styles.labelText, { width: 140 }]}>STAFF NAME</Text>
              <Text style={[styles.labelText, { width: 110 }]}>PHONE</Text>
              <Text style={[styles.labelText, { width: 90 }]}>STATUS</Text>
              <Text
                style={[styles.labelText, { width: 120, textAlign: 'center' }]}
              >
                ACTION
              </Text>
            </View>

            <FlatList
              data={filteredStaff}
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
                      : 'No staff records found.'}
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

// ... keep your existing styles ...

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
  headerTitleContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },

  searchSection: {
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
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#0f172a' },

  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  labelText: { fontSize: 11, fontWeight: '800', color: '#64748b' },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  column: { fontSize: 14, color: '#334155' },
  dateText: { fontSize: 12, color: '#64748b', fontWeight: '600' },

  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  bgActive: { backgroundColor: '#dcfce7' },
  textActive: { color: '#15803d' },
  bgInactive: { backgroundColor: '#f1f5f9' },
  textInactive: { color: '#64748b' },

  deactivateBtn: {
    padding: 8,
    backgroundColor: '#fff1f2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  listContent: { paddingBottom: 20 },
  emptyContainer: { padding: 50, alignItems: 'center', width: 520 },
  emptyText: { color: '#94a3b8' },
});

export default StaffList;
