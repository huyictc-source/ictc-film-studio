// TDOCUT Studio — Offline WebAudio Synthesizer (10+ BGM & SFX generators + PCM Beat Detector)

export const SYNTH_AUDIO_LIBRARY = [
  { id: "sfx-whoosh", name: "Cinematic Whoosh", cat: "Hiệu ứng tiếng động", kind: "sfx", duration: 0.9 },
  { id: "sfx-pop", name: "Viral Pop Click", cat: "Sound Hook & TikTok", kind: "sfx", duration: 0.35 },
  { id: "sfx-riser", name: "Tension Riser", cat: "Hiệu ứng tiếng động", kind: "sfx", duration: 2.2 },
  { id: "sfx-boom", name: "Cinema Sub Boom", cat: "Hiệu ứng tiếng động", kind: "sfx", duration: 1.6 },
  { id: "sfx-ding", name: "Correct Ding Bell", cat: "YouTube / IG / FB", kind: "sfx", duration: 0.8 },
  { id: "sfx-glitch", name: "Digital Glitch Zap", cat: "Sound Hook & TikTok", kind: "sfx", duration: 0.6 },
  { id: "sfx-camera", name: "Camera Shutter", cat: "YouTube / IG / FB", kind: "sfx", duration: 0.45 },
  { id: "sfx-laugh", name: "Fun Synth Chime", cat: "Meme & Tiếng cười", kind: "sfx", duration: 1.0 },
  { id: "bgm-lofi", name: "Lo-Fi Chill Beat (Synth)", cat: "Nhạc nền BGM (Synth)", kind: "bgm", duration: 12.0 },
  { id: "bgm-tech", name: "Cyber Tech Pulse (Synth)", cat: "Nhạc nền BGM (Synth)", kind: "bgm", duration: 12.0 },
  { id: "bgm-upbeat", name: "Viral Upbeat Pop (Synth)", cat: "Nhạc nền BGM (Synth)", kind: "bgm", duration: 12.0 },
  { id: "bgm-cinema", name: "Epic Ambient Pad (Synth)", cat: "Nhạc nền BGM (Synth)", kind: "bgm", duration: 12.0 },
];

function encodeWav(samples, sampleRate = 44100) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

export function synthesizeAudioAsset(id) {
  const meta = SYNTH_AUDIO_LIBRARY.find((x) => x.id === id) || SYNTH_AUDIO_LIBRARY[0];
  const sr = 22050;
  const len = Math.floor(sr * meta.duration);
  const samples = new Float32Array(len);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const p = t / meta.duration;
    let v = 0;
    if (id === "sfx-whoosh") {
      const env = Math.sin(p * Math.PI);
      v = (Math.random() * 2 - 1) * env * 0.45 + Math.sin(2 * Math.PI * (120 + p * 520) * t) * env * 0.25;
    } else if (id === "sfx-pop") {
      const env = Math.exp(-t * 18);
      v = Math.sin(2 * Math.PI * (520 - t * 900) * t) * env * 0.7;
    } else if (id === "sfx-riser") {
      v = Math.sin(2 * Math.PI * (140 + p * p * 1100) * t) * p * 0.45;
    } else if (id === "sfx-boom") {
      const env = Math.exp(-t * 2.8);
      v = Math.sin(2 * Math.PI * (95 * Math.exp(-t * 1.4) + 38) * t) * env * 0.85;
    } else if (id === "sfx-ding") {
      const env = Math.exp(-t * 5.2);
      v = (Math.sin(2 * Math.PI * 1046 * t) + 0.4 * Math.sin(2 * Math.PI * 2093 * t)) * env * 0.45;
    } else if (id === "sfx-glitch") {
      const env = Math.exp(-t * 7);
      v = ((Math.sin(2 * Math.PI * (300 + ((i >> 7) % 7) * 210) * t) > 0 ? 1 : -1) * 0.35 + (Math.random() - 0.5) * 0.3) * env;
    } else if (id === "sfx-camera") {
      const click1 = Math.exp(-t * 60) * (Math.random() * 2 - 1);
      const click2 = t > 0.1 ? Math.exp(-(t - 0.1) * 55) * (Math.random() * 2 - 1) : 0;
      v = (click1 + click2) * 0.7;
    } else if (id === "bgm-lofi" || id === "bgm-tech" || id === "bgm-upbeat" || id === "bgm-cinema") {
      const bpm = id === "bgm-lofi" ? 84 : id === "bgm-tech" ? 122 : id === "bgm-upbeat" ? 128 : 72;
      const beatT = (t * bpm) / 60;
      const beatFrac = beatT % 1;
      const kick = Math.exp(-beatFrac * 14) * Math.sin(2 * Math.PI * (110 * Math.exp(-beatFrac * 8) + 45) * beatFrac) * 0.38;
      const chordIdx = Math.floor(beatT / 4) % 4;
      const roots = id === "bgm-tech" ? [130.8, 155.6, 174.6, 146.8] : [220, 174.6, 196, 164.8];
      const f = roots[chordIdx];
      const pad = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 1.25 * t) + 0.4 * Math.sin(2 * Math.PI * f * 1.5 * t)) * 0.14;
      const fade = Math.min(1, t * 2) * Math.min(1, (meta.duration - t) * 2);
      v = (kick + pad) * fade;
    } else {
      const env = Math.exp(-t * 4);
      v = Math.sin(2 * Math.PI * 660 * t) * env * 0.4;
    }
    samples[i] = v;
  }

  return { blob: encodeWav(samples, sr), meta };
}
