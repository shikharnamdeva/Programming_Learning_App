import { defineConfig } from '@neon/config/v1';

export default defineConfig({
  auth: {
    enabled: true,
    appName: 'CodeQuest',
    allowLocalhost: true,
    trustedOrigins: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://programming-learning-app-lyart.vercel.app',
    ],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,
    },
    socialProviders: {
      google: true,
    },
  },
  buckets: {
    avatars: {
      access: 'private',
    },
  },
  functions: {
    codequestapi: {
      name: 'CodeQuest Persistent Profile & Storage API',
      source: 'neon-functions/codequest-api/index.js',
    },
  },
});
