import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Settings, CircleHelp, LogOut, ChevronRight, Store, BedDouble, Grid, Users, Shield, CalendarCheck, BarChart2, Clock, Banknote, UtensilsCrossed } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { RootState } from '../../store';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";
import { apiClient } from '../../api/client';
import { useNavigation } from '@react-navigation/native';
import { hasAnyPermission } from '../../utils/permissions';

export const MoreScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { user, tenantSettings } = useSelector((state: RootState) => state.auth);
  const roleName = user?.roleName || 'Staff';
  const styles = createStyles(colors);

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              await apiClient.get('/user/logout').catch(() => { });
            } catch (e) { }
            dispatch(logout());
          }
        }
      ]
    );
  };

  const handleComingSoon = () => Alert.alert('Coming Soon', 'This feature is currently under construction.');

  // Dynamic menu items based on permissions
  const menuItems = [
    { icon: <User size={24} color={colors.primary} />, title: 'Account Settings', action: handleComingSoon, module: 'Any' },
    { icon: <UtensilsCrossed size={24} color={colors.primary} />, title: 'Food Management', action: () => navigation.navigate('FoodManagement' as never), module: 'FoodManagement' },
    { icon: <Banknote size={24} color={colors.primary} />, title: 'Payment Management', action: () => navigation.navigate('PaymentManagement' as never), module: 'PaymentManagement' },
    { icon: <BedDouble size={24} color={colors.primary} />, title: 'Room Management', action: () => navigation.navigate('Rooms' as never), module: 'RoomManagement' },
    { icon: <Clock size={24} color={colors.primary} />, title: 'Activity Log', action: () => navigation.navigate('ActivityLog' as never), module: 'RoleManagement' },
    { icon: <CalendarCheck size={24} color={colors.primary} />, title: 'Reservation Management', action: () => navigation.navigate('ReservationManagement' as never), module: 'RoomManagement' },
    { icon: <BarChart2 size={24} color={colors.primary} />, title: 'Reports Management', action: () => navigation.navigate('Reports' as never), module: 'PaymentManagement' },
    { icon: <Settings size={24} color={colors.primary} />, title: 'General Preferences', action: handleComingSoon, module: 'Any' },
    { icon: <CircleHelp size={24} color={colors.primary} />, title: 'Help & Support', action: handleComingSoon, module: 'Any' },
  ];

  const visibleMenuItems = menuItems.filter(item => item.module === 'Any' || hasAnyPermission(user, item.module));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }} bounces={false}>
        <View style={[styles.header, { backgroundColor: colors.primary }]}> 
          <SafeAreaView edges={['top']} />
          <View style={styles.headerTopRow}>
            <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.headerTitle}>More Options</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || 'U'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name || 'Resort Admin'}</Text>
            <Text style={styles.profileEmail}>{user?.email || 'admin@test.com'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{roleName}</Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.subtext} />
        </View>

        <View style={styles.menuContainer}>
          {visibleMenuItems.map((item, index) => (
            <TouchableOpacity key={index} style={styles.menuItem} activeOpacity={0.7} onPress={item.action}>
              <View style={styles.menuItemLeft}>
                {item.icon}
                <Text style={styles.menuItemTitle}>{item.title}</Text>
              </View>
              <ChevronRight size={20} color={colors.subtext} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <LogOut size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>{tenantSettings?.name || 'POS'} v2.0.1</Text>
      </ScrollView>
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 16, alignItems: 'center' },
  headerTopRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', width: '100%', position: 'relative' },
  logo: { width: 140, height: 60, transform: [{ scale: 3 }] },
  headerTitle: { ...typography.h2, color: colors.white, marginTop: 8 },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white,
    padding: 16, marginHorizontal: 20, marginTop: -24, marginBottom: 24, borderRadius: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 8
  },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  avatarText: { ...typography.h2, color: colors.white },
  profileInfo: { flex: 1 },
  profileName: { ...typography.h3, color: colors.text, marginBottom: 2 },
  profileEmail: { ...typography.body2, color: colors.subtext, marginBottom: 8 },
  roleBadge: { backgroundColor: colors.successBg, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  roleText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  menuContainer: { backgroundColor: colors.background, paddingHorizontal: 20, marginBottom: 32 },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#EAEAEA' },
  menuItemLeft: { flexDirection: 'row', alignItems: 'center' },
  menuItemTitle: { ...typography.body1, color: colors.text, marginLeft: 16 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, padding: 16, marginHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger },
  logoutText: { ...typography.h3, fontSize: 16, color: colors.danger, marginLeft: 8, fontWeight: '700' },
  versionText: { ...typography.caption, color: colors.subtext, textAlign: 'center', marginTop: 16, marginBottom: 24 }
});
