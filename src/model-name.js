import { CATALOG } from './catalog.js';

const labels = new Map([
  ...CATALOG.map(({ id, name }) => [id, name]),
  ['gemini-4-neon', 'Gemini 4 Neon'],
  ['glm-5.4', 'GLM-5.4'],
  ['minimax-m4', 'MiniMax M4'],
]);

// Display only. Match whole IDs so unfamiliar routes and suffixes remain distinguishable.
export function modelName(id, name) {
  if (typeof name === 'string' && name.trim() && name.trim() !== id) return name;
  if (typeof id !== 'string') return '';
  const key = id.toLowerCase().replace(/^(?:openai\/(?=gpt-)|moonshotai\/(?=kimi-)|deepseek\/(?=deepseek-)|google\/(?=gemini-)|z-ai\/(?=glm-)|minimax\/(?=minimax-))/, '');
  if (labels.has(key)) return labels.get(key);
  const gpt = /^gpt-(\d+(?:\.\d+)*)-(astra|luna|sol|terra)$/.exec(key);
  if (gpt) return `GPT-${gpt[1]} ${gpt[2][0].toUpperCase()}${gpt[2].slice(1)}`;
  return id;
}
