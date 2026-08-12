import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Menu, ClipboardList, Utensils, BedDouble, Package, BarChart2, Users, MoreHorizontal, TrendingUp, Sofa, Settings, ChevronRight, PieChart, ArrowUp, Image as ImageIcon } from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";
import { Card } from '../../components/Card';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { apiClient } from '../../api/client';
import { socket } from '../../components/NotificationManager';

const NepaliRupeeIcon = ({ color, size }: any) => (
  <Text style={{ color, fontSize: size * 1.1, fontWeight: '700', includeFontPadding: false }}>रू</Text>
);

const StatCard = ({ title, value, subtext, subtextColor, subtextIcon: SubtextIcon, icon: Icon, iconBg, iconColor, onPress }: any) => (
  <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.7 : 1} style={{ width: '48%', marginBottom: 16 }}>
    <Card style={[styles.statCard, { width: '100%', marginBottom: 0, flexDirection: 'row', alignItems: 'flex-start', padding: 12 }]}>
      {Icon && (
        <View style={{ backgroundColor: iconBg || colors.successBg, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
          <Icon color={iconColor || colors.success} size={22} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.statTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        {subtext ? (
          <View style={[styles.statFooter, { justifyContent: 'flex-start' }]}>
            {SubtextIcon && <SubtextIcon color={subtextColor} size={12} style={{ marginRight: 4 }} />}
            <Text style={[styles.statSubtext, { color: subtextColor }]}>{subtext}</Text>
          </View>
        ) : null}
      </View>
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
      <View style={[styles.topSection, { paddingBottom: 0 }]}>
        <SafeAreaView edges={['top']} />

        <View style={styles.headerRow}>
          {/* Left Column: Greeting */}
          <View style={styles.headerLeft}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <Text style={[typography.body1, styles.goodMorning]}>Hi,</Text>
            </View>
            <Text style={[typography.h1, styles.greeting]}>{user?.name || 'Resort Admin'}</Text>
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
              subtext="0% from yesterday"
              subtextColor={colors.success}
              subtextIcon={ArrowUp}
              icon={NepaliRupeeIcon}
              iconBg={colors.successBg}
              iconColor={colors.success}
              onPress={() => navigation.navigate('Reports', { filter: 'today' })}
            />
            <StatCard
              title="Orders"
              value={`${kpis.todaysOrders || 0}`}
              subtext="Active Orders"
              subtextColor={colors.subtext}
              icon={ClipboardList}
              iconBg={colors.successBg}
              iconColor={colors.success}
              onPress={() => navigation.navigate('Orders', { filter: 'Active' })}
            />

            <StatCard
              title="Rooms"
              value={`${hotelStats.occupiedRooms || 0} / ${(hotelStats.availableRooms + hotelStats.occupiedRooms) || 0}`}
              subtext="Total Rooms"
              subtextColor={colors.subtext}
              icon={BedDouble}
              iconBg={colors.successBg}
              iconColor={colors.success}
              onPress={() => navigation.navigate('Rooms')}
            />
            <StatCard
              title="Occupancy Rate"
              value={`${hotelStats.occupancyRate || 0}%`}
              subtext={`${hotelStats.availableRooms || 0} Available, ${hotelStats.occupiedRooms || 0} Occupied`}
              subtextColor={colors.success}
              icon={PieChart}
              iconBg={colors.warningBg}
              iconColor={colors.warning}
              onPress={() => navigation.navigate('Rooms')}
            />
          </View>

          {/* Recent Orders */}
          <View style={[styles.recentOrdersContainer, { backgroundColor: colors.creamBg, borderRadius: 20, padding: 20, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 }]}>
            <View style={styles.recentOrdersHeader}>
              <Text style={[typography.h3, { color: colors.primaryText }]}>Recent Orders</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Orders', { filter: 'All' })} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: colors.primaryText, ...typography.body2, fontWeight: '500', marginRight: 4 }}>View All</Text>
                <ChevronRight size={16} color={colors.primaryText} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }} nestedScrollEnabled={true} showsVerticalScrollIndicator={true}>
              {recentOrders.map((order: any, index: number) => {
              const isLast = index === recentOrders.length - 1;
              let bg = colors.warningBg;
              let fg = colors.warning;
              if (order.orderStatus === 'Completed' || order.orderStatus === 'Paid') {
                bg = colors.successBg; fg = colors.success;
              } else if (order.orderStatus === 'Cancelled') {
                bg = colors.dangerBg; fg = colors.danger;
              } else if (order.orderStatus === 'In Progress' || order.orderStatus === 'Preparing') {
                bg = colors.infoBg; fg = colors.info;
              }

              return (
                <TouchableOpacity key={order._id} onPress={() => navigation.navigate('Orders', { openOrderId: order._id })} activeOpacity={0.7}>
                  <View style={[styles.recentOrderRow, !isLast && { borderBottomWidth: 1, borderBottomColor: '#EBE5D9' }]}>
                    <View style={{ backgroundColor: bg, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                      <ClipboardList color={fg} size={20} />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[typography.body1, styles.orderTitle]}>Order #{order._id.slice(-5).toUpperCase()}</Text>
                      <Text style={[typography.body2, { color: colors.subtext }]}>{order.room?.roomNo ? `Room ${order.room.roomNo}` : (order.orderType || 'Takeaway')}</Text>
                    </View>

                    <View style={styles.orderRight}>
                      <View style={[styles.statusBadge, { backgroundColor: bg }]}>
                        <Text style={[styles.statusText, { color: fg }]}>{order.orderStatus}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 }}>
                        <Text style={styles.timeText}>
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                        <ChevronRight size={16} color={colors.subtext} style={{ marginLeft: 8 }} />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
            </ScrollView>
          </View>

          {/* Quick Actions */}
          <View style={{ backgroundColor: colors.creamBg, borderRadius: 20, padding: 20, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 }}>
            <Text style={[typography.h3, styles.sectionTitle, { marginLeft: 0, marginTop: 0, color: colors.primaryText }]}>Quick Actions</Text>
            <View style={[styles.quickActionsGrid, { paddingHorizontal: 0, marginBottom: 0 }]}>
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
          </View>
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
    height: 105, // Increased more
    transform: [{ scale: 2.6 }, { translateX: +5, }],
  },
  goodMorning: {
    color: colors.white,
    fontWeight: '500',
    marginBottom: 4,
    marginTop: 15,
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
    height: 105, // Strict fixed height for all cards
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
    marginBottom: 4,
    color: colors.text,
  },
  statFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  statSubtext: {
    ...typography.caption,
    fontWeight: '600',
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 16,
    color: colors.text,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginBottom: 24,
    marginHorizontal: -4,
  },
  actionItem: {
    width: '33.33%', // 3 columns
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
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  actionLabel: {
    ...typography.caption,
    textAlign: 'center',
    fontWeight: '600',
    color: colors.text,
  },
  recentOrdersContainer: {
    width: '100%',
  },
  recentOrdersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  recentOrderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  orderTitle: {
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  timeText: {
    ...typography.caption,
    color: colors.subtext,
    fontWeight: '500',
  },
});
