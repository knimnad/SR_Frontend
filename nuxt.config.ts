// nuxt.config.ts
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

export default defineNuxtConfig({
  ssr: true,
  nitro: {
    compatibilityDate: '2025-10-27',
    devProxy: {
      "/api/v1": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        cookieDomainRewrite: {
          "*": "",
        },
      },
    },
    prerender: {
      routes: [], // only these are SSG
    },
  },
  modules: ["@pinia/nuxt"],
  css: [
    'vuetify/styles',                          // Vuetify base styles
    '@mdi/font/css/materialdesignicons.min.css'// MDI icons
  ],
  build: {
    transpile: ['vuetify'],                    // important for SSR
  },
  vite: {
    ssr: { noExternal: ['vuetify'] },          // avoid SSR externals
    plugins: [vuetify()],                      // enable Vuetify Vite plugin
    vue: { template: { transformAssetUrls } }, // fix asset URLs in SFCs
  },
  devtools: { enabled: true },
  future: { compatibilityVersion: 4 },
  runtimeConfig: {
    public: {
      apiBase: 'http://127.0.0.1:8000/api/v1', // FastAPI base
      asrWsUrl: 'ws://localhost:8009/api/v1/ws/asr',
    },
  },
})
