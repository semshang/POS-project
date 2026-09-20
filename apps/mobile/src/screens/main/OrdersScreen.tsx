import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, Alert, ScrollView, RefreshControl, DeviceEventEmitter } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClipboardList, Clock, ChevronRight, User, X, AlertTriangle, ArrowRightLeft, Pause, Check, XCircle, CreditCard, ArrowRight, Utensils, RefreshCw } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { socket } from '../../components/NotificationManager';
import { CheckoutModal } from '../../components/CheckoutModal';
import { useResponsive } from '../../hooks/useResponsive';
import { StatusModal } from '../../components/StatusModalManager';
import { useFocusEffect } from '@react-navigation/native';

// Card/detail heading: show the human-meaningful room number (or the order type
// for non-room orders) instead of the opaque order id. Falls back to the short
// id only when no room is known — e.g. a Room Service order whose room was deleted.
const orderHeading = (o: any) => {
  const roomLabel = o?.roomNumber || o?.room?.roomNo;
  if (o?.orderType === 'Take Away') return 'Take Away';
  if (o?.orderType === 'Delivery') return 'Delivery';
  return roomLabel ? `Room ${roomLabel}` : `Order #${o?._id?.slice(-5).toUpperCase() || ''}`;
};

export const OrdersScreen = ({ route }: any) => {
  const { isTablet } = useResponsive();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(route?.params?.filter || 'Active'); 
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [transferRoomNo, setTransferRoomNo] = useState('');
  const [showTransferInput, setShowTransferInput] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await fetchOrders(false);
    setRefreshing(false);
  }, []);
  
  const [, setTick] = useState(0);

  // Re-fetch orders every time the Orders tab is focused
  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [])
  );

  useEffect(() => {
    if (route?.params?.filter) {
      setFilter(route.params.filter);
    }

    const interval = setInterval(() => setTick(t => t + 1), 60000);

    socket.on('newOrder', (order) => {
       setOrders(prev => [order, ...prev]);
    });

    socket.on('orderUpdated', (updatedOrder) => {
       setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
       // Keep the always-mounted tablet detail pane in sync: if the order that
       // changed elsewhere is the one on screen, refresh it so its status and
       // receipt line never go stale.
       setSelectedOrder((prev: any) => (prev && prev._id === updatedOrder._id ? updatedOrder : prev));
    });

    const syncListener = DeviceEventEmitter.addListener('offlineSyncComplete', () => {
      fetchOrders(false);
    });

    return () => {
       clearInterval(interval);
       socket.off('newOrder');
       socket.off('orderUpdated');
       syncListener.remove();
    };
  }, [route?.params?.filter]);

  useEffect(() => {
    if (route?.params?.openOrderId && orders.length > 0) {
      const orderToOpen = orders.find((o: any) => o._id === route.params.openOrderId);
      if (orderToOpen) {
        setSelectedOrder(orderToOpen);
        setModalVisible(true);
      }
    }
  }, [route?.params?.openOrderId, orders]);

  const fetchOrders = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      
      const { default: NetInfo } = await import('@react-native-community/netinfo');
      const offline = await NetInfo.fetch().then(s => !s.isConnected);
      setIsOffline(offline);

      if (offline) {
        const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
        const { getOfflineOrders } = await import('../../utils/syncManager');
        const cachedOrders = await getCachedData(CACHE_KEYS.ORDERS);
        const offlinePendingOrders = await getOfflineOrders();
        if (cachedOrders || offlinePendingOrders.length > 0) {
          setOrders([...offlinePendingOrders, ...(cachedOrders || [])]);
        }
        return;
      }

      const response = await apiClient.get('/order');
      let fetchedOrders = [];
      if (response.data?.data) {
        fetchedOrders = response.data.data;
      } else if (Array.isArray(response.data)) {
        fetchedOrders = response.data;
      }
      
      const { getOfflineOrders } = await import('../../utils/syncManager');
      const offlinePendingOrders = await getOfflineOrders();
      
      const combinedOrders = [...offlinePendingOrders, ...fetchedOrders];
      setOrders(combinedOrders);
      
      const { cacheData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
      await cacheData(CACHE_KEYS.ORDERS, fetchedOrders);
    } catch (error) {
      console.error('Failed to fetch orders', error);
      const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
      const { getOfflineOrders } = await import('../../utils/syncManager');
      
      const cachedOrders = await getCachedData(CACHE_KEYS.ORDERS);
      const offlinePendingOrders = await getOfflineOrders();
      
      if (cachedOrders || offlinePendingOrders.length > 0) {
        setOrders([...offlinePendingOrders, ...(cachedOrders || [])]);
        setIsOffline(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (status: string, additionalPayload: any = {}) => {
    if (!selectedOrder) return;
    try {
      const payload = { orderStatus: status, ...additionalPayload };
      if (__DEV__) console.log(`[CANCEL DEBUG] Sending PUT to /order/${selectedOrder._id}`, payload);
      
      const response = await apiClient.put(`/order/${selectedOrder._id}`, payload);
      
      if (__DEV__) console.log(`[CANCEL DEBUG] Response Status:`, response.status);
      if (__DEV__) console.log(`[CANCEL DEBUG] Response Body:`, response.data);

      const isSuccess = (response.status >= 200 && response.status < 300) || response.data?.success === true || !!response.data?.data;

      if (isSuccess) {
        if (status === 'Cancelled') {
          setCancelModalVisible(false);
          setModalVisible(false);
        }
        StatusModal.showSuccess(`Order marked as ${status}`);
        fetchOrders(false);
        
        // Update selected order locally to reflect immediately
        setSelectedOrder((prev: any) => ({ ...prev, orderStatus: status }));
      } else {
        throw new Error('Non-success response: ' + JSON.stringify(response.data));
      }
    } catch (error: any) {
      const backendErrorMsg = error.response?.data?.message || error.response?.data?.error || error.message || 'Unknown error';
      if (__DEV__) console.error('[CANCEL DEBUG] API Failure:', {
        message: error.message,
        responseStatus: error.response?.status,
        responseData: error.response?.data,
      });
      StatusModal.showError(`Failed: ${backendErrorMsg}`);
    }
  };

  const submitCancelOrder = () => {
    updateOrderStatus('Cancelled');
  };

  const handleCheckout = async (payments: { method: string; amount: number }[]) => {
    if (!selectedOrder) return;
    try {
      const response = await apiClient.put(`/order/${selectedOrder._id}`, {
        orderStatus: 'Completed',
        paymentStatus: 'Paid',
        payments: payments
      });
      
      // Check both standard HTTP status (if real backend) AND data.success (for mock/offline backend)
      const isSuccess = (response.status >= 200 && response.status < 300) || response.data?.success === true || !!response.data?.data;

      if (isSuccess) {
        setCheckoutVisible(false);
        setModalVisible(false);
        StatusModal.showSuccess('Payment processed successfully');
        
        // Immediately reflect the settled order in the always-mounted detail
        // pane; without this it keeps the pre-payment status until a manual
        // reselect. Fall back to a local status patch if the server sent no doc.
        const updated = response.data?.data;
        setSelectedOrder((prev: any) =>
          updated ?? (prev ? { ...prev, orderStatus: 'Completed', paymentStatus: 'Paid' } : prev)
        );

        // Wait for fetchOrders to resolve before finishing
        await fetchOrders(false);
      } else {
        throw new Error('Non-success response: ' + JSON.stringify(response.data));
      }
    } catch (error: any) {
      if (__DEV__) console.error('Payment API Failure:', {
        message: error.message,
        responseStatus: error.response?.status,
        responseData: error.response?.data,
      });
      StatusModal.showError('Failed to process payment');
    }
  };

  const transferRoom = async () => {
    if (!selectedOrder || !transferRoomNo) return;
    try {
      await apiClient.put(`/order/${selectedOrder._id}`, { notes: `Transferred to Room ${transferRoomNo}` });
      StatusModal.showSuccess(`Order transferred to Room ${transferRoomNo}`);
      setTransferRoomNo('');
      setShowTransferInput(false);
      setModalVisible(false);
      fetchOrders();
    } catch (error) {
      StatusModal.showError('Failed to transfer room');
    }
  };

  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
        order._id?.toLowerCase().includes(q) ||
        order.room?.roomNo?.toLowerCase().includes(q) ||
        order.customerDetails?.name?.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    const status = order.orderStatus || 'New';
    if (filter === 'All') return true;
    if (filter === 'Active') return !['Completed', 'Paid', 'Finished', 'Cancelled', 'Closed'].includes(status);
    if (filter === 'Completed') return ['Completed', 'Paid', 'Finished', 'Closed'].includes(status);
    return true;
  });


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': 
      case 'Paid': return colors.success;
      case 'Preparing': 
      case 'Accepted': return colors.warning;
      case 'Ready': 
      case 'Served': 
      case 'Hold': return colors.info; 
      case 'Cancelled': return colors.error;
      default: return colors.success;
    }
  };

  const openOrder = (order: any) => {
    setSelectedOrder(order);
    setShowTransferInput(false);
    if (!isTablet) setModalVisible(true);
  };

  const renderOrderCard = ({ item }: { item: any }) => {
    const itemDate = item.createdAt || item.savedAt || new Date().toISOString();
    const elapsedMinutes = Math.floor((Date.now() - new Date(itemDate).getTime()) / 60000);
    const isDelayed = elapsedMinutes > 10 && item.orderStatus === 'New' && !item._offlineId;
    const isSelected = isTablet && selectedOrder?._id === item._id;
    const isOffline = !!item._offlineId;
    const hasSyncError = !!item.syncError;
    
    let statusText = item.orderStatus || 'New';
    let statusBgColor = getStatusColor(item.orderStatus) + '20';
    let statusTextColor = getStatusColor(item.orderStatus);

    if (hasSyncError) {
      statusText = 'Sync Failed';
      statusTextColor = colors.error;
      statusBgColor = colors.error + '20';
    } else if (isOffline) {
      statusText = 'Pending Sync';
      statusTextColor = colors.warning;
      statusBgColor = colors.warning + '20';
    }
    
    return (
      <TouchableOpacity 
        style={[styles.card, (isDelayed || hasSyncError) && { borderColor: colors.error, borderWidth: 1 }, isSelected && { borderColor: colors.primary, borderWidth: 2 }]} 
        activeOpacity={0.8} 
        onPress={() => openOrder(item)}
      >
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.orderId}>{orderHeading(item)}</Text>
            <Text style={[styles.timeText, (isDelayed || hasSyncError) && { color: colors.error }]}>
              {isDelayed || hasSyncError ? <AlertTriangle size={12} color={colors.error} style={{ marginRight: 4 }} /> : <Clock size={12} color={colors.subtext} style={{ marginRight: 4 }} />}
              {new Date(itemDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({elapsedMinutes}m)
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusBgColor }]}>
            <Text style={[styles.statusText, { color: statusTextColor }]}>
              {statusText}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <User size={16} color={colors.subtext} />
            <Text style={styles.infoText}>
               {item.orderType === 'Take Away' ? 'Take Away' 
               : item.orderType === 'Delivery' ? 'Delivery' 
               : item.orderType === 'Room Service' ? `Room: ${item.roomNumber || item.room?.roomNo || 'Deleted'}` 
               : `Room: ${item.roomNumber || item.room?.roomNo || 'Deleted'}`}
               {` • ${item.customerDetails?.name || 'Guest'}`}
            </Text>
          </View>
          <Text style={styles.itemsText}>{item.items?.length || 0} items</Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.totalText}>Rs. {item.bills?.totalWithTax?.toFixed(2) || '0.00'}</Text>
          <ChevronRight size={20} color={colors.primary} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderOrderDetails = () => {
    if (!selectedOrder) {
      return (
        <View style={styles.centerContainer}>
          <ClipboardList size={48} color={colors.subtext} />
          <Text style={styles.emptyText}>Select an order to view details</Text>
        </View>
      );
    }
    
    const subtotal = selectedOrder.bills?.total || 0;
    const grandTotal = selectedOrder.bills?.totalWithTax || 0;
    const tableDisplay = selectedOrder.orderType === 'Take Away' ? 'Take Away' 
                       : selectedOrder.orderType === 'Delivery' ? 'Delivery' 
                       : selectedOrder.orderType === 'Room Service' ? `Room: ${selectedOrder.roomNumber || selectedOrder.room?.roomNo || 'Deleted'}`
                       : `Room: ${selectedOrder.roomNumber || selectedOrder.room?.roomNo || 'Deleted'}`;

    return (
      <View style={[isTablet ? { flex: 1, backgroundColor: '#FFFFFF' } : styles.modalContent]}>
        
        {/* Header */}
        <View style={styles.modalHeader}>
          <Text style={[typography.h2, { fontSize: 24, fontWeight: 'bold' }]}>
            {orderHeading(selectedOrder)}
          </Text>
          {!isTablet && (
            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
              <X color={colors.text} size={28} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={isTablet && { paddingHorizontal: 24 }} contentContainerStyle={{ paddingBottom: 40 }}>
          
          {/* Room / Order Type Info */}
          <View style={styles.tableInfoCard}>
            <View style={styles.tableIconBox}>
              <Utensils size={24} color={colors.primary} />
            </View>
            <Text style={styles.tableInfoText}>
              {tableDisplay}
            </Text>
          </View>

          {/* Items List */}
          <Text style={[typography.h3, { marginBottom: 12, marginTop: 8 }]}>Items</Text>
          <View style={{ marginBottom: 16 }}>
            {selectedOrder.items?.map((item: any, idx: number) => (
              <View key={idx} style={styles.itemRowNew}>
                <Text style={styles.itemNameTextNew}>{item.quantity}x {item.name}</Text>
                <Text style={styles.itemPriceTextNew}>Rs. {item.price}</Text>
              </View>
            ))}
          </View>

          {/* Totals */}
          <View style={styles.totalsContainer}>
            <View style={styles.totalsRow}>
              <Text style={styles.subtotalLabel}>Subtotal</Text>
              <Text style={styles.subtotalValue}>Rs. {subtotal}</Text>
            </View>
            {selectedOrder.bills?.tax > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.subtotalLabel}>Tax</Text>
                <Text style={styles.subtotalValue}>Rs. {selectedOrder.bills.tax}</Text>
              </View>
            )}
            {selectedOrder.bills?.discount > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.subtotalLabel}>Discount</Text>
                <Text style={[styles.subtotalValue, { color: colors.success }]}>-Rs. {selectedOrder.bills.discount}</Text>
              </View>
            )}
            <View style={styles.grandTotalBox}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>
              <Text style={styles.grandTotalValue}>Rs. {grandTotal}</Text>
            </View>
          </View>

          {/* Time & Payment Info */}
          <View style={{ marginTop: 12, paddingHorizontal: 4 }}>
            <Text style={[typography.caption, { color: colors.subtext, marginBottom: 4 }]}>Order Time: {new Date(selectedOrder.createdAt || selectedOrder.savedAt || new Date()).toLocaleString()}</Text>
            {selectedOrder.completedAt && (
              <Text style={[typography.caption, { color: colors.subtext, marginBottom: 4 }]}>Payment Time: {new Date(selectedOrder.completedAt).toLocaleString()}</Text>
            )}
            {selectedOrder.paymentStatus === 'Paid' && (
               <Text style={[typography.caption, { color: colors.subtext }]}>Receipt #: REC-{selectedOrder._id?.slice(-5).toUpperCase()}</Text>
            )}
          </View>

          {/* Sync Error Block */}
          {selectedOrder.syncError ? (
            <View style={{ backgroundColor: colors.error + '20', padding: 16, borderRadius: 12, marginTop: 16 }}>
              <Text style={[typography.h4, { color: colors.error, marginBottom: 4 }]}>Sync Failed</Text>
              <Text style={[typography.body2, { color: colors.error, marginBottom: 12 }]}>{selectedOrder.syncError}</Text>
              
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <TouchableOpacity 
                  style={{ backgroundColor: colors.primary, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
                  onPress={async () => {
                    import('../../utils/syncManager').then(({ syncOfflineOrders }) => {
                       syncOfflineOrders().then(() => fetchOrders());
                    });
                  }}
                >
                  <Text style={{ color: colors.white, fontWeight: 'bold' }}>Retry Sync</Text>
                </TouchableOpacity>

                {selectedOrder.orderType === 'Room Service' && (
                  <TouchableOpacity 
                    style={{ backgroundColor: colors.warning, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
                    onPress={async () => {
                      import('../../utils/syncManager').then(({ updateOfflineOrder, syncOfflineOrders }) => {
                        updateOfflineOrder(selectedOrder._offlineId, { orderType: 'Take Away', paymentMethod: 'Cash', roomNumber: undefined, room: undefined }).then(() => {
                           setSelectedOrder({ ...selectedOrder, orderType: 'Take Away', syncError: undefined });
                           syncOfflineOrders().then(() => fetchOrders());
                        });
                      });
                    }}
                  >
                    <Text style={{ color: colors.white, fontWeight: 'bold' }}>Convert to Take Away & Retry</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  style={{ backgroundColor: colors.error, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }}
                  onPress={async () => {
                    import('../../utils/syncManager').then(({ discardOfflineOrder }) => {
                      discardOfflineOrder(selectedOrder._offlineId).then(() => {
                        setSelectedOrder(null);
                        setModalVisible(false);
                        fetchOrders();
                      });
                    });
                  }}
                >
                  <Text style={{ color: colors.white, fontWeight: 'bold' }}>Discard</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : selectedOrder._offlineId ? (
            <View style={{ backgroundColor: colors.warning + '20', padding: 16, borderRadius: 12, marginTop: 16, alignItems: 'center' }}>
               <Text style={[typography.h4, { color: colors.warning }]}>Pending Sync</Text>
               <Text style={[typography.body2, { color: colors.subtext, textAlign: 'center', marginTop: 4 }]}>This order is saved locally. It will sync automatically when online.</Text>
            </View>
          ) : null}

          {/* Status */}
          <View style={styles.statusRowNew}>
            <View style={[styles.statusDotNew, { backgroundColor: getStatusColor(selectedOrder.orderStatus) }]} />
            <Text style={styles.statusLabelNew}>Status: </Text>
            <Text style={[styles.statusValueNew, { color: getStatusColor(selectedOrder.orderStatus) }]}>
              {selectedOrder.orderStatus || 'New'}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtonsContainer}>
            {!selectedOrder._offlineId && selectedOrder.orderStatus !== 'Completed' && selectedOrder.orderStatus !== 'Cancelled' && (
              <TouchableOpacity 
                style={[styles.actionBtn, { backgroundColor: colors.error }]} 
                onPress={() => setCancelModalVisible(true)}
                activeOpacity={0.8}
              >
                <X size={20} color={colors.white} style={{ marginBottom: 4 }} />
                <Text style={styles.actionBtnText}>Cancel Order</Text>
              </TouchableOpacity>
            )}

            {!selectedOrder._offlineId && selectedOrder.orderStatus === 'New' && (
              <TouchableOpacity 
                style={[styles.actionBtn, { backgroundColor: colors.warning }]} 
                onPress={() => updateOrderStatus('In Progress')}
                activeOpacity={0.8}
              >
                <ClipboardList size={20} color={colors.white} style={{ marginBottom: 4 }} />
                <Text style={styles.actionBtnText}>Mark IN PROGRESS</Text>
              </TouchableOpacity>
            )}

            {!selectedOrder._offlineId && selectedOrder.orderStatus === 'In Progress' && (
              <TouchableOpacity 
                style={[styles.actionBtn, { backgroundColor: colors.success }]} 
                onPress={() => updateOrderStatus('Ready')}
                activeOpacity={0.8}
              >
                <Check size={20} color={colors.white} style={{ marginBottom: 4 }} />
                <Text style={styles.actionBtnText}>Mark READY</Text>
              </TouchableOpacity>
            )}

            {!selectedOrder._offlineId && (selectedOrder.orderStatus === 'Ready' || selectedOrder.orderStatus === 'In Progress' || selectedOrder.orderStatus === 'New') && (
              <TouchableOpacity 
                style={[styles.actionBtn, { backgroundColor: '#073726' }]} 
                onPress={() => setCheckoutVisible(true)}
                activeOpacity={0.8}
              >
                <CreditCard size={20} color={colors.white} style={{ marginBottom: 4 }} />
                <Text style={styles.actionBtnText}>Payment</Text>
              </TouchableOpacity>
            )}
          </View>

        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={{ flex: 1, flexDirection: isTablet ? 'row' : 'column' }}>
        
        <View style={{ flex: isTablet ? 1 : 1 }}>
          <View style={styles.header}>
            <SafeAreaView edges={['top']} />
            <View style={styles.headerRow}>
              <View style={{ width: 32 }} />
              <Text style={[typography.h3, { color: colors.white, textAlign: 'center', flex: 1 }]}>Orders</Text>
              
              <TouchableOpacity 
                onPress={async () => {
                   setRefreshing(true);
                   import('../../utils/syncManager').then(({ syncOfflineOrders }) => {
                     syncOfflineOrders().then(() => fetchOrders()).finally(() => setRefreshing(false));
                   });
                }} 
                style={{ padding: 4 }}
              >
                <RefreshCw color={colors.white} size={24} />
              </TouchableOpacity>
            </View>
          </View>

          {isOffline && (
            <View style={{ backgroundColor: colors.warning, padding: 8, alignItems: 'center' }}>
              <Text style={{ color: colors.white, fontWeight: 'bold' }}>Offline Mode - Showing Cached Data</Text>
            </View>
          )}

          <View style={styles.tabContainer}>
             <View style={styles.tabWrapper}>
               {['Active', 'Completed', 'All'].map((tab) => (
                 <TouchableOpacity 
                   key={tab} 
                   style={[styles.tab, filter === tab && styles.activeTab]}
                   onPress={() => setFilter(tab)}
                   activeOpacity={0.8}
                 >
                   <Text style={[styles.tabText, filter === tab && styles.activeTabText]}>{tab}</Text>
                 </TouchableOpacity>
               ))}
             </View>
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : filteredOrders.length === 0 ? (
            <ScrollView 
              contentContainerStyle={styles.centerContainer}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
            >
              <ClipboardList size={48} color={colors.subtext} />
              <Text style={styles.emptyText}>No orders found.</Text>
            </ScrollView>
          ) : (
            <FlatList
              data={filteredOrders}
              keyExtractor={(item) => item._id}
              renderItem={renderOrderCard}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
            />
          )}
        </View>

        {isTablet ? (
          <View style={{ flex: 1.5, borderLeftWidth: 1, borderColor: colors.border }}>
            <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
              {renderOrderDetails()}
            </SafeAreaView>
          </View>
        ) : (
          <Modal visible={modalVisible} transparent animationType="slide">
            <View style={styles.modalOverlay}>
              {renderOrderDetails()}
            </View>
          </Modal>
        )}

      </View>

      {selectedOrder && (
        <CheckoutModal 
          visible={checkoutVisible} 
          onClose={() => setCheckoutVisible(false)} 
          onSuccess={handleCheckout} 
          totalAmount={selectedOrder.bills?.totalWithTax || 0} 
        />
      )}

      {/* Cancel Order Modal */}
      <Modal visible={cancelModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isTablet && { width: '40%', alignSelf: 'center', minHeight: 300 }]}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>Cancel Order</Text>
              <TouchableOpacity onPress={() => setCancelModalVisible(false)}>
                <X color={colors.text} size={24} />
              </TouchableOpacity>
            </View>
            <Text style={[typography.body1, { marginBottom: 16 }]}>Are you sure you want to cancel this order? This action cannot be undone.</Text>
            <Button 
              title="Confirm Cancellation" 
              onPress={submitCancelOrder} 
              style={{ marginTop: 24, backgroundColor: colors.error }} 
            />
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  tabContainer: { paddingHorizontal: 16, paddingVertical: 16, backgroundColor: colors.background, alignItems: 'center' },
  tabWrapper: { flexDirection: 'row', backgroundColor: '#E5E7EB', borderRadius: 30, padding: 4 },
  tab: { paddingVertical: 10, paddingHorizontal: 24, borderRadius: 24 },
  activeTab: { backgroundColor: colors.primary },
  tabText: { ...typography.body2, color: colors.text, fontWeight: '600' },
  activeTabText: { color: colors.white },
  listContent: { padding: 16, paddingBottom: 100 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderId: { ...typography.h3, fontSize: 16, color: colors.text, marginBottom: 4 },
  timeText: { ...typography.caption, color: colors.subtext, flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  dividerThin: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 8 },
  cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoText: { ...typography.body2, color: colors.text, marginLeft: 8, fontWeight: '500' },
  itemsText: { ...typography.body2, color: colors.subtext },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.background, padding: 12, borderRadius: 12 },
  totalText: { ...typography.h3, fontSize: 16, color: colors.primary },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { ...typography.body1, color: colors.subtext, marginTop: 16 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingTop: 24, paddingBottom: 40, maxHeight: '95%', shadowColor: '#000', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 15 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  
  tableInfoCard: { flexDirection: 'row', alignItems: 'center', paddingBottom: 16, borderBottomWidth: 1, borderColor: colors.border, marginBottom: 16 },
  tableIconBox: { width: 36, height: 36, borderRadius: 8, backgroundColor: colors.lightGreen, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  tableInfoText: { ...typography.h3, color: colors.text, fontSize: 18 },

  itemRowNew: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  itemNameTextNew: { ...typography.body1, color: colors.text },
  itemPriceTextNew: { ...typography.body1, color: colors.text, fontWeight: '500' },

  totalsContainer: { marginTop: 8 },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  subtotalLabel: { ...typography.body1, color: colors.subtext },
  subtotalValue: { ...typography.body1, color: colors.text },
  grandTotalBox: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.lightGreen, padding: 16, borderRadius: 8 },
  grandTotalLabel: { ...typography.h3, color: colors.primary, fontSize: 18 },
  grandTotalValue: { ...typography.h3, color: colors.primary, fontSize: 18 },

  statusRowNew: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  statusDotNew: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  statusLabelNew: { ...typography.h3, color: colors.text },
  statusValueNew: { ...typography.h3, fontWeight: '700' },

  actionButtonsContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { flex: 1, marginHorizontal: 4, paddingVertical: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  actionBtnText: { color: colors.white, fontWeight: '600', fontSize: 13, textAlign: 'center' },
});
