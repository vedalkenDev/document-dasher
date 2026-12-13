importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('.', self.location.href).href;
let vocab, session;
function tokens(text) {
  const result = [101];
  for (const word of text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .match(/[a-z0-9]+|[^\sa-z0-9]/g) || []) {
    let start = 0;
    while (start < word.length) {
      let end = word.length,
        id;
      while (end > start) {
        id = vocab.get((start ? '##' : '') + word.slice(start, end));
        if (id !== undefined) break;
        end--;
      }
      result.push(id ?? 100);
      start = id === undefined ? word.length : end;
    }
  }
  return [...result.slice(0, 95), 102];
}
async function encode(text) {
  const ids = tokens(text);
  const tensor = (values) =>
    new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length]);
  const input = {
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  };
  const output = await session.run(input);
  const values = output.last_hidden_state.data;
  const vec = new Float32Array(384);
  for (let i = 0; i < values.length; i++) vec[i % 384] += values[i];
  const norm = Math.hypot(...vec);
  return vec.map((v) => v / norm);
}
async function init() {
  const words = await (await fetch('vocab.txt')).text();
  vocab = new Map(words.split(/\r?\n/).map((word, i) => [word, i]));
  session = await ort.InferenceSession.create('model_quantized.onnx', { executionProviders: ['wasm'] });
  return (await fetch('intent-vectors.json')).json();
}
const ready = init();
ready.then(() => postMessage({ ready: true })).catch((e) => postMessage({ error: String(e) }));
onmessage = async ({ data }) => {
  try {
    const refs = await ready;
    const q = await encode(data.question);
    const rankings = {};
    for (const [label, v] of refs) {
      const score = v.reduce((s, x, i) => s + x * q[i], 0);
      rankings[label] = Math.max(score, rankings[label] || 0);
    }
    const [[label, score], [, second]] = Object.entries(rankings).sort((a, b) => b[1] - a[1]);
    postMessage({
      id: data.id,
      label: score >= 0.52 && score - second > 0.035 ? label : 'unsupported',
      score,
      second,
    });
  } catch {
    postMessage({ error: true });
  }
};
