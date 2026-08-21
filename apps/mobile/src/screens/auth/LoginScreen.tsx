import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Lock, UserPlus } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../store/slices/authSlice';
import { RootState, AppDispatch } from '../../store';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";

export const LoginScreen = ({ navigation }: any) => {
  const [username, setUsername] = useState('admin@test.com');
  const [password, setPassword] = useState('password123');
  
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.auth);
  const isDark = false;

  // Fade in animation
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleSignIn = async () => {
    if (!username || !password || loading) return;
    try {
      await dispatch(login({ email: username, password })).unwrap();
    } catch (err) {
      // Error is handled by Redux state
    }
  };

  return (
    <LinearGradient
      colors={[colors.primaryDark, colors.primaryDark, colors.primaryDark]}
      style={styles.container}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
              
              {/* Logo Section */}
              <View style={styles.header}>
                <View style={styles.logoPlaceholder}>
                  <Text style={styles.logoText}>POS</Text>
                </View>
                
                <Text style={styles.welcomeText}>Welcome to</Text>
                <Text style={styles.titleText}>Multi-Tenant</Text>
                <Text style={styles.titleText}>POS System</Text>
                <Text style={styles.taglineText}>Please sign in to access your resort.</Text>
              </View>

              {/* Form Section */}
              <View style={styles.form}>
                <Input
                  variant="glass"
                  label="Username"
                  placeholder="Enter your username"
                  value={username}
                  onChangeText={setUsername}
                  leftIcon={<User color="rgba(255,255,255,0.7)" size={20} />}
                  autoCapitalize="none"
                />
                
                <Input
                  variant="glass"
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  leftIcon={<Lock color="rgba(255,255,255,0.7)" size={20} />}
                  isPassword
                />

                {error && <Text style={{ color: colors.danger, textAlign: 'center', marginBottom: 10 }}>{error}</Text>}

                
                <Button
                  title="Sign In"
                  onPress={handleSignIn}
                  loading={loading}
                  style={styles.signInBtn}
                  disabled={!username || !password}
                />
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <View style={styles.footerLineContainer}>
                  <View style={styles.footerLine} />
                  <Text style={styles.footerTitle}>SECURE LOGIN</Text>
                  <View style={styles.footerLine} />
                </View>
                <Text style={styles.copyright}>© 2024 Point of Sale Platform</Text>
                <Text style={styles.copyright}>All rights reserved.</Text>
              </View>

            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#10b981', // Fallback color
  },
  welcomeText: {
    ...typography.h3,
    color: '#FFFFFF',
    fontWeight: '400',
    marginBottom: 6,
  },
  titleText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 34,
    textAlign: 'center',
  },
  taglineText: {
    ...typography.body2,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 8,
  },
  form: {
    width: '100%',
  },
  signInBtn: {
    marginBottom: 10,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  dividerText: {
    color: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 16,
    ...typography.caption,
  },
  createBtn: {
    borderColor: '#0F3B25',
    backgroundColor: 'rgba(10, 51, 32, 0.3)',
  },
  createBtnText: {
    color: colors.success,
    fontWeight: '500',
  },
  footer: {
    marginTop: 20,
    alignItems: 'center',
  },
  footerLineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  footerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  footerTitle: {
    color: 'rgba(255,255,255,0.5)',
    paddingHorizontal: 16,
    fontSize: 10,
    letterSpacing: 2,
  },
  copyright: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 4,
  }
});
