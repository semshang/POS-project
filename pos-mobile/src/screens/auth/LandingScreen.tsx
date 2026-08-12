import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";

export const LandingScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        
        {/* Top Half: Logo & Typography */}
        <View style={styles.topSection}>
          <Image 
            source={require('../../../assets/logo.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
          
          <View style={styles.textContainer}>
            <Text style={styles.welcomeText}>Welcome to</Text>
            <Text style={styles.titleText}>Paradise Inn</Text>
            <Text style={styles.titleText}>Kulekhani Resort</Text>
            <Text style={styles.taglineText}>Hospitality. Comfort. Paradise.</Text>
          </View>
        </View>

        {/* Bottom Half: Action Buttons */}
        <View style={styles.bottomSection}>
          <Button
            title="Sign In"
            onPress={() => navigation.navigate('Login')}
            style={styles.signInBtn}
            textStyle={styles.btnText}
          />
          <Button
            title="Select Outlet"
            variant="outline"
            onPress={() => {}}
            style={styles.selectBtn}
            textStyle={styles.btnText}
          />
        </View>
        
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primaryDark,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  topSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  logo: {
    width: '100%',
    height: 180,
    marginBottom: 20,
    transform: [{ scale: 1.4 }],
  },
  textContainer: {
    alignItems: 'center',
  },
  welcomeText: {
    ...typography.h3,
    color: colors.white,
    fontWeight: '500',
    marginBottom: 8,
  },
  titleText: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.white,
    lineHeight: 40,
    textAlign: 'center',
  },
  taglineText: {
    ...typography.body2,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 16,
  },
  bottomSection: {
    paddingBottom: 40,
  },
  signInBtn: {
    backgroundColor: colors.primary,
    marginBottom: 16,
    paddingVertical: 16,
    borderRadius: 8,
  },
  selectBtn: {
    borderColor: 'rgba(255,255,255,0.5)',
    borderWidth: 1,
    paddingVertical: 16,
    borderRadius: 8,
  },
  btnText: {
    fontWeight: '600',
    fontSize: 16,
    color: colors.white,
  }
});
