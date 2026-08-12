import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, User, ShieldCheck } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

export const StaffScreen = ({ navigation }: any) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);
  
  // Since there's no backend endpoint to fetch all staff yet, we mix current user with some dummy data for the UI
  const [staffList, setStaffList] = useState<any[]>([]);

  useEffect(() => {
    const dummyStaff = [
      { _id: '1', name: 'Alice Smith', email: 'alice@restaurant.com', role: 'Cashier' },
      { _id: '2', name: 'Bob Johnson', email: 'bob@restaurant.com', role: 'Waiter' },
      { _id: '3', name: 'Charlie Davis', email: 'charlie@restaurant.com', role: 'Kitchen Staff' },
    ];
    
    if (currentUser) {
      setStaffList([currentUser, ...dummyStaff]);
    } else {
      setStaffList(dummyStaff);
    }
  }, [currentUser]);

  const renderStaffCard = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.8}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name?.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.name} {currentUser?._id === item._id ? '(You)' : ''}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>
        <View style={[styles.roleBadge, { backgroundColor: item.role === 'Owner' || item.role === 'Admin' ? colors.primary + '20' : colors.surface }]}>
          {item.role === 'Owner' || item.role === 'Admin' ? <ShieldCheck size={14} color={colors.primary} style={{marginRight: 4}}/> : null}
          <Text style={[styles.roleText, { color: item.role === 'Owner' || item.role === 'Admin' ? colors.primary : colors.text }]}>
            {item.role}
          </Text>
        </View>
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
          <Text style={[typography.h3, { color: colors.white }]}>Staff Management</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      {/* Content */}
      <FlatList
        data={staffList}
        keyExtractor={(item) => item._id}
        renderItem={renderStaffCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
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
  listContent: {
    padding: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    ...typography.h3,
    color: colors.white,
  },
  info: {
    flex: 1,
  },
  name: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 2,
  },
  email: {
    ...typography.caption,
    color: colors.subtext,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
