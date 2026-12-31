/* Chat-Antworten vorlesen: Pocket TTS (Kyutai) rechnet im Browser, in diesem Worker. Die Modelle (rund 125 MB) kommen einmal von
   huggingface.co (fester Stand) und bleiben im Cache "hfh-voice" dieses Geräts. Geladen wird erst, wenn jemand es einschaltet.
   Rechenweg nach der Browser-Demo huggingface.co/spaces/KevinAHM/pocket-tts-web (Apache 2.0, LICENSE-apache.txt), Modell CC BY 4.0.
   Aus den Werten macht decode.js (zweiter Worker) den Ton.
   Nachrichten: {cmd:"port"} (Anschluss zu decode.js), {cmd:"load"} -> {type:"progress",done,total} … {type:"ready"} | {cmd:"speak",id,text,voice} -> {type:"audio",id,pcm} … {type:"end",id}
   | {cmd:"stop"}. Fehler: {type:"error",where,message}. */
import * as ort from "./ort/ort.wasm.min.mjs";
const CAP = 400;   // Merkspeicher des Sprachmodells in Schritten (im Modell 1000): so viel reicht für jedes Häppchen und rechnet deutlich schneller
const BASE = "https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/58a6d00cf13d239b6748cb0769f35c580a8f606c/onnx/english_2026-04/";
const CACHE = "hfh-voice", TOTAL = 125.6e6;
const FILES = ["bundle.json", "tokenizer.model", "bos_before_voice.npy", "text_conditioner_int8.onnx", "flow_lm_main_int8.onnx", "flow_lm_flow_int8.onnx", "mimi_decoder_int8.onnx"];
ort.env.wasm.wasmPaths = new URL("./ort/", import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;   // mehrere nur, wenn die Seite abgeschottet ausgeliefert wird

let m = null, loading = null, job = 0, out_ = null;   // out_: Anschluss zu decode.js
const voices = {};

async function file(name, cache, step) {
  const url = BASE + name;
  const hit = await cache.match(url);
  if (hit) { const b = await hit.arrayBuffer(); step(b.byteLength); return b; }
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error("HTTP " + r.status);
  const parts = [], rd = r.body.getReader(); let n = 0;
  for (let x; !(x = await rd.read()).done;) { parts.push(x.value); n += x.value.length; step(x.value.length); }
  const blob = new Blob(parts);
  await cache.put(url, new Response(blob, { headers: { "content-length": String(n) } }));
  return blob.arrayBuffer();
}

// SentencePiece (Unigram) in klein: bestes Zerlegen nach den Wertungen aus tokenizer.model
function tokenizer(buf) {
  const d = new Uint8Array(buf), view = new DataView(buf), dec = new TextDecoder(), words = new Map(), bytes = [], utf8 = new TextEncoder();
  let i = 0, unk = 0, low = 0, longest = 1, id = 0;
  const num = () => { let r = 0, s = 1, b; do { b = d[i++]; r += (b & 127) * s; s *= 128; } while (b > 127); return r; };
  while (i < d.length) {
    const key = num(); if ((key & 7) !== 2) { num(); continue; }
    const end = num() + i;
    if (key >> 3 === 1) {
      let piece = "", score = 0, type = 1;
      while (i < end) {
        const k = num();
        if (k === 10) { const n = num(); piece = dec.decode(d.subarray(i, i + n)); i += n; } else if (k === 21) { score = view.getFloat32(i, true); i += 4; } else if (k === 24) type = num(); else num();
      }
      if (type === 1 || type === 4) { words.set(piece, [id, score]); longest = Math.max(longest, piece.length); low = Math.min(low, score); } else if (type === 2) unk = id; else if (type === 6) bytes[parseInt(piece.slice(3, 5), 16)] = id;
      id++;
    }
    i = end;
  }
  return (text) => {
    const s = "▁" + text.replace(/ /g, "▁"), best = [0], from = [];
    for (let p = 0; p < s.length; p++) {
      if (best[p] === undefined) continue;
      const one = s.codePointAt(p) > 0xffff ? 2 : 1;
      let single = false;
      for (let l = 1; l <= longest && p + l <= s.length; l++) {
        const w = words.get(s.substr(p, l)); if (!w) continue;
        if (l === one) single = true;
        const v = best[p] + w[1];
        if (best[p + l] === undefined || v > best[p + l]) { best[p + l] = v; from[p + l] = [p, w[0]]; }
      }
      if (!single) {   // unbekanntes Zeichen: seine Bytes einzeln, so wie das Original
        const list = bytes.length ? [...utf8.encode(s.substr(p, one))].map((b) => bytes[b]) : [unk], v = best[p] + (low - 10) * list.length;
        if (best[p + one] === undefined || v > best[p + one]) { best[p + one] = v; from[p + one] = [p, ...list]; }
      }
    }
    const out = [];
    for (let p = s.length; p > 0; p = from[p][0]) out.push(...from[p].slice(1).reverse());
    return out.reverse();
  };
}

// Die Größe steht im Modell als „0A 03 08 E8 07“ (= 1000) an jedem Ein- und Ausgang. Gleich lang überschrieben, die Gewichte bleiben gleich.
function shrink(buf) {
  const d = new Uint8Array(buf);
  for (let i = d.indexOf(0xe8, 3); i > 0; i = d.indexOf(0xe8, i + 1))
    if (d[i + 1] === 7 && d[i - 1] === 8 && d[i - 2] === 3 && d[i - 3] === 10) { d[i] = CAP % 128 + 128; d[i + 1] = CAP >> 7; }
  return buf;
}

const tensor = (type, data, dims) => new ort.Tensor(type, data, dims);
function fresh(manifest, cap) {
  const state = {};
  for (const e of manifest) {
    const shape = e.shape.map((n) => (cap && n === 1000 ? cap : n)), size = shape.reduce((a, b) => a * b, 1);
    const data = e.dtype === "int64" ? new BigInt64Array(size) : e.dtype === "bool" ? new Uint8Array(size) : new Float32Array(size);
    if (e.fill === "nan") data.fill(NaN); else if (e.fill === "ones") data.fill(1);
    state[e.input_name] = tensor(e.dtype, data, shape);
  }
  return state;
}
const keep = (state, out, manifest) => { for (const e of manifest) state[e.input_name] = out[e.output_name]; };

async function load() {
  const cache = await caches.open(CACHE);
  let done = 0, last = 0;
  const step = (n) => { done += n; if (done - last > 1e6 || done >= TOTAL) { last = done; postMessage({ type: "progress", done, total: Math.max(TOTAL, done) }); } };
  const buf = {};
  for (const f of FILES) buf[f] = await file(f, cache, step);
  const meta = JSON.parse(new TextDecoder().decode(buf["bundle.json"]));
  const make = (f) => ort.InferenceSession.create(new Uint8Array(buf[f]), { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  const npy = buf["bos_before_voice.npy"], head = new DataView(npy).getUint16(8, true);
  m = {
    meta, ids: tokenizer(buf["tokenizer.model"]), bos: new Float32Array(npy.slice(10 + head)),
    text: await make("text_conditioner_int8.onnx"), main: (shrink(buf["flow_lm_main_int8.onnx"]), await make("flow_lm_main_int8.onnx")), flow: await make("flow_lm_flow_int8.onnx")
  };
  out_.postMessage({ cmd: "init", model: buf["mimi_decoder_int8.onnx"], manifest: meta.mimi_state_manifest, rate: meta.sample_rate }, [buf["mimi_decoder_int8.onnx"]]);
}

// Stimme: fertige Merkmale aus hub/tts/<v>.bin (aus den CC0-Proben 3973, Haku, 4b70), einmal in den Zustand des Modells gerechnet
async function voice(name) {
  if (voices[name]) return voices[name];
  const r = await fetch(new URL("./" + name + ".bin", import.meta.url)); if (!r.ok) throw new Error("voice " + r.status);
  const emb = new Float32Array(await r.arrayBuffer()), width = m.meta.conditioning_dim;
  const all = new Float32Array(m.bos.length + emb.length); all.set(m.bos); all.set(emb, m.bos.length);
  const state = fresh(m.meta.flow_lm_state_manifest, CAP);
  const out = await m.main.run({ sequence: tensor("float32", new Float32Array(0), [1, 0, m.meta.latent_dim]), text_embeddings: tensor("float32", all, [1, all.length / width, width]), ...state });
  keep(state, out, m.meta.flow_lm_state_manifest);
  return (voices[name] = state);
}

// in Häppchen von höchstens max_token_per_chunk, möglichst ganze Sätze
function chunks(text) {
  const max = m.meta.max_token_per_chunk || 50, out = [];
  let now = "";
  const push = (part) => { const t = now ? now + " " + part : part; if (now && m.ids(t).length > max) { out.push(now); now = part; } else now = t; };
  for (const s of text.match(/[^.!?]+(?:[.!?]+(?!\S)|[.!?]+|$)/g) || []) {
    const part = s.trim(); if (!part) continue;
    if (m.ids(part).length <= max) { push(part); continue; }
    for (const piece of (part.match(/[^,;:]+[,;:]*/g) || []).map((x) => x.trim()).filter(Boolean)) if (m.ids(piece).length <= max) push(piece); else piece.split(" ").forEach(push);
  }
  if (now) out.push(now);
  return out;
}

async function speak(id, text, name, me) {
  if (me !== job) return;
  const base = await voice(name), dim = m.meta.latent_dim, lm = m.meta.flow_lm_state_manifest;
  const none = tensor("float32", new Float32Array(0), [1, 0, m.meta.conditioning_dim]), noSeq = tensor("float32", new Float32Array(0), [1, 0, dim]);
  const zero = tensor("float32", new Float32Array([0]), [1, 1]), one = tensor("float32", new Float32Array([1]), [1, 1]);
  let first = true, nr = 0;
  for (let part of chunks(text)) {
    if (me !== job) return;
    part = part[0].toUpperCase() + part.slice(1);
    if (/[0-9A-Za-zÀ-ÿ]$/.test(part)) part += ".";
    const words = part.split(/\s+/).length, after = words <= 4 ? 3 : 1;
    const ids = m.ids(part), state = { ...base }, key = id + "." + nr++;
    const emb = (await m.text.run({ token_ids: tensor("int64", BigInt64Array.from(ids, BigInt), [1, ids.length]) }))[m.text.outputNames[0]];
    keep(state, await m.main.run({ sequence: noSeq, text_embeddings: emb.dims.length === 2 ? tensor("float32", emb.data, [1, ...emb.dims]) : emb, ...state }), lm);
    let latent = tensor("float32", new Float32Array(dim).fill(NaN), [1, 1, dim]), eos = -1, pending = [];
    for (let step = 0, room = CAP - m.bos.length / m.meta.conditioning_dim - 126 - ids.length; step < room; step++) {
      if (step % 4 === 3) await new Promise((r) => setTimeout(r));   // "stop" durchlassen
      if (me !== job) return;
      const out = await m.main.run({ sequence: latent, text_embeddings: none, ...state });
      if (eos < 0 && out.eos_logit.data[0] > -4) eos = step;
      const end = eos >= 0 && step >= eos + after;
      const x = new Float32Array(dim);
      for (let i = 0; i < dim; i++) x[i] = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random()) * Math.sqrt(0.7);
      const dir = (await m.flow.run({ c: out.conditioning, s: zero, t: one, x: tensor("float32", x, [1, dim]) })).flow_dir.data;
      for (let i = 0; i < dim; i++) x[i] += dir[i];
      latent = tensor("float32", x, [1, 1, dim]); pending.push(x);
      keep(state, out, lm);
      if (end || pending.length >= (first ? 6 : 12)) {
        const all = new Float32Array(pending.length * dim); pending.forEach((p, i) => all.set(p, i * dim));
        out_.postMessage({ cmd: "chunk", id, part: key, frames: pending.length, latent: all }, [all.buffer]);
        pending = []; first = false;
      }
      if (end) break;
    }
  }
  if (me === job) out_.postMessage({ cmd: "end", id });
}

let queue = Promise.resolve();
onmessage = (e) => {
  const d = e.data;
  if (d.cmd === "port") { out_ = e.ports[0]; return; }
  if (d.cmd === "stop") { job++; return; }
  if (!loading) loading = load().then(() => postMessage({ type: "ready" }), (err) => { loading = null; postMessage({ type: "error", where: "load", message: String(err && err.message || err) }); throw err; });
  const me = d.cmd === "speak" ? ++job : 0;
  if (me) queue = queue.then(() => loading).then(() => speak(d.id, d.text, d.voice, me)).catch((err) => postMessage({ type: "error", where: "speak", message: String(err && err.message || err) }));
  else loading.catch(() => {});
};
