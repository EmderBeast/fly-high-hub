/* Zweiter Teil des Vorlesens: macht aus den Zwischenwerten von worker.js hörbaren Ton. Eigener Worker, damit beides gleichzeitig
   rechnet (zwei Kerne). worker.js schickt über den Anschluss: init (Modell), chunk (Werte), end. Die Seite schickt port und stop. */
import * as ort from "./ort/ort.wasm.min.mjs";
ort.env.wasm.wasmPaths = new URL("./ort/", import.meta.url).href;
ort.env.wasm.numThreads = 1;

let session = null, manifest = null, rate = 24000, state = null, part = "", stopped = 0, queue = Promise.resolve();

function fresh() {
  const s = {};
  for (const e of manifest) {
    const size = e.shape.reduce((a, b) => a * b, 1);
    const data = e.dtype === "int64" ? new BigInt64Array(size) : e.dtype === "bool" ? new Uint8Array(size) : new Float32Array(size);
    if (e.fill === "nan") data.fill(NaN); else if (e.fill === "ones") data.fill(1);
    s[e.input_name] = new ort.Tensor(e.dtype, data, e.shape);
  }
  return s;
}

async function handle(d) {
  if (d.cmd === "init") {
    manifest = d.manifest; rate = d.rate;
    session = await ort.InferenceSession.create(new Uint8Array(d.model), { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    return;
  }
  if (d.id <= stopped) return;
  if (d.cmd === "end") return postMessage({ type: "end", id: d.id });
  if (d.part !== part) { part = d.part; state = fresh(); }
  const res = await session.run({ latent: new ort.Tensor("float32", d.latent, [1, d.frames, d.latent.length / d.frames]), ...state });
  for (const e of manifest) state[e.input_name] = res[e.output_name];
  if (d.id <= stopped) return;
  const pcm = new Float32Array(res[session.outputNames[0]].data);
  postMessage({ type: "audio", id: d.id, pcm, rate }, [pcm.buffer]);
}

onmessage = (e) => {
  if (e.data.cmd === "stop") stopped = Math.max(stopped, e.data.id);
  else if (e.data.cmd === "port") e.ports[0].onmessage = (m) => { queue = queue.then(() => handle(m.data)).catch((err) => postMessage({ type: "error", where: "decode", message: String(err && err.message || err) })); };
};
