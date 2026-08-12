import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TextInputProps, TouchableOpacity, Animated } from 'react-native';
import { colors } from '../styles/colors';
import { typography } from '../styles/typography';
import { Eye, EyeOff } from 'lucide-react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  variant?: 'default' | 'glass';
  leftIcon?: React.ReactNode;
  isPassword?: boolean;
  labelStyle?: any;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  variant = 'default',
  leftIcon,
  isPassword,
  labelStyle,
  style,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [secureText, setSecureText] = useState(isPassword);

  // Animation value for focus border glow
  const focusAnim = React.useRef(new Animated.Value(0)).current;

  const handleFocus = (e: any) => {
    setIsFocused(true);
    Animated.timing(focusAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
    if (props.onFocus) props.onFocus(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    Animated.timing(focusAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
    if (props.onBlur) props.onBlur(e);
  };

  const isGlass = variant === 'glass';

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      isGlass ? 'rgba(255, 255, 255, 0.1)' : colors.border,
      isGlass ? colors.success : colors.primary
    ]
  });

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, isGlass && styles.glassLabel, labelStyle]}>
          {label}
        </Text>
      )}

      <Animated.View style={[
        styles.inputContainer,
        isGlass ? styles.glassInputContainer : styles.defaultInputContainer,
        { borderColor },
        error ? styles.inputError : null,
        style,
      ]}>
        {leftIcon && (
          <View style={styles.leftIconContainer}>
            {leftIcon}
          </View>
        )}

        <TextInput
          style={[
            styles.input,
            isGlass ? styles.glassInput : styles.defaultInput,
          ]}
          placeholderTextColor={isGlass ? 'rgba(255, 255, 255, 0.5)' : colors.subtext}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={secureText}
          {...props}
        />

        {isPassword && (
          <TouchableOpacity
            style={styles.rightIconContainer}
            onPress={() => setSecureText(!secureText)}
          >
            {secureText ?
              <EyeOff color={isGlass ? 'rgba(255, 255, 255, 0.7)' : colors.subtext} size={20} /> :
              <Eye color={isGlass ? 'rgba(255, 255, 255, 0.7)' : colors.subtext} size={20} />
            }
          </TouchableOpacity>
        )}
      </Animated.View>

      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    ...typography.body2,
    color: colors.text,
    marginBottom: 8,
  },
  glassLabel: {
    color: colors.white,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  defaultInputContainer: {
    backgroundColor: colors.background,
  },
  glassInputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
  },
  input: {
    flex: 1,
    padding: 14,
    ...typography.body1,
  },
  defaultInput: {
    color: colors.text,
  },
  glassInput: {
    color: colors.white,
    paddingVertical: 16,
  },
  leftIconContainer: {
    paddingLeft: 16,
    paddingRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightIconContainer: {
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: 4,
  },
});
