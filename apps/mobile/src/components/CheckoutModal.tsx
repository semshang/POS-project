import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { X, QrCode } from 'lucide-react-native';
import { colors } from "../styles/colors"; 
import { typography } from "../styles/typography";
import { apiClient, getApiBaseUrl } from '../api/client';
import { Input } from './Input';
import { Button } from './Button';
import { socket } from './NotificationManager';

interface CheckoutModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (payments: { method: string; amount: number }[]) => void;
  totalAmount: number;
}

export const CheckoutModal = ({ visible, onClose, onSuccess, totalAmount }: CheckoutModalProps) => {
  const [methods, setMethods] = useState<any[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<string>('Cash');

  useEffect(() => {
    if (visible) {
      fetchMethods();
      // Set Cash as default
      setSelectedMethod('Cash');
    }
  }, [visible, totalAmount]);

  useEffect(() => {
    socket.on('paymentMethodAdded', (newMethod) => {
        if (newMethod.isActive) setMethods(prev => [newMethod, ...prev]);
    });
    socket.on('paymentMethodUpdated', (updated) => {
        if (updated.isActive) {
            setMethods(prev => prev.map(m => m._id === updated._id ? updated : m));
        } else {
            setMethods(prev => prev.filter(m => m._id !== updated._id));
        }
    });
    socket.on('paymentMethodDeleted', (deletedId) => {
        setMethods(prev => prev.filter(m => m._id !== deletedId));
    });

    return () => {
        socket.off('paymentMethodAdded');
        socket.off('paymentMethodUpdated');
        socket.off('paymentMethodDeleted');
    };
  }, []);

  const fetchMethods = async () => {
    try {
      const res = await apiClient.get('/payment-method?activeOnly=true');
      if (res.data?.data && res.data.data.length > 0) {
        setMethods(res.data.data);
        // Default the selection to Cash: use the outlet's own Cash method if it
        // has one, otherwise the always-present synthetic 'Cash' option.
        const cashMethod = res.data.data.find((m: any) => m.isCash);
        setSelectedMethod(cashMethod ? cashMethod.name : 'Cash');
      } else {
        setMethods([]);
        setSelectedMethod('Cash');
      }
    } catch (e) {
      console.log('Failed to fetch payment methods', e);
      setMethods([]);
      setSelectedMethod('Cash');
    }
  };

  const handlePayment = () => {
    if (!selectedMethod) {
      return Alert.alert('Error', 'Please select a payment method.');
    }
    onSuccess([{ method: selectedMethod, amount: totalAmount }]);
  };

  // Cash is ALWAYS available at checkout — even when the outlet has configured
  // other methods (QR/wallets). Only synthesize a Cash entry when the backend
  // list doesn't already include one, so it never appears twice.
  const hasCash = methods.some((m: any) => m.isCash || m.name?.toLowerCase() === 'cash');
  const displayMethods = hasCash
    ? methods
    : [{ _id: 'cash-default', name: 'Cash', isCash: true }, ...methods];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={typography.h2}>Checkout / Payment</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.summaryBox}>
            <Text style={typography.h4}>Total Due</Text>
            <Text style={[typography.h1, { color: colors.primary }]}>Rs. {totalAmount.toFixed(2)}</Text>
          </View>

          <ScrollView style={styles.methodsList} showsVerticalScrollIndicator={false}>
            <Text style={[typography.h4, { marginBottom: 12 }]}>Select Payment Method</Text>
            
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
              {displayMethods.map(method => (
                <TouchableOpacity 
                  key={method._id || method.name}
                  style={[
                    { minWidth: '45%', flex: 1, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
                    selectedMethod === method.name && { borderColor: colors.primary, backgroundColor: colors.creamBg || '#F4EFE6', borderWidth: 2 }
                  ]}
                  onPress={() => setSelectedMethod(method.name)}
                >
                  <Text style={[typography.h3, selectedMethod === method.name && { color: colors.primary }]}>{method.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {(() => {
              const selectedMethodObj = displayMethods.find(m => m.name === selectedMethod);
              if (selectedMethodObj && !selectedMethodObj.isCash && selectedMethodObj.qrImage) {
                return (
                  <View style={styles.qrContainer}>
                    <Text style={[typography.body2, { marginBottom: 12, textAlign: 'center' }]}>Scan to Pay via {selectedMethodObj.name}</Text>
                    <Image 
                      source={{ uri: selectedMethodObj.qrImage.startsWith('http') ? selectedMethodObj.qrImage : `${getApiBaseUrl()}${selectedMethodObj.qrImage}` }} 
                      style={{ width: 180, height: 180, borderRadius: 12 }}                 
                      resizeMode="contain" 
                    />
                  </View>
                );
              }
              return null;
            })()}

            <View style={{ height: 40 }} />
          </ScrollView>

          <Button 
            title="Payment Received" 
            onPress={handlePayment} 
            disabled={!selectedMethod}
            style={{ marginTop: 16 }}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  summaryBox: { backgroundColor: colors.background, padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: colors.border },
  methodsList: { flexGrow: 0 },
  methodRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  methodInfo: { flex: 1 },
  qrBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  qrBtnText: { ...typography.caption, color: colors.primary, marginLeft: 4, fontWeight: 'bold' },
  qrContainer: { alignItems: 'center', marginVertical: 20, padding: 16, backgroundColor: colors.background, borderRadius: 16 },
  largeQr: { width: 250, height: 250, borderRadius: 12 }
});
