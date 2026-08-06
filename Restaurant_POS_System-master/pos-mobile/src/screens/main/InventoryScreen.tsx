import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, TextInput, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Package, Search, Plus } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasAnyPermission } from '../../utils/permissions';

export const InventoryScreen = ({ navigation }: any) => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All'); 
  const [searchQuery, setSearchQuery] = useState('');
  const user = useSelector((state: RootState) => state.auth.user);
  
  // Can add or edit stock
  const canManageStock = user?.roleName === 'Owner' || user?.roleName === 'Admin' || user?.roleName === 'Manager' || hasAnyPermission(user, 'InventoryManagement');

  useEffect(() => {
    loadCachedInventory();
    fetchInventory();
  }, []);

  const loadCachedInventory = async () => {
    try {
      const cached = await AsyncStorage.getItem('@inventory_cache');
      if (cached) setProducts(JSON.parse(cached));
    } catch (e) {}
  };

  const fetchInventory = async () => {
    try {
      if (products.length === 0) setLoading(true);
      const response = await apiClient.get('/inventory');
      const data = response.data?.data || response.data || [];
      setProducts(data);
      await AsyncStorage.setItem('@inventory_cache', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to fetch inventory', error);
      // Try to sync offline queue if online
      syncOfflineQueue();
    } finally {
      setLoading(false);
    }
  };

  const syncOfflineQueue = async () => {
    try {
      const queueStr = await AsyncStorage.getItem('@inventory_offline_queue');
      if (queueStr) {
        const queue = JSON.parse(queueStr);
        if (queue.length > 0) {
          // Simplistic sync: For now, just clear it and refetch. In a real scenario we'd POST all items.
          // Full implementation of offline queue processor omitted for brevity but placeholder here.
        }
      }
    } catch(e) {}
  };

  const filteredProducts = products.filter((product) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      product.name?.toLowerCase().includes(searchLower) ||
      product.barcode?.toLowerCase().includes(searchLower) ||
      product.sku?.toLowerCase().includes(searchLower) ||
      product.category?.name?.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;

    if (filter === 'All') return true;
    if (filter === 'In Stock') return product.status === 'In Stock' || product.quantity > product.minStockLevel;
    if (filter === 'Low Stock') return product.status === 'Low Stock' || (product.quantity <= product.minStockLevel && product.quantity > 0);
    if (filter === 'Out of Stock') return product.status === 'Out of Stock' || product.quantity === 0;
    if (filter === 'Expiring Soon') {
      if (!product.expiryDate) return false;
      const thirtyDays = new Date();
      thirtyDays.setDate(thirtyDays.getDate() + 30);
      return new Date(product.expiryDate) <= thirtyDays && new Date(product.expiryDate) >= new Date();
    }
    return true;
  });

  const getStatusColor = (status: string, quantity: number) => {
    if (status === 'Out of Stock' || quantity === 0) return colors.danger;
    if (status === 'Low Stock' || quantity <= 10) return colors.warning; // or use orange
    return colors.success;
  };

  const renderProductCard = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={() => navigation.navigate('InventoryDetail', { product: item })}>
      <View style={styles.cardHeader}>
        {item.image ? (
          <Image source={{ uri: `http://10.0.2.2:5000${item.image}` }} style={styles.productImage} />
        ) : (
          <View style={styles.placeholderImage}>
            <Package size={20} color={colors.subtext} />
          </View>
        )}
        <View style={{ flex: 1, paddingRight: 10, paddingLeft: 12 }}>
          <Text style={styles.orderId} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.timeText}>
            {item.barcode ? `BC: ${item.barcode}` : item.sku ? `SKU: ${item.sku}` : `Min: ${item.minStockLevel} ${item.unit}`}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status, item.quantity) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status, item.quantity) }]}>
            {item.quantity} {item.unit}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Package size={16} color={colors.subtext} />
          <Text style={styles.infoText}>Cat: {item.category?.name || 'General'}</Text>
        </View>
        <Text style={styles.itemsText}>{item.status}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Inventory</Text>
          {canManageStock ? (
             <TouchableOpacity onPress={() => navigation.navigate('AddInventory')}>
                <Plus color={colors.white} size={24} />
             </TouchableOpacity>
          ) : (
             <View style={{ width: 24 }} />
          )}
        </View>

        <View style={styles.searchContainer}>
          <Search size={20} color={colors.subtext} style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search name, barcode, category..."
            placeholderTextColor={colors.subtext}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', 'In Stock', 'Low Stock', 'Out of Stock', 'Expiring Soon']}
          keyExtractor={(item) => item}
          renderItem={({ item: tab }) => (
            <TouchableOpacity 
              style={[styles.tab, filter === tab && styles.activeTab]}
              onPress={() => setFilter(tab)}
            >
              <Text style={[styles.tabText, filter === tab && styles.activeTabText]}>{tab}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filteredProducts.length === 0 ? (
        <View style={styles.centerContainer}>
          <Package size={48} color={colors.subtext} />
          <Text style={styles.emptyText}>No inventory items found.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item._id}
          renderItem={renderProductCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={fetchInventory}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10, marginBottom: 16 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, marginHorizontal: 20, borderRadius: 12, paddingHorizontal: 12 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, ...typography.body1, color: colors.text },
  tabContainer: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { marginRight: 12, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.background },
  activeTab: { backgroundColor: colors.primary },
  tabText: { ...typography.body2, color: colors.subtext, fontWeight: '500' },
  activeTabText: { color: colors.white },
  listContent: { padding: 24, paddingBottom: 100 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productImage: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.background },
  placeholderImage: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  orderId: { ...typography.h3, fontSize: 16, color: colors.text, marginBottom: 4 },
  timeText: { ...typography.caption, color: colors.subtext, flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoText: { ...typography.body2, color: colors.text, marginLeft: 8, fontWeight: '500' },
  itemsText: { ...typography.body2, color: colors.text, fontWeight: 'bold' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { ...typography.body1, color: colors.subtext, marginTop: 16 }
});
