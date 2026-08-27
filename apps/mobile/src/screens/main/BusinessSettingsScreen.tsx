import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import { useIsFocused } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { setTenantSettings } from '../../store/slices/authSlice';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';

export const BusinessSettingsScreen = ({ navigation }: any) => {
  const isFocused = useIsFocused();
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.auth.user);

  // The outlet may arrive populated (object) after restore, or as a bare id
  // right after login. Normalise so we always have an id for PUT /outlet/:id.
  const rawOutlet: any = currentUser?.outlet;
  const outletId = rawOutlet && typeof rawOutlet === 'object' ? rawOutlet._id : rawOutlet;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [vat, setVat] = useState('');
  const [serviceCharge, setServiceCharge] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');

  useEffect(() => {
    if (isFocused) load();
  }, [isFocused]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/outlet/settings');
      const d = res.data?.data || {};
      setName(d.name || '');
      setVat(d.taxProfile?.vat != null ? String(d.taxProfile.vat) : '');
      setServiceCharge(d.taxProfile?.serviceCharge != null ? String(d.taxProfile.serviceCharge) : '');
      setReceiptFooter(d.branding?.receiptFooter || '');
    } catch (e) {
      console.error('Failed to load settings', e);
      Alert.alert('Error', 'Failed to load business settings.');
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    const vatNum = Number(vat);
    const scNum = Number(serviceCharge);
    if (!Number.isFinite(vatNum) || vatNum < 0 || vatNum > 100) {
      return Alert.alert('Error', 'VAT must be a number between 0 and 100.');
    }
    if (!Number.isFinite(scNum) || scNum < 0 || scNum > 100) {
      return Alert.alert('Error', 'Service charge must be a number between 0 and 100.');
    }

    try {
      setSaving(true);
      // Tax lives on the outlet document (not under settings), so it is
      // updated via PUT /outlet/:id. Both fields are always sent because the
      // backend taxProfile schema requires both when present.
      if (outletId) {
        await apiClient.put(`/outlet/${outletId}`, { taxProfile: { vat: vatNum, serviceCharge: scNum } });
      }
      // Receipt footer is branding, updated via the settings endpoint.
      await apiClient.put('/outlet/settings', { branding: { receiptFooter } });

      // Pull the merged result back and refresh app-wide tenant settings so
      // the new rates/footer are used immediately.
      const fresh = await apiClient.get('/outlet/settings');
      dispatch(setTenantSettings(fresh.data.data));

      Alert.alert('Success', 'Business settings updated.');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Business Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {name ? <Text style={styles.resortName}>{name}</Text> : null}

          <Text style={styles.sectionTitle}>Tax</Text>
          <Text style={styles.sectionHint}>
            Applied to every order by the server. Service charge is added to the subtotal, then VAT is applied on top.
          </Text>
          <Input
            label="VAT %"
            value={vat}
            onChangeText={setVat}
            placeholder="e.g. 13"
            keyboardType="decimal-pad"
          />
          <Input
            label="Service Charge %"
            value={serviceCharge}
            onChangeText={setServiceCharge}
            placeholder="e.g. 10"
            keyboardType="decimal-pad"
          />
          {!outletId && (
            <Text style={styles.warnText}>Tax cannot be saved: no outlet is linked to your account. Contact your administrator.</Text>
          )}

          <Text style={styles.sectionTitle}>Receipt</Text>
          <Text style={styles.sectionHint}>Shown at the bottom of printed/shared receipts.</Text>
          <Input
            label="Receipt Footer"
            value={receiptFooter}
            onChangeText={setReceiptFooter}
            placeholder="e.g. Thank you for staying with us!"
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, alignItems: 'flex-start' }}
          />

          <Button
            title={saving ? 'Saving...' : 'Save Settings'}
            onPress={save}
            disabled={saving}
            style={{ marginTop: 16, marginBottom: 40 }}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: colors.surface },
  backBtn: { padding: 4 },
  headerTitle: { ...typography.h2, color: colors.primary },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 24 },
  resortName: { ...typography.h3, color: colors.text, marginBottom: 16 },
  sectionTitle: { ...typography.h4, color: colors.text, marginTop: 8, marginBottom: 4 },
  sectionHint: { ...typography.caption, color: colors.subtext, marginBottom: 16, lineHeight: 18 },
  warnText: { ...typography.caption, color: colors.danger, marginBottom: 16 },
});
