import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import {
  ArrowLeft,
  User,
  Phone,
  ShieldCheck,
  Calendar,
  Briefcase,
} from 'lucide-react-native';

const CustomerProfile = ({ route, navigation }) => {
  const { customer } = route.params;

  // Mock data for registration details
  const registrationInfo = {
    registeredBy: customer.added_by, // This is what you specifically asked for
    regDate: '2023-05-12',
    branch: 'Accra Main',
    lastUpdated: '2023-11-10',
  };

  const InfoRow = ({ icon: Icon, label, value, color = '#64748b' }) => (
    <View style={styles.infoRow}>
      <View style={[styles.iconBox, { backgroundColor: color + '10' }]}>
        <Icon size={20} color={color} />
      </View>
      <View style={styles.infoTextContainer}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft color="#0f172a" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Customer Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* PROFILE HEADER CARD */}
        <View style={styles.profileHeaderCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {customer.client_name.charAt(0)}
            </Text>
          </View>
          <Text style={styles.profileName}>{customer.client_phone}</Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  customer.status === 'Approved' ? '#ecfdf5' : '#fef2f2',
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: customer.status === 'Approved' ? '#10b981' : '#ef4444',
                },
              ]}
            >
              {customer.status}
            </Text>
          </View>
        </View>

        {/* BASIC INFORMATION SECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <View style={styles.card}>
            <InfoRow
              icon={User}
              label="Full Name"
              value={customer.client_name}
              color="#6366f1"
            />
            <View style={styles.divider} />
            <InfoRow
              icon={Phone}
              label="Phone Number"
              value={customer.client_phone}
              color="#10b981"
            />
            <View style={styles.divider} />
            <InfoRow
              icon={Briefcase}
              label="Network Provider"
              value={customer.network}
              color="#f59e0b"
            />
          </View>
        </View>

        {/* REGISTRATION DETAILS SECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Details</Text>
          <View style={styles.card}>
            {/* THIS IS THE "REGISTERED BY" PART */}
            <InfoRow
              icon={ShieldCheck}
              label="Registered By"
              value={registrationInfo.registeredBy}
              color="#0369a1"
            />
            <View style={styles.divider} />
            <InfoRow
              icon={Calendar}
              label="Registration Date"
              value={registrationInfo.regDate}
              color="#64748b"
            />
            <View style={styles.divider} />
            <InfoRow
              icon={Calendar}
              label="Branch Office"
              value={registrationInfo.branch}
              color="#64748b"
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('EditCustomer', { customer })}
        >
          <Text style={styles.editBtnText}>Edit Customer Info</Text>
        </TouchableOpacity>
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
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },

  profileHeaderCard: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },

  section: { marginTop: 25, paddingHorizontal: 20 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 5,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },

  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoTextContainer: { marginLeft: 15 },
  infoLabel: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  infoValue: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '700',
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginVertical: 5 },

  editBtn: {
    margin: 20,
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 40,
  },
  editBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default CustomerProfile;
