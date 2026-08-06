import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Menu, ClipboardList, Utensils, BedDouble, Package, BarChart2, Users, MoreHorizontal, TrendingUp, Sofa } from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";
import { Card } from '../../components/Card';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { apiClient } from '../../api/client';
import { socket } from '../../components/NotificationManager';

const StatCard = ({ title, value, subtext, subtextColor, onPress }: any) => (
  <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.7 : 1} style={{ width: '48%', maxWidth: 320, marginBottom: 16 }}>
    <Card style={[styles.statCard, { width: '100%', marginBottom: 0 }]}>
      <View style={styles.statHeader}>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      {subtext ? (
        <View style={styles.statFooter}>
          <Text style={[styles.statSubtext, { color: subtextColor }]}>{subtext}</Text>
        </View>
      ) : null}
    </Card>
  </TouchableOpacity>
);

const QuickAction = ({ icon: Icon, label, onPress }: any) => {
  return (
    <TouchableOpacity style={styles.actionItem} onPress={onPress}>
      <View style={styles.actionIconBg}>
        <Icon color={colors.primary} size={26} strokeWidth={2} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
};

export const DashboardScreen = ({ navigation }: any) => {
  const user = useSelector((state: RootState) => state.auth.user);
  
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await apiClient.get('/dashboard?period=today');
      if (res.data?.success) {
        setDashboardData(res.data.data);
      }
    } catch (error) {
      console.log('Error fetching dashboard data:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  useEffect(() => {
    socket.on('newOrder', fetchDashboardData);
    socket.on('orderUpdated', fetchDashboardData);
    socket.on('roomUpdated', fetchDashboardData);
    socket.on('reservationUpdated', fetchDashboardData);

    return () => {
      socket.off('newOrder', fetchDashboardData);
      socket.off('orderUpdated', fetchDashboardData);
      socket.off('roomUpdated', fetchDashboardData);
      socket.off('reservationUpdated', fetchDashboardData);
    };
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const kpis = dashboardData?.kpis || {};
  const hotelStats = dashboardData?.hotelStats || {};
  const recentOrders = dashboardData?.widgets?.recentOrders || [];

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      {/* Dark Header Section (Fixed at top) */}
      <View style={styles.topSection}>
        <SafeAreaView edges={['top']} />

        <View style={styles.headerRow}>
          {/* Left Column: Greeting */}
          <View style={styles.headerLeft}>
            <Text style={[typography.body1, styles.goodMorning]}>HI,</Text>
            <Text style={[typography.h1, styles.greeting]}>{user?.name || 'User'}</Text>
          </View>

          {/* Right Column: Logo */}
          <View style={styles.headerRight}>
            <Image
              source={require('../../../assets/logo.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />
          </View>
        </View>
      </View>

      {/* White Content Overlay */}
      <View style={styles.contentOverlay}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false} 
          bounces={true}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <StatCard 
              title="Today's Sales" 
              value={`NPR ${kpis.todaysRevenue?.toLocaleString() || '0'}`} 
              onPress={() => navigation.navigate('Reports', { filter: 'today' })}
            />
            <StatCard 
              title="Orders" 
              value={`${kpis.todaysOrders || 0}`} 
              onPress={() => navigation.navigate('Orders', { filter: 'Active' })}
            />

            <StatCard 
              title="Rooms" 
              value={`${hotelStats.occupiedRooms || 0} / ${(hotelStats.availableRooms + hotelStats.occupiedRooms) || 0}`} 
              onPress={() => navigation.navigate('Rooms')}
            />
            <StatCard 
              title="Occupancy Rate" 
              value={`${hotelStats.occupancyRate || 0}%`} 
              subtext={`${hotelStats.availableRooms || 0} Available, ${hotelStats.occupiedRooms || 0} Occupied`}
              subtextColor={colors.primary}
              onPress={() => navigation.navigate('Rooms')}
            />
          </View>

          {/* Quick Actions */}
          <Text style={[typography.h3, styles.sectionTitle]}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {['Owner', 'Admin', 'Manager', 'Waiter', 'Chef'].includes(user?.roleName || '') && (
               <QuickAction icon={ClipboardList} label="Orders" onPress={() => navigation.navigate('Orders')} />
            )}

            {['Owner', 'Admin', 'Manager', 'Waiter', 'Chef'].includes(user?.roleName || '') && (
               <QuickAction icon={Utensils} label="Menu" onPress={() => navigation.navigate('Menu')} />
            )}
            {['Owner', 'Admin', 'Manager', 'Reception'].includes(user?.roleName || '') && (
               <QuickAction icon={BedDouble} label="Rooms" onPress={() => navigation.navigate('Rooms')} />
            )}
            {['Owner', 'Admin', 'Manager'].includes(user?.roleName || '') && (
               <QuickAction icon={Package} label="Inventory" onPress={() => navigation.navigate('Inventory')} />
            )}
            {['Owner', 'Admin', 'Manager'].includes(user?.roleName || '') && (
               <QuickAction icon={BarChart2} label="Reports" onPress={() => navigation.navigate('Reports')} />
            )}

            <QuickAction icon={MoreHorizontal} label="More" onPress={() => navigation.navigate('More')} />
          </View>

          {/* Recent Orders */}
          <View style={styles.recentOrdersHeader}>
            <Text style={typography.h3}>Recent Orders</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Orders', { filter: 'All' })}>
              <Text style={{ color: colors.subtext, ...typography.body2, fontWeight: '500' }}>View All</Text>
            </TouchableOpacity>
          </View>

          {recentOrders.map((order: any) => (
            <TouchableOpacity key={order._id} onPress={() => navigation.navigate('Orders', { openOrderId: order._id })} activeOpacity={0.7}>
              <Card style={styles.recentOrderCard}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body1, styles.orderTitle]}>Order #{order._id.slice(-5).toUpperCase()}</Text>
                  <Text style={typography.body2}>{order.room?.roomNo ? `Room ${order.room.roomNo}` : (order.orderType || 'Takeaway')}</Text>
                </View>
                <View style={styles.orderRight}>
                  <View style={[styles.statusBadge, { backgroundColor: order.orderStatus === 'Completed' || order.orderStatus === 'Paid' ? colors.successBg : '#FFF3E0' }]}>
                    <Text style={[styles.statusText, { color: order.orderStatus === 'Completed' || order.orderStatus === 'Paid' ? colors.success : '#E65100' }]}>{order.orderStatus}</Text>
                  </View>
                  <Text style={styles.timeText}>
                    {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary, // Dark green base background
  },
  topSection: {
    paddingHorizontal: 22,
    paddingBottom: 5,
    backgroundColor: colors.primary,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 0,
    zIndex: 10,
  },
  headerLeft: {
    flex: 1,
  },
  hamburgerPlaceholder: {
    height: 32, // Space where the hamburger used to be
    marginBottom: 12,
  },
  headerRight: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerLogo: {
    width: '100%',
    height: 120, // Give it plenty of height
    transform: [{ scale: 2 }, { translateX: +5, }], // Increase visual size by 50%
  },
  goodMorning: {
    color: colors.white,
    fontWeight: '500',
    marginBottom: 4,
  },
  greeting: {
    color: colors.white,
  },
  contentOverlay: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 32,
    paddingBottom: 40,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 0,
    elevation: 3,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowColor: '#000',
  },
  statHeader: {
    marginBottom: 12,
  },
  statTitle: {
    ...typography.body2,
    color: colors.text,
    fontWeight: '600',
  },
  statValue: {
    ...typography.h2,
    fontSize: 22,
    marginBottom: 12,
    color: colors.text,
  },
  statFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statSubtext: {
    ...typography.caption,
    fontWeight: '700',
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 16,
    color: colors.text,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  actionItem: {
    width: '31%',
    alignItems: 'center',
    marginBottom: 20,
  },
  actionIconBg: {
    backgroundColor: colors.white,
    width: 68,
    height: 68,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  actionLabel: {
    ...typography.caption,
    textAlign: 'center',
    fontWeight: '600',
    color: colors.text,
  },
  recentOrdersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  recentOrderCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 0,
    elevation: 2,
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  orderTitle: {
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  timeText: {
    ...typography.caption,
    color: colors.subtext,
    fontWeight: '500',
  },
});
