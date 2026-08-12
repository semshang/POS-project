import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Clock, Filter } from 'lucide-react-native';
import { colors } from "../../styles/colors";
import { typography } from "../../styles/typography";
import { apiClient } from '../../api/client';

export const ActivityLogScreen = ({ navigation }: any) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    loadLogs();
  }, [filter]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const url = filter ? `/activity-logs?module=${filter}` : '/activity-logs';
      const response = await apiClient.get(url);
      setLogs(response.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes('CANCELLED')) return colors.danger;
    if (action.includes('CREATED')) return colors.success;
    if (action.includes('PRICING')) return colors.warning;
    return colors.primary;
  };

  const renderLogItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.info}>
          <Text style={styles.userName}>{item.user?.name} <Text style={styles.userRole}>({item.user?.role?.name || item.user?.roleName})</Text></Text>
          <Text style={styles.timeText}><Clock size={12} color={colors.subtext} style={{marginRight: 4}}/> {new Date(item.createdAt).toLocaleString()}</Text>
        </View>
        <View style={[styles.moduleBadge, { backgroundColor: colors.surface }]}>
          <Text style={styles.moduleText}>{item.module}</Text>
        </View>
      </View>
      <View style={styles.actionRow}>
        <View style={[styles.actionIndicator, { backgroundColor: getActionColor(item.action) }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.actionName, { color: getActionColor(item.action) }]}>{item.action.replace(/_/g, ' ')}</Text>
          <Text style={styles.description}>{item.description}</Text>
        </View>
      </View>
    </View>
  );

  const filters = ['', 'Orders', 'Rooms', 'Payments', 'Reservations', 'Inventory', 'Menu', 'HR'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft color={colors.white} size={24} />
          </TouchableOpacity>
          <Text style={[typography.h3, { color: colors.white }]}>Activity Log</Text>
          <TouchableOpacity onPress={loadLogs}>
            <Filter color={colors.white} size={24} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filters}
          keyExtractor={(item) => item || 'All'}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={[styles.filterBtn, filter === item ? styles.filterBtnActive : null]}
              onPress={() => setFilter(item)}
            >
              <Text style={[styles.filterText, filter === item ? styles.filterTextActive : null]}>
                {item || 'All'}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item._id}
          renderItem={renderLogItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<Text style={styles.emptyText}>No activity logs found.</Text>}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 10 },
  filterContainer: { paddingVertical: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, marginHorizontal: 8, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.subtext, fontWeight: '500' },
  filterTextActive: { color: colors.white },
  listContent: { padding: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 8 },
  info: { flex: 1 },
  userName: { ...typography.h4, color: colors.text },
  userRole: { fontSize: 12, color: colors.subtext, fontWeight: 'normal' },
  timeText: { ...typography.caption, color: colors.subtext, marginTop: 4, flexDirection: 'row', alignItems: 'center' },
  emptyText: { ...typography.body1, color: colors.subtext, marginTop: 16 },
  moduleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  moduleText: { fontSize: 10, fontWeight: 'bold', color: colors.subtext, textTransform: 'uppercase' },
  actionRow: { flexDirection: 'row', alignItems: 'flex-start' },
  actionIndicator: { width: 4, height: '100%', borderRadius: 2, marginRight: 12 },
  actionName: { fontSize: 12, fontWeight: 'bold', marginBottom: 4 },
  description: { ...typography.body2, color: colors.text }
});
