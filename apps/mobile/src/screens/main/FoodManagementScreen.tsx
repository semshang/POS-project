import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Modal, Alert, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Plus, Edit2, Trash2, Search, X, Image as ImageIcon } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient, getApiBaseUrl } from '../../api/client';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

export const FoodManagementScreen = ({ navigation }: any) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const [activeTab, setActiveTab] = useState<'Items' | 'Categories'>('Items');

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State - Item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');

  const [itemPrice, setItemPrice] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemDiscount, setItemDiscount] = useState('');
  const [itemPrepTime, setItemPrepTime] = useState('15');
  const [itemImageUri, setItemImageUri] = useState<string | null>(null);
  const [itemIsAvailable, setItemIsAvailable] = useState(true);
  const [itemIsSpecial, setItemIsSpecial] = useState(false);

  // Form State - Category
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [menuRes, catRes] = await Promise.all([
        apiClient.get('/menu'),
        apiClient.get('/category')
      ]);

      if (menuRes.data?.menuItems) setMenuItems(menuRes.data.menuItems);
      else if (menuRes.data?.data) setMenuItems(menuRes.data.data);
      else if (Array.isArray(menuRes.data)) setMenuItems(menuRes.data);

      if (catRes.data?.categories) setCategories(catRes.data.categories);
      else if (catRes.data?.data) setCategories(catRes.data.data);
      else if (Array.isArray(catRes.data)) setCategories(catRes.data);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.5,
    });
    if (!result.canceled) {
      setItemImageUri(result.assets[0].uri);
    }
  };

  const openItemModal = (item?: any) => {
    if (item) {
      setEditingItemId(item._id);
      setItemName(item.name || '');

      setItemPrice(item.price?.toString() || '');
      setItemCategoryId(item.categoryId?._id || item.categoryId || '');
      setItemDiscount(item.discount?.toString() || '0');
      setItemPrepTime(item.preparationTime?.toString() || '15');
      setItemIsAvailable(item.isAvailable !== false);
      setItemIsSpecial(item.isTodaysSpecial === true);
      setItemImageUri(item.image?.startsWith('http') || item.image?.startsWith('/') ? item.image : null);
    } else {
      setEditingItemId(null);
      setItemName('');

      setItemPrice('');
      setItemCategoryId(categories.length > 0 ? categories[0]._id : '');
      setItemDiscount('0');
      setItemPrepTime('15');
      setItemIsAvailable(true);
      setItemIsSpecial(false);
      setItemImageUri(null);
    }
    setItemModalVisible(true);
  };

  const saveItem = async () => {
    if (!itemName || !itemPrice || !itemCategoryId) {
      Alert.alert('Error', 'Please fill required fields (Name, Price, Category)');
      return;
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('name', itemName);

      formData.append('price', itemPrice);
      formData.append('categoryId', itemCategoryId);
      formData.append('discount', itemDiscount);
      formData.append('preparationTime', itemPrepTime);
      formData.append('isAvailable', String(itemIsAvailable));
      formData.append('isTodaysSpecial', String(itemIsSpecial));

      if (itemImageUri && !itemImageUri.startsWith('http') && !itemImageUri.startsWith('/')) {
        const localUri = itemImageUri;
        const filename = localUri.split('/').pop() || 'image.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        formData.append('image', { uri: localUri, name: filename, type } as any);
      } else if (itemImageUri) {
        formData.append('image', itemImageUri);
      }

      if (editingItemId) {
        if (__DEV__) console.log("=== FOOD MGMT SAVE PAYLOAD (PUT) ===", JSON.stringify(Object.fromEntries((formData as any)._parts), null, 2));
        // Don't hard-code the Content-Type: React Native/axios must set
        // 'multipart/form-data; boundary=...' itself, or the server can't parse the fields.
        const res = await apiClient.put(`/menu/${editingItemId}`, formData);
        if (__DEV__) console.log("=== FOOD MGMT SAVE RESPONSE ===", res.status, JSON.stringify(res.data, null, 2));
        Alert.alert('Success', 'Item updated successfully');
      } else {
        if (__DEV__) console.log("=== FOOD MGMT SAVE PAYLOAD (POST) ===", JSON.stringify(Object.fromEntries((formData as any)._parts), null, 2));
        // Don't hard-code the Content-Type: React Native/axios must set
        // 'multipart/form-data; boundary=...' itself, or the server can't parse the fields.
        const res = await apiClient.post('/menu', formData);
        if (__DEV__) console.log("=== FOOD MGMT SAVE RESPONSE ===", res.status, JSON.stringify(res.data, null, 2));
        Alert.alert('Success', 'Item created successfully');
      }
      setItemModalVisible(false);
      fetchData(); // Socket will also update this, but good to fetch to be safe
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to save item');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteItem = (id: string) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this food item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const previousItems = [...menuItems];
          setMenuItems(prev => prev.filter(item => item._id !== id));
          try {
            await apiClient.delete(`/menu/${id}`);
          } catch (e) {
            setMenuItems(previousItems);
            Alert.alert('Error', 'Failed to delete');
          }
        }
      }
    ]);
  };

  const openCategoryModal = (cat?: any) => {
    if (cat) {
      setEditingCatId(cat._id);
      setCatName(cat.name || '');
    } else {
      setEditingCatId(null);
      setCatName('');
    }
    setCategoryModalVisible(true);
  };

  const saveCategory = async () => {
    if (!catName) return;
    try {
      setIsSubmitting(true);
      if (editingCatId) {
        await apiClient.put(`/category/${editingCatId}`, { name: catName });
      } else {
        await apiClient.post('/category', { name: catName });
      }
      setCategoryModalVisible(false);
      fetchData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to save category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteCategory = (id: string) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this category?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const previousCategories = [...categories];
          setCategories(prev => prev.filter(cat => cat._id !== id));
          try {
            await apiClient.delete(`/category/${id}`);
          } catch (e) {
            setCategories(previousCategories);
            Alert.alert('Error', 'Failed to delete');
          }
        }
      }
    ]);
  };

  const filteredMenu = menuItems.filter(item =>
    item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.categoryId?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 12 }}>
            <ChevronLeft size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.white }]}>Food Management</Text>
        </View>
        <TouchableOpacity onPress={activeTab === 'Items' ? () => openItemModal() : () => openCategoryModal()}>
          <Plus size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tab, activeTab === 'Items' && styles.activeTab]} onPress={() => setActiveTab('Items')}>
          <Text style={[styles.tabText, activeTab === 'Items' && styles.activeTabText]}>Food Items</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'Categories' && styles.activeTab]} onPress={() => setActiveTab('Categories')}>
          <Text style={[styles.tabText, activeTab === 'Categories' && styles.activeTabText]}>Categories</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {activeTab === 'Items' && (
        <View style={styles.searchContainer}>
          <Input
            placeholder="Search food items..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon={<Search size={20} color={colors.subtext} />}
            style={{ marginBottom: 0 }}
          />
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : activeTab === 'Items' ? (
        <FlatList
          data={filteredMenu}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Image
                  source={{ uri: item.image?.startsWith('http') ? item.image : `${getApiBaseUrl()}${item.image}` }}
                  style={{ width: 60, height: 60, borderRadius: 8, marginRight: 12 }}
                  defaultSource={{ uri: `https://ui-avatars.com/api/?name=${item.name.charAt(0)}` }}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={typography.h4}>{item.name}</Text>
                  <Text style={typography.caption}>{item.categoryId?.name} • Rs. {item.price}</Text>
                  {!item.isAvailable && <Text style={[typography.caption, { color: colors.error, fontWeight: 'bold' }]}>OUT OF STOCK</Text>}
                  {item.isTodaysSpecial && <Text style={[typography.caption, { color: colors.warning, fontWeight: 'bold' }]}>TODAY'S SPECIAL</Text>}
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => openItemModal(item)} style={{ padding: 8 }}>
                  <Edit2 size={18} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteItem(item._id)} style={{ padding: 8 }}>
                  <Trash2 size={18} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={typography.h4}>{item.name}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => openCategoryModal(item)} style={{ padding: 8 }}>
                  <Edit2 size={18} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteCategory(item._id)} style={{ padding: 8 }}>
                  <Trash2 size={18} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Item Modal */}
      <Modal visible={itemModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.primary }]}>
            <View style={styles.modalHeader}>
              <Text style={[typography.h2, { color: colors.white }]}>{editingItemId ? 'Edit Item' : 'Add Item'}</Text>
              <TouchableOpacity onPress={() => setItemModalVisible(false)}><X color={colors.white} size={24} /></TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 0 }}>

              <TouchableOpacity style={[styles.imagePicker, { borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'transparent' }]} onPress={pickImage}>
                {itemImageUri ? (
                  <Image source={{ uri: itemImageUri.startsWith('/') ? `${getApiBaseUrl()}${itemImageUri}` : itemImageUri }} style={{ width: '100%', height: '100%', borderRadius: 12 }} resizeMode="contain" />
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <ImageIcon size={32} color="rgba(255,255,255,0.7)" />
                    <Text style={[typography.caption, { marginTop: 8, color: 'rgba(255,255,255,0.7)' }]}>Upload Image</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Input variant="glass" label="Name" placeholder="e.g. Chicken Momo" value={itemName} onChangeText={setItemName} />


              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Input variant="glass" label="Price (Rs)" keyboardType="numeric" placeholder="450" value={itemPrice} onChangeText={setItemPrice} /></View>
                <View style={{ flex: 1 }}><Input variant="glass" label="Discount (Rs)" keyboardType="numeric" placeholder="0" value={itemDiscount} onChangeText={setItemDiscount} /></View>
              </View>

              <Input variant="glass" label="Preparation Time (Mins)" keyboardType="numeric" placeholder="15" value={itemPrepTime} onChangeText={setItemPrepTime} />

              <Text style={[typography.body2, { marginBottom: 8, color: colors.white, fontWeight: '500' }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat._id}
                    style={[styles.catSelectBtn, { borderColor: 'rgba(255,255,255,0.3)' }, itemCategoryId === cat._id && { backgroundColor: colors.white, borderColor: colors.white }]}
                    onPress={() => setItemCategoryId(cat._id)}
                  >
                    <Text style={[styles.catSelectText, { color: 'rgba(255,255,255,0.7)' }, itemCategoryId === cat._id && { color: colors.primary, fontWeight: 'bold' }]}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={[styles.switchRow, { borderBottomColor: 'rgba(255,255,255,0.1)' }]}>
                <Text style={[typography.body1, { color: colors.white }]}>Available (In Stock)</Text>
                <Switch value={itemIsAvailable} onValueChange={setItemIsAvailable} trackColor={{ true: 'rgba(255,255,255,0.5)', false: 'rgba(255,255,255,0.2)' }} thumbColor={itemIsAvailable ? colors.white : '#f4f3f4'} />
              </View>

              <View style={[styles.switchRow, { marginBottom: 24, borderBottomColor: 'rgba(255,255,255,0.1)' }]}>
                <Text style={[typography.body1, { color: colors.white }]}>Today's Special</Text>
                <Switch value={itemIsSpecial} onValueChange={setItemIsSpecial} trackColor={{ true: 'rgba(255,255,255,0.5)', false: 'rgba(255,255,255,0.2)' }} thumbColor={itemIsSpecial ? colors.white : '#f4f3f4'} />
              </View>

              <Button variant="secondary" title={isSubmitting ? "Saving..." : "Save Item"} onPress={saveItem} disabled={isSubmitting} textStyle={{ color: colors.primary }} />
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Category Modal */}
      <Modal visible={categoryModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: 'auto' }]}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>{editingCatId ? 'Edit Category' : 'Add Category'}</Text>
              <TouchableOpacity onPress={() => setCategoryModalVisible(false)}><X color={colors.text} size={24} /></TouchableOpacity>
            </View>
            <Input label="Category Name" placeholder="e.g. Nepali Foods" value={catName} onChangeText={setCatName} />
            <Button title={isSubmitting ? "Saving..." : "Save Category"} onPress={saveCategory} disabled={isSubmitting} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: colors.surface },
  headerTitle: { ...typography.h2, color: colors.text },
  tabContainer: { flexDirection: 'row', paddingHorizontal: 24, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: colors.primary },
  tabText: { ...typography.body2, color: colors.subtext, fontWeight: '500' },
  activeTabText: { color: colors.primary, fontWeight: '700' },
  searchContainer: { paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.surface },
  listContent: { padding: 16 },
  card: { flexDirection: 'row', backgroundColor: colors.surface, padding: 12, borderRadius: 12, marginBottom: 12, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  itemThumb: { width: 60, height: 60, borderRadius: 8, backgroundColor: colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  imagePicker: { height: 150, backgroundColor: colors.background, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  catSelectBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  catSelectBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catSelectText: { ...typography.body2, color: colors.text },
  catSelectTextActive: { color: colors.white },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }
});
