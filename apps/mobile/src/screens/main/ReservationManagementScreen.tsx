import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CalendarCheck } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { socket } from '../../components/NotificationManager';
import NetInfo from '@react-native-community/netinfo';
import { saveReservationActionOffline } from '../../utils/syncManager';
import { Alert } from 'react-native';

export const ReservationManagementScreen = ({ navigation }: any) => {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReservations();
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

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Checked-in': return colors.success;
      case 'Confirmed': return colors.info;
      case 'Completed': return colors.subtext;
      case 'Cancelled': return colors.danger;
      default: return colors.primary;
    }
  };

  const handleReservationAction = async (reservation: any, actionType: 'check-in' | 'check-out') => {
    try {
      const netState = await NetInfo.fetch();
      
      const payload = { reservationId: reservation._id, actionType };
      const optimisticStatus = actionType === 'check-in' ? 'Checked-in' : 'Completed';
      
      if (!netState.isConnected) {
         await saveReservationActionOffline(payload);
         setReservations(prev => prev.map(r => r._id === reservation._id ? { ...r, status: optimisticStatus } : r));
         Alert.alert('Offline Mode', `Reservation ${actionType} saved offline. Will sync when connected.`);
         return;
      }
      
      try {
        await apiClient.put(`/reservation/${reservation._id}/${actionType}`);
        setReservations(prev => prev.map(r => r._id === reservation._id ? { ...r, status: optimisticStatus } : r));
        Alert.alert('Success', `Reservation ${actionType} successful.`);
      } catch (apiErr: any) {
        if (apiErr.message === 'Network Error' || apiErr.code === 'ECONNABORTED' || apiErr.message?.includes('Network')) {
            await saveReservationActionOffline(payload);
            setReservations(prev => prev.map(r => r._id === reservation._id ? { ...r, status: optimisticStatus } : r));
            Alert.alert('Offline Mode', `Reservation ${actionType} saved offline due to network issue. Will sync when connected.`);
            return;
        }
        throw apiErr;
      }

    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to perform action');
    }
  };

  const renderReservationCard = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.8}>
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
          
          {item.status === 'Confirmed' && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={() => handleReservationAction(item, 'check-in')}>
               <Text style={styles.actionBtnText}>Check In</Text>
            </TouchableOpacity>
          )}
          {item.status === 'Checked-in' && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.warning }]} onPress={() => handleReservationAction(item, 'check-out')}>
               <Text style={styles.actionBtnText}>Check Out</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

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
  actionBtn: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  actionBtnText: { color: colors.white, fontSize: 12, fontWeight: 'bold' }
});
