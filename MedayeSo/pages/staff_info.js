import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { ArrowLeft, Phone, Shield, Users } from 'lucide-react-native';

const StaffInfo = ({ route, navigation }) => {
  // Get staffMember passed from StaffList
  const { staffMember } = route.params;

  // Access the real clients array from the staffMember object
  const registeredClients = staffMember.clients || [];

  const renderClientItem = ({ item }) => (
    <View style={styles.tableRow}>
      <Text style={[styles.column, { width: 150, fontWeight: '600' }]}>
        {item.client_name}
      </Text>
      <Text style={[styles.column, { width: 120 }]}>{item.phone}</Text>
      <Text
        style={[styles.column, { width: 100, color: '#94a3b8', fontSize: 12 }]}
      >
        {item.date}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Staff Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* STAFF PROFILE CARD */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {staffMember.user_name?.charAt(0).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.staffName}>{staffMember.user_name}</Text>

          <View style={styles.badgeRow}>
            <View style={styles.privilegeBadge}>
              <Shield size={12} color="#6366f1" />
              <Text style={styles.privilegeText}>
                {staffMember.role === 1 ? 'System Admin' : 'Staff'}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                staffMember.status?.toLowerCase() === 'active'
                  ? styles.bgActive
                  : styles.bgInactive,
              ]}
            >
              <Text
                style={
                  staffMember.status?.toLowerCase() === 'active'
                    ? styles.textActive
                    : styles.textInactive
                }
              >
                {staffMember.status?.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.contactRow}>
            <Phone size={16} color="#64748b" />
            <Text style={styles.contactText}>{staffMember.phone_number}</Text>
          </View>
        </View>

        {/* STATISTICS SECTION */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Users size={24} color="#6366f1" />
            <Text style={styles.statNumber}>
              {staffMember.total_clients || 0}
            </Text>
            <Text style={styles.statLabel}>Total Clients Registered</Text>
          </View>
        </View>

        {/* CLIENTS TABLE SECTION */}
        <View style={styles.tableSection}>
          <Text style={styles.sectionTitle}>Registered Clients List</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.tableContainer}>
              <View style={styles.tableHeader}>
                <Text style={[styles.headerLabel, { width: 150 }]}>
                  CLIENT NAME
                </Text>
                <Text style={[styles.headerLabel, { width: 120 }]}>PHONE</Text>
                <Text style={[styles.headerLabel, { width: 100 }]}>
                  REG. DATE
                </Text>
              </View>

              <FlatList
                data={registeredClients}
                renderItem={renderClientItem}
                keyExtractor={item => item.id.toString()}
                scrollEnabled={false} // Since it's inside a ScrollView
                ListEmptyComponent={() => (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: '#94a3b8' }}>
                      No clients registered yet.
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },

  profileCard: {
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  staffName: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  badgeRow: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 15 },
  privilegeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  privilegeText: { fontSize: 12, color: '#4338ca', fontWeight: '700' },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contactText: { color: '#64748b', fontSize: 15, fontWeight: '500' },

  statsContainer: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statBox: {
    backgroundColor: '#fff',
    width: '100%',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    marginVertical: 5,
  },
  statLabel: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },

  tableSection: { marginTop: 10, paddingHorizontal: 20 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 15,
  },
  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerLabel: { fontSize: 11, fontWeight: '800', color: '#64748b' },
  tableRow: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    alignItems: 'center',
  },
  column: { fontSize: 14, color: '#334155' },

  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20 },
  bgActive: { backgroundColor: '#dcfce7' },
  textActive: { color: '#15803d', fontSize: 11, fontWeight: '700' },
  bgInactive: { backgroundColor: '#f1f5f9' },
  textInactive: { color: '#64748b', fontSize: 11, fontWeight: '700' },
});

export default StaffInfo;
