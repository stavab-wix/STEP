import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import wix from '@wix/astro';
import wixPages from '@wix/astro-pages';
import wixHostingAdapter from '@wix/astro-wix-hosting-adapter';

// Two modes:
//  - Wix (default: `npm run dev`, `npm run build`, `npm run release`): Wix hosting + Wix Data.
//  - Local (`npm run dev:local`): plain Astro on Node, data in .data/, no Wix account needed.
const local = process.env.STEP_LOCAL === '1';
const secret = () => envField.string({ context: 'server', access: 'secret', optional: true });

export default defineConfig({
  output: 'server',
  adapter: local ? node({ mode: 'standalone' }) : wixHostingAdapter(),
  integrations: local ? [react()] : [react(), wix(), wixPages()],
  vite: { plugins: [tailwindcss()], define: { __STEP_LOCAL__: JSON.stringify(local) } },
  server: { port: Number(process.env.PORT) || 4321 },
  devToolbar: { enabled: false },
  image: { domains: ['static.wixstatic.com'] },
  env: {
    schema: {
      SESSION_SECRET: secret(), COHORT_CODES: secret(), MENTOR_PASSWORD: secret(), GENAI_GATEWAY_API_KEY: secret(),
      SIM_SPEED: secret(), ALLOW_SKIP: secret(), TESTER_CODES: secret(), AGENT_PROVIDER: secret(), GENAI_AUTH_SCHEME: secret(),
      GENAI_GATEWAY_BASE_URL: secret(), OPENAI_BASE_URL: secret(), MODEL_PERSONA: secret(), MODEL_COACH: secret(), MODEL_ASSISTANT: secret(),
    },
  },
});
