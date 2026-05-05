import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Modal,
  Image,
  Alert,
  FlatList,
} from 'react-native';
import {
  ChevronLeft,
  Plus,
  Image as ImageIcon,
  Check,
} from 'lucide-react-native';
import { launchImageLibrary } from 'react-native-image-picker';

const AddProduct = ({ navigation }) => {
  const [categories, setCategories] = useState([
    'Kitchen',
    'Laundry',
    'Cleaning',
    'Entertainment',
  ]);
  const [showCatModal, setShowCatModal] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  const [form, setForm] = useState({
    name: '',
    price: '',
    category: '',
    description: '',
    image: '',
  });

  const handleAddCategory = () => {
    if (newCategory.trim() === '') return;
    if (categories.includes(newCategory)) {
      Alert.alert('Error', 'Category already exists');
      return;
    }
    setCategories([...categories, newCategory]);
    setForm({ ...form, category: newCategory });
    setNewCategory('');
    setShowCatModal(false);
  };

  const selectImage = async () => {
    const options = {
      mediaType: 'photo',
      quality: 1,
      maxWidth: 800,
      maxHeight: 800,
    };

    try {
      const result = await launchImageLibrary(options);

      if (result.didCancel) {
        console.log('User cancelled image picker');
      } else if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
      } else if (result.assets && result.assets.length > 0) {
        // Get the URI of the first selected image
        const selectedImage = result.assets[0].uri;

        // Update your form state
        setForm({ ...form, image: selectedImage });
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'An unexpected error occurred while picking the image.',
      );
    }
  };

  const handleSaveProduct = () => {
    if (!form.name || !form.price || !form.category) {
      Alert.alert(
        'Missing Info',
        'Please fill in the name, price, and category.',
      );
      return;
    }
    // Logic to save to your APPLIANCES array/DB would go here
    Alert.alert('Success', 'Product added successfully!', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={28} color="#1e293b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add New Product</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Image Placeholder */}
        <TouchableOpacity style={styles.imagePicker} onPress={selectImage}>
          {form.image ? (
            <Image
              source={{ uri: form.image }}
              style={{ width: '100%', height: '100%', borderRadius: 15 }}
              resizeMode="cover"
            />
          ) : (
            <>
              <ImageIcon size={40} color="#94a3b8" />
              <Text style={styles.imagePickerText}>
                Tap to add product image
              </Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.formSection}>
          <Text style={styles.label}>Product Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Samsung Microwave"
            value={form.name}
            onChangeText={val => setForm({ ...form, name: val })}
          />

          <Text style={styles.label}>Price (GHS)</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            keyboardType="numeric"
            value={form.price}
            onChangeText={val => setForm({ ...form, price: val })}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryRow}>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setShowPicker(true)}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !form.category && { color: '#94a3b8' },
                ]}
              >
                {form.category || 'Select Category'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.addCatBtn}
              onPress={() => setShowCatModal(true)}
            >
              <Plus size={20} color="#FFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Write product details here..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={form.description}
            onChangeText={val => setForm({ ...form, description: val })}
          />

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSaveProduct}
          >
            <Text style={styles.submitBtnText}>Save Product</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* MODAL: Category Selector (Dropdown replacement) */}
      <Modal visible={showPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.pickerContainer}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Text style={styles.closeText}>Done</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={categories}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pickerItem}
                  onPress={() => {
                    setForm({ ...form, category: item });
                    setShowPicker(false);
                  }}
                >
                  <Text style={styles.pickerItemText}>{item}</Text>
                  {form.category === item && (
                    <Check size={18} color="#6366f1" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* MODAL: Add New Category */}
      <Modal visible={showCatModal} transparent animationType="fade">
        <View style={styles.modalOverlayCenter}>
          <View style={styles.catAddContainer}>
            <Text style={styles.catModalTitle}>New Category</Text>
            <TextInput
              style={styles.input}
              autoFocus
              placeholder="Enter category name"
              value={newCategory}
              onChangeText={setNewCategory}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowCatModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleAddCategory}
              >
                <Text style={styles.confirmBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#FFF',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  scrollBody: { padding: 20 },
  imagePicker: {
    width: '100%',
    height: 180,
    backgroundColor: '#f1f5f9',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  imagePickerText: { marginTop: 10, color: '#94a3b8', fontWeight: '600' },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  textArea: { height: 100 },
  categoryRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  dropdownTrigger: {
    flex: 1,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 15,
    height: 50,
  },
  dropdownText: { fontSize: 16, color: '#1e293b' },
  addCatBtn: {
    backgroundColor: '#6366f1',
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtn: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    maxHeight: '50%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pickerTitle: { fontSize: 17, fontWeight: 'bold' },
  closeText: { color: '#6366f1', fontWeight: '700' },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  pickerItemText: { fontSize: 16, color: '#334155' },

  catAddContainer: { backgroundColor: '#FFF', borderRadius: 20, padding: 25 },
  catModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  confirmBtn: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#6366f1',
  },
  cancelBtnText: { color: '#64748b', fontWeight: 'bold' },
  confirmBtnText: { color: '#FFF', fontWeight: 'bold' },
});

export default AddProduct;
