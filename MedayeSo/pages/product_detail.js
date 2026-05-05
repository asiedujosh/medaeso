import React, { useState, useEffect, useContext } from 'react';
import { InitiateApiData } from '../context/initiate/initiate_context_api';
import { ProductApiData } from '../context/product/product_context_api';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import {
  ChevronLeft,
  Search,
  CreditCard,
  Calendar,
  X,
  Check,
} from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

const ProductDetail = ({ route, navigation }) => {
  const { users, ProcessGetAllUsers } = useContext(InitiateApiData);
  const { ProcessStartProductTransaction } = useContext(ProductApiData);
  const { product } = route.params;

  const [userList, setUserList] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isImageModalVisible, setImageModalVisible] = useState(false);

  const [isOneTimePayment, setIsOneTimePayment] = useState(false);

  const [form, setForm] = useState({
    clientId: null,
    clientName: '',
    phone: '',
    frequency: 'Daily',
    durationValue: '1',
  });
  const [installmentAmount, setInstallmentAmount] = useState(0);

  const handleCustomerSearch = text => {
    setCustomerSearch(text);
    if (text.length > 1) {
      const filtered = userList.filter(
        c =>
          c.name.toLowerCase().includes(text.toLowerCase()) ||
          c.phone.includes(text),
      );
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const selectCustomer = customer => {
    setForm({
      ...form,
      clientId: customer.id,
      clientName: customer.name,
      phone: customer.phone,
    });
    setCustomerSearch('');
    setSuggestions([]);
  };

  useEffect(() => {
    ProcessGetAllUsers();
  }, []);

  useEffect(() => {
    let newData = users.map(item => ({
      id: item.id,
      name: item.client_name,
      phone: item.client_phone,
    }));
    setUserList(newData);
  }, [users]);

  useEffect(() => {
    if (isOneTimePayment) {
      setInstallmentAmount(product.price);
    } else {
      const duration = parseInt(form.durationValue) || 1;
      const amount = product.hp_price / duration;
      setInstallmentAmount(amount.toFixed(2));
    }
  }, [form.durationValue, product.price, product.hp_price, isOneTimePayment]);

  const handleConfirmPlan = async () => {
    if (!form.clientName) {
      Alert.alert('Missing Info', 'Please select a customer first.');
      return;
    }

    const submissionData = {
      client_id: form.clientId,
      product_id: product.id,
      product_amount: product.price,
      charges: 0, // Defaulting to 0
      goal_amount: isOneTimePayment ? product.price : product.hp_price,
      installment_amount: parseFloat(installmentAmount),
      duration: isOneTimePayment ? '1' : form.durationValue,
      plan_type: form.frequency.toLowerCase(),
      transaction_type: isOneTimePayment ? 'Outright' : 'HP',
      status: 'active',
    };

    console.log('Final Submission JSON:', submissionData);

    const message = isOneTimePayment
      ? `One-time payment of GHS ${installmentAmount} confirmed for ${form.clientName}.`
      : `Plan confirmed for ${form.clientName}. GHS ${installmentAmount} to be paid ${form.frequency}.`;

    let response = await ProcessStartProductTransaction(submissionData);
    if (response) {
      Alert.alert('Success', message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } else {
      Alert.alert('Fail', 'Something went wrong try again later');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Modal
        visible={isImageModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.fullImageContainer}>
          <TouchableOpacity
            style={styles.closeImageBtn}
            onPress={() => setImageModalVisible(false)}
          >
            <X size={30} color="#FFF" />
          </TouchableOpacity>
          <Image
            source={{ uri: product.image }}
            style={styles.fullImage}
            resizeMode="contain"
          />
        </View>
      </Modal>

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <ChevronLeft size={28} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product Details</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setImageModalVisible(true)}
        >
          <Image source={{ uri: product.image }} style={styles.productImg} />
        </TouchableOpacity>

        <View style={styles.contentCard}>
          <Text style={styles.catTag}>{product.category}</Text>
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.productPrice}>
            GHS {product.price} - {product.hp_price}(Hp)
          </Text>

          <Text style={styles.sectionLabel}>Description</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Setup Payment Plan</Text>

          <TouchableOpacity
            style={styles.checkboxWrapper}
            onPress={() => setIsOneTimePayment(!isOneTimePayment)}
          >
            <View
              style={[
                styles.checkbox,
                isOneTimePayment && styles.checkboxChecked,
              ]}
            >
              {isOneTimePayment && <Check size={16} color="#FFF" />}
            </View>
            <Text style={styles.checkboxLabel}>
              This is a One-Time Outright Payment
            </Text>
          </TouchableOpacity>

          <Text style={styles.inputLabel}>Search Customer</Text>
          <View style={styles.searchContainer}>
            <Search size={18} color="#6366f1" />
            <TextInput
              placeholder="Start typing name or phone..."
              style={styles.searchInput}
              value={customerSearch}
              onChangeText={handleCustomerSearch}
            />
          </View>

          {suggestions.length > 0 && (
            <View style={styles.suggestionBox}>
              {suggestions.map(c => (
                <TouchableOpacity
                  key={c.id}
                  style={styles.suggestionItem}
                  onPress={() => selectCustomer(c)}
                >
                  <Text style={styles.suggestionText}>
                    {c.name} • {c.phone}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.row}>
            <View style={[styles.inputGroup, { marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Client Name</Text>
              <TextInput
                value={form.clientName}
                style={styles.readOnlyInput}
                editable={false}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone</Text>
              <TextInput
                value={form.phone}
                style={styles.readOnlyInput}
                editable={false}
              />
            </View>
          </View>

          {!isOneTimePayment && (
            <>
              <Text style={styles.inputLabel}>Payment Frequency</Text>
              {/* FIXED: div replaced with View */}
              <View style={styles.freqContainer}>
                {['Daily', 'Weekly', 'Monthly'].map(f => (
                  <TouchableOpacity
                    key={f}
                    style={[
                      styles.freqBtn,
                      form.frequency === f && styles.freqBtnActive,
                    ]}
                    onPress={() => setForm({ ...form, frequency: f })}
                  >
                    <Text
                      style={[
                        styles.freqText,
                        form.frequency === f && styles.freqTextActive,
                      ]}
                    >
                      {f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>
                Number of Installments ({form.frequency})
              </Text>
              <View style={styles.durationInputContainer}>
                <Calendar
                  size={20}
                  color="#64748b"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  keyboardType="numeric"
                  style={styles.durationInput}
                  value={form.durationValue}
                  onChangeText={val => setForm({ ...form, durationValue: val })}
                />
              </View>
            </>
          )}

          <View style={styles.summaryBox}>
            <CreditCard size={24} color="#15803d" />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.summaryLabel}>
                {isOneTimePayment ? 'Total Amount' : 'Installment Amount'}
              </Text>
              <Text style={styles.summaryValue}>
                GHS {installmentAmount}{' '}
                {!isOneTimePayment && `/ ${form.frequency}`}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleConfirmPlan}
          >
            <Text style={styles.submitBtnText}>
              {isOneTimePayment
                ? 'Confirm Outright Purchase'
                : 'Confirm Installment Plan'}
            </Text>
          </TouchableOpacity>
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
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#FFF',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  productImg: { width: '100%', height: 280, backgroundColor: '#e2e8f0' },
  fullImageContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: width,
    height: height * 0.8,
  },
  closeImageBtn: {
    position: 'absolute',
    top: 50,
    right: 25,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    padding: 5,
  },
  contentCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    padding: 20,
    minHeight: height * 0.6,
  },
  catTag: {
    color: '#6366f1',
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 5,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#15803d',
    marginTop: 5,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 20,
  },
  descriptionText: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 22,
    marginTop: 8,
  },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 25 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 15,
  },
  checkboxWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: '#FFF',
  },
  checkboxChecked: {
    backgroundColor: '#6366f1',
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#6366f1',
    paddingHorizontal: 15,
    height: 50,
    borderRadius: 12,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16 },
  suggestionBox: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    marginTop: 5,
    overflow: 'hidden',
  },
  suggestionItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  suggestionText: { fontWeight: '600', color: '#334155' },
  row: { flexDirection: 'row' },
  inputGroup: { flex: 1 },
  readOnlyInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 12,
    color: '#64748b',
  },
  freqContainer: { flexDirection: 'row', gap: 10 },
  freqBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  freqBtnActive: { backgroundColor: '#6366f1' },
  freqText: { fontWeight: '700', color: '#64748b' },
  freqTextActive: { color: '#FFF' },
  durationInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 15,
    height: 50,
  },
  durationInput: { flex: 1, fontSize: 18, fontWeight: '600' },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 20,
    borderRadius: 15,
    marginTop: 25,
    borderWidth: 1,
    borderColor: '#dcfce7',
  },
  summaryLabel: { fontSize: 13, color: '#166534', fontWeight: '600' },
  summaryValue: { fontSize: 20, fontWeight: '900', color: '#15803d' },
  submitBtn: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 40,
  },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});

export default ProductDetail;
