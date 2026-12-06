/** Konfigurasi Tailwind (sama dengan tema di js/tw-config.js) */
module.exports = {
  content: ["./*.html", "./**/*.html", "./js/**/*.js"],
  plugins: [require("@tailwindcss/forms"), require("@tailwindcss/container-queries")],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': '#4F46E5', 'on-primary': '#FFFFFF', 'primary-soft': '#EEF2FF', 'on-primary-soft': '#3730A3',
        'accent': '#10B981', 'on-accent': '#052E16', 'success-solid': '#059669', 'on-success-solid': '#1C1C1C',
        'danger': '#DC2626', 'on-danger': '#FFFFFF', 'danger-soft': '#FEE2E2', 'on-danger-soft': '#991B1B',
        'navy': '#1E293B', 'on-navy': '#FFFFFF', 'navy-muted': '#94A3B8',
        'hadir-bg': '#DCFCE7', 'hadir-text': '#166534', 'izin-bg': '#FEF9C3', 'izin-text': '#854D0E',
        'sakit-bg': '#DBEAFE', 'sakit-text': '#1D4ED8', 'alpa-bg': '#FEE2E2', 'alpa-text': '#991B1B',
        'pending-bg': '#F1F5F9', 'pending-text': '#475569',
        'light-background': '#FFFFFF', 'light-surface': '#F8FAFC', 'light-surface-muted': '#F1F5F9',
        'light-on-surface': '#1E293B', 'light-on-surface-muted': '#627188',
        'light-border': '#E2E8F0', 'light-border-strong': '#CBD5E1',
        'dark-background': '#0F172A', 'dark-surface': '#1E293B', 'dark-surface-muted': '#334155',
        'dark-on-surface': '#F8FAFC', 'dark-on-surface-muted': '#9FACBF',
        'dark-border': '#334155', 'dark-border-strong': '#475569'
      },
      borderRadius: { 'sm': '8px', 'DEFAULT': '10px', 'md': '12px', 'lg': '16px', 'xl': '20px', 'full': '9999px' },
      spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '20px', 'gutter-xl': '24px', 'section': '32px', 'page-margin': '24px' },
      fontFamily: { 'headline': ['"Inter"', 'sans-serif'], 'body': ['"Inter"', 'sans-serif'], 'label': ['"Inter"', 'sans-serif'] },
      fontSize: {
        'headline-lg': ['24px', { lineHeight: '32px', letterSpacing: '-0.4px', fontWeight: '600' }],
        'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'headline-sm': ['16px', { lineHeight: '24px', letterSpacing: '-0.15px', fontWeight: '600' }],
        'body-lg': ['15px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0px', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '600' }]
      },
      transitionDuration: { 'state-change': '120ms', 'surface-enter': '220ms', 'surface-exit': '150ms' },
      transitionTimingFunction: { 'state-change': 'ease-out', 'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)', 'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)' }
    }
  }
};
