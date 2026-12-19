import test from 'node:test';
import assert from 'node:assert/strict';
import { createDirections, createImage, getApiStatus } from '../src/ai-service.js';

test('reports only models backed by configured provider keys', () => {
  const status = getApiStatus({ JARVIS_API_KEY: 'jarvis-test', SENSENOVA_API_KEY: 'sense-test' });
  assert.equal(status.textModels.find((model) => model.id === 'gpt-6.1-sol').ready, true);
  assert.equal(status.imageModels.find((model) => model.id === 'sensenova-u1.6-lite').ready, true);
});

test('uses Jarvis Responses streaming and normalizes its three directions', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    const content = JSON.stringify({ directions: [
      { subject: '小熊', title: '软团子', promise: '温柔陪伴', colors: ['#112233', '#445566'] },
      { subject: '海獭', title: '招牌脸颊', colors: ['#223344', '#556677'] },
      { subject: '兔子', title: '侧探伙伴', colors: ['#334455', '#667788'] }
    ] });
    const stream = [
      'event: response.output_text.delta\n' + 'data: ' + JSON.stringify({ type: 'response.output_text.delta', delta: content }) + '\n\n',
      'event: response.completed\n' + 'data: ' + JSON.stringify({ type: 'response.completed' }) + '\n\n'
    ].join('');
    return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  try {
    const result = await createDirections({
      model: 'gpt-6.1-sol',
      brief: { productName: '静心', productDesc: '帮助自由职业者专注', audience: '远程工作者', personality: '平静可靠', backgroundId: 'mist' }
    }, { JARVIS_API_KEY: 'jarvis-test' });
    assert.equal(result.status, 200);
    assert.equal(result.body.directions.length, 3);
    assert.equal(result.body.directions[0].background.name, '雾蓝');
    assert.equal(captured.url, 'https://jarvisai.to/v1/responses');
    assert.equal(JSON.parse(captured.options.body).model, 'gpt-6.1-sol');
    assert.equal(JSON.parse(captured.options.body).stream, true);
    assert.equal(captured.options.headers['x-openai-actor-authorization'], 'local-image-extension');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('routes the selected SenseNova image model', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ data: [{ b64_json: 'aGVsbG8=' }] }), { status: 200 });
  };
  try {
    const result = await createImage({ model: 'sensenova-u1.6-lite', prompt: 'A simple mascot' }, { SENSENOVA_API_KEY: 'sense-test' });
    assert.equal(result.status, 200);
    assert.equal(result.body.model, 'sensenova-u1.6-lite');
    assert.equal(result.body.image, 'data:image/png;base64,aGVsbG8=');
    assert.equal(captured.url, 'https://token.sensenova.cn/v1/images/generations');
    assert.equal(captured.options.headers.authorization, 'Bearer sense-test');
    assert.equal(JSON.parse(captured.options.body).watermark, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('routes SenseNova U1.5 Lite through the image generation endpoint', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ data: [{ url: 'https://images.example/test.png' }] }), { status: 200 });
  };
  try {
    const result = await createImage({ model: 'sensenova-u1.5-lite', prompt: 'A simple mascot' }, { SENSENOVA_API_KEY: 'sense-test' });
    assert.equal(result.status, 200);
    assert.equal(result.body.model, 'sensenova-u1.5-lite');
    assert.equal(result.body.image, 'https://images.example/test.png');
    assert.equal(captured.url, 'https://token.sensenova.cn/v1/images/generations');
    assert.equal(JSON.parse(captured.options.body).model, 'sensenova-u1.5-lite');
    assert.equal(JSON.parse(captured.options.body).watermark, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects unlisted image models before making an upstream request', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('must not call upstream'); };
  try {
    const result = await createImage({ model: 'https://attacker.example/model', prompt: 'test' }, { SENSENOVA_API_KEY: 'sense-test' });
    assert.equal(result.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
