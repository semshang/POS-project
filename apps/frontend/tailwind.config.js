import scrollbarHide from 'tailwind-scrollbar-hide';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--primary-color, #073726)',
        primaryDark: 'var(--secondary-color, #042016)',
        lightGreen: '#EAF8EE',
        accent: 'var(--primary-color, #073726)',
        
        success: '#34A853',
        successBg: '#EAF8EE',
        error: '#EA4335',
        danger: '#EA4335',
        dangerBg: '#FCE8E6',
        warning: '#FB8C00',
        warningBg: '#FFF3E0',
        info: '#2196F3',
        infoBg: '#E3F2FD',

        statusAvailable: '#34A853',
        statusAvailableBg: '#EAF8EE',
        statusOccupied: '#EA4335',
        statusOccupiedBg: '#FCE8E6',
        statusPreparing: '#2196F3',
        statusPreparingBg: '#E3F2FD',
        statusPaymentPending: '#FB8C00',
        statusPaymentPendingBg: '#FFF3E0',

        background: '#FFFFFF',
        surface: '#FFFFFF',
        card: '#FFFFFF',
        creamBg: '#FAF7F2',

        text: '#1F2937',
        subtext: '#6B7280',
        primaryText: '#1F2937',
        secondaryText: '#6B7280',

        inputBackground: '#FFFFFF',
        inputBorder: '#D1D5DB',
        border: '#E5E7EB',
        divider: '#EEF2F7',
        disabled: '#9CA3AF',

        activeIcon: 'var(--primary-color, #073726)',
        inactiveIcon: '#9CA3AF',
        navBar: 'var(--primary-color, #073726)',
        navBarText: '#FFFFFF',
        bottomNav: '#FFFFFF',
        bottomNavInactive: '#9CA3AF',

        overlay: 'rgba(0,0,0,0.4)',
        shadow: 'rgba(0,0,0,0.08)',
        searchBackground: '#FFFFFF',
        searchText: '#1F2937',
        searchPlaceholder: '#9CA3AF',
        toastBackground: '#FFFFFF',
      },
    },
  },
  plugins: [
    scrollbarHide
  ],
}

