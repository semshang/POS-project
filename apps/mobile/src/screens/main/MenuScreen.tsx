import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Modal, Alert, ScrollView, RefreshControl, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Utensils, Search, X, Plus, Minus, ShoppingCart, CheckCircle2, FileText, Clock, Sparkles, Settings } from 'lucide-react-native';
import { useResponsive } from '../../hooks/useResponsive';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient, getApiBaseUrl } from '../../api/client';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { CheckoutModal } from '../../components/CheckoutModal';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { socket } from '../../components/NotificationManager';
import NetInfo from '@react-native-community/netinfo';
import { saveOrderOffline } from '../../utils/syncManager';

interface CartItem {
  _id: string;
  name: string;
  price: number;
  qty: number;
  specialRequest?: string;
}

const AnimatedSuccessModal = ({ visible, orderData, onClose, onViewOrder }: any) => {
  const scale = useRef(new Animated.Value(0.8)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }),
      ]).start(() => {
        Animated.spring(checkScale, { toValue: 1, friction: 3, tension: 40, useNativeDriver: true }).start();
      });
    } else {
      opacity.setValue(0);
      scale.setValue(0.8);
      checkScale.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.modalOverlay}>
      <Animated.View style={[styles.successCard, { opacity, transform: [{ scale }] }]}>
        <View style={styles.successIconWrapper}>
          <View style={styles.successIconBg} />
          <Animated.View style={{ transform: [{ scale: checkScale }] }}>
            <CheckCircle2 color={colors.primary} size={72} />
          </Animated.View>
          <Sparkles color="#F59E0B" size={16} style={{ position: 'absolute', top: -10, left: -10 }} />
          <Sparkles color="#10B981" size={12} style={{ position: 'absolute', bottom: -5, right: -15 }} />
          <Sparkles color="#3B82F6" size={14} style={{ position: 'absolute', top: 20, right: -20 }} />
        </View>

        <Text style={styles.successTitle}>Order Placed!</Text>
        <Text style={styles.successSubtext}>Your order has been created successfully.{"\n"}Thank you!</Text>

        <View style={styles.successStatsBox}>
          <View style={styles.successStatItem}>
            <FileText color={colors.primary} size={24} style={{ marginBottom: 6 }} />
            <Text style={styles.statLabel}>Order No.</Text>
            <Text style={styles.statValue}>#{orderData?._id?.slice(-5).toUpperCase() || 'N/A'}</Text>
          </View>
          <View style={styles.successStatDivider} />
          <View style={styles.successStatItem}>
            <Utensils color={colors.primary} size={24} style={{ marginBottom: 6 }} />
            <Text style={styles.statLabel}>Room/Order Type</Text>
            <Text style={styles.statValue}>{orderData?.roomNo || 'Take Away'}</Text>
          </View>
          <View style={styles.successStatDivider} />
          <View style={styles.successStatItem}>
            <Clock color={colors.primary} size={24} style={{ marginBottom: 6 }} />
            <Text style={styles.statLabel}>Time</Text>
            <Text style={styles.statValue}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </View>
        </View>

        <Button title="View Receipt" onPress={onViewOrder} style={styles.viewOrderBtn} />
        <TouchableOpacity onPress={onClose} style={styles.continueBtn}>
          <Text style={styles.continueBtnText}>Start New Order</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export const MenuScreen = ({ navigation, route }: any) => {
  const { width, isTablet, getGridColumns } = useResponsive();
  const menuAreaWidth = isTablet ? width * (2 / 3) : width;
  const menuCols = getGridColumns(150, menuAreaWidth);
  const cardWidthStr = `${100 / menuCols - 2}%`;
  const user = useSelector((state: RootState) => state.auth.user);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const displayCategories = ['All', ...categories.map(c => c.name)];
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedItemToView, setSelectedItemToView] = useState<any>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, []);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [orderType, setOrderType] = useState<'Room Service' | 'Take Away'>('Room Service');
  const [roomNo, setRoomNo] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in');
  const [discountAmount, setDiscountAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customItemModalVisible, setCustomItemModalVisible] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [viewOrderVisible, setViewOrderVisible] = useState(false);
  const [placedOrderData, setPlacedOrderData] = useState<any>(null);

  const handlePaymentSuccess = async (payments: { method: string; amount: number }[]) => {
    if (!placedOrderData) return;
    try {
      await apiClient.put(`/order/${placedOrderData._id}`, {
        orderStatus: 'Completed',
        paymentStatus: 'Paid',
        payments: payments
      });
      setPaymentModalVisible(false);
      setViewOrderVisible(false);
      Alert.alert('Success', 'Payment completed successfully');
      navigation.goBack(); // Go back after payment since room is now available
    } catch (error) {
      Alert.alert('Error', 'Failed to process payment');
    }
  };


  const [activeOrderId, setActiveOrderId] = useState<string | null>(route.params?.existingOrderId || null);

  useEffect(() => {
    fetchData();

    if (route.params?.roomId) {
      setOrderType('Room Service');
      if (route.params?.roomNo) setRoomNo(route.params.roomNo.toString());
      if (route.params?.guestName) setCustomerName(route.params.guestName.toString());
    }

    if (!user?.outlet) return;

    if (!socket.connected) {
      socket.connect();
    }

    socket.on('menuItemAdded', (newItem) => {
      setMenuItems(prev => [newItem, ...prev]);
    });
    socket.on('menuItemUpdated', (updatedItem) => {
      setMenuItems(prev => prev.map(item => item._id === updatedItem._id ? updatedItem : item));
      if (updatedItem.isAvailable === false) {
        setCart(prev => prev.filter(c => c._id !== updatedItem._id));
      }
    });
    socket.on('menuItemDeleted', (deletedId) => {
      setMenuItems(prev => prev.filter(item => item._id !== deletedId));
      setCart(prev => prev.filter(c => c._id !== deletedId));
    });

    return () => {
      socket.off('menuItemAdded');
      socket.off('menuItemUpdated');
      socket.off('menuItemDeleted');
    };
  }, [user?.outlet, route.params]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const offline = await NetInfo.fetch().then(s => !s.isConnected);
      setIsOffline(offline);

      if (offline) {
        const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
        const cachedMenu = await getCachedData(CACHE_KEYS.MENU);
        const cachedCat = await getCachedData(CACHE_KEYS.CATEGORIES);
        if (cachedMenu) setMenuItems(cachedMenu);
        if (cachedCat) setCategories(cachedCat);
        return;
      }

      const [menuRes, catRes] = await Promise.all([
        apiClient.get('/menu'),
        apiClient.get('/category')
      ]);

      let menus = [];
      let cats = [];

      if (menuRes.data?.data) menus = menuRes.data.data;
      else if (menuRes.data?.menuItems) menus = menuRes.data.menuItems;

      if (catRes.data?.categories) cats = catRes.data.categories;
      else if (catRes.data?.data) cats = catRes.data.data;

      setMenuItems(menus);
      setCategories(cats);

      const { cacheData, CACHE_KEYS, cacheImage } = await import('../../utils/OfflineCacheManager');
      await cacheData(CACHE_KEYS.MENU, menus);
      await cacheData(CACHE_KEYS.CATEGORIES, cats);

      // Async pre-fetch images for offline caching
      menus.forEach((item: any) => {
        if (item.image) {
          cacheImage(item.image).catch(() => {});
        }
      });
    } catch (error) {
      console.error('Failed to fetch menu', error);
      // Fallback on error if it's a network issue
      const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
      const cachedMenu = await getCachedData(CACHE_KEYS.MENU);
      if (cachedMenu) {
         setMenuItems(cachedMenu);
         setIsOffline(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const addToCart = useCallback((item: any) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) {
        return prev.map(i => i._id === item._id ? { ...i, qty: i.qty + 1 } : i);
      }
      const effectivePrice = Math.max(0, (item.price || 0) - (item.discount || 0));
      return [...prev, { _id: item._id, name: item.name, price: effectivePrice, qty: 1, specialRequest: '' }];
    });
  }, []);

  const addCustomItemToCart = () => {
    if (!customItemName || !customItemPrice) return;
    const customItem = {
      _id: 'custom-' + Date.now(),
      name: customItemName,
      price: parseFloat(customItemPrice),
      image: '',
      category: 'Custom',
      isAvailable: true,
      isCustom: true
    };
    addToCart(customItem);
    setCustomItemModalVisible(false);
    setCustomItemName('');
    setCustomItemPrice('');
  };

  const updateCartQty = useCallback((id: string, delta: number) => {
    setCart((prev) => prev.map(i => {
      if (i._id === id) {
        const newQty = Math.max(0, i.qty + delta);
        return { ...i, qty: newQty };
      }
      return i;
    }).filter(i => i.qty > 0));
  }, []);

  const updateSpecialRequest = (id: string, req: string) => {
    setCart((prev) => prev.map(i => i._id === id ? { ...i, specialRequest: req } : i));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  const submitOrder = async () => {
    if (cart.length === 0) return;
    proceedWithSubmit(orderType);
  };

  const proceedWithSubmit = async (currentOrderType: string) => {
    try {
      setIsSubmitting(true);
      const items = cart.map(item => ({
        itemId: item._id,
        name: item.name,
        pricePerQuantity: item.price,
        quantity: item.qty,
        price: item.price * item.qty,
        specialRequest: item.specialRequest,
        isCustom: item._id.startsWith('custom-')
      }));

      const discountVal = parseFloat(discountAmount) || 0;
      const finalTotal = Math.max(0, cartTotal - discountVal);
      const params = route.params as any;
      let orderResponseData = null;

      if (activeOrderId) {
        const res = await apiClient.put(`/order/${activeOrderId}`, {
          appendItems: true,
          items: items
        });
        orderResponseData = res.data?.data || res.data;
      } else {
        const payload: any = {
          customerDetails: { name: customerName, phone: '0000000000', guests: 1 },
          orderStatus: 'New',
          orderType: currentOrderType,
          bills: {
            total: cartTotal,
            discount: discountVal,
            tax: 0,
            totalWithTax: finalTotal
          },
          items
        };


        if (currentOrderType === 'Room Service') {
          payload.roomNumber = roomNo; // Added explicit roomNumber
          payload.paymentMethod = "Room Bill";
          if (params?.roomId) payload.room = params.roomId;
          payload.customerDetails.name = customerName;
        }

        const netState = await NetInfo.fetch();
        if (!netState.isConnected) {
           await saveOrderOffline(payload);
           Alert.alert('Offline Mode', 'Order saved offline. Will sync when connected.');
           setCart([]);
           setCheckoutVisible(false);
           setIsSubmitting(false);
           return;
        }

        try {
          const res = await apiClient.post('/order', payload);
          orderResponseData = res.data?.data || res.data;
          if (orderResponseData?._id) {
            setActiveOrderId(orderResponseData._id);
          }
        } catch (apiErr: any) {
          if (apiErr.message === 'Network Error' || apiErr.code === 'ECONNABORTED' || apiErr.message?.includes('Network')) {
            await saveOrderOffline(payload);
            Alert.alert('Offline Mode', 'Order saved offline due to network issue. Will sync when connected.');
            setCart([]);
            setCheckoutVisible(false);
            setIsSubmitting(false);
            return;
          }
          throw apiErr;
        }
      }

      setPlacedOrderData(orderResponseData);
      setCart([]);
      setCheckoutVisible(false);
      setSuccessModalVisible(true);

    } catch (error: any) {
      const backendErrorMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Unknown error';
      console.error('[ORDER DEBUG] Failed to create order. Response:', error.response?.data || error);
      Alert.alert('Error', `Failed to create order: ${backendErrorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredMenu = menuItems.filter((item) => {
    const matchesSearch = item.name?.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'All' || item.categoryId?.name === activeCategory || item.categoryId === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const renderMenuItem = useCallback(({ item }: { item: any }) => {
    const cartItem = cart.find(i => i._id === item._id);
    return (
      <MenuItemCard
        item={item}
        cartItem={cartItem}
        isTablet={isTablet}
        cardWidth={cardWidthStr}
        onPressItem={setSelectedItemToView}
        onAddCart={addToCart}
        onUpdateCartQty={updateCartQty}
      />
    );
  }, [cart, isTablet, cardWidthStr, setSelectedItemToView, addToCart, updateCartQty]);

  const renderCart = () => (
    <View style={isTablet ? { flex: 1, backgroundColor: colors.surface, borderLeftWidth: 1, borderColor: colors.border } : styles.modalContent}>
      <View style={[styles.modalHeader, isTablet && { padding: 16, borderBottomWidth: 1, borderColor: colors.border }]}>
        <Text style={typography.h2}>Current Order</Text>
        {!isTablet && (
          <TouchableOpacity onPress={() => setCheckoutVisible(false)}>
            <X color={colors.text} size={24} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={[styles.cartList, isTablet && { paddingHorizontal: 16 }]} showsVerticalScrollIndicator={false}>
        {cart.map(item => (
          <View key={item._id} style={styles.cartItemRow}>
            <View style={{ flex: 1 }}>
              <Text style={typography.body1}>{item.name} (x{item.qty})</Text>
              <Text style={typography.caption}>Rs. {(item.price * item.qty).toFixed(2)}</Text>
              <Input
                placeholder="Special Request"
                value={item.specialRequest}
                onChangeText={(val) => updateSpecialRequest(item._id, val)}
                style={{ marginTop: 8, paddingVertical: 8 }}
              />
            </View>
            <TouchableOpacity onPress={() => updateCartQty(item._id, -item.qty)} style={{ padding: 8 }}>
              <X color={colors.error} size={20} />
            </TouchableOpacity>
          </View>
        ))}

        <Text style={[typography.h4, { marginTop: 16, marginBottom: 8 }]}>Order Type</Text>
        <View style={styles.orderTypeContainer}>
          {['Room Service', 'Take Away'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.typeBtn, orderType === type && styles.typeBtnActive]}
              onPress={() => setOrderType(type as any)}
            >
              <Text style={[styles.typeBtnText, orderType === type && styles.typeBtnTextActive]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>


        {orderType === 'Room Service' && (
          <Input label="Room Number" placeholder="e.g. 101" value={roomNo} onChangeText={setRoomNo} />
        )}

        <View style={styles.totalRow}>
          <Text style={typography.h3}>Total</Text>
          <Text style={[typography.h3, { color: colors.primary }]}>
            Rs. {Math.max(0, cartTotal - (parseFloat(discountAmount) || 0)).toFixed(2)}
          </Text>
        </View>

        {isTablet && (
          <Button
            title={isSubmitting ? "Processing..." : "Place Order"}
            onPress={submitOrder}
            disabled={isSubmitting || cart.length === 0}
            style={{ marginTop: 16 }}
          />
        )}
        <Button
          title="Add More Items"
          onPress={() => setCheckoutVisible(false)}
          style={{ marginTop: 8, marginBottom: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
          textStyle={{ color: colors.text }}
        />
      </ScrollView>

      {!isTablet && (
        <Button
          title={isSubmitting ? "Processing..." : "Place Order"}
          onPress={submitOrder}
          disabled={isSubmitting || cart.length === 0}
          style={{ marginTop: 16 }}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={{ flex: 1, flexDirection: isTablet ? 'row' : 'column' }}>
        <View style={{ flex: isTablet ? 2 : 1 }}>
          <View style={[styles.header, { paddingBottom: 16 }]}>
            <View style={styles.headerRow}>
              <View style={{ width: 24 }} />
              <Text style={[typography.h3, { color: colors.white, textAlign: 'center', flex: 1 }]}>Menu Items</Text>
              <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                <TouchableOpacity onPress={() => setCheckoutVisible(true)} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ShoppingCart size={24} color={colors.white} />
                  {totalItems > 0 && (
                    <View style={{ backgroundColor: colors.danger, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2, marginLeft: -10, marginTop: -10 }}>
                      <Text style={{ color: colors.white, fontSize: 10, fontWeight: 'bold' }}>{totalItems}</Text>
                    </View>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.navigate('More')}>
                  <Settings size={24} color={colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          {isOffline && (
            <View style={{ backgroundColor: colors.warning, padding: 8, alignItems: 'center' }}>
              <Text style={{ color: colors.white, fontWeight: 'bold' }}>Offline Mode - Showing Cached Data</Text>
            </View>
          )}

          <View style={styles.searchContainer}>
            <Input
              placeholder="Search menu items..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftIcon={<Search size={20} color={colors.subtext} />}
              style={{ marginBottom: 0 }}
            />
          </View>

          <View>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={displayCategories}
              keyExtractor={(item) => item}
              contentContainerStyle={styles.categoryList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.categoryTab, activeCategory === item && styles.activeCategoryTab]}
                  onPress={() => setActiveCategory(item)}
                >
                  <Text style={[styles.categoryTabText, activeCategory === item && styles.activeCategoryTabText]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : filteredMenu.length === 0 ? (
            <ScrollView
              contentContainerStyle={styles.centerContainer}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
            >
              <Utensils size={48} color={colors.border} />
              <Text style={styles.emptyText}>{searchQuery ? `No items match '${searchQuery}'` : 'No menu items found.'}</Text>
            </ScrollView>
          ) : (
            <FlatList
              data={filteredMenu}
              keyExtractor={(item) => item._id}
              renderItem={renderMenuItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              initialNumToRender={8}
              maxToRenderPerBatch={10}
              windowSize={5}
              removeClippedSubviews={true}
              key={`menu-grid-${menuCols}`}
              numColumns={menuCols}
              columnWrapperStyle={styles.row}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
            />
          )}
        </View>

        {isTablet ? renderCart() : (
          <>
            {totalItems > 0 && (
              <TouchableOpacity style={styles.floatingCart} onPress={() => setCheckoutVisible(true)}>
                <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{totalItems}</Text></View>
                <ShoppingCart color={colors.white} size={24} style={{ marginRight: 8 }} />
                <Text style={styles.cartTotalText}>View Order (Rs. {cartTotal.toFixed(2)})</Text>
              </TouchableOpacity>
            )}

            <Modal visible={checkoutVisible} transparent animationType="slide">
              <View style={styles.modalOverlay}>
                {renderCart()}
              </View>
            </Modal>
          </>
        )}
      </View>

      <Modal visible={!!selectedItemToView} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isTablet && { width: '50%', alignSelf: 'center' }]}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>{selectedItemToView?.name}</Text>
              <TouchableOpacity onPress={() => setSelectedItemToView(null)}><X size={24} color={colors.text} /></TouchableOpacity>
            </View>

            <Image
              source={{ uri: selectedItemToView?.image?.startsWith('http') ? selectedItemToView.image : `${getApiBaseUrl()}${selectedItemToView?.image}` }}
              style={{ width: '100%', height: 200, borderRadius: 12, marginBottom: 16 }}
              defaultSource={{ uri: `https://ui-avatars.com/api/?name=${selectedItemToView?.name?.charAt(0)}&background=1E7B44&color=fff&size=150` }}
              resizeMode="contain"
            />
            <Text style={typography.h3}>Rs. {selectedItemToView?.price}</Text>
            <Text style={[typography.body1, { marginVertical: 12 }]}>{selectedItemToView?.description || 'No description available.'}</Text>

            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <View style={{ backgroundColor: colors.surface, padding: 8, borderRadius: 8, flex: 1, alignItems: 'center' }}>
                <Clock color={colors.subtext} size={20} style={{ marginBottom: 4 }} />
                <Text style={typography.caption}>{selectedItemToView?.preparationTime || 15} mins</Text>
              </View>
              <View style={{ backgroundColor: colors.surface, padding: 8, borderRadius: 8, flex: 1, alignItems: 'center' }}>
                <Utensils color={colors.subtext} size={20} style={{ marginBottom: 4 }} />
                <Text style={typography.caption}>{selectedItemToView?.dietaryTags || 'None'}</Text>
              </View>
            </View>

            <Button
              title={selectedItemToView?.isAvailable === false ? "Out of Stock" : "Add to Order"}
              onPress={() => { addToCart(selectedItemToView); setSelectedItemToView(null); }}
              disabled={selectedItemToView?.isAvailable === false}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={customItemModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>Add Custom Item</Text>
              <TouchableOpacity onPress={() => setCustomItemModalVisible(false)}>
                <X color={colors.text} size={24} />
              </TouchableOpacity>
            </View>
            <Input label="Item Name" placeholder="e.g. Custom Item" value={customItemName} onChangeText={setCustomItemName} />
            <Input label="Price (Rs)" placeholder="e.g. 500" keyboardType="numeric" value={customItemPrice} onChangeText={setCustomItemPrice} />
            <Button title="Add to Order" onPress={addCustomItemToCart} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>

      {/* Animated Success Modal */}
      <Modal visible={successModalVisible} transparent animationType="fade">
        <AnimatedSuccessModal
          visible={successModalVisible}
          orderData={placedOrderData}
          onClose={() => { setSuccessModalVisible(false); setActiveOrderId(null); }}
          onViewOrder={() => { setSuccessModalVisible(false); setActiveOrderId(null); navigation.navigate('Orders'); }}
        />
      </Modal>

      {/* Detailed Order Receipt Modal */}
      <Modal visible={viewOrderVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isTablet && { width: '50%', alignSelf: 'center', maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>Order #{placedOrderData?._id?.slice(-5).toUpperCase()}</Text>
              <TouchableOpacity onPress={() => setViewOrderVisible(false)}><X color={colors.text} size={24} /></TouchableOpacity>
            </View>
            <Text style={typography.h4}>{placedOrderData?.orderType}: {placedOrderData?.roomNo || 'N/A'}</Text>

            <View style={styles.divider} />
            <Text style={typography.h4}>Items:</Text>
            <ScrollView style={{ maxHeight: 200, marginVertical: 12 }} showsVerticalScrollIndicator={false}>
              {placedOrderData?.items?.map((item: any, idx: number) => (
                <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={typography.body1}>{item.quantity}x {item.name}</Text>
                  <Text style={typography.body1}>Rs. {item.price}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.divider} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={typography.body2}>Subtotal</Text>
              <Text style={typography.body2}>Rs. {placedOrderData?.bills?.total}</Text>
            </View>
            {placedOrderData?.bills?.tax > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={typography.body2}>Tax</Text>
                <Text style={typography.body2}>Rs. {placedOrderData?.bills?.tax}</Text>
              </View>
            )}
            {placedOrderData?.bills?.discount > 0 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={[typography.body2, { color: colors.success }]}>Discount</Text>
                <Text style={[typography.body2, { color: colors.success }]}>-Rs. {placedOrderData?.bills?.discount}</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: colors.border }}>
              <Text style={typography.h3}>Grand Total</Text>
              <Text style={[typography.h3, { color: colors.primary }]}>Rs. {placedOrderData?.bills?.totalWithTax}</Text>
            </View>

            <View style={styles.divider} />
            <Text style={typography.h4}>Status: <Text style={{ color: colors.warning }}>{placedOrderData?.orderStatus}</Text></Text>


            <View style={styles.divider} />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Button title="Cancel Order" style={{ flex: 1, backgroundColor: colors.error }} onPress={() => setViewOrderVisible(false)} />
              <Button title="Print Receipt" style={{ flex: 1, backgroundColor: colors.subtext }} onPress={() => setViewOrderVisible(false)} />
              <Button title="Payment" style={{ flex: 1, backgroundColor: colors.success }} onPress={() => { setViewOrderVisible(false); setPaymentModalVisible(true); }} />
            </View>
          </View>
        </View>
      </Modal>

      {placedOrderData && (
        <CheckoutModal
          visible={paymentModalVisible}
          onClose={() => setPaymentModalVisible(false)}
          onSuccess={handlePaymentSuccess}
          totalAmount={placedOrderData.bills?.totalWithTax || 0}
        />
      )}

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  headerTitle: { ...typography.h2, color: colors.primary },
  refreshBtn: { ...typography.body2, color: colors.primary, fontWeight: '600' },
  searchContainer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 4, backgroundColor: colors.surface },
  categoryList: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  categoryTab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.background, marginHorizontal: 4 },
  activeCategoryTab: { backgroundColor: colors.primary },
  categoryTabText: { ...typography.body2, color: colors.subtext, fontWeight: '500' },
  activeCategoryTabText: { color: colors.white },
  listContent: { padding: 16, paddingBottom: 100 },
  row: { justifyContent: 'space-between', paddingHorizontal: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3, overflow: 'hidden' },
  itemImage: { width: '100%', height: 120, backgroundColor: colors.background },
  itemDetails: { padding: 12 },
  itemName: { ...typography.h3, fontSize: 14, color: colors.text, marginBottom: 4 },
  itemCategory: { ...typography.caption, color: colors.subtext, marginBottom: 8 },
  itemPrice: { ...typography.body1, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  addBtn: { paddingVertical: 8, minHeight: 32 },
  qtyContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  qtyText: { ...typography.h4, color: colors.text },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { ...typography.body1, color: colors.subtext, marginTop: 16 },
  floatingCart: { position: 'absolute', bottom: 20, left: 20, right: 20, backgroundColor: colors.primary, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  cartBadge: { position: 'absolute', top: -8, left: -8, backgroundColor: colors.error, borderRadius: 12, width: 24, height: 24, justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  cartBadgeText: { color: colors.white, fontSize: 12, fontWeight: 'bold' },
  cartTotalText: { ...typography.h3, color: colors.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '100%', backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%', alignSelf: 'flex-end', marginTop: 'auto' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cartList: { flexGrow: 0 },
  cartItemRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row', alignItems: 'center' },
  orderTypeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  typeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginHorizontal: 4 },
  typeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeBtnText: { ...typography.body2, color: colors.text },
  typeBtnTextActive: { color: colors.white },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  outOfStockOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  outOfStockText: { color: colors.white, fontWeight: 'bold', fontSize: 14, transform: [{ rotate: '-15deg' }] },
  specialOverlay: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.warning, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  specialText: { color: colors.white, fontSize: 10, fontWeight: 'bold' },
  discountText: { ...typography.caption, color: colors.success, fontWeight: 'bold', textDecorationLine: 'line-through' },
  itemPriceStrike: { ...typography.caption, color: colors.subtext, textDecorationLine: 'line-through' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },

  // Success Modal Specific Styles
  successCard: { backgroundColor: colors.surface, borderRadius: 24, padding: 24, width: '90%', maxWidth: 400, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  successIconWrapper: { alignItems: 'center', justifyContent: 'center', marginBottom: 16, marginTop: 12, width: 100, height: 100 },
  successIconBg: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: colors.successBg },
  successTitle: { ...typography.h1, color: colors.primary, marginBottom: 8, marginTop: 16 },
  successSubtext: { ...typography.body2, color: colors.subtext, textAlign: 'center', marginBottom: 32 },
  successStatsBox: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 16, padding: 16, width: '100%', marginBottom: 32, justifyContent: 'space-between' },
  successStatItem: { flex: 1, alignItems: 'center' },
  successStatDivider: { width: 1, backgroundColor: '#E5E7EB', marginHorizontal: 8 },
  statLabel: { ...typography.caption, color: colors.subtext, marginBottom: 8 },
  statValue: { ...typography.body2, fontWeight: 'bold', color: colors.text },
  viewOrderBtn: { width: '100%', marginBottom: 8, backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 12 },
  continueBtn: { paddingVertical: 16, width: '100%', alignItems: 'center' },
  continueBtnText: { ...typography.body1, color: colors.primary, fontWeight: 'bold' },
});

const MenuItemCard = React.memo(({ item, cartItem, isTablet, cardWidth, onPressItem, onAddCart, onUpdateCartQty }: any) => {
  const isOut = item.isAvailable === false;
  const [imgUri, setImgUri] = useState<string>(item.image?.startsWith('http') ? item.image : `${getApiBaseUrl()}${item.image}`);

  useEffect(() => {
    let isMounted = true;
    if (item.image) {
      import('../../utils/OfflineCacheManager').then(({ getLocalImageUri }) => {
        getLocalImageUri(item.image).then(uri => {
          if (isMounted && uri) setImgUri(uri);
        });
      });
    }
    return () => { isMounted = false; };
  }, [item.image]);

  return (
    <View style={[styles.card, { width: cardWidth || (isTablet ? '31%' : '48%') }, isOut && { opacity: 0.6 }]}>
      <TouchableOpacity activeOpacity={0.8} onPress={() => onPressItem(item)}>
        <Image
          source={{ uri: imgUri }}
          style={styles.itemImage}
          defaultSource={{ uri: `https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=1E7B44&color=fff&size=150` }}
          resizeMode="contain"
        />
        {isOut && (
          <View style={styles.outOfStockOverlay}>
            <Text style={styles.outOfStockText}>OUT OF STOCK</Text>
          </View>
        )}
        {item.isTodaysSpecial && !isOut && (
          <View style={styles.specialOverlay}>
            <Text style={styles.specialText}>TODAY'S SPECIAL</Text>
          </View>
        )}
      </TouchableOpacity>
      <View style={styles.itemDetails}>
        <TouchableOpacity activeOpacity={0.8} onPress={() => onPressItem(item)}>
          <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.itemCategory}>{item.category?.name || 'Category'} {item.preparationTime ? `• ${item.preparationTime}m` : ''}</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          {item.discount > 0 ? (
            <>
              <Text style={styles.itemPriceStrike}>Rs. {item.price?.toFixed(2) || '0.00'}</Text>
              <Text style={styles.itemPrice}> Rs. {Math.max(0, (item.price || 0) - item.discount).toFixed(2)}</Text>
            </>
          ) : (
            <Text style={styles.itemPrice}>Rs. {item.price?.toFixed(2) || '0.00'}</Text>
          )}
        </View>

        {cartItem ? (
          <View style={styles.qtyContainer}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => onUpdateCartQty(item._id, -1)}>
              <Minus size={16} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.qtyText}>{cartItem.qty}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => onUpdateCartQty(item._id, 1)}>
              <Plus size={16} color={colors.white} />
            </TouchableOpacity>
          </View>
        ) : (
          <Button
            title={isOut ? "Unavailable" : "Order"}
            onPress={() => onAddCart(item)}
            disabled={isOut}
            style={[styles.addBtn, isOut && { backgroundColor: colors.border }]}
            textStyle={{ fontSize: 12 }}
          />
        )}
      </View>
    </View>
  );
});
