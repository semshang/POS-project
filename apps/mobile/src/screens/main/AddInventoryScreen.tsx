import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Save, Camera, Image as ImageIcon, X } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker'; 
import * as ImagePicker from 'expo-image-picker';

export const AddInventoryScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);

  const [form, setForm] = useState({
    name: '', category: '', unit: 'Kg', quantity: '', minStockLevel: '10', 
    purchaseCost: '', price: '', barcode: '', description: '', expiryDate: ''
  });
  
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await apiClient.get('/category');
      // The /category endpoint returns the array under `categories` (see
      // categoryController.getCategories), not `data`. Menu screens read
      // `res.data.categories`; this screen must match or the picker is empty.
      setCategories(res.data?.categories || []);
    } catch(e) {}
  };

  const pickImage = async (useCamera = false) => {
    try {
      let result;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Sorry, we need camera permissions to make this work!');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert(
      "Upload Image",
      "Choose an option",
      [
        { text: "Take Photo", onPress: () => pickImage(true) },
        { text: "Choose from Gallery", onPress: () => pickImage(false) },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const validate = () => {
    if (!form.name.trim()) return "Item Name is required";
    if (!form.category) return "Category is required";
    if (!form.quantity || Number(form.quantity) < 0) return "Initial Quantity must be 0 or greater";
    if (!form.minStockLevel || Number(form.minStockLevel) < 0) return "Minimum Stock must be 0 or greater";
    if (form.purchaseCost && Number(form.purchaseCost) < 0) return "Purchase price cannot be negative";
    if (form.price && Number(form.price) < 0) return "Selling price cannot be negative";
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }

    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('category', form.category);
      formData.append('unit', form.unit);
      formData.append('quantity', form.quantity);
      formData.append('minStockLevel', form.minStockLevel);
      if (form.purchaseCost) formData.append('purchaseCost', form.purchaseCost);
      if (form.price) formData.append('price', form.price);
      if (form.barcode) formData.append('barcode', form.barcode);
      if (form.description) formData.append('description', form.description);
      if (form.expiryDate) formData.append('expiryDate', form.expiryDate);

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        
        formData.append('image', {
          uri: imageUri,
          name: filename,
          type
        } as any);
      }

      await apiClient.post('/inventory', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      Alert.alert("Success", "Inventory item added successfully", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.response?.data?.message || "Failed to add inventory");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Add Inventory</Text>
          <View style={{ width: 24 }} />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Image</Text>
          
          <View style={styles.imageContainer}>
            {imageUri ? (
              <View style={styles.imagePreviewWrapper}>
                <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                <TouchableOpacity style={styles.removeImageBtn} onPress={() => setImageUri(null)}>
                  <X size={16} color={colors.white} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadBtn} onPress={showImagePickerOptions}>
                <ImageIcon size={32} color={colors.subtext} />
                <Text style={styles.uploadText}>Upload Image</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <Text style={styles.label}>Item Name *</Text>
          <TextInput style={styles.input} value={form.name} onChangeText={t => setForm({...form, name: t})} />

          <Text style={styles.label}>Category *</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={form.category} onValueChange={(itemValue) => setForm({...form, category: itemValue})}>
              <Picker.Item label="Select Category..." value="" color={colors.subtext} />
              {categories.map(c => <Picker.Item key={c._id} label={c.name} value={c._id} />)}
            </Picker>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Unit</Text>
              <View style={styles.pickerContainer}>
                <Picker selectedValue={form.unit} onValueChange={(v) => setForm({...form, unit: v})}>
                  {['Kg','Gram','Liter','ml','Piece','Bottle','Packet','Box','Tray','Dozen'].map(u => (
                    <Picker.Item key={u} label={u} value={u} />
                  ))}
                </Picker>
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.label}>Initial Quantity *</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={form.quantity} onChangeText={t => setForm({...form, quantity: t})} />
            </View>
          </View>

          <Text style={styles.label}>Minimum Stock Level *</Text>
          <TextInput style={styles.input} keyboardType="numeric" value={form.minStockLevel} onChangeText={t => setForm({...form, minStockLevel: t})} />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Purchase Price</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={form.purchaseCost} onChangeText={t => setForm({...form, purchaseCost: t})} />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.label}>Selling Price</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={form.price} onChangeText={t => setForm({...form, price: t})} />
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.white} /> : (
            <>
              <Save size={20} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={styles.saveBtnText}>Save Item</Text>
            </>
          )}
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  content: { padding: 20 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: 16 },
  label: { ...typography.body2, color: colors.subtext, marginBottom: 6, fontWeight: '600' },
  input: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, ...typography.body1, color: colors.text, marginBottom: 16 },
  pickerContainer: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginBottom: 16, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  saveBtn: { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
  saveBtnText: { ...typography.h3, fontSize: 16, color: colors.white },
  imageContainer: { alignItems: 'center', marginBottom: 24 },
  uploadBtn: { width: 120, height: 120, borderRadius: 12, backgroundColor: colors.background, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  uploadText: { ...typography.caption, color: colors.subtext, marginTop: 8 },
  imagePreviewWrapper: { width: 120, height: 120, borderRadius: 12 },
  imagePreview: { width: 120, height: 120, borderRadius: 12 },
  removeImageBtn: { position: 'absolute', top: -10, right: -10, backgroundColor: colors.danger, borderRadius: 12, width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }
});
