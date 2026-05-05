import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Search, Edit3, Package, X, CheckCircle2 } from 'lucide-react-native';
import { PackageApiData } from '../context/package/package_context_api';

const PackageSettings = () => {
  const { packageList, ProcessUpdatePackage } = useContext(PackageApiData);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [newCharge, setNewCharge] = useState('');

  // Initial Data
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    let newData = packageList.map(item => ({
      id: item.id,
      name: item.package_name,
      charge: item.amount,
    }));
    setPackages(newData);
  }, [packageList]);

  const filteredPackages = packages.filter(pkg =>
    pkg.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const openEditModal = pkg => {
    setSelectedPackage(pkg);
    setNewCharge(pkg.charge.toString());
    setIsModalVisible(true);
  };

  const handleUpdateCharge = () => {
    let newData = {
      amount: newCharge,
    };
    let response = ProcessUpdatePackage(selectedPackage.id, newData);
    if (response) {
      setPackages(prev =>
        prev.map(pkg =>
          pkg.id === selectedPackage.id
            ? { ...pkg, charge: parseFloat(newCharge) }
            : pkg,
        ),
      );
      Alert.alert('Success', 'Package price updated successfully');
    } else {
      Alert.alert('Error', 'Something went wrong, try again');
    }
    setIsModalVisible(false);
  };

  const renderItem = ({ item }) => (
    <View style={styles.tableRow}>
      <View style={[styles.column, { flex: 2 }]}>
        <View style={styles.packageNameContainer}>
          <Package size={16} color="#6366f1" style={{ marginRight: 8 }} />
          <Text style={styles.packageName}>{item.name}</Text>
        </View>
      </View>

      <View style={[styles.column, { flex: 1 }]}>
        <Text style={styles.feeText}>GHS {item.charge}</Text>
      </View>

      <View style={[styles.column, { flex: 0.5, alignItems: 'flex-end' }]}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => openEditModal(item)}
        >
          <Edit3 size={18} color="#6366f1" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER & SEARCH */}
      <View style={styles.headerSection}>
        <Text style={styles.title}>Package List</Text>
        <View style={styles.searchBox}>
          <Search color="#94a3b8" size={20} />
          <TextInput
            placeholder="Search packages..."
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      {/* TABLE SECTION */}
      <View style={styles.tableContainer}>
        <View style={styles.tableHeader}>
          <Text style={[styles.headerLabel, { flex: 2 }]}>Package Name</Text>
          <Text style={[styles.headerLabel, { flex: 1 }]}>Fee</Text>
          <Text style={[styles.headerLabel, { flex: 0.5, textAlign: 'right' }]}>
            Action
          </Text>
        </View>

        <FlatList
          data={filteredPackages}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No packages found.</Text>
          }
        />
      </View>

      {/* EDIT MODAL */}
      <Modal visible={isModalVisible} transparent={true} animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Charge</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <X size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>
                Package: {selectedPackage?.name}
              </Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.currencyPrefix}>GHS</Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  value={newCharge}
                  onChangeText={setNewCharge}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleUpdateCharge}
              >
                <CheckCircle2
                  size={20}
                  color="#fff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  headerSection: { padding: 20, backgroundColor: '#fff' },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 15,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16, color: '#1e293b' },

  tableContainer: { flex: 1, marginTop: 10 },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  packageNameContainer: { flexDirection: 'row', alignItems: 'center' },
  packageName: { fontSize: 15, fontWeight: '600', color: '#1e293b' },
  feeText: { fontSize: 15, color: '#475569', fontWeight: '500' },
  editBtn: { padding: 8, backgroundColor: '#f5f3ff', borderRadius: 8 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#94a3b8' },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  inputLabel: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginRight: 5,
  },
  modalInput: {
    flex: 1,
    height: 50,
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  saveButton: {
    backgroundColor: '#6366f1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default PackageSettings;
