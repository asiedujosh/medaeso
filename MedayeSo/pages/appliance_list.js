import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Search } from 'lucide-react-native';
import Header from '../components/header';
import { ProductApiData } from '../context/product/product_context_api';

const { width } = Dimensions.get('window');

const CATEGORIES = ['All', 'Kitchen', 'Laundry', 'Cleaning', 'Entertainment'];

const APPLIANCES = [
  {
    id: '1',
    name: 'Smart Fridge',
    category: 'Kitchen',
    price: 4500,
    description:
      'A high-efficiency smart refrigerator with dual cooling technology and Wi-Fi connectivity for remote monitoring.',
    image:
      'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?q=80&w=500',
  },
  {
    id: '2',
    name: 'Front Load Washer',
    category: 'Laundry',
    price: 3200,
    description:
      'Energy-saving front load washing machine with 12 specialized cycles and steam cleaning features.',
    image:
      'https://images.unsplash.com/photo-1626806819282-2c1dc61a0e05?q=80&w=500',
  },
  {
    id: '3',
    name: 'Robot Vacuum',
    category: 'Cleaning',
    price: 1200,
    description:
      'Autonomous vacuum cleaner with laser mapping, powerful suction, and automatic docking.',
    image:
      'https://images.unsplash.com/photo-1518133910546-b6c2fb7d79e3?q=80&w=500',
  },
];

const ApplianceList = ({ navigation }) => {
  const {
    ProcessGetAllProduct,
    categoryList,
    filterCategoryList,
    filterProductList,
  } = useContext(ProductApiData);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    ProcessGetAllProduct();
  }, []);

  const filteredAppliances = filterProductList.filter(
    item =>
      (activeCategory === 'All' || item.category === activeCategory) &&
      item.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const renderApplianceCard = ({ item }) => (
    <View style={styles.card}>
      <Image source={{ uri: item.image }} style={styles.cardImg} />
      <View style={styles.cardContent}>
        <Text style={styles.catTag}>{item.category}</Text>
        <Text style={styles.cardName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.description}
        </Text>

        <TouchableOpacity
          style={styles.viewButton}
          onPress={() =>
            navigation.navigate('ProductDetail', { product: item })
          }
        >
          <Text style={styles.viewButtonText}>View</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header />

      <View style={styles.topSection}>
        <View style={styles.searchBar}>
          <Search size={20} color="#94a3b8" />
          <TextInput
            placeholder="Search appliance..."
            style={styles.searchInput}
            placeholderTextColor="#94a3b8"
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScroll}
        >
          {filterCategoryList.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catBtn,
                activeCategory === cat && styles.catBtnActive,
              ]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text
                style={[
                  styles.catText,
                  activeCategory === cat && styles.catTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredAppliances}
        renderItem={renderApplianceCard}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topSection: {
    padding: 15,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 45,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: '#1e293b',
  },
  catScroll: {
    marginTop: 15,
  },
  catBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    marginRight: 10,
  },
  catBtnActive: {
    backgroundColor: '#6366f1',
  },
  catText: {
    fontWeight: '700',
    color: '#64748b',
    fontSize: 13,
  },
  catTextActive: {
    color: '#FFF',
  },
  listContainer: {
    paddingHorizontal: 8,
    paddingBottom: 20,
  },
  card: {
    flex: 1,
    margin: 8,
    backgroundColor: '#FFF',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  cardImg: {
    width: '100%',
    height: 120,
    backgroundColor: '#f1f5f9',
  },
  cardContent: {
    padding: 12,
  },
  catTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6366f1',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  cardName: {
    fontWeight: 'bold',
    fontSize: 15,
    color: '#1e293b',
  },
  cardDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 16,
    height: 32, // Fixed height for 2 lines to keep cards uniform
  },
  viewButton: {
    backgroundColor: '#6366f1',
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
});

export default ApplianceList;
