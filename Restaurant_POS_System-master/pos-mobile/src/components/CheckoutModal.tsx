import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { X, QrCode } from 'lucide-react-native';
import { colors } from "../styles/colors"; 
import { typography } from "../styles/typography";
import { apiClient, API_BASE_URL } from '../api/client';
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
  const [paymentInputs, setPaymentInputs] = useState<{ [key: string]: string }>({});
  const [activeQr, setActiveQr] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      fetchMethods();
      // Set Cash as default for the total amount
      setPaymentInputs({ 'Cash': totalAmount.toString() });
      setActiveQr(null);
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
      if (res.data?.data) {
        setMethods(res.data.data);
      }
    } catch (e) {
      console.log('Failed to fetch payment methods', e);
    }
  };

  const currentTotal = Object.values(paymentInputs).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
  const remaining = Math.max(0, totalAmount - currentTotal);
  
  const handlePayment = () => {
    if (currentTotal < totalAmount) {
      return Alert.alert('Payment Incomplete', `Please enter the full amount. Short by Rs. ${(totalAmount - currentTotal).toFixed(2)}`);
    }

    const finalPayments = Object.entries(paymentInputs)
      .map(([method, amount]) => ({ method, amount: parseFloat(amount) }))
      .filter(p => p.amount > 0);

    onSuccess(finalPayments);
  };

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
            <Text style={[typography.body2, { color: remaining > 0 ? colors.error : colors.success, marginTop: 4 }]}>
              {remaining > 0 ? `Remaining: Rs. ${remaining.toFixed(2)}` : 'Fully allocated'}
            </Text>
          </View>

          <ScrollView style={styles.methodsList} showsVerticalScrollIndicator={false}>
            <Text style={[typography.h4, { marginBottom: 12 }]}>Split Payment (Enter Amounts)</Text>
            
            {methods.map(method => (
              <View key={method._id} style={styles.methodRow}>
                <View style={styles.methodInfo}>
                  <Text style={typography.body1}>{method.name}</Text>
                  {method.qrImage && (
                    <TouchableOpacity onPress={() => setActiveQr(method.qrImage)} style={styles.qrBtn}>
                      <QrCode size={14} color={colors.primary} />
                      <Text style={styles.qrBtnText}>Show QR</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View style={{ width: '50%' }}>
                  <Input 
                    placeholder="0.00" 
                    keyboardType="numeric" 
                    value={paymentInputs[method.name] || ''}
                    onChangeText={(val) => setPaymentInputs(prev => ({ ...prev, [method.name]: val }))}
                    style={{ marginBottom: 0, textAlign: 'right' }}
                  />
                </View>
              </View>
            ))}

            {activeQr && (
              <View style={styles.qrContainer}>
                <Text style={[typography.body2, { marginBottom: 8, textAlign: 'center' }]}>Customer Scan to Pay</Text>
                <Image 
                  source={{ uri: activeQr.startsWith('http') ? activeQr : `${API_BASE_URL}${activeQr}` }} 
                  style={{ width: 150, height: 150, borderRadius: 8 }}                 resizeMode="contain" 
                />
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>

          <Button 
            title="Payment Received" 
            onPress={handlePayment} 
            disabled={currentTotal < totalAmount}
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
