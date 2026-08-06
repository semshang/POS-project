import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Lock, Mail, Phone, ChevronDown, BadgeCheck, ArrowLeft } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../../store/slices/authSlice';
import { RootState, AppDispatch } from '../../store';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { typography } from "../../styles/typography";
import { colors } from "../../styles/colors";

const ROLES = ['Administrator', 'Manager', 'Reception', 'Cashier', 'Chef', 'Waiter'];

export const CreateAccountScreen = ({ navigation }: any) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'Waiter'
  });
  
  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.auth);
  
  const [showRoleSelector, setShowRoleSelector] = useState(false);

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleRegister = async () => {
    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    
    try {
      // Map UI role to Backend expected role
      let backendRole = formData.role;
      if (backendRole === 'Administrator') backendRole = 'Admin';
      if (backendRole === 'Manager') backendRole = 'Outlet Manager';
      if (backendRole === 'Reception') backendRole = 'Front Desk';
      if (backendRole === 'Chef') backendRole = 'Kitchen Staff';

      const userData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: backendRole
      };
      
      await dispatch(registerUser(userData)).unwrap();
      alert("Account created successfully!");
      navigation.goBack();
    } catch (err) {
      // Error handled by Redux
    }
  };

  return (
    <LinearGradient
      colors={['#05150E', '#092518', '#05150E']}
      style={styles.container}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <ArrowLeft color={colors.white} size={24} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
              
              {/* Logo Section */}
              <View style={styles.header}>
                <Image 
                  source={require('../../../assets/logo.png')} 
                  style={styles.logo}
                  resizeMode="contain"
                />
                <Text style={styles.titleText}>Create Account</Text>
                <Text style={styles.taglineText}>Join the Paradise Inn Management System</Text>
              </View>

              {/* Form Section */}
              <View style={styles.form}>
                
                {/* Role Selector */}
                <Text style={[styles.label, { color: colors.white, marginBottom: 8 }]}>Select Role</Text>
                <TouchableOpacity 
                  style={styles.roleSelector}
                  activeOpacity={0.8}
                  onPress={() => setShowRoleSelector(!showRoleSelector)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <BadgeCheck color={colors.success} size={20} style={{ marginRight: 12 }} />
                    <Text style={{ color: colors.white, ...typography.body1 }}>{formData.role}</Text>
                  </View>
                  <ChevronDown color="rgba(255,255,255,0.7)" size={20} />
                </TouchableOpacity>

                {showRoleSelector && (
                  <View style={styles.roleDropdown}>
                    {ROLES.map((role) => (
                      <TouchableOpacity 
                        key={role} 
                        style={styles.roleItem}
                        onPress={() => { updateField('role', role); setShowRoleSelector(false); }}
                      >
                        <Text style={{ color: formData.role === role ? colors.success : colors.white, ...typography.body1 }}>
                          {role}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={{ height: 16 }} />

                {error && <Text style={{ color: colors.danger, textAlign: 'center', marginBottom: 10 }}>{error}</Text>}

                <Input
                  variant="glass"
                  label="Full Name"
                  placeholder="Enter full name"
                  value={formData.name}
                  onChangeText={(val) => updateField('name', val)}
                  leftIcon={<User color="rgba(255,255,255,0.7)" size={20} />}
                />
                

                <Input
                  variant="glass"
                  label="Email Address"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChangeText={(val) => updateField('email', val)}
                  leftIcon={<Mail color="rgba(255,255,255,0.7)" size={20} />}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Input
                  variant="glass"
                  label="Phone Number"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChangeText={(val) => updateField('phone', val)}
                  leftIcon={<Phone color="rgba(255,255,255,0.7)" size={20} />}
                  keyboardType="phone-pad"
                />
                
                <Input
                  variant="glass"
                  label="Password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChangeText={(val) => updateField('password', val)}
                  leftIcon={<Lock color="rgba(255,255,255,0.7)" size={20} />}
                  isPassword
                />

                <Input
                  variant="glass"
                  label="Confirm Password"
                  placeholder="Repeat your password"
                  value={formData.confirmPassword}
                  onChangeText={(val) => updateField('confirmPassword', val)}
                  leftIcon={<Lock color="rgba(255,255,255,0.7)" size={20} />}
                  isPassword
                />
                
                <Button
                  title="Create Account"
                  onPress={handleRegister}
                  loading={loading}
                  style={styles.registerBtn}
                  disabled={!formData.email || !formData.password || !formData.name}
                />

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
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    alignItems: 'flex-start'
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: '100%',
    height: 120,
    marginBottom: 10,
    transform: [{ scale: 1.1 }],
  },
  titleText: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
    marginTop: 10,
  },
  taglineText: {
    ...typography.body2,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 8,
  },
  form: {
    width: '100%',
  },
  label: {
    ...typography.body2,
    color: colors.text,
  },
  roleSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
  },
  roleDropdown: {
    marginTop: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  roleItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  registerBtn: {
    marginTop: 20,
    marginBottom: 20,
  },
});
