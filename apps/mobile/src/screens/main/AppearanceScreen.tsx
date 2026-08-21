import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";

const options: { label: string; value: 'light' | 'dark' | 'system' }[] = [
  { label: 'Light Mode', value: 'light' },
  { label: 'Dark Mode', value: 'dark' },
  { label: 'System Default', value: 'system' },
];

export const AppearanceScreen = () => {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.header, { backgroundColor: colors.primary }]}> 
          <Text style={[styles.headerTitle, { color: colors.navBarText }]}>Appearance</Text>
          <Text style={[styles.headerSubtitle, { color: colors.navBarText }]}>The app uses Light Mode only.</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, shadowColor: colors.shadow, borderColor: colors.border }]}> 
          {options.map(option => {
            const active = option.value === 'light';
            return (
              <TouchableOpacity
                key={option.value}
                activeOpacity={0.8}
                onPress={() => {}}
                disabled={!active}
                style={[
                  styles.optionRow,
                  { backgroundColor: active ? colors.primary : colors.surface, borderColor: colors.border },
                ]}
              >
                <View>
                  <Text style={[styles.optionLabel, { color: active ? colors.white : colors.text }]}>{option.label}</Text>
                  <Text style={[styles.optionDescription, { color: active ? 'rgba(255,255,255,0.8)' : colors.subtext }]}> 
                    {option.value === 'system'
                      ? 'System settings are not currently supported.'
                      : option.value === 'light'
                      ? 'Light mode is the only supported theme.'
                      : 'Dark mode is not supported in this version.'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.helpCard, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadow }]}> 
          <Text style={[styles.helpTitle, { color: colors.text }]}>Theme details</Text>
          <Text style={[styles.helpText, { color: colors.subtext }]}>The app is fixed to light mode to avoid dynamic theme issues.</Text>
          <Text style={[styles.helpText, { color: colors.subtext }]}>All screens use the same light color palette.</Text>
        </View>

        <Button
          title="Light Mode Enabled"
          onPress={() => {} }
          style={{ marginTop: 16, backgroundColor: colors.primary }}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    padding: 24,
    borderRadius: 24,
    marginBottom: 20,
  },
  headerTitle: {
    ...typography.h2,
    marginBottom: 8,
  },
  headerSubtitle: {
    ...typography.body1,
    lineHeight: 22,
  },
  card: {
    borderRadius: 24,
    paddingVertical: 8,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 8,
  },
  optionRow: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  optionLabel: {
    ...typography.h3,
  },
  optionDescription: {
    ...typography.body2,
    marginTop: 6,
  },
  helpCard: {
    marginTop: 24,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
  },
  helpTitle: {
    ...typography.h3,
    marginBottom: 10,
  },
  helpText: {
    ...typography.body2,
    lineHeight: 22,
  },
});
