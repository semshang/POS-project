import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, TrendingUp, Users, DollarSign, ShoppingBag, FileText, FileSpreadsheet } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient, getApiBaseUrl } from '../../api/client';
import { Card } from '../../components/Card';
import { Picker } from '@react-native-picker/picker'; 
import { File, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as SecureStore from 'expo-secure-store';

export const ReportsScreen = ({ navigation }: any) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('today');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [dateFilter]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/reports/dashboard?dateFilter=${dateFilter}`);
      if (res.data?.data) {
        setData(res.data.data);
      }
    } catch (error) {
      console.log('Error fetching reports data', error);
      Alert.alert('Error', 'Failed to fetch report data.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: string) => {
    try {
      setExporting(true);
      
      const token = await SecureStore.getItemAsync('userToken');
      const exportUrl = `${getApiBaseUrl()}/api/reports/export?type=sales&format=${format}&dateFilter=${dateFilter}`;
      
      const fileName = `Paradise_Inn_Sales_Report_${dateFilter}_${Date.now()}.${format}`;
      const destination = new File(Paths.document, fileName);

      if (destination.exists) {
        await destination.delete();
      }

      const downloadedFile = await File.downloadFileAsync(exportUrl, destination, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloadedFile.uri, {
          mimeType: format === 'pdf' ? 'application/pdf' : 'text/csv',
          dialogTitle: `Share ${format.toUpperCase()} Report`,
          UTI: format === 'pdf' ? 'com.adobe.pdf' : 'public.comma-separated-values-text',
        });
      } else {
        Alert.alert('Success', `Report downloaded to: ${downloadedFile.uri}`);
      }

    } catch (error: any) {
      console.error("Export Error: ", error);
      Alert.alert("Export Failed", error?.message || "Could not generate or download the report.");
    } finally {
      setExporting(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, prefix = '' }: any) => (
    <Card style={styles.statCard}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Icon color={color} size={24} />
      </View>
      <View style={styles.statInfo}>
        <Text style={styles.statTitle}>{title}</Text>
        <Text style={styles.statValue}>{prefix}{value}</Text>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Reports</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.filterContainer}>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={dateFilter}
              onValueChange={(val) => setDateFilter(val)}
              style={styles.picker}
              dropdownIconColor={colors.white}
            >
              <Picker.Item label="Today" value="today" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="Yesterday" value="yesterday" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="Last 7 Days" value="last7" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="Last 30 Days" value="last30" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="This Month" value="thisMonth" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="Last Month" value="lastMonth" color={Platform.OS === 'ios' ? colors.white : colors.text} />
              <Picker.Item label="This Year" value="thisYear" color={Platform.OS === 'ios' ? colors.white : colors.text} />
            </Picker>
          </View>
        </View>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !data ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No report data available.</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          <View style={styles.exportRow}>
            <TouchableOpacity 
              style={[styles.exportBtn, { borderColor: colors.danger }]}
              onPress={() => handleExport('pdf')}
              disabled={exporting}
            >
              {exporting ? <ActivityIndicator size="small" color={colors.danger} /> : <FileText size={18} color={colors.danger} />}
              <Text style={[styles.exportBtnText, { color: colors.danger }]}>Export PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.exportBtn, { borderColor: colors.success }]}
              onPress={() => handleExport('csv')}
              disabled={exporting}
            >
              {exporting ? <ActivityIndicator size="small" color={colors.success} /> : <FileSpreadsheet size={18} color={colors.success} />}
              <Text style={[styles.exportBtnText, { color: colors.success }]}>Export CSV</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Sales Summary</Text>
          
          <View style={styles.grid}>
            <StatCard 
              title="Revenue" 
              value={data.summary?.totalRevenue?.toFixed(2) || '0.00'} 
              icon={DollarSign} 
              color={colors.primary}
              prefix="Rs. "
            />
            <StatCard 
              title="Total Orders" 
              value={data.summary?.totalOrders || 0} 
              icon={ShoppingBag} 
              color={colors.info} 
            />
            <StatCard 
              title="Avg Order Value" 
              value={data.summary?.averageOrderValue || '0.00'} 
              icon={TrendingUp} 
              color={colors.success}
              prefix="Rs. "
            />
            <StatCard 
              title="Total Tax" 
              value={data.summary?.totalTaxes?.toFixed(2) || '0.00'} 
              icon={DollarSign} 
              color={colors.warning}
              prefix="Rs. "
            />
          </View>

          <Text style={styles.sectionTitle}>Order Status</Text>
          <View style={styles.grid}>
            <StatCard 
              title="Completed" 
              value={data.summary?.completedOrders || 0} 
              icon={Users} 
              color={colors.success} 
            />
            <StatCard 
              title="Cancelled" 
              value={data.summary?.cancelledOrders || 0} 
              icon={Users} 
              color={colors.danger} 
            />
          </View>

          <Text style={styles.sectionTitle}>Payment Breakdown</Text>
          <Card style={styles.listCard}>
             <View style={styles.listItem}>
               <Text style={typography.body1}>Cash</Text>
               <Text style={[typography.h4, { color: colors.success }]}>Rs. {data.payments?.Cash?.toFixed(2) || '0.00'}</Text>
             </View>
             <View style={styles.listItem}>
               <Text style={typography.body1}>Card</Text>
               <Text style={[typography.h4, { color: colors.primary }]}>Rs. {data.payments?.Card?.toFixed(2) || '0.00'}</Text>
             </View>
             <View style={styles.listItem}>
               <Text style={typography.body1}>QR</Text>
               <Text style={[typography.h4, { color: colors.info }]}>Rs. {data.payments?.QR?.toFixed(2) || '0.00'}</Text>
             </View>
          </Card>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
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
  filterContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  pickerWrapper: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    color: colors.white,
    height: 50,
  },
  content: {
    padding: 20,
  },
  exportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    flex: 0.48,
    gap: 8,
  },
  exportBtnText: {
    ...typography.body1,
    fontWeight: 'bold',
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: 16,
    marginTop: 8,
    color: colors.text
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statInfo: {
    gap: 4,
  },
  statTitle: {
    ...typography.caption,
    color: colors.subtext,
  },
  statValue: {
    ...typography.h3,
    color: colors.text,
  },
  listCard: {
    padding: 0,
    overflow: 'hidden',
    borderRadius: 16,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body1,
    color: colors.subtext,
    marginTop: 16,
    textAlign: 'center'
  }
});
