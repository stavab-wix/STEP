// Verifies the GenAI Gateway settings in .env with one tiny request per model.
// Prints only status information, never the key.
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';

const env = Object.fromEntries(fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const key = env.GENAI_GATEWAY_API_KEY;
if (!key) { console.error('GENAI_GATEWAY_API_KEY is empty in .env'); process.exit(1); }
const baseURL = env.GENAI_GATEWAY_BASE_URL || 'https://www.wixapis.com/anthropic';
const models = [...new Set([env.MODEL_PERSONA || 'claude-sonnet-5-5', env.MODEL_COACH || 'claude-opus-5-5'])];
const schemes = [env.GENAI_AUTH_SCHEME || 'x-api-key', (env.GENAI_AUTH_SCHEME || 'x-api-key') === 'bearer' ? 'x-api-key' : 'bearer'];

async function tryCall(scheme, model) {
  const common = { baseURL, maxRetries: 0, timeout: 60_000 };
  const client = scheme === 'bearer'
    ? new Anthropic({ ...common, apiKey: null, authToken: key })
    : new Anthropic({ ...common, apiKey: null, authToken: null, defaultHeaders: { 'X-Api-Key': key, Authorization: null } });
  const res = await client.messages.create({ model, max_tokens: 2000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the single word: ready' }] });
  return res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim().slice(0, 40);
}

console.log(`Gateway: ${baseURL}`);
let scheme = schemes[0], ok = true;
for (const model of models) {
  try {
    console.log(`  ${model} (${scheme}): OK -> "${await tryCall(scheme, model)}"`);
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    if ((status === 401 || status === 403) && scheme === schemes[0]) {
      try {
        const text = await tryCall(schemes[1], model);
        scheme = schemes[1];
        console.log(`  ${model}: works with GENAI_AUTH_SCHEME=${scheme} -> "${text}". Set that value in .env.`);
        continue;
      } catch { /* report the first error below */ }
    }
    ok = false;
    console.log(`  ${model} (${scheme}): FAILED ${status ?? ''} ${e instanceof Error ? e.message.slice(0, 300) : e}`);
  }
}
if (ok) console.log(`\nAll good. Set AGENT_PROVIDER=gateway${scheme !== schemes[0] ? ` and GENAI_AUTH_SCHEME=${scheme}` : ''} in .env and restart the dev server.`);
process.exit(ok ? 0 : 1);
