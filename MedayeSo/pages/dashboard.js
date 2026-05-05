import React, { useState, useContext, useEffect, useRef } from 'react';
import Header from '../components/header';
import { InitiateApiData } from '../context/initiate/initiate_context_api';
import { AuthApiData } from '../context/auth/auth_context_api';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import {
  Home,
  GraduationCap,
  Refrigerator,
  Banknote,
  ChevronRight,
  ReceiptText,
  UserPlus,
  X,
  Users,
  Briefcase,
  UploadCloud,
  ShieldCheck,
  Smartphone,
  Package,
  ListOrdered,
} from 'lucide-react-native';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = (width - 56) / 2;
const CARD_HEIGHT = height * 0.16;

const CategoryCard = ({
  title,
  icon: Icon,
  color,
  subtitle,
  navigation,
  route,
}) => (
  <TouchableOpacity
    style={[styles.card, { borderTopColor: color }]}
    onPress={() => navigation.navigate(route, { title })}
  >
    <View style={styles.cardHeader}>
      <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
        <Icon color={color} size={22} strokeWidth={2.5} />
      </View>
      <ChevronRight color="#cbd5e1" size={16} />
    </View>
    <View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardSubtitle}>{subtitle}</Text>
    </View>
  </TouchableOpacity>
);

