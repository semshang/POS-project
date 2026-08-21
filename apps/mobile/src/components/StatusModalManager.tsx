import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react-native';
import { typography } from '../styles/typography';
import { colors } from '../styles/colors';

// Global Event Emitter implementation for the Status Modal
type StatusType = 'success' | 'error';
type StatusEvent = { type: StatusType; message: string };

type StatusListener = (event: StatusEvent) => void;
let listener: StatusListener | null = null;

export const StatusModal = {
  showSuccess: (message: string) => {
    if (listener) listener({ type: 'success', message });
  },
  showError: (message: string) => {
    if (listener) listener({ type: 'error', message });
  }
};

export const StatusModalManager = () => {
  const [visible, setVisible] = useState(false);
  const [type, setType] = useState<StatusType>('success');
  const [message, setMessage] = useState('');

  const [scaleAnim] = useState(new Animated.Value(0.8));
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    listener = (event: StatusEvent) => {
      setType(event.type);
      setMessage(event.message);
      setVisible(true);

      scaleAnim.setValue(0.8);
      fadeAnim.setValue(0);
      
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
      ]).start();

      // Auto close after duration
      setTimeout(() => {
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
          setVisible(false);
        });
      }, 3000);
    };

    return () => {
      listener = null;
    };
  }, []);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.animatedModalOverlay, { opacity: fadeAnim, backgroundColor: colors.overlay }]} pointerEvents="box-none">
      <Animated.View style={[styles.animatedModalContent, { transform: [{ scale: scaleAnim }], backgroundColor: colors.surface, shadowColor: colors.shadow }]}> 
        {type === 'success' ? (
           <View style={[styles.successIconWrapper, { backgroundColor: colors.successBg }]}> 
             <CheckCircle2 size={40} color={colors.success} />
             <Sparkles size={20} color={colors.warning} style={styles.sparkleIcon} />
           </View>
        ) : (
           <View style={[styles.successIconWrapper, { backgroundColor: colors.dangerBg }]}> 
             <AlertCircle size={40} color={colors.danger} />
           </View>
        )}
        <Text style={[styles.animatedModalTitle, { color: colors.text }]}>{type === 'success' ? 'Success!' : 'Oops!'}</Text>
        <Text style={[styles.animatedModalText, { color: colors.subtext }]}>{message}</Text>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  animatedModalOverlay: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999, // Ensure it's above everything
  },
  animatedModalContent: {
    width: 320,
    backgroundColor: colors.white,
    borderRadius: 30,
    padding: 32,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  successIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.successBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  sparkleIcon: {
    position: 'absolute',
    top: -5,
    right: -5,
  },
  animatedModalTitle: {
    ...typography.h2,
    marginBottom: 8,
  },
  animatedModalText: {
    ...typography.body1,
    color: colors.subtext,
    textAlign: 'center',
  },
});
