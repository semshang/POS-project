import { TextStyle } from 'react-native';
import { colors } from './colors';

export const typography = {
  h1: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  } as TextStyle,
  h2: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  } as TextStyle,
  h3: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  } as TextStyle,
  h4: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  } as TextStyle,
  body1: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.text,
  } as TextStyle,
  body2: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.subtext,
  } as TextStyle,
  caption: {
    fontSize: 12,
    fontWeight: '400',
    color: colors.subtext,
  } as TextStyle,
};
