import React, { useState, useEffect, useContext } from 'react';
import Header from '../components/header';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ServiceApiData } from '../context/services/service_context_api';
import { PackageApiData } from '../context/package/package_context_api';
import { InitiateApiData } from '../context/initiate/initiate_context_api';
import { Search, User } from 'lucide-react-native';

const SavingsForm = ({ route }) => {
  const { users, ProcessGetAllUsers, loading } = useContext(InitiateApiData);
  const { ProcessCreatePlan } = useContext(ServiceApiData);
  const { packageList } = useContext(PackageApiData);
  const { title } = route.params;

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const [form, setForm] = useState({
    clientId: '',
    fullName: '',
    duration: '3 months',
    phone: '',
    momoNumber: '',
    goalAmount: '',
    plan: 'Daily',
    deductionMethod: 'momo_auto',
  });

  const [calculatedDeduction, setCalculatedDeduction] = useState(0);
  const [totalInstallments, setTotalInstallments] = useState(0);

  useEffect(() => {
    ProcessGetAllUsers();
  }, []);

  const handleSearch = text => {
    setSearchQuery(text);
    if (text.length > 1) {
      const filtered = users.filter(user => {
        const matchesSearch =
          user.client_name?.toLowerCase().includes(text.toLowerCase()) ||
          user.client_phone?.includes(text);
        const isApproved = user.status?.toLowerCase() === 'approved';
        return matchesSearch && isApproved;
      });
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const selectCustomer = customer => {
    setForm({
      ...form,
      clientId: customer.id,
      fullName: customer.client_name,
      phone: customer.client_phone,
      momoNumber: customer.client_phone,
    });
    setSearchQuery('');
    setSuggestions([]);
  };

  useEffect(() => {
    const durationMap = {
      '3 months': 90,
      '6 months': 180,
      '9 months': 270,
      '1 year': 365,
      '2 years': 730,
    };
    let totalDays = durationMap[form.duration];
    let count =
      form.plan === 'Daily'
        ? totalDays
        : form.plan === 'Weekly'
        ? Math.floor(totalDays / 7)
        : Math.floor(totalDays / 30);
    setTotalInstallments(count);

    if (form.goalAmount && count > 0) {
      setCalculatedDeduction((Number(form.goalAmount) / count).toFixed(2));
    } else {
      setCalculatedDeduction(0);
    }
  }, [form.duration, form.plan, form.goalAmount]);

  const durations = ['3 months', '6 months', '9 months', '1 year', '2 years'];
  const plans = ['Daily', 'Weekly', 'Monthly'];

  const handleSubmit = async () => {
    if (!form.clientId || !form.momoNumber || !form.goalAmount) {
      alert('Please select a customer and enter a goal.');
      return;
    }

    const payload = {
      clientId: form.clientId,
      investment_name: title,
      phone: form.phone,
      momoNumber: form.momoNumber,
      goalAmount: finalTotal,
      installmentAmount: Number(calculatedDeduction),
      duration: form.duration,
      planType: form.plan,
      deductionMethod: 'momo_auto',
    };

    setIsLoading(true);
    try {
      const response = await ProcessCreatePlan(payload);
      if (response) {
        alert('Plan Created Successfully — deduction is ongoing. Check status for payment.');
      } else {
        alert('Something went wrong, please try again.');
      }
    } catch {
      alert('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 1. FIND THE CHARGE FOR THE CURRENT PACKAGE
  // Assuming 'title' matches the package name in your packageList
  const currentPackage = packageList?.find(
    pkg => pkg.package_name.toLowerCase() == title.toLowerCase(),
  );
  const chargeAmount = currentPackage ? Number(currentPackage.amount) : 0;

  // 2. CALCULATE TOTALS
  const goal = Number(form.goalAmount) || 0;
  const finalTotal = goal + chargeAmount;

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.header}>{title}</Text>
        <Text style={styles.subHeader}>
          Select an approved client to begin.
        </Text>

        <View style={styles.searchWrapper}>
          <Text style={styles.label}>Search Approved Clients</Text>
          <View style={styles.searchBox}>
            {loading ? (
              <ActivityIndicator size="small" color="#6200EE" />
            ) : (
              <Search size={18} color="#6200EE" />
            )}
            <TextInput
              style={styles.searchInput}
              placeholder="Type client name or phone..."
              value={searchQuery}
              onChangeText={handleSearch}
            />
          </View>

          {suggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              {suggestions.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.suggestionItem}
                  onPress={() => selectCustomer(item)}
                >
                  <User size={16} color="#666" />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.sugName}>{item.client_name}</Text>
                    <Text style={styles.sugPhone}>
                      {item.client_phone} • {item.status}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={[styles.input, styles.readonlyInput]}
            value={form.fullName}
            editable={false}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Goal (GHS)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="5000"
              value={form.goalAmount}
              onChangeText={val => setForm({ ...form, goalAmount: val })}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>Payment ({form.plan})</Text>
            <TextInput
              style={[styles.input, styles.readonlyInput]}
              value={`GHS ${calculatedDeduction}`}
              editable={false}
            />
          </View>
        </View>

        <View style={styles.momoSection}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>MoMo Number (to be debited)</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              value={form.momoNumber}
              onChangeText={val => setForm({ ...form, momoNumber: val })}
            />
          </View>
        </View>

        <Text style={styles.label}>Duration</Text>
        <View style={styles.chipContainer}>
          {durations.map(d => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, form.duration === d && styles.chipActive]}
              onPress={() => setForm({ ...form, duration: d })}
            >
              <Text
                style={[
                  styles.chipText,
                  form.duration === d && styles.chipTextActive,
                ]}
              >
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Payment Plan</Text>
        <View style={styles.chipContainer}>
          {plans.map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.chip, form.plan === p && styles.chipActive]}
              onPress={() => setForm({ ...form, plan: p })}
            >
              <Text
                style={[
                  styles.chipText,
                  form.plan === p && styles.chipTextActive,
                ]}
              >
                {p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Final Summary</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Mode:</Text>
            <Text style={styles.boldText}>Automatic (MoMo)</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Installments:</Text>
            <Text style={styles.boldText}>{totalInstallments} payments</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Goal Amount:</Text>
            <Text style={styles.boldText}>GHS {goal.toFixed(2)}</Text>
          </View>

          {/* New Service Charge Row */}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Service Charge:</Text>
            <Text style={styles.boldText}>GHS {chargeAmount.toFixed(2)}</Text>
          </View>

          <View style={styles.divider} />

          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total to pay:</Text>
            <Text style={styles.totalValue}>GHS {finalTotal.toFixed(2)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Text style={styles.submitBtnText}>Start Saving Plan</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  scrollContent: { padding: 20 },
  header: { fontSize: 26, fontWeight: '800', color: '#1A1A1A' },
  subHeader: { fontSize: 15, color: '#666', marginBottom: 20 },
  searchWrapper: { marginBottom: 20, zIndex: 100 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#6200EE',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 45,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15 },
  suggestionBox: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    marginTop: 5,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  sugName: { fontWeight: 'bold', color: '#333' },
  sugPhone: { fontSize: 12, color: '#666' },
  inputGroup: { marginBottom: 15 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#444',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  readonlyInput: {
    backgroundColor: '#F0F0F0',
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  momoSection: {
    backgroundColor: '#F0EEFF',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D1C4E9',
  },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 15 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: '#E0E0E0',
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: '#6200EE' },
  chipText: { color: '#555', fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: '#FFF' },
  summaryCard: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#6200EE',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  totalRow: {
    marginTop: 10,
    borderTopWidth: 1,
    borderColor: '#eee',
    paddingTop: 10,
  },
  boldText: { fontWeight: '700' },
  totalLabel: { fontSize: 14, fontWeight: 'bold' },
  totalValue: { fontSize: 18, fontWeight: '900', color: '#2E7D32' },
  submitBtn: {
    backgroundColor: '#6200EE',
    padding: 16,
    alignItems: 'center',
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 40,
  },
  submitBtnText:     { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  submitBtnDisabled: { opacity: 0.6 },
});

export default SavingsForm;
