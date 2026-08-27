import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput, Modal, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Edit, Trash2, ArrowUpRight, ArrowDownRight, History, Package } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient, assetUrl } from '../../api/client';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { hasAnyPermission } from '../../utils/permissions';
import { generateUUID } from '../../utils/uuid';

export const InventoryDetailScreen = ({ route, navigation }: any) => {
  // Product is held in state so stock actions can update the displayed
  // quantity/status in place, without leaving and reopening the screen.
  const [product, setProduct] = useState<any>(route.params.product);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [stockModal, setStockModal] = useState({ visible: false, type: '', quantity: '', notes: '', clientRequestId: '' });
  const [stockLoading, setStockLoading] = useState(false);

  const user = useSelector((state: RootState) => state.auth.user);
  const canManageStock = user?.roleName === 'Owner' || user?.roleName === 'Admin' || user?.roleName === 'Manager' || hasAnyPermission(user, 'InventoryManagement');
  const canDelete = user?.roleName === 'Owner' || user?.roleName === 'Admin';

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/inventory/${product._id}/history`);
      setHistory(res.data?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Item", "This inventory item will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
          try {
            await apiClient.delete(`/inventory/${product._id}`);
            navigation.goBack();
          } catch(e: any) {
            Alert.alert("Error", e.response?.data?.message || "Failed to delete item");
          }
      }}
    ]);
  };

  const handleStockAction = async () => {
    if (!stockModal.quantity || Number(stockModal.quantity) <= 0) {
      Alert.alert("Invalid Input", "Please enter a valid quantity.");
      return;
    }
    
    setStockLoading(true);
    try {
      const endpoint = stockModal.type === 'Add' ? 'add-stock' : 'reduce-stock';
      const res = await apiClient.post(`/inventory/${product._id}/${endpoint}`, {
        quantity: Number(stockModal.quantity),
        notes: stockModal.notes,
        clientRequestId: stockModal.clientRequestId
      });

      // Reflect the new stock/status from the server response. Merge into the
      // existing product so the populated `category` object is preserved (the
      // add/reduce endpoints return an unpopulated product).
      if (res.data?.data) {
        setProduct((prev: any) => ({
          ...prev,
          quantity: res.data.data.quantity,
          status: res.data.data.status,
        }));
      }

      setStockModal({ visible: false, type: '', quantity: '', notes: '', clientRequestId: '' });
      Alert.alert("Success", `Stock ${stockModal.type === 'Add' ? 'added' : 'reduced'} successfully!`);
      // Re-fetch history to update UI
      fetchHistory();
    } catch(e: any) {
      Alert.alert("Error", e.response?.data?.message || "Failed to update stock");
    } finally {
      setStockLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Item Details</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.imageHeaderContainer}>
            {product.image ? (
              <Image source={{ uri: assetUrl(product.image) }} style={styles.detailImage} />
            ) : (
              <View style={styles.detailImagePlaceholder}>
                <Package size={40} color={colors.subtext} />
              </View>
            )}
            <View style={styles.headerInfo}>
              <Text style={styles.itemName}>{product.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: product.status === 'Out of Stock' ? colors.danger + '20' : product.status === 'Low Stock' ? colors.warning + '20' : colors.success + '20' }]}>
                <Text style={[styles.statusText, { color: product.status === 'Out of Stock' ? colors.danger : product.status === 'Low Stock' ? colors.warning : colors.success }]}>
                  {product.status}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Category</Text>
              <Text style={styles.value}>{product.category?.name || 'N/A'}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Current Stock</Text>
              <Text style={[styles.value, { color: colors.primary, fontSize: 18 }]}>{product.quantity} {product.unit}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Min Stock Level</Text>
              <Text style={styles.value}>{product.minStockLevel} {product.unit}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Barcode</Text>
              <Text style={styles.value}>{product.barcode || 'N/A'}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Purchase Price</Text>
              <Text style={styles.value}>NPR {product.purchaseCost}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.label}>Selling Price</Text>
              <Text style={styles.value}>NPR {product.price || 0}</Text>
            </View>
          </View>

          <View style={styles.detailItemFull}>
            <Text style={styles.label}>Description</Text>
            <Text style={styles.value}>{product.description || 'No description provided.'}</Text>
          </View>
        </View>

        {canManageStock && (
          <View style={styles.actionsCard}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setStockModal({ visible: true, type: 'Add', quantity: '', notes: '', clientRequestId: generateUUID() })}>
                <View style={[styles.iconCircle, { backgroundColor: colors.success + '20' }]}>
                  <ArrowUpRight color={colors.success} size={20} />
                </View>
                <Text style={styles.actionText}>Add Stock</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => setStockModal({ visible: true, type: 'Reduce', quantity: '', notes: '', clientRequestId: generateUUID() })}>
                <View style={[styles.iconCircle, { backgroundColor: colors.warning + '20' }]}>
                  <ArrowDownRight color={colors.warning} size={20} />
                </View>
                <Text style={styles.actionText}>Reduce Stock</Text>
              </TouchableOpacity>
              {canDelete && (
                <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
                  <View style={[styles.iconCircle, { backgroundColor: colors.danger + '20' }]}>
                    <Trash2 color={colors.danger} size={20} />
                  </View>
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <History color={colors.primary} size={20} style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle}>Inventory History</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
          ) : history.length === 0 ? (
            <Text style={{ textAlign: 'center', color: colors.subtext, marginVertical: 20 }}>No history recorded.</Text>
          ) : (
            history.map((h, i) => (
              <View key={i} style={styles.historyItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyAction}>
                    {h.action} <Text style={{ color: h.quantityChange > 0 ? colors.success : colors.danger }}>{h.quantityChange > 0 ? '+' : ''}{h.quantityChange}</Text>
                  </Text>
                  <Text style={styles.historyNotes}>{h.notes} • By {h.user?.name || 'Unknown'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.historyDate}>{new Date(h.createdAt).toLocaleDateString()}</Text>
                  <Text style={styles.historyTime}>{new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Stock Modal */}
      <Modal visible={stockModal.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{stockModal.type} Stock</Text>
            
            <Text style={styles.label}>Quantity</Text>
            <TextInput 
              style={styles.input} 
              keyboardType="numeric" 
              placeholder={`Amount to ${stockModal.type.toLowerCase()}`}
              value={stockModal.quantity} 
              onChangeText={t => setStockModal({...stockModal, quantity: t})} 
            />

            <Text style={styles.label}>Notes</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Reason (Optional)"
              value={stockModal.notes} 
              onChangeText={t => setStockModal({...stockModal, notes: t})} 
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setStockModal({ ...stockModal, visible: false })}>
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtnSubmit, { backgroundColor: stockModal.type === 'Add' ? colors.success : colors.warning }]} onPress={handleStockAction} disabled={stockLoading}>
                {stockLoading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.modalBtnSubmitText}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  content: { padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  imageHeaderContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  detailImage: { width: 80, height: 80, borderRadius: 12, marginRight: 16 },
  detailImagePlaceholder: { width: 80, height: 80, borderRadius: 12, marginRight: 16, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  headerInfo: { flex: 1, alignItems: 'flex-start' },
  itemName: { ...typography.h2, color: colors.text, marginBottom: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  detailItem: { flex: 1 },
  detailItemFull: { marginBottom: 8 },
  label: { ...typography.caption, color: colors.subtext, marginBottom: 4 },
  value: { ...typography.body1, color: colors.text, fontWeight: '600' },
  actionsCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, marginBottom: 16 },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: 16 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  actionBtn: { alignItems: 'center' },
  iconCircle: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionText: { ...typography.caption, color: colors.text, fontWeight: '500' },
  historyItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.background, padding: 12, borderRadius: 12, marginBottom: 8 },
  historyAction: { ...typography.body2, color: colors.text, fontWeight: 'bold' },
  historyNotes: { ...typography.caption, color: colors.subtext, marginTop: 2 },
  historyDate: { ...typography.caption, color: colors.text },
  historyTime: { ...typography.caption, color: colors.subtext, marginTop: 2, textAlign: 'right' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: colors.surface, width: '100%', borderRadius: 16, padding: 24 },
  modalTitle: { ...typography.h2, color: colors.text, marginBottom: 20 },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, ...typography.body1, color: colors.text, marginBottom: 16 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  modalBtnCancel: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginRight: 10 },
  modalBtnCancelText: { ...typography.body1, color: colors.subtext, fontWeight: '600' },
  modalBtnSubmit: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  modalBtnSubmitText: { ...typography.body1, color: colors.white, fontWeight: '600' }
});
