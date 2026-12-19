export const TEXT_MODELS = [
  { id: 'gpt-6.1-sol', label: 'GPT-6.1 SOL · Jarvis AI', provider: 'jarvis' }
];

export const IMAGE_MODELS = [
  { id: 'sensenova-u1.6-lite', label: 'SenseNova U1.6 Lite', provider: 'sensenova' },
  { id: 'sensenova-u1.5-lite', label: 'SenseNova U1.5 Lite', provider: 'sensenova' }
];

export const DEFAULT_TEXT_MODEL = 'gpt-6.1-sol';
export const DEFAULT_IMAGE_MODEL = 'sensenova-u1.6-lite';

export function getModel(modelId, type) {
  const catalogue = type === 'text' ? TEXT_MODELS : IMAGE_MODELS;
  return catalogue.find((model) => model.id === modelId) || null;
}

export function getProviderConfig(provider, env = {}) {
  if (provider === 'sensenova') {
    return {
      baseUrl: 'https://token.sensenova.cn/v1',
      apiKey: env.SENSENOVA_API_KEY || env.OPENAI_API_KEY || ''
    };
  }
  if (provider === 'jarvis') {
    return {
      baseUrl: 'https://jarvisai.to/v1',
      apiKey: env.JARVIS_API_KEY || '',
      wireApi: 'responses',
      headers: { 'x-openai-actor-authorization': 'local-image-extension' }
    };
  }
  return { baseUrl: '', apiKey: '' };
}