const HomeCat = ({ navigation }) => {
  const {
    ProcessInitiate,
    ProcessGetAllUsers,
    ProcessTestVerify,
    ProcessVerifyStatus,
    ProcessCancelAndReactivate,
    ProcessVerifyPreapprovedOtp,
    ProcessCheckClientExists,
  } = useContext(InitiateApiData);
  const { userData, isStaff, isAdmin, roleId } = useContext(AuthApiData);

  useEffect(() => {
    console.log(userData);
    ProcessGetAllUsers();
  }, []);

  // Modal States
  const [showClientModal, setShowClientModal] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showUssdModal, setShowUssdModal] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pre-approved toggle (same form, different submit path)
  const [isPreapproved, setIsPreapproved] = useState(false);

  // Polling ref — cleared on unmount
  const pollingRef = useRef(null);

  // Pre-approved OTP state
  const [preapprovedVerifyType, setPreapprovedVerifyType] = useState('USSD');
  const [preapprovedOtpPrefix, setPreapprovedOtpPrefix] = useState('');
  const [preapprovedOtp, setPreapprovedOtp] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [showOtpScreen, setShowOtpScreen] = useState(false);

  // Form States
  const [clientData, setClientData] = useState({
    name: '',
    phone: '',
    network: '',
  });

  const [otp, setOtp] = useState('');

  // ─── Polling ─────────────────────────────────────────────────────────────────

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const startPolling = (phone, name) => {
    let count = 0;
    pollingRef.current = setInterval(async () => {
      count += 1;
      if (count >= 45) {
        stopPolling();
        setShowLoadingOverlay(false);
        Alert.alert(
          'Timeout',
          'Hubtel approval is taking too long. Ask the client to check their phone, then try again.',
        );
        return;
      }
      const result = await ProcessCheckClientExists(phone);
      if (result?.exists) {
        stopPolling();
        setShowLoadingOverlay(false);
        ProcessGetAllUsers();
        Alert.alert(
          'Client Registered!',
          `${name || 'Client'} has been successfully registered and approved.`,
        );
        setClientData({ name: '', phone: '', network: '' });
        setIsPreapproved(false);
      }
    }, 2000);
  };

  // ─── Submit handlers ──────────────────────────────────────────────────────────

  const handleDetailsSubmit = async () => {
    if (!clientData.name || !clientData.phone || !clientData.network) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isPreapproved) {
        // Pre-approved flow: cancel existing Hubtel preapproval then reactivate
        const result = await ProcessCancelAndReactivate({
          msisdn: clientData.phone,
          client_name: clientData.name,
          network: clientData.network === 'MTN' ? 'mtn' : 'vodafone',
          user_id: userData.id.toString(),
        });

        if (result?.success) {
          setShowClientModal(false);
          setPreapprovedVerifyType(result.verificationType ?? 'USSD');

          if (result.verificationType === 'OTP') {
            // Show OTP input screen inside the overlay
            setPreapprovedOtpPrefix(result.otpPrefix ?? '');
            setPreapprovedOtp('');
            setShowOtpScreen(true);
            setShowLoadingOverlay(true);
            // Polling starts only after OTP is verified
          } else {
            // USSD: show spinner and poll
            setShowOtpScreen(false);
            setShowLoadingOverlay(true);
            startPolling(clientData.phone, clientData.name);
          }
        } else {
          Alert.alert(
            'Registration Failed',
            result?.message ??
              'Could not initiate pre-approval. Please try again.',
          );
        }
      } else {
        // Standard new client flow
        const data = {
          user_id: userData.id.toString(),
          client_name: clientData.name,
          phone: clientData.phone,
          network: clientData.network === 'MTN' ? 'mtn' : 'vodafone',
        };

        const response = await ProcessInitiate(data);
        if (response?.status === true && !response.alert) {
          setShowClientModal(false);
          response.type === 'OTP'
            ? setShowOtpModal(true)
            : setShowUssdModal(true);
        } else if (response?.alert) {
          Alert.alert('Notification', response.message);
        }
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp.length < 4) {
      Alert.alert('Error', 'Please enter a valid OTP');
      return;
    }
    let data = { phone: clientData.phone, otp_code: clientData.otp_code };
    let response = await ProcessTestVerify(data);
    if (response) {
      setShowOtpModal(false);
      setOtp('');
      Alert.alert('Success', 'Verification initiated!');
    } else {
      Alert.alert('Failed', 'Verification Failed');
    }
  };

  const handleVerifyPreapprovedOtp = async () => {
    if (preapprovedOtp.length !== 4) {
      Alert.alert('Error', 'Please enter the 4-digit verification code.');
      return;
    }
    setIsVerifyingOtp(true);
    try {
      const result = await ProcessVerifyPreapprovedOtp(
        clientData.phone,
        preapprovedOtp,
      );
      if (result?.success) {
        // OTP verified — transition to USSD-style polling overlay
        setShowOtpScreen(false);
        setPreapprovedOtp('');
        startPolling(clientData.phone, clientData.name);
      } else {
        Alert.alert(
          'Invalid Code',
          result?.message ??
            'The code could not be verified. Please check and try again.',
        );
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleCheckStatus = async () => {
    setIsVerifying(true);
    try {
      const response = await ProcessVerifyStatus({ phone: clientData.phone });
      if (response === true) {
        setShowUssdModal(false);
        Alert.alert('Success', 'Pre-approval successful! You can now proceed.');
        setClientData({ name: '', phone: '', network: '' });
      } else {
        Alert.alert(
          'Pending',
          response.message ||
            "We haven't received the approval yet. Please ensure you've confirmed on your phone.",
        );
      }
    } catch {
      Alert.alert('Error', 'Could not verify status at this time.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeText}>My Dashboard</Text>
            <Text style={styles.subHeaderText}>Quick Management</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
              onPress={() => navigation.navigate('PackageSettings')}
            >
              <Package color="#fff" size={18} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#0369a1' }]}
              onPress={() => setShowClientModal(true)}
            >
              <UserPlus color="#fff" size={18} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── DEBUG: remove before production ─────────────────────────────── *
        <View style={styles.debugBanner}>
          <Text style={styles.debugTitle}>🔍 Auth Debug</Text>
          <Text style={styles.debugLine}>
            Name: <Text style={styles.debugValue}>{userData?.user_name ?? 'n/a'}</Text>
          </Text>
          <Text style={styles.debugLine}>
            role_id raw:{' '}
            <Text style={styles.debugValue}>
              {userData?.role_id === undefined ? 'UNDEFINED' : String(userData.role_id)}
            </Text>
            {'  '}typeof:{' '}
            <Text style={styles.debugValue}>{typeof userData?.role_id}</Text>
          </Text>
          <Text style={styles.debugLine}>
            roleId (Number):{' '}
            <Text style={styles.debugValue}>{String(roleId)}</Text>
          </Text>
          <Text style={styles.debugLine}>
            isAdmin:{' '}
            <Text style={[styles.debugValue, { color: isAdmin ? '#15803d' : '#dc2626' }]}>
              {String(isAdmin)}
            </Text>
            {'   '}isStaff:{' '}
            <Text style={[styles.debugValue, { color: isStaff ? '#dc2626' : '#15803d' }]}>
              {String(isStaff)}
            </Text>
          </Text>
          <Text style={styles.debugLine}>
            Role label:{' '}
            <Text style={styles.debugValue}>
              {roleId === 1 ? 'System Admin' : roleId === 2 ? 'Staff' : `Unknown (${roleId})`}
            </Text>
          </Text>
        </View>
        {/* ── END DEBUG ──────────────────────────────────────────────────────── */}

        {/* GRID SECTION */}
        <View style={styles.gridSection}>
          <View style={styles.row}>
            <CategoryCard
              title="Customers"
              subtitle="User Base"
              icon={Users}
              color="#6366f1"
              navigation={navigation}
              route={'CustomerList'}
            />
            {!isStaff && (
              <CategoryCard
                title="Staff"
                subtitle="Team Members"
                icon={Briefcase}
                color="#ec4899"
                navigation={navigation}
                route={'StaffList'}
              />
            )}
          </View>

          <View style={styles.row}>
            <CategoryCard
              title="MiRent"
              subtitle="Housing"
              icon={Home}
              color="#3b82f6"
              navigation={navigation}
              route={'SavingForm'}
            />
            <CategoryCard
              title="MiEdu"
              subtitle="School Fees"
              icon={GraduationCap}
              color="#ef4444"
              navigation={navigation}
              route={'SavingForm'}
            />
          </View>

          <View style={styles.row}>
            <CategoryCard
              title="Appliances"
              subtitle="Home Goods"
              icon={Refrigerator}
              color="#10b981"
              navigation={navigation}
              route={'ApplianceList'}
            />
            <CategoryCard
              title="MiSu"
              subtitle="Savings"
              icon={Banknote}
              color="#f59e0b"
              navigation={navigation}
              route={'SavingForm'}
            />
          </View>
        </View>

        {/* TRANSACTION HISTORY SECTION */}
        <View style={styles.transactionContainer}>
          <Text style={styles.sectionLabel}>Transaction History</Text>

          {/* Unified Transactions Button */}
          <TouchableOpacity
            style={styles.transactionBtn}
            onPress={() => navigation.navigate('AllTransactions')}
          >
            <View style={[styles.miniIconBox, { backgroundColor: '#ede9fe' }]}>
              <ListOrdered color="#7c3aed" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.transactionBtnTitle}>Transactions</Text>
              <Text style={styles.transactionBtnSub}>
                All Products & Services
              </Text>
            </View>
            <ChevronRight color="#94a3b8" size={18} />
          </TouchableOpacity>

          {/* Individual split buttons kept for quick access */}
          <View style={styles.transactionRow}>
            <TouchableOpacity
              style={styles.splitTransaction}
              onPress={() =>
                navigation.navigate('TransactionView', { type: 'service' })
              }
            >
              <View
                style={[styles.miniIconBox, { backgroundColor: '#e0f2fe' }]}
              >
                <Briefcase color="#0369a1" size={18} />
              </View>
              <Text style={styles.splitTitle}>Services</Text>
              <ChevronRight color="#94a3b8" size={14} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.splitTransaction}
              onPress={() =>
                navigation.navigate('ProductTransactionView', {
                  type: 'product',
                })
              }
            >
              <View
                style={[styles.miniIconBox, { backgroundColor: '#dcfce7' }]}
              >
                <Refrigerator color="#10b981" size={18} />
              </View>
              <Text style={styles.splitTitle}>Products</Text>
              <ChevronRight color="#94a3b8" size={14} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* MODAL: ADD CLIENT */}
      <Modal visible={showClientModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Client</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowClientModal(false);
                  setIsPreapproved(false);
                }}
              >
                <X color="#64748b" size={24} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Full Name</Text>
            <TextInput
              placeholder="e.g. John Doe"
              style={styles.modalInput}
              placeholderTextColor="#94a3b8"
              onChangeText={val => setClientData({ ...clientData, name: val })}
            />

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              placeholder="054 XXX XXXX"
              keyboardType="phone-pad"
              style={styles.modalInput}
              placeholderTextColor="#94a3b8"
              onChangeText={val => setClientData({ ...clientData, phone: val })}
            />

            <Text style={styles.label}>Select Network</Text>
            <View style={styles.networkRow}>
              {['MTN', 'Telecel'].map(net => (
                <TouchableOpacity
                  key={net}
                  style={[
                    styles.networkOption,
                    clientData.network === net && styles.networkSelected,
                    clientData.network === net && {
                      borderColor: net === 'MTN' ? '#fbbf24' : '#ef4444',
                    },
                  ]}
                  onPress={() => setClientData({ ...clientData, network: net })}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      clientData.network === net && {
                        backgroundColor: net === 'MTN' ? '#fbbf24' : '#ef4444',
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.networkText,
                      clientData.network === net && styles.networkTextSelected,
                    ]}
                  >
                    {net}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Pre-approved toggle */}
            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.toggleLabel}>Pre-approved Client</Text>
                <Text style={styles.toggleHint}>
                  {isPreapproved
                    ? 'Will cancel & reactivate Hubtel pre-approval'
                    : 'Standard new client registration'}
                </Text>
              </View>
              <Switch
                value={isPreapproved}
                onValueChange={setIsPreapproved}
                trackColor={{ false: '#e2e8f0', true: '#bfdbfe' }}
                thumbColor={isPreapproved ? '#0369a1' : '#94a3b8'}
              />
            </View>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                isPreapproved && { backgroundColor: '#0369a1' },
                (!clientData.network ||
                  !clientData.phone ||
                  !clientData.name ||
                  isSubmitting) && { opacity: 0.5 },
              ]}
              onPress={handleDetailsSubmit}
              disabled={
                !clientData.network ||
                !clientData.phone ||
                !clientData.name ||
                isSubmitting
              }
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {isPreapproved ? 'Register Pre-approved' : 'Submit Details'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: OTP VERIFICATION */}
      <Modal visible={showOtpModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ShieldCheck color="#0369a1" size={28} />
              <TouchableOpacity onPress={() => setShowOtpModal(false)}>
                <X color="#64748b" size={24} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalTitle}>Verify OTP</Text>
            <Text style={styles.subLabel}>
              Enter the code sent to {clientData.phone}
            </Text>
            <TextInput
              placeholder="XXXXXX"
              keyboardType="number-pad"
              maxLength={6}
              style={[
                styles.modalInput,
                { textAlign: 'center', fontSize: 24, letterSpacing: 5 },
              ]}
              onChangeText={setOtp}
            />
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleOtpSubmit}
            >
              <Text style={styles.submitBtnText}>Verify Code</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: USSD PROMPT */}
      <Modal visible={showUssdModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalHeader, { justifyContent: 'center' }]}>
              <Smartphone color="#f59e0b" size={40} />
            </View>

            <Text style={[styles.modalTitle, { textAlign: 'center' }]}>
              Authorize on Phone
            </Text>

            <Text
              style={[
                styles.subLabel,
                { textAlign: 'center', marginBottom: 20 },
              ]}
            >
              A prompt has been sent to **{clientData.phone}**. Please enter
              your PIN to authorize the request.
            </Text>

            <TouchableOpacity
              style={[styles.submitBtn, isVerifying && { opacity: 0.7 }]}
              onPress={handleCheckStatus}
              disabled={isVerifying}
            >
              <Text style={styles.submitBtnText}>
                {isVerifying ? 'Checking...' : 'I have Authorized'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cancelBtn, { marginTop: 10 }]}
              onPress={() => setShowUssdModal(false)}
            >
              <Text style={styles.cancelBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* LOADING OVERLAY: OTP input or USSD polling */}
      <Modal visible={showLoadingOverlay} animationType="fade" transparent>
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            {showOtpScreen ? (
              /* ── OTP Screen ──────────────────────────────────────────── */
              <>
                <ShieldCheck
                  size={44}
                  color="#0369a1"
                  style={{ marginBottom: 16 }}
                />
                <Text style={styles.loadingTitle}>Enter Verification Code</Text>
                <Text style={styles.loadingSubtitle}>
                  Check your SMS for a message starting with{'\n'}
                  <Text style={styles.otpPrefixHighlight}>
                    {preapprovedOtpPrefix}-
                  </Text>
                </Text>

                <TextInput
                  placeholder="XXXX"
                  keyboardType="number-pad"
                  maxLength={4}
                  style={styles.otpInput}
                  value={preapprovedOtp}
                  onChangeText={setPreapprovedOtp}
                  placeholderTextColor="#94a3b8"
                  autoFocus
                />

                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    { marginTop: 12 },
                    (preapprovedOtp.length !== 4 || isVerifyingOtp) && {
                      opacity: 0.5,
                    },
                  ]}
                  onPress={handleVerifyPreapprovedOtp}
                  disabled={preapprovedOtp.length !== 4 || isVerifyingOtp}
                >
                  {isVerifyingOtp ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.submitBtnText}>Verify Code</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.cancelBtn, { marginTop: 12 }]}
                  onPress={() => {
                    setShowLoadingOverlay(false);
                    setShowOtpScreen(false);
                    setPreapprovedOtp('');
                  }}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              /* ── USSD Polling Screen ─────────────────────────────────── */
              <>
                <ActivityIndicator
                  size="large"
                  color="#0369a1"
                  style={{ marginBottom: 16 }}
                />
                <Text style={styles.loadingTitle}>
                  Waiting for Hubtel verification...
                </Text>
                <Text style={styles.loadingSubtitle}>
                  A prompt has been sent to {clientData.phone}.{'\n'}
                  Checking every 2 seconds — this may take up to 90 seconds.
                </Text>
                <TouchableOpacity
                  style={[styles.cancelBtn, { marginTop: 20 }]}
                  onPress={() => {
                    stopPolling();
                    setShowLoadingOverlay(false);
                  }}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContainer: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 30 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  headerActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    padding: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  welcomeText: { fontSize: 26, fontWeight: '900', color: '#0f172a' },
  subHeaderText: { fontSize: 14, color: '#94a3b8' },
  gridSection: { marginBottom: 10 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 22,
    padding: 16,
    justifyContent: 'space-between',
    borderTopWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  iconContainer: { padding: 10, borderRadius: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#1e293b' },
  cardSubtitle: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  miniTransaction: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 10,
  },
  flexRow: { flexDirection: 'row', alignItems: 'center' },
  miniIconBox: {
    backgroundColor: '#e0f2fe',
    padding: 8,
    borderRadius: 10,
    marginRight: 12,
  },
  miniTitle: { fontSize: 15, fontWeight: '600', color: '#334155' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    marginBottom: 18,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    marginLeft: 4,
  },

  transactionContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  transactionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  transactionBtnTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  transactionBtnSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 1,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 10,
    marginLeft: 4,
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  splitTransaction: {
    flex: 1,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 1,
  },
  splitTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  // Keep your existing miniIconBox but ensure it's used within the split buttons
  miniIconBox: {
    padding: 8,
    borderRadius: 10,
    marginRight: 10,
  },

  // Network Selection Styles
  networkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  networkOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
  },
  networkSelected: { backgroundColor: '#fff', borderColor: '#0369a1' },
  radioCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginRight: 8,
  },
  networkText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  networkTextSelected: { color: '#0f172a' },

  submitBtn: {
    backgroundColor: '#0369a1',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toggleLabel: { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  toggleHint: { fontSize: 11, color: '#94a3b8', marginTop: 2 },

  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 30,
    width: '80%',
    alignItems: 'center',
  },
  loadingTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
  },
  loadingSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },
  otpInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 10,
    textAlign: 'center',
    color: '#0f172a',
    width: '80%',
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  otpPrefixHighlight: {
    fontWeight: '900',
    fontSize: 15,
    color: '#0369a1',
    fontFamily: 'monospace',
  },

  // ── Debug styles (remove with the debug banner) ───────────────────────────
  debugBanner: {
    backgroundColor: '#fef9c3',
    borderWidth: 1,
    borderColor: '#fbbf24',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  debugTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400e',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  debugLine: { fontSize: 12, color: '#1e293b', marginBottom: 3 },
  debugValue: { fontWeight: '700', fontFamily: 'monospace' },
});

export default HomeCat;
