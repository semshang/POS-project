import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { colors } from '../styles/colors';

interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ children, style, ...props }) => {

  return (
    <View style={[{
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 16,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 5,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    }, style]} {...props}>
      {children}
    </View>
  );
};
