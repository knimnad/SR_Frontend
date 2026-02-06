import { createVuetify } from "vuetify";
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";
import "@mdi/font/css/materialdesignicons.css"; // Ensure you are using css-loader
import "vuetify/styles"; // Vuetify styles

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    ssr: true, // Enable SSR support
    components,
    directives,
    icons: {
      defaultSet: "mdi", // Set default icon set
    },
    // Add any other Vuetify configurations here, e.g., themes
    theme: {
      // defaultTheme: "dark",
      defaultTheme: "light",
      themes: {
        dark: {
          colors: {
            primary: '#4CAF50', 
            secondary: '#81C784', 
            background: '#121212',
            surface: '#1E1E1E',
            error: '#FF5252',
            info: '#2196F3',
            success: '#66BB6A',
            warning: '#FB8C00',
            purple: '#673ab7',
            boxshadow: 'rgba(0, 0, 0, 0.4)',
            boxshadow2: 'rgba(0, 0, 0, 0.5)',
            'on-surface-variant': '#9ca3af',
            'outline-variant': '#374151',
            'surface-container': '#232a33',
            'surface-container-low': '#1e252d',
            'on-surface-dark': '#e5e7eb',
          },
        },
        light: {
          colors: {
            primary: '#4CAF50',
            secondary: '#81C784',
            background: '#FFFFFF',
            surface: '#F5F5F5',
            error: '#FF5252',
            info: '#2196F3',
            success: '#66BB6A',
            warning: '#FB8C00',
            purple: '#673ab7',
            boxshadow: 'rgba(0, 0, 0, 0.1)',
            boxshadow2: 'rgba(0, 0, 0, 0.15)',
            'on-surface-variant': '#6c757d',
            'outline-variant': '#e9ecef',
            'surface-container': '#f8f9fa',
            'surface-container-low': '#ffffff',
            'on-surface-dark': '#2c3e50',
          },
        },
        
      },
    },
  });

  nuxtApp.vueApp.use(vuetify);
});