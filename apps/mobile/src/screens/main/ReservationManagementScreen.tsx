import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Modal, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CalendarCheck, X, Trash2 } from 'lucide-react-native';
import { Picker } from '@react-native-picker/picker';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { socket } from '../../components/NotificationManager';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { CheckoutModal } from '../../components/CheckoutModal';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Checked-in', 'Checked-out', 'Cancelled'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Reservation dates come back as ISO strings; the form edits them as YYYY-MM-DD
// (the app has no date-picker dependency, matching RoomsScreen's nights-based flow).
const toDateInput = (d?: string) => {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const toISO = (s: string) => new Date(`${s}T00:00:00`).toISOString();

export const ReservationManagementScreen = ({ navigation }: any) => {
  const [reservations, setReservations] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [selected, setSelected] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<any>(null);
  const [fName, setFName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fRoom, setFRoom] = useState('');
  const [fCheckIn, setFCheckIn] = useState('');
  const [fCheckOut, setFCheckOut] = useState('');
  const [fStatus, setFStatus] = useState('Confirmed');

  useEffect(() => {
    fetchReservations();
    fetchRooms();
    socket.on('reservationUpdated', fetchReservations);
    return () => {
      socket.off('reservationUpdated');
    };
  }, []);

  const fetchReservations = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/reservation');
      if (res.data?.data) {
        setReservations(res.data.data.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      }
    } catch (e) {
      console.log('Error fetching reservations', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchRooms = async () => {
    try {
      const res = await apiClient.get('/room');
      if (res.data?.data) setRooms(res.data.data);
    } catch (e) {
      console.log('Error fetching rooms', e);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Checked-in': return colors.success;
      case 'Confirmed': return colors.info;
      case 'Completed':
      case 'Checked-out': return colors.subtext;
      case 'Cancelled': return colors.danger;
      default: return colors.primary;
    }
  };

  const openEdit = (r: any) => {
    setSelected(r);
    setFName(r.guestDetails?.name || '');
    setFPhone(r.guestDetails?.phone || '');
    setFRoom(r.room?._id || '');
    setFCheckIn(toDateInput(r.checkInDate));
    setFCheckOut(toDateInput(r.checkOutDate));
    setFStatus(r.status || 'Confirmed');
  };

  const closeEdit = () => setSelected(null);

  const handleSave = async () => {
    if (!selected) return;
    if (!fName.trim() || !fPhone.trim()) return Alert.alert('Missing info', 'Guest name and phone are required.');
    if (fCheckIn && !DATE_RE.test(fCheckIn)) return Alert.alert('Invalid date', 'Check-in must be in YYYY-MM-DD format.');
    if (fCheckOut && !DATE_RE.test(fCheckOut)) return Alert.alert('Invalid date', 'Check-out must be in YYYY-MM-DD format.');

    // Build a payload of ONLY changed fields — so a guest-info edit never
    // accidentally re-triggers check-in/out side effects on the backend.
    const payload: any = {};
    const origName = selected.guestDetails?.name || '';
    const origPhone = selected.guestDetails?.phone || '';
    if (fName.trim() !== origName || fPhone.trim() !== origPhone) {
      payload.guestDetails = { ...selected.guestDetails, name: fName.trim(), phone: fPhone.trim() };
      delete payload.guestDetails._id;
    }
    if (fRoom && fRoom !== (selected.room?._id || '')) payload.room = fRoom;
    if (fCheckIn && fCheckIn !== toDateInput(selected.checkInDate)) payload.checkInDate = toISO(fCheckIn);
    if (fCheckOut && fCheckOut !== toDateInput(selected.checkOutDate)) payload.checkOutDate = toISO(fCheckOut);
    if (fStatus !== selected.status) payload.status = fStatus;

    if (Object.keys(payload).length === 0) {
      closeEdit();
      return;
    }

    // Guard: check-out must be after check-in (using new values where provided).
    const ci = new Date(payload.checkInDate || selected.checkInDate);
    const co = new Date(payload.checkOutDate || selected.checkOutDate);
    if (!isNaN(ci.getTime()) && !isNaN(co.getTime()) && co <= ci) {
      return Alert.alert('Invalid dates', 'Check-out must be after check-in.');
    }

    // Checking a guest out collects the payment method first — the same
    // Cash / Online / Bank / Fonepay selector the order & room-checkout flows use.
    if (payload.status === 'Checked-out') {
      setPendingCheckout({ id: selected._id, financials: selected.financials, outstanding: selected.financials?.outstanding || 0, payload });
      closeEdit();
      setCheckoutVisible(true);
      return;
    }

    try {
      setSaving(true);
      await apiClient.put(`/reservation/${selected._id}`, payload);
      closeEdit();
      Alert.alert('Saved', 'Reservation updated.');
      fetchReservations();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || e.message || 'Failed to update reservation.');
    } finally {
      setSaving(false);
    }
  };

  const handleCheckoutSuccess = async (payments: { method: string; amount: number }[]) => {
    const pc = pendingCheckout;
    if (!pc) return;
    const finalPayload = {
      ...pc.payload,
      payments,
      financials: { ...(pc.financials || {}), outstanding: 0 },
      roomStatusAfterCheckout: 'Cleaning Required',
    };
    try {
      setSaving(true);
      await apiClient.put(`/reservation/${pc.id}`, finalPayload);
      setCheckoutVisible(false);
      setPendingCheckout(null);
      Alert.alert('Checked out', 'Payment recorded and guest checked out.');
      fetchReservations();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || e.message || 'Failed to check out.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!selected) return;
    Alert.alert(
      'Delete reservation',
      `Delete the reservation for ${selected.guestDetails?.name || 'this guest'}? This frees up the room and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setSaving(true);
              await apiClient.delete(`/reservation/${selected._id}`);
              closeEdit();
              Alert.alert('Deleted', 'Reservation deleted.');
              fetchReservations();
            } catch (e: any) {
              Alert.alert('Error', e.response?.data?.message || e.message || 'Failed to delete reservation.');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const renderReservationCard = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => openEdit(item)}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <CalendarCheck size={24} color={colors.white} />
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.guestDetails?.name}</Text>
          <Text style={styles.details}>Room: {item.room?.roomNo || 'N/A'}</Text>
          <Text style={styles.details}>Check-in: {new Date(item.checkInDate).toLocaleDateString()}</Text>
        </View>
        <View style={styles.statusContainer}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
          <Text style={[styles.details, { marginTop: 4 }]}>Outstanding: Rs. {item.financials?.outstanding || 0}</Text>
          <Text style={styles.tapHint}>Tap to edit</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const currentRoomInList = rooms.some((r) => r._id === fRoom);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Reservation Management</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
           <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={(item) => item._id}
          renderItem={renderReservationCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40, color: colors.subtext }}>No reservations found.</Text>}
        />
      )}

      {/* Edit reservation modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={closeEdit}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={[typography.h3, { color: colors.text }]}>Manage Reservation</Text>
              <TouchableOpacity onPress={closeEdit} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X color={colors.subtext} size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Input label="Guest name" value={fName} onChangeText={setFName} placeholder="Guest name" />
              <Input label="Phone" value={fPhone} onChangeText={setFPhone} placeholder="Phone" keyboardType="phone-pad" />

              <Text style={styles.fieldLabel}>Room</Text>
              <View style={styles.pickerContainer}>
                <Picker selectedValue={fRoom} onValueChange={(v) => setFRoom(String(v))}>
                  <Picker.Item label="No room assigned" value="" color={colors.subtext} />
                  {!currentRoomInList && selected?.room ? (
                    <Picker.Item label={`Room ${selected.room.roomNo} (current)`} value={selected.room._id} />
                  ) : null}
                  {rooms.map((r) => (
                    <Picker.Item key={r._id} label={`Room ${r.roomNo}${r.type ? ` (${r.type})` : ''}`} value={r._id} />
                  ))}
                </Picker>
              </View>

              <Input label="Check-in (YYYY-MM-DD)" value={fCheckIn} onChangeText={setFCheckIn} placeholder="2026-08-28" autoCapitalize="none" />
              <Input label="Check-out (YYYY-MM-DD)" value={fCheckOut} onChangeText={setFCheckOut} placeholder="2026-08-30" autoCapitalize="none" />

              <Text style={styles.fieldLabel}>Status</Text>
              <View style={styles.pickerContainer}>
                <Picker selectedValue={fStatus} onValueChange={(v) => setFStatus(String(v))}>
                  {STATUS_OPTIONS.map((s) => (
                    <Picker.Item key={s} label={s} value={s} />
                  ))}
                </Picker>
              </View>
              <Text style={styles.helperText}>
                Setting status to Checked-in / Checked-out updates the room and settles any room bills automatically.
              </Text>

              <Button title="Save changes" variant="primary" loading={saving} onPress={handleSave} style={{ marginTop: 8 }} />
              <Button title="Delete reservation" variant="danger" disabled={saving} onPress={handleDelete} style={{ marginTop: 12 }}>
                <Trash2 size={18} color={colors.white} />
              </Button>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment selector shown when checking a guest out */}
      <CheckoutModal
        visible={checkoutVisible}
        onClose={() => { setCheckoutVisible(false); setPendingCheckout(null); }}
        onSuccess={handleCheckoutSuccess}
        totalAmount={pendingCheckout?.outstanding || 0}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  listContent: { padding: 24 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  info: { flex: 1 },
  name: { ...typography.h4, color: colors.text, marginBottom: 4 },
  details: { ...typography.caption, color: colors.subtext, lineHeight: 18 },
  statusContainer: { alignItems: 'flex-end', justifyContent: 'center' },
  statusText: { fontSize: 12, fontWeight: '700' },
  tapHint: { ...typography.caption, color: colors.primary, marginTop: 6, fontWeight: '600' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  fieldLabel: { ...typography.body2, color: colors.text, marginBottom: 8 },
  pickerContainer: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.background, marginBottom: 16 },
  helperText: { ...typography.caption, color: colors.subtext, marginBottom: 16, marginTop: -8 },
});
