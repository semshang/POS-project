import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator, Alert, Modal, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Menu, Plus, Trash2, Edit3, X, CheckCircle2, AlertCircle, Sparkles, Utensils, CreditCard } from 'lucide-react-native';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { apiClient } from '../../api/client';
import { CheckoutModal } from '../../components/CheckoutModal';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { socket } from '../../components/NotificationManager';
import { useResponsive } from '../../hooks/useResponsive';
import { StatusModal } from '../../components/StatusModalManager';
import { generateUUID } from '../../utils/uuid';

export const RoomsScreen = ({ navigation }: any) => {
  const { isTablet, getGridColumns } = useResponsive();
  const numCols = getGridColumns(140);
  const user = useSelector((state: RootState) => state.auth.user);
  const [rooms, setRooms] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selectedRoom, setSelectedRoom] = useState<any>(null);

  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [roomModalVisible, setRoomModalVisible] = useState(false);
  const [checkInModalVisible, setCheckInModalVisible] = useState(false);
  const [checkInClientRequestId, setCheckInClientRequestId] = useState('');

  const [editingRoom, setEditingRoom] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const [roomNo, setRoomNo] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomType, setRoomType] = useState('');
  const [bed, setBed] = useState('King');
  const [pricePerNight, setPricePerNight] = useState('');
  const [capacity, setCapacity] = useState('');
  const [description, setDescription] = useState('');
  const [roomServices, setRoomServices] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [roomStatus, setRoomStatus] = useState('Available');

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [citizenshipNo, setCitizenshipNo] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [checkInNights, setCheckInNights] = useState('1');

  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    fetchData();

    socket.on('roomUpdated', fetchData);
    socket.on('reservationUpdated', fetchData);
    socket.on('orderUpdated', fetchData);

    return () => {
      socket.off('roomUpdated');
      socket.off('reservationUpdated');
      socket.off('orderUpdated');
    };
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const { default: NetInfo } = await import('@react-native-community/netinfo');
      const offline = await NetInfo.fetch().then(s => !s.isConnected);
      setIsOffline(offline);

      if (offline) {
        const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
        const { getOfflineRooms } = await import('../../utils/syncManager');
        const cachedRooms = await getCachedData(CACHE_KEYS.ROOMS) || [];
        const offlineNewRooms = await getOfflineRooms();
        const cachedRes = await getCachedData(CACHE_KEYS.RESERVATIONS);
        const cachedOrders = await getCachedData(CACHE_KEYS.ORDERS);

        const allRooms = [...cachedRooms, ...offlineNewRooms];
        setRooms(allRooms);
        if (selectedRoom) {
          const updatedSelected = allRooms.find((r: any) => r._id === selectedRoom._id || r._offlineId === selectedRoom._offlineId);
          if (updatedSelected) setSelectedRoom(updatedSelected);
        }
        
        if (cachedRes) setReservations(cachedRes);
        if (cachedOrders) setOrders(cachedOrders);
        return;
      }

      const [roomsRes, resRes, ordersRes] = await Promise.all([
        apiClient.get('/room'),
        apiClient.get('/reservation'),
        apiClient.get('/order')
      ]);

      let newRooms = roomsRes.data?.data || [];
      let newRes = resRes.data?.data || [];
      let newOrders = ordersRes.data?.data || [];

      if (roomsRes.data?.data) {
        setRooms(newRooms);
        if (selectedRoom) {
          const updatedSelected = newRooms.find((r: any) => r._id === selectedRoom._id);
          if (updatedSelected) setSelectedRoom(updatedSelected);
        }
      }
      if (resRes.data?.data) setReservations(newRes);
      if (ordersRes.data?.data) setOrders(newOrders);

      const { cacheData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
      await cacheData(CACHE_KEYS.ROOMS, newRooms);
      await cacheData(CACHE_KEYS.RESERVATIONS, newRes);
      // We could cache orders too, but OrdersScreen usually does it. Caching here keeps Rooms screen synced.

    } catch (e) {
      console.log('Error fetching data', e);
      const { getCachedData, CACHE_KEYS } = await import('../../utils/OfflineCacheManager');
      const cachedRooms = await getCachedData(CACHE_KEYS.ROOMS);
      if (cachedRooms) {
        setRooms(cachedRooms);
        setIsOffline(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const openRoomModal = (room: any = null) => {
    if (room) {
      setEditingRoom(room);
      setRoomNo(room.roomNo);
      setRoomName(room.roomName || '');
      setRoomType(room.type);
      setBed(room.bed);
      setPricePerNight(room.pricePerNight.toString());
      setCapacity(room.capacity.toString());
      setDescription(room.description || '');
      setRoomServices(room.roomServices?.join(', ') || '');
      setIsActive(room.isActive);
      setRoomStatus(room.status || 'Available');
    } else {
      setEditingRoom(null);
      setRoomNo('');
      setRoomName('');
      setRoomType('Deluxe Room');
      setBed('King');
      setPricePerNight('');
      setCapacity('2');
      setDescription('');
      setRoomServices('');
      setIsActive(true);
      setRoomStatus('Available');
    }
    setRoomModalVisible(true);
  };

  const saveRoom = async () => {
    if (savingRef.current) return; // guard: ignore rapid double-taps that create duplicate requests
    if (!roomNo.trim() || !roomType.trim()) return StatusModal.showError('Room Number and Type are required.');
    const price = Number(pricePerNight);
    if (isNaN(price) || price < 0) return StatusModal.showError('Invalid Price. Must be 0 or greater.');
    const cap = Number(capacity);
    if (isNaN(cap) || cap <= 0) return StatusModal.showError('Invalid Capacity. Must be greater than 0.');

    savingRef.current = true;
    setIsSaving(true);
    try {
      const payload = {
        roomNo: roomNo.trim(),
        roomName: roomName.trim(),
        type: roomType.trim(),
        bed,
        pricePerNight: price,
        capacity: cap,
        description,
        roomServices: roomServices.split(',').map(s => s.trim()).filter(s => s),
        isActive,
        status: roomStatus
      };

      if (isOffline) {
        if (editingRoom) {
          StatusModal.showError('Editing rooms offline is not supported.');
        } else {
          const { saveRoomOffline } = await import('../../utils/syncManager');
          await saveRoomOffline(payload);
          setRoomModalVisible(false);
          await fetchData();
          StatusModal.showSuccess('Room saved offline. Will sync when online.');
        }
      } else {
        if (editingRoom) {
          await apiClient.put(`/room/${editingRoom._id}`, payload);
        } else {
          await apiClient.post('/room', payload);
        }
        setRoomModalVisible(false);
        await fetchData();
        StatusModal.showSuccess(editingRoom ? 'Room updated successfully' : 'Room added successfully');
      }
    } catch (e: any) {
      StatusModal.showError(e.response?.data?.message || 'Failed to save room');
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const deleteRoom = (room: any) => {
    Alert.alert('Delete Room', `Are you sure you want to delete Room ${room.roomNo}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await apiClient.delete(`/room/${room._id}`);
            if (selectedRoom?._id === room._id) setSelectedRoom(null);
            await fetchData();
            StatusModal.showSuccess(`Room ${room.roomNo} deleted successfully`);
          } catch (e) {
            StatusModal.showError('Failed to delete room');
          }
        }
      }
    ]);
  };

  const handleCheckIn = async () => {
    if (!selectedRoom) return;
    if (!guestName || !guestPhone || !checkInNights) return Alert.alert('Error', 'Please fill all required fields');

    try {
      const checkInDate = new Date();
      const checkOutDate = new Date();
      checkOutDate.setDate(checkOutDate.getDate() + Number(checkInNights));

      const payload = {
        guestDetails: {
          name: guestName,
          phone: guestPhone,
          citizenshipNumber: citizenshipNo,
          passportNumber: passportNo
        },
        room: selectedRoom._id,
        checkInDate,
        checkOutDate,
        status: 'Checked-in',
        financials: {
          totalRoomAmount: selectedRoom.pricePerNight * Number(checkInNights),
          restaurantCharges: 0,
          deposit: 0,
          outstanding: selectedRoom.pricePerNight * Number(checkInNights)
        },
        clientRequestId: checkInClientRequestId
      };

      if (__DEV__) console.log("=== CHECK-IN PAYLOAD ===", JSON.stringify(payload, null, 2));
      const response = await apiClient.post('/reservation', payload);
      if (__DEV__) {
        console.log("=== CHECK-IN RESPONSE STATUS ===", response.status);
        console.log("=== CHECK-IN RESPONSE BODY ===", JSON.stringify(response.data, null, 2));
      }

      Alert.alert('Success', 'Guest Checked In!');
      setCheckInModalVisible(false);
      fetchData();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to check in');
    }
  };

  const updateRoomStatus = async (status: string) => {
    if (!selectedRoom) return;
    try {
      await apiClient.put(`/room/${selectedRoom._id}`, { status });
      await fetchData();
      StatusModal.showSuccess(`Room status updated to ${status}`);
    } catch (e) {
      StatusModal.showError('Failed to update room status');
    }
  };

  const handleCheckout = async (payments: { method: string; amount: number }[]) => {
    const activeRes = reservations.find(r => r.room?._id === selectedRoom?._id && (r.status === 'Checked-in' || r.status === 'Confirmed'));
    if (!activeRes) return Alert.alert('Error', 'No active reservation found to checkout.');

    try {
      await apiClient.put(`/reservation/${activeRes._id}`, {
        status: 'Checked-out',
        payments: payments,
        financials: { ...activeRes.financials, outstanding: 0 },
        roomStatusAfterCheckout: 'Cleaning Required'
      });
      setCheckoutVisible(false);
      Alert.alert('Success', 'Checkout completed successfully. Room marked as Cleaning Required.');
      setSelectedRoom(null);
      fetchData();
    } catch (error) {
      Alert.alert('Error', 'Failed to process checkout');
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'Available': return { bg: colors.successBg, text: colors.success };
      case 'Occupied': return { bg: colors.dangerBg, text: colors.danger };
      case 'Reserved': return { bg: colors.warningBg, text: colors.warning };
      case 'Cleaning Required': return { bg: colors.border, text: colors.subtext };
      case 'Under Maintenance': return { bg: colors.dangerBg, text: colors.danger };
      case 'Payment Pending': return { bg: colors.warningBg, text: colors.warning };
      case 'Check Out Completed': return { bg: colors.surface, text: colors.primary };
      default: return { bg: colors.surface, text: colors.text };
    }
  };

  const FilterPill = ({ label }: { label: string }) => {
    const isActive = filter === label;
    return (
      <TouchableOpacity
        style={[styles.filterPill, isActive && styles.filterPillActive]}
        onPress={() => setFilter(label)}
      >
        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const renderRoom = ({ item }: any) => {
    const isSelected = selectedRoom ? (selectedRoom._id ? selectedRoom._id === item._id : selectedRoom._offlineId === item._offlineId) : false;
    const { bg, text } = getStatusStyles(item.status);
    
    return (
      <TouchableOpacity
        style={[styles.roomCard, { backgroundColor: bg }, isSelected && styles.roomCardSelected, !item.isActive && { opacity: 0.6 }]}
        onPress={() => setSelectedRoom(item)}
        onLongPress={() => deleteRoom(item)}
        delayLongPress={250}
      >
        <Text style={[styles.roomNo, { color: text }]}>{item.roomNo}</Text>
        <Text style={[styles.roomSeats, { color: text }]}>{item.type}</Text>
      </TouchableOpacity>
    );
  };

  const activeReservation = selectedRoom ? reservations.find(r => r.room?._id === selectedRoom._id && (r.status === 'Checked-in' || r.status === 'Confirmed')) : null;
  // Only surface orders that are a genuine OUTSTANDING charge for the current
  // stay — an active kitchen order, or a Room Bill still to be settled. Exclude
  // anything already Paid or Cancelled, so a previous guest's settled room-bill
  // orders don't reappear as phantom charges for the next occupant of this room.
  const roomOrders = selectedRoom ? orders.filter(o =>
    o.room?._id === selectedRoom._id &&
    o.paymentStatus !== 'Paid' &&
    o.orderStatus !== 'Cancelled' &&
    (o.orderStatus !== 'Completed' || o.paymentMethod === 'Room Bill')
  ) : [];

  const renderRoomDetails = () => (
    <Card style={[styles.selectedSection, isTablet && { flex: 1, margin: 0, elevation: 0, borderRadius: 0 }, { padding: 24, borderRadius: 24, backgroundColor: colors.creamBg || '#F4EFE6', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 10 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={typography.body2}>Status: <Text style={{ fontWeight: 'bold', color: getStatusStyles(selectedRoom.status).text }}>{selectedRoom.status}</Text></Text>
        <TouchableOpacity onPress={() => setSelectedRoom(null)} style={{ backgroundColor: colors.background, padding: 8, borderRadius: 20 }}>
          <X size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.selectedRow}>
        <View>
          <Text style={[typography.h1, { marginBottom: 4 }]}>Room {selectedRoom.roomNo}</Text>
          <Text style={[typography.body1, { color: colors.subtext, marginBottom: 2 }]}>{selectedRoom.type} • {selectedRoom.capacity} Guests</Text>
          <Text style={[typography.body2, { color: colors.subtext }]}>Rs. {selectedRoom.pricePerNight} / night</Text>
        </View>
      </View>

      <Text style={[typography.body2, { marginTop: 12, marginBottom: 8, color: colors.primary }]}>Change Status:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, flexGrow: 0, minHeight: 40, maxHeight: 40 }}>
        {['Available', 'Occupied', 'Reserved', 'Cleaning Required', 'Under Maintenance'].filter(s => s !== selectedRoom.status).map(status => (
          <TouchableOpacity
            key={status}
            style={[styles.statusBtn, { backgroundColor: getStatusStyles(status).bg }]}
            onPress={() => updateRoomStatus(status)}
          >
            <Text style={{ color: getStatusStyles(status).text, fontSize: 13, fontWeight: '600' }}>{status}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Active Reservation Details */}
      {activeReservation && (
        <View style={{ marginTop: 8, paddingTop: 20, borderTopWidth: 1, borderColor: '#EBE5D9' }}>
          <Text style={[typography.h3, { marginBottom: 12, color: colors.primaryText }]}>Guest: {activeReservation.guestDetails.name}</Text>
          <Text style={[typography.body1, { color: colors.subtext, marginBottom: 4 }]}>Phone: {activeReservation.guestDetails.phone}</Text>
          <Text style={[typography.body1, { color: colors.subtext, marginBottom: 16 }]}>Check-In: {new Date(activeReservation.checkInDate).toLocaleDateString()}</Text>

          {/* Room Orders List */}
          {roomOrders.length > 0 && (
            <View style={{ marginTop: 8, paddingTop: 16, borderTopWidth: 1, borderColor: '#EBE5D9' }}>
              <Text style={[typography.body1, { color: colors.subtext, marginBottom: 8 }]}>Room Service & Food:</Text>
              {roomOrders.map((o: any, idx: number) => (
                <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={[typography.body1, { color: colors.subtext }]}>{o.items.length} {o.items.length === 1 ? 'Item' : 'Items'} ({o.orderStatus})</Text>
                  <Text style={[typography.body1, { color: colors.subtext }]}>Rs. {o.bills?.totalWithTax?.toFixed(2)}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderColor: '#EBE5D9', marginBottom: 8 }}>
            <Text style={typography.h3}>Outstanding:</Text>
            <Text style={[typography.h3, { color: colors.primary }]}>Rs. {activeReservation.financials.outstanding?.toFixed(2)}</Text>
          </View>
        </View>
      )}

      {selectedRoom.status === 'Available' ? (
        <Button title="Check In Guest" style={[styles.actionBtn, { borderRadius: 16, marginTop: 16 }]} onPress={() => {
          setGuestName('');
          setGuestPhone('');
          setCitizenshipNo('');
          setPassportNo('');
          setCheckInNights('1');
          setCheckInClientRequestId(generateUUID());
          setCheckInModalVisible(true);
        }} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
          {activeReservation && (
            <>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 12, padding: 8, alignItems: 'center', justifyContent: 'center' }}
                onPress={() => navigation.navigate('Menu', { roomId: selectedRoom._id, roomNo: selectedRoom.roomNo, guestName: activeReservation.guestDetails.name })}
              >
                <Utensils size={20} color={colors.white} />
                <Text style={[typography.body2, { color: colors.white, textAlign: 'center', fontWeight: 'bold', marginTop: 2 }]}>Order Food</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ flex: 1, backgroundColor: colors.success, borderRadius: 12, padding: 8, alignItems: 'center', justifyContent: 'center' }}
                onPress={() => setCheckoutVisible(true)}
              >
                <CreditCard size={20} color={colors.white} />
                <Text style={[typography.body2, { color: colors.white, textAlign: 'center', fontWeight: 'bold', marginTop: 2 }]}>Checkout</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={{ flex: 1, flexDirection: isTablet ? 'row' : 'column' }}>
        <View style={{ flex: isTablet ? 1.5 : 1 }}>
          {/* Header */}
          <View style={styles.header}>
            <SafeAreaView edges={['top']} />
            <View style={styles.headerRow}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <ArrowLeft color={colors.white} size={24} />
              </TouchableOpacity>
              <Text style={[typography.h3, { color: colors.white }]}>Room Management</Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {['Owner', 'Admin', 'Outlet Manager'].includes(user?.roleName || '') && (
                  <TouchableOpacity onPress={() => openRoomModal()}>
                    <Plus color={colors.white} size={24} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
          
          {isOffline && (
            <View style={{ backgroundColor: colors.warning, padding: 8, alignItems: 'center' }}>
              <Text style={{ color: colors.white, fontWeight: 'bold' }}>Offline Mode - Showing Cached Data</Text>
            </View>
          )}

          {/* Filters */}
          <View style={styles.filtersWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              <FilterPill label="All" />
              <FilterPill label="Available" />
              <FilterPill label="Occupied" />
              <FilterPill label="Reserved" />
              <FilterPill label="Cleaning Required" />
              <FilterPill label="Under Maintenance" />
            </ScrollView>
          </View>

          {/* Room Grid */}
          {loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : rooms.length === 0 ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Text style={{ ...typography.h3, color: colors.subtext, marginBottom: 16 }}>NO ROOMS AVAILABLE.</Text>
              {['Owner', 'Admin', 'Outlet Manager'].includes(user?.roleName || '') && (
                <Button title="+ ADD ROOM" onPress={() => openRoomModal()} style={{ paddingHorizontal: 32 }} />
              )}
            </View>
          ) : (
            <FlatList
              style={{ flex: 1 }}
              data={rooms.filter(r => filter === 'All' || r.status === filter)}
              keyExtractor={item => item._id || item._offlineId}
              key={`grid-${numCols}`}
              numColumns={numCols}
              contentContainerStyle={styles.grid}
              renderItem={renderRoom}
              initialNumToRender={12}
              maxToRenderPerBatch={10}
              windowSize={5}
              removeClippedSubviews={true}
            />
          )}
        </View>

        {isTablet && (
          <View style={{ flex: 1, borderLeftWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
              {selectedRoom ? renderRoomDetails() : (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ ...typography.h3, color: colors.subtext }}>Select a room</Text>
                </View>
              )}
            </SafeAreaView>
          </View>
        )}
      </View>

      {!isTablet && selectedRoom && renderRoomDetails()}

      {/* Add / Edit Room Modal */}
      <Modal visible={roomModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: '#F4EFE6' }]}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>{editingRoom ? 'Edit Room' : 'Add Room'}</Text>
              <TouchableOpacity onPress={() => setRoomModalVisible(false)}><X size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Input label="Room Number" value={roomNo} onChangeText={setRoomNo} placeholder="e.g. 101 or VIP-1" style={{ backgroundColor: colors.white }} />
              <Input label="Room Type" value={roomType} onChangeText={setRoomType} placeholder="e.g. Deluxe Room" style={{ backgroundColor: colors.white }} />
              <Input label="Bed Type" value={bed} onChangeText={setBed} placeholder="e.g. King, Twin" style={{ backgroundColor: colors.white }} />
              <Input label="Price Per Night" value={pricePerNight} onChangeText={setPricePerNight} keyboardType="numeric" placeholder="e.g. 5000" style={{ backgroundColor: colors.white }} />
              <Input label="Max Guests" value={capacity} onChangeText={setCapacity} keyboardType="numeric" placeholder="e.g. 2" style={{ backgroundColor: colors.white }} />
              <Input label="Description (Optional)" value={description} onChangeText={setDescription} placeholder="e.g. Sea view" style={{ backgroundColor: colors.white }} />
              <Input label="Room Services (Comma Separated)" value={roomServices} onChangeText={setRoomServices} placeholder="e.g. Wifi, Breakfast, Spa" style={{ backgroundColor: colors.white }} />

              <View style={{ marginTop: 16 }}>
                <Text style={[typography.body1, { marginBottom: 8 }]}>Occupancy Status</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
                  {['Available', 'Occupied', 'Reserved', 'Cleaning Required', 'Under Maintenance'].map(s => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.statusBtn, roomStatus === s ? { borderWidth: 2, borderColor: colors.primary } : { borderWidth: 0 }, { backgroundColor: getStatusStyles(s).bg, marginRight: 8 }]}
                      onPress={() => setRoomStatus(s)}
                    >
                      <Text style={{ color: getStatusStyles(s).text, fontSize: 13, fontWeight: '600' }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={[styles.toggleRow, { backgroundColor: colors.white }]}>
                <Text style={typography.body1}>Room Status</Text>
                <TouchableOpacity style={[styles.toggleBtn, isActive && styles.toggleBtnActive]} onPress={() => setIsActive(!isActive)}>
                  <Text style={[styles.toggleBtnText, isActive && styles.toggleBtnTextActive]}>{isActive ? 'ACTIVE' : 'INACTIVE'}</Text>
                </TouchableOpacity>
              </View>

              <Button title="Save Room" onPress={saveRoom} disabled={isSaving} loading={isSaving} style={{ marginTop: 24, marginBottom: 20 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Check In Modal */}
      <Modal visible={checkInModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>Check In - {selectedRoom?.roomNo}</Text>
              <TouchableOpacity onPress={() => setCheckInModalVisible(false)}><X size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Input label="Guest Name" value={guestName} onChangeText={setGuestName} placeholder="e.g. John Doe" />
              <Input label="Phone Number" value={guestPhone} onChangeText={setGuestPhone} keyboardType="phone-pad" placeholder="e.g. 9800000000" />
              <Input label="Citizenship No (Optional)" value={citizenshipNo} onChangeText={setCitizenshipNo} placeholder="e.g. 123-456" />
              <Input label="Passport No (Optional)" value={passportNo} onChangeText={setPassportNo} placeholder="e.g. A1234567" />
              <Input label="Number of Nights" value={checkInNights} onChangeText={setCheckInNights} keyboardType="numeric" placeholder="e.g. 1" />

              <Button title="Confirm Check In" onPress={handleCheckIn} style={{ marginTop: 24, marginBottom: 20 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {selectedRoom && activeReservation && (
        <CheckoutModal
          visible={checkoutVisible}
          onClose={() => setCheckoutVisible(false)}
          onSuccess={handleCheckout}
          totalAmount={activeReservation.financials?.outstanding || 0}
        />
      )}

      {/* Floating Action Button removed as requested */}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
  },
  filtersWrapper: {
    paddingVertical: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filters: {
    paddingHorizontal: 20,
    gap: 12,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    ...typography.body2,
  },
  filterTextActive: {
    color: colors.white,
    fontWeight: '600',
  },
  grid: {
    padding: 16,
  },
  roomCard: {
    flex: 1,
    margin: 4,
    height: 100,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8
  },
  roomCardSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  roomNo: {
    ...typography.h3,
    fontWeight: '700',
  },
  roomSeats: {
    ...typography.caption,
    fontWeight: '500',
    textAlign: 'center'
  },
  selectedSection: {
    margin: 20,
    marginTop: 0,
    borderWidth: 0,
    elevation: 3,
    shadowOpacity: 0.1,
  },
  selectedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 8,
  },
  actionBtn: {
    width: '100%',
  },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
    borderWidth: 0,
    alignSelf: 'flex-start'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  toggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleBtnActive: {
    backgroundColor: colors.successBg,
    borderColor: colors.success,
  },
  toggleBtnText: {
    ...typography.caption,
    color: colors.subtext,
    fontWeight: '600',
  },
  toggleBtnTextActive: {
    color: colors.success,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: colors.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  }
});
