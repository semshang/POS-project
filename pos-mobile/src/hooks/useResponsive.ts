import { useWindowDimensions, PixelRatio } from 'react-native';

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();

  // Screen orientation and breakpoint detection
  const isTablet = width >= 768;
  const isLandscape = width > height;
  const isSmallPhone = width < 360;
  const isFoldable = width >= 600 && width < 768;

  // Responsive Grid Column Generator
  const getGridColumns = (itemMinWidth: number = 160, customWidth?: number): number => {
    const activeWidth = customWidth || width;
    const columns = Math.floor((activeWidth - 32) / itemMinWidth);
    return Math.max(1, columns);
  };

  // Dynamic Scale Calculator (base width: 375 for phone, 768 for tablet)
  const baseWidth = isTablet ? 768 : 375;
  const scale = width / baseWidth;

  const scaleFont = (size: number): number => {
    const newSize = size * scale;
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  };

  const scaleSize = (size: number): number => {
    return Math.round(size * scale);
  };

  return {
    width,
    height,
    isTablet,
    isLandscape,
    isSmallPhone,
    isFoldable,
    getGridColumns,
    scaleFont,
    scaleSize,
  };
};
