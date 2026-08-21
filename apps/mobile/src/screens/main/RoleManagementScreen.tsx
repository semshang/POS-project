import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Shield, Plus, Trash2, Edit2 } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { useIsFocused } from '@react-navigation/native';
import { hasPermission } from '../../utils/permissions';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

export const RoleManagementScreen = ({ navigation }: any) => {
  const isFocused = useIsFocused();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const canEdit = hasPermission(currentUser, 'RoleManagement', 'Edit');
  const canCreate = hasPermission(currentUser, 'RoleManagement', 'Create');
  const canDelete = hasPermission(currentUser, 'RoleManagement', 'Delete');

  useEffect(() => {
    if (isFocused) {
      loadRoles();
    }
  }, [isFocused]);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get('/role');
      setRoles(response.data.data);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (roleId: string, roleName: string) => {
    Alert.alert(
      "Delete Role",
      `Are you sure you want to delete the ${roleName} role? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await apiClient.delete(`/role/${roleId}`);
              loadRoles();
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete role');
            }
          }
        }
      ]
    );
  };

  const getModuleSummary = (permissions: any) => {
    if (!permissions) return 'No permissions assigned';
    const keys = Object.keys(permissions);
    if (keys.length === 0) return 'No permissions assigned';
    return keys.join(', ');
  };

  const renderRoleCard = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.8}
      onPress={() => {
        if (canEdit || item.isSystem === false) {
          navigation.navigate('RoleDetails', { roleId: item._id });
        }
      }}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Shield size={24} color={colors.white} />
        </View>
        <View style={styles.info}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Text style={styles.name}>{item.name}</Text>
            {item.isSystem && (
              <View style={styles.systemBadge}>
                <Text style={styles.systemBadgeText}>System</Text>
              </View>
            )}
          </View>
          <Text style={styles.access}>{getModuleSummary(item.permissions)}</Text>
        </View>
        <View style={styles.actions}>
          {canEdit && (
             <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('RoleDetails', { roleId: item._id })}>
               <Edit2 size={20} color={colors.primary} />
             </TouchableOpacity>
          )}
          {!item.isSystem && canDelete && (
             <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item._id, item.name)}>
               <Trash2 size={20} color={colors.danger} />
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
          <Text style={[typography.h3, { color: colors.white }]}>Role Management</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={roles}
          keyExtractor={(item) => item._id}
          renderItem={renderRoleCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {canCreate && (
        <TouchableOpacity 
          style={styles.fab} 
          onPress={() => navigation.navigate('RoleDetails')}
          activeOpacity={0.8}
        >
          <Plus color={colors.white} size={24} />
        </TouchableOpacity>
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
  access: { ...typography.caption, color: colors.subtext, lineHeight: 18 },
  systemBadge: { backgroundColor: colors.border, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 8 },
  systemBadgeText: { fontSize: 10, color: colors.subtext, fontWeight: 'bold' },
  actions: { flexDirection: 'row' },
  actionBtn: { padding: 8, marginLeft: 4 },
  fab: { position: 'absolute', bottom: 30, right: 30, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 }
});
