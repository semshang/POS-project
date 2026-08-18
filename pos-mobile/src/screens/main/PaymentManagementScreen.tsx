import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Modal, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Image as ImageIcon, X, Trash2, Edit3, Power } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient, getApiBaseUrl } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

export const PaymentManagementScreen = ({ navigation }: any) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMethod, setEditingMethod] = useState<any>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [qrImageUri, setQrImageUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/payment-method');
      if (res.data?.data) {
        setMethods(res.data.data);
      }
    } catch (e) {
      console.error('Failed to fetch payment methods', e);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) {
      setQrImageUri(result.assets[0].uri);
    }
  };

  const openModal = (method: any = null) => {
    if (method) {
      setEditingMethod(method);
      setName(method.name);
      setDescription(method.description || '');
      setIsActive(method.isActive);
      setQrImageUri(method.qrImage ? (method.qrImage.startsWith('http') ? method.qrImage : `${getApiBaseUrl()}${method.qrImage}`) : null);
    } else {
      setEditingMethod(null);
      setName('');
      setDescription('');
      setIsActive(true);
      setQrImageUri(null);
    }
    setModalVisible(true);
  };

  const saveMethod = async () => {
    if (!name) return Alert.alert('Error', 'Name is required');

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('isActive', isActive.toString());

      if (qrImageUri && !qrImageUri.startsWith('http')) {
        const filename = qrImageUri.split('/').pop() || 'qr.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image/jpeg`;
        
        formData.append('qrImage', {
          uri: qrImageUri,
          name: filename,
          type
        } as any);
      }

      if (editingMethod) {
        await apiClient.put(`/payment-method/${editingMethod._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        Alert.alert('Success', 'Payment method updated successfully');
      } else {
        await apiClient.post('/payment-method', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        Alert.alert('Success', 'Payment method added successfully');
      }
      
      setModalVisible(false);
      fetchMethods();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to save payment method');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleStatus = async (method: any) => {
    if (method.isCash) return Alert.alert('Notice', 'Cash payment cannot be disabled.');
    try {
      await apiClient.put(`/payment-method/${method._id}`, { isActive: !method.isActive });
      fetchMethods();
    } catch (e) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const deleteMethod = async (id: string, isCash: boolean) => {
    if (isCash) return Alert.alert('Notice', 'Cash payment cannot be deleted.');
    Alert.alert('Delete', 'Are you sure you want to delete this payment method?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await apiClient.delete(`/payment-method/${id}`);
          fetchMethods();
        } catch (e) {
          Alert.alert('Error', 'Failed to delete payment method');
        }
      }}
    ]);
  };

  const renderMethod = ({ item }: any) => (
    <View style={[styles.card, !item.isActive && { opacity: 0.6 }]}>
      <View style={styles.cardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.methodName}>{item.name}</Text>
          {item.isCash && <View style={styles.cashBadge}><Text style={styles.cashBadgeText}>DEFAULT</Text></View>}
          {!item.isActive && <View style={styles.disabledBadge}><Text style={styles.disabledBadgeText}>DISABLED</Text></View>}
        </View>
        <View style={styles.actionBtns}>
          <TouchableOpacity onPress={() => toggleStatus(item)} style={styles.iconBtn}>
            <Power size={18} color={item.isActive ? colors.success : colors.subtext} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openModal(item)} style={styles.iconBtn}>
            <Edit3 size={18} color={colors.primary} />
          </TouchableOpacity>
          {!item.isCash && (
            <TouchableOpacity onPress={() => deleteMethod(item._id, item.isCash)} style={styles.iconBtn}>
              <Trash2 size={18} color={colors.error} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      
      {item.description ? <Text style={styles.methodDesc}>{item.description}</Text> : null}
      
      {item.qrImage ? (
        <Image 
          source={{ uri: item.qrImage.startsWith('http') ? item.qrImage : `${getApiBaseUrl()}${item.qrImage}` }} 
          style={{ width: 50, height: 50, borderRadius: 8, marginTop: 8 }}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.noQrView}>
          <Text style={typography.caption}>No QR Code</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Methods</Text>
        <TouchableOpacity onPress={() => openModal()} style={styles.addBtn}>
          <Plus size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={methods}
          keyExtractor={(item) => item._id}
          renderItem={renderMethod}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={typography.h2}>{editingMethod ? 'Edit Method' : 'Add Payment Method'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {qrImageUri ? (
                <Image source={{ uri: qrImageUri }} style={styles.previewImage} resizeMode="contain" />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <ImageIcon size={32} color={colors.subtext} />
                  <Text style={styles.imagePlaceholderText}>Upload QR Code</Text>
                </View>
              )}
            </TouchableOpacity>

            <Input label="Method Name" value={name} onChangeText={setName} placeholder="e.g. eSewa" />
            <Input label="Description (Optional)" value={description} onChangeText={setDescription} placeholder="e.g. Scan to pay via eSewa" />

            {!editingMethod?.isCash && (
              <View style={styles.toggleRow}>
                <Text style={typography.body1}>Enable Payment Method</Text>
                <TouchableOpacity 
                  style={[styles.toggleBtn, isActive && styles.toggleBtnActive]}
                  onPress={() => setIsActive(!isActive)}
                >
                  <Text style={[styles.toggleBtnText, isActive && styles.toggleBtnTextActive]}>
                    {isActive ? 'ENABLED' : 'DISABLED'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Button 
              title={isSubmitting ? "Saving..." : "Save Payment Method"} 
              onPress={saveMethod} 
              disabled={isSubmitting} 
              style={{ marginTop: 24 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: colors.surface },
  backBtn: { padding: 4 },
  headerTitle: { ...typography.h2, color: colors.primary },
  addBtn: { padding: 4 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 24 },
  card: { backgroundColor: colors.surface, padding: 16, borderRadius: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  methodName: { ...typography.h3, marginRight: 8 },
  cashBadge: { backgroundColor: colors.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  cashBadgeText: { color: colors.white, fontSize: 10, fontWeight: 'bold' },
  disabledBadge: { backgroundColor: colors.subtext, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 8 },
  disabledBadgeText: { color: colors.white, fontSize: 10, fontWeight: 'bold' },
  actionBtns: { flexDirection: 'row' },
  iconBtn: { padding: 4, marginLeft: 8 },
  methodDesc: { ...typography.body2, color: colors.subtext, marginBottom: 12 },
  qrImage: { width: '100%', height: 150, borderRadius: 8, backgroundColor: '#f0f0f0' },
  noQrView: { width: '100%', height: 40, backgroundColor: '#f0f0f0', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  imagePicker: { alignSelf: 'center', width: 200, height: 200, backgroundColor: colors.background, borderRadius: 12, overflow: 'hidden', marginBottom: 24, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  previewImage: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imagePlaceholderText: { ...typography.body2, color: colors.subtext, marginTop: 8 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  toggleBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.border },
  toggleBtnActive: { backgroundColor: colors.success },
  toggleBtnText: { ...typography.caption, fontWeight: 'bold', color: colors.subtext },
  toggleBtnTextActive: { color: colors.white }
});
