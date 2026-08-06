import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Save } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { useRoute, useNavigation } from '@react-navigation/native';

const AVAILABLE_MODULES = [
  { name: 'RoomManagement', label: 'Room Management', actions: ['View', 'Create', 'Edit', 'Delete', 'Approve', 'Restore'] },
  { name: 'PaymentManagement', label: 'Payment Management', actions: ['View', 'Create', 'Edit', 'Delete', 'Approve Refunds', 'Export Reports'] },
  { name: 'FoodManagement', label: 'Food Management', actions: ['View', 'Create', 'Edit', 'Delete', 'Enable', 'Disable'] },
  { name: 'StaffManagement', label: 'Staff Management', actions: ['View', 'Create', 'Edit', 'Delete', 'Assign Roles', 'Change Passwords'] },
  { name: 'RoleManagement', label: 'Role Management', actions: ['View', 'Create', 'Edit', 'Delete'] },
  { name: 'Orders', label: 'Orders', actions: ['View', 'Create', 'Edit', 'Delete', 'Cancel'] }
];

export const RoleDetailsScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const roleId = route.params?.roleId;
  const isEditing = !!roleId;

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [roleData, setRoleData] = useState<any>({
    name: '',
    permissions: {}
  });

  useEffect(() => {
    if (isEditing) {
      loadRole();
    }
  }, [roleId]);

  const loadRole = async () => {
    try {
      const response = await apiClient.get(`/role/${roleId}`);
      setRoleData(response.data.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load role details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (moduleName: string, actionName: string) => {
    setRoleData((prev: any) => {
      const perms = { ...prev.permissions };
      if (!perms[moduleName]) {
        perms[moduleName] = [actionName];
      } else {
        if (perms[moduleName].includes(actionName)) {
          perms[moduleName] = perms[moduleName].filter((a: string) => a !== actionName);
          if (perms[moduleName].length === 0) delete perms[moduleName];
        } else {
          perms[moduleName] = [...perms[moduleName], actionName];
        }
      }
      return { ...prev, permissions: perms };
    });
  };

  const handleSave = async () => {
    if (!roleData.name.trim()) {
      Alert.alert('Validation Error', 'Role Name is required');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await apiClient.put(`/role/${roleId}`, roleData);
        Alert.alert('Success', 'Role updated successfully');
      } else {
        await apiClient.post('/role', roleData);
        Alert.alert('Success', 'Role created successfully');
      }
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>{isEditing ? 'Edit Role' : 'Create Role'}</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.label}>Role Name</Text>
            <TextInput
              style={[styles.input, roleData.isSystem && styles.disabledInput]}
              value={roleData.name}
              onChangeText={(t) => setRoleData({...roleData, name: t})}
              placeholder="e.g. Dessert Chef"
              editable={!roleData.isSystem}
            />
            {roleData.isSystem && <Text style={styles.helpText}>System roles cannot be renamed.</Text>}
          </View>

          <Text style={styles.sectionTitle}>Permissions</Text>
          
          {AVAILABLE_MODULES.map((module) => (
            <View key={module.name} style={styles.moduleCard}>
              <Text style={styles.moduleName}>{module.label}</Text>
              <View style={styles.actionsContainer}>
                {module.actions.map((action) => {
                  const hasPerm = roleData.permissions[module.name]?.includes(action);
                  return (
                    <View key={action} style={styles.actionRow}>
                      <Text style={styles.actionName}>{action}</Text>
                      <Switch
                        value={!!hasPerm}
                        onValueChange={() => togglePermission(module.name, action)}
                        trackColor={{ false: colors.border, true: colors.primary + '80' }}
                        thumbColor={hasPerm ? colors.primary : '#f4f3f4'}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {!loading && (
        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]} 
            onPress={handleSave} 
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Save color={colors.white} size={20} />
                <Text style={styles.saveBtnText}>Save Role</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  content: { padding: 16 },
  card: { backgroundColor: colors.surface, padding: 16, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: colors.border },
  label: { ...typography.body2, color: colors.text, marginBottom: 8 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, ...typography.body1, color: colors.text },
  disabledInput: { backgroundColor: colors.border, color: colors.subtext },
  helpText: { fontSize: 12, color: colors.subtext, marginTop: 4 },
  sectionTitle: { ...typography.h4, color: colors.text, marginBottom: 12, marginTop: 8 },
  moduleCard: { backgroundColor: colors.surface, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  moduleName: { ...typography.h4, color: colors.primary, marginBottom: 12 },
  actionsContainer: { },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.background },
  actionName: { ...typography.body1, color: colors.text },
  footer: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  saveBtn: { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { ...typography.h3, fontSize: 16, color: colors.white, marginLeft: 8 }
});
