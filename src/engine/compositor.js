// ICTC Film Studio v2.0 — Real-Time 60FPS Multi-Track Canvas Compositor
// Renders Video/Image/Color/PIP, Keyframe Interpolation, Chroma Key, 3D VFX, Effects, Filters, Masks, 17 Motion Graphics, Text, Captions, Brand Bug & Smart Snap Guides.

import { COLOR_FILTERS } from "../data/catalogs";

let chromaOffscreen = null;
function getChromaCanvas(w, h) {
  if (!chromaOffscreen) chromaOffscreen = document.createElement("canvas");
  if (chromaOffscreen.width !== w || chromaOffscreen.height !== h) {
    chromaOffscreen.width = w;
    chromaOffscreen.height = h;
  }
  return chromaOffscreen;
}

function hexToRgb(hex = "#00ff00") {
  const clean = String(hex).replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16) || 0x00ff00;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

let glChromaState = null;
function initWebGLChroma() {
  if (glChromaState !== null) return glChromaState;
  try {
    const c = document.createElement("canvas");
    c.width = 640; c.height = 360;
    const gl = c.getContext("webgl2", { premultipliedAlpha: false, alpha: true });
    if (!gl) { glChromaState = false; return false; }
    const vsSrc = `#version 300 es
      in vec2 aPos; out vec2 vUv;
      void main() { vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }`;
    const fsSrc = `#version 300 es
      precision mediump float;
      uniform sampler2D uTex; uniform vec3 uKey; uniform float uTol;
      in vec2 vUv; out vec4 outColor;
      void main() {
        vec4 col = texture(uTex, vUv);
        float d = distance(col.rgb, uKey);
        float soft = max(0.04, uTol * 0.25);
        float a = smoothstep(uTol, uTol + soft, d);
        outColor = vec4(col.rgb, col.a * a);
      }`;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) { glChromaState = false; return false; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    glChromaState = { canvas: c, gl, prog, buf, tex };
    return glChromaState;
  } catch {
    glChromaState = false;
    return false;
  }
}

function drawWithChromaKey(ctx, el, dx, dy, dw, dh, chroma) {
  const [kr, kg, kb] = hexToRgb(chroma.color || "#00b140");
  const gls = initWebGLChroma();
  if (gls) {
    const { canvas, gl, prog, buf, tex } = gls;
    const kw = Math.min(960, Math.max(128, Math.round(dw)));
    const kh = Math.min(540, Math.max(128, Math.round(dh)));
    if (canvas.width !== kw || canvas.height !== kh) { canvas.width = kw; canvas.height = kh; }
    gl.viewport(0, 0, kw, kh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    gl.uniform3f(gl.getUniformLocation(prog, "uKey"), kr / 255, kg / 255, kb / 255);
    gl.uniform1f(gl.getUniformLocation(prog, "uTol"), ((chroma.tolerance ?? 75) * 1.4) / 255);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(canvas, dx, dy, dw, dh);
    return;
  }
  // Fallback CPU Canvas2D Chroma Key
  const kw = Math.min(480, Math.max(64, Math.round(dw)));
  const kh = Math.min(270, Math.max(64, Math.round(dh)));
  const off = getChromaCanvas(kw, kh);
  const octx = off.getContext("2d", { willReadFrequently: true });
  octx.clearRect(0, 0, kw, kh);
  octx.drawImage(el, 0, 0, kw, kh);
  const img = octx.getImageData(0, 0, kw, kh);
  const data = img.data;
  const tol = (chroma.tolerance ?? 75) * 1.4;
  const soft = Math.max(12, tol * 0.25);
  for (let i = 0; i < data.length; i += 4) {
    const dist = Math.hypot(data[i] - kr, data[i + 1] - kg, data[i + 2] - kb);
    if (dist < tol) data[i + 3] = 0;
    else if (dist < tol + soft) data[i + 3] = Math.round(((dist - tol) / soft) * data[i + 3]);
  }
  octx.putImageData(img, 0, 0);
  ctx.drawImage(off, dx, dy, dw, dh);
}

/**
 * Evaluate linearly interpolated Keyframes for (x, y, scale, opacity, rotation) at localSec.
 */
function sampleKeyframes(clip, localSec) {
  const kfs = clip.keyframes;
  if (!Array.isArray(kfs) || kfs.length === 0) return null;
  const sorted = [...kfs].sort((a, b) => a.t - b.t);
  if (localSec <= sorted[0].t) return sorted[0];
  if (localSec >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i], b = sorted[i + 1];
    if (localSec >= a.t && localSec <= b.t) {
      const p = (localSec - a.t) / Math.max(0.001, b.t - a.t);
      const lerp = (v1, v2, def) => (v1 ?? def) + ((v2 ?? def) - (v1 ?? def)) * p;
      return {
        x: lerp(a.x, b.x, clip.x ?? 0.5),
        y: lerp(a.y, b.y, clip.y ?? 0.5),
        scale: lerp(a.scale, b.scale, clip.scale ?? 1),
        opacity: lerp(a.opacity, b.opacity, clip.opacity ?? 1),
        rotation: lerp(a.rotation, b.rotation, clip.rotation ?? 0),
      };
    }
  }
  return sorted[0];
}

function computeAnim(clip, localSec) {
  const dur = Math.max(0.2, clip.duration || 1);
  const inDur = Math.min(0.55, dur * 0.3);
  const outDur = Math.min(0.55, dur * 0.3);
  let alpha = clip.opacity ?? 1;
  let sc = 1, dx = 0, dy = 0, rot = 0;

  const aIn = clip.animIn || "none";
  if (aIn !== "none" && localSec < inDur) {
    const t = Math.max(0, Math.min(1, localSec / inDur));
    const ease = 1 - Math.pow(1 - t, 3);
    if (aIn === "fade") alpha *= ease;
    else if (aIn === "zoom") { alpha *= ease; sc *= 0.72 + 0.28 * ease; }
    else if (aIn === "pop" || aIn === "elastic") { alpha *= ease; sc *= 0.4 + 0.6 * (1 + Math.sin(t * Math.PI) * 0.24); }
    else if (aIn === "slide-up") { alpha *= ease; dy += (1 - ease) * 140; }
    else if (aIn === "slide-left") { alpha *= ease; dx -= (1 - ease) * 180; }
    else if (aIn === "slide-right") { alpha *= ease; dx += (1 - ease) * 180; }
    else if (aIn === "spin") { alpha *= ease; sc *= 0.5 + 0.5 * ease; rot -= (1 - ease) * 180; }
    else if (aIn === "bounce") { dy -= Math.abs(Math.sin((1 - t) * Math.PI * 2)) * (1 - t) * 90; }
    else if (aIn === "glitch") { dx += (Math.sin(t * 60) > 0 ? 1 : -1) * (1 - t) * 26; }
  }

  const aOut = clip.animOut || "none";
  if (aOut !== "none" && localSec > dur - outDur) {
    const t = Math.max(0, Math.min(1, (dur - localSec) / outDur));
    alpha *= t;
    if (aOut === "zoom") sc *= 0.6 + 0.4 * t;
    else if (aOut === "slide-up") dy -= (1 - t) * 120;
  }

  const loop = clip.animLoop || "none";
  if (loop === "pulse") sc *= 1 + Math.sin(localSec * 4) * 0.05;
  else if (loop === "float") dy += Math.sin(localSec * 2.8) * 12;
  else if (loop === "swing") rot += Math.sin(localSec * 3.5) * 6;
  else if (loop === "shake") { dx += Math.sin(localSec * 24) * 5; dy += Math.cos(localSec * 21) * 4; }
  else if (loop === "blink" && Math.sin(localSec * 8) < -0.5) alpha *= 0.35;

  return { alpha, sc, dx, dy, rot };
}

function buildFilterCss(clip, adjLayer) {
  const parts = [];
  if (clip.filterId && clip.filterId !== "none") {
    const f = COLOR_FILTERS.find((x) => x.id === clip.filterId);
    if (f?.css && f.css !== "none") parts.push(f.css);
  }
  const b = (clip.brightness ?? 100) + ((adjLayer?.brightness ?? 100) - 100);
  const c = (clip.contrast ?? 100) + ((adjLayer?.contrast ?? 100) - 100);
  const s = (clip.saturate ?? 100) + ((adjLayer?.saturate ?? 100) - 100);
  const temp = (clip.temp ?? 0) + (adjLayer?.temp ?? 0);
  if (b !== 100) parts.push(`brightness(${Math.max(20, b)}%)`);
  if (c !== 100) parts.push(`contrast(${Math.max(20, c)}%)`);
  if (s !== 100) parts.push(`saturate(${Math.max(0, s)}%)`);
  if (temp > 0) parts.push(`sepia(${Math.min(80, temp)}%)`);
  else if (temp < 0) parts.push(`hue-rotate(${Math.round(temp * 0.5)}deg)`);
  if ((clip.skinSmooth || 0) > 0) parts.push(`contrast(${100 - Math.round(clip.skinSmooth * 0.08)}%)`);
  return parts.length ? parts.join(" ") : "none";
}

function applyMask(ctx, mask, x, y, w, h) {
  if (!mask || mask === "none") return;
  ctx.beginPath();
  if (mask === "circle") ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  else if (mask === "oval") ctx.ellipse(x + w / 2, y + h / 2, w * 0.45, h * 0.45, 0, 0, Math.PI * 2);
  else if (mask === "rect") ctx.roundRect(x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.88, 22);
  else if (mask === "split") ctx.rect(x, y, w / 2, h);
  else if (mask === "cinema") ctx.rect(x, y + h * 0.12, w, h * 0.76);
  else return;
  ctx.clip();
}

function draw3DVfx(ctx, vfxId, w, h, t) {
  ctx.save();
  if (vfxId === "cyber-grid") {
    ctx.strokeStyle = "rgba(0, 202, 224, 0.28)";
    ctx.lineWidth = 1.2;
    const horizon = h * 0.56;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 24, horizon);
      ctx.lineTo(w / 2 + i * 165, h);
      ctx.stroke();
    }
    for (let r = 0; r < 10; r++) {
      const p = ((r / 10) + (t * 0.35)) % 1;
      const y = horizon + p * p * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (vfxId === "gold-dust" || vfxId === "snowfall" || vfxId === "bokeh-orbs") {
    const col = vfxId === "gold-dust" ? "#FBBF24" : vfxId === "snowfall" ? "#E2E8F0" : "#00CAE0";
    for (let i = 0; i < 42; i++) {
      const seed = i * 97.3;
      const px = ((Math.sin(seed) * 0.5 + 0.5) * w + Math.sin(t + i) * 28 + w) % w;
      const py = (((seed * 13) % h) + t * (vfxId === "snowfall" ? 55 : -32) + h * 10) % h;
      const rad = vfxId === "bokeh-orbs" ? 10 + (i % 5) * 6 : 2 + (i % 4);
      ctx.fillStyle = col;
      ctx.globalAlpha = vfxId === "bokeh-orbs" ? 0.16 : 0.65;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vfxId === "neon-rings") {
    ctx.strokeStyle = "#00CAE0";
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      const rx = w * (0.18 + k * 0.08);
      const ry = rx * 0.38;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(t * (0.5 + k * 0.3) * (k % 2 ? -1 : 1));
      ctx.globalAlpha = 0.45 - k * 0.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else if (vfxId === "starfield") {
    ctx.fillStyle = "#FFFFFF";
    for (let i = 0; i < 60; i++) {
      const ang = i * 2.39996;
      const dist = ((t * 140 + i * 19) % (Math.max(w, h) * 0.65));
      const x = w / 2 + Math.cos(ang) * dist;
      const y = h / 2 + Math.sin(ang) * dist;
      ctx.globalAlpha = Math.min(1, dist / 220);
      ctx.fillRect(x, y, 2.5, 2.5);
    }
  } else if (vfxId === "rain-neon" || vfxId === "matrix-code") {
    ctx.strokeStyle = vfxId === "matrix-code" ? "rgba(16,185,129,0.55)" : "rgba(0,202,224,0.45)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 45; i++) {
      const x = ((i * 73) % w);
      const y = ((t * 380 + i * 91) % (h + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 26);
      ctx.stroke();
    }
  } else if (vfxId === "aurora-wave") {
    const grad = ctx.createLinearGradient(0, 0, w, h * 0.5);
    grad.addColorStop(0, "rgba(0,202,224,0.22)");
    grad.addColorStop(0.5, "rgba(139,92,246,0.24)");
    grad.addColorStop(1, "rgba(16,185,129,0.18)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= w; x += 40) {
      ctx.lineTo(x, h * 0.25 + Math.sin(x * 0.008 + t * 1.6) * 45);
    }
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fill();
  } else if (vfxId === "confetti") {
    const cols = ["#00CAE0", "#F59E0B", "#EC4899", "#10B981", "#A855F7"];
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = cols[i % cols.length];
      const x = ((i * 89 + Math.sin(t * 2 + i) * 35) % w + w) % w;
      const y = ((t * 110 + i * 47) % h);
      ctx.fillRect(x, y, 8, 5);
    }
  }
  ctx.restore();
}

function drawMotionGraphic(ctx, clip, w, h, localSec) {
  const accent = clip.accentColor || "#00CAE0";
  const textCol = clip.color || "#FFFFFF";
  const title = clip.title || clip.name || "ICTC FILM";
  const sub = clip.subtitle || "";
  const scale = clip.scale ?? 1;
  const cx = (clip.x ?? 0.5) * w;
  const cy = (clip.y ?? (clip.mgType === "news-ticker" ? 0.91 : clip.mgType === "rec-hud" ? 0.1 : 0.8)) * h;
  const type = clip.mgType || "lower-third";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (type === "news-ticker") {
    const bw = w * 0.94, bh = 54;
    ctx.fillStyle = "rgba(11,15,23,0.9)";
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, 165, bh, 8); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 18px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(title, -bw / 2 + 82, 0);
    ctx.textAlign = "left";
    ctx.font = "600 17px 'Segoe UI', sans-serif";
    const scrollX = -((localSec * 90) % 600);
    ctx.save();
    ctx.beginPath(); ctx.rect(-bw / 2 + 175, -bh / 2, bw - 185, bh); ctx.clip();
    ctx.fillText(`${sub}   •   ${sub}`, -bw / 2 + 185 + scrollX, 0);
    ctx.restore();
  } else if (type === "rec-hud") {
    ctx.fillStyle = "rgba(11,15,23,0.72)";
    ctx.beginPath(); ctx.roundRect(-170, -24, 340, 48, 99); ctx.fill();
    ctx.fillStyle = Math.sin(localSec * 6) > 0 ? "#EF4444" : "#7F1D1D";
    ctx.beginPath(); ctx.arc(-144, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = textCol;
    ctx.font = "800 16px Consolas, monospace";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(`${title}  ${sub}`, -126, 0);
  } else if (type === "equalizer") {
    const bars = 26;
    const totalW = 360;
    for (let i = 0; i < bars; i++) {
      const bh = 14 + Math.abs(Math.sin(localSec * 7 + i * 0.55)) * 52;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-totalW / 2 + i * 14, -bh / 2 - 20, 8, bh, 4);
      ctx.fill();
    }
    ctx.fillStyle = textCol;
    ctx.font = "900 26px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 0, 42);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 15px 'Segoe UI', sans-serif";
    ctx.fillText(sub, 0, 68);
  } else if (type === "rating5") {
    ctx.fillStyle = "rgba(15,23,42,0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-210, -56, 420, 112, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FBBF24";
    ctx.font = "900 30px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★ ★ ★ ★ ★", 0, -14);
    ctx.fillStyle = textCol;
    ctx.font = "800 18px 'Segoe UI', sans-serif";
    ctx.fillText(title, 0, 18);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.fillText(sub, 0, 40);
  } else if (type === "org-badge") {
    ctx.fillStyle = "rgba(11,15,23,0.85)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-140, -28, 280, 56, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(-114, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = textCol;
    ctx.font = "900 15px 'Segoe UI', sans-serif";
    ctx.fillText(title, -98, -7, 224);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.fillText(sub, -98, 12, 224);
  } else if (type === "quote-card") {
    const bw = Math.min(w * 0.84, 620), bh = 165;
    ctx.fillStyle = "rgba(11,15,23,0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = "900 54px Georgia, serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("“", -bw / 2 + 22, -bh / 2 + 6);
    ctx.fillStyle = textCol;
    ctx.font = "italic 700 22px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(title, 0, -6, bw - 88);
    ctx.fillStyle = accent;
    ctx.font = "800 15px 'Segoe UI', sans-serif";
    ctx.fillText(sub, 0, 46, bw - 60);
  } else if (type === "agenda-list") {
    const bw = Math.min(w * 0.82, 560), bh = 190;
    ctx.fillStyle = "rgba(11,15,23,0.9)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, 46, [16, 16, 0, 0]); ctx.fill();
    ctx.fillStyle = "#031318";
    ctx.font = "900 19px 'Segoe UI', sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(title, -bw / 2 + 22, -bh / 2 + 23, bw - 44);
    const items = String(sub || "01. Mục 1 | 02. Mục 2 | 03. Mục 3").split("|").map((s) => s.trim()).filter(Boolean);
    items.slice(0, 3).forEach((item, idx) => {
      const iy = -bh / 2 + 76 + idx * 38;
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(-bw / 2 + 30, iy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = textCol;
      ctx.font = "700 17px 'Segoe UI', sans-serif";
      ctx.fillText(item, -bw / 2 + 46, iy, bw - 68);
    });
  } else if (type === "end-screen") {
    const bw = Math.min(w * 0.82, 540), bh = 160;
    ctx.fillStyle = "rgba(11,15,23,0.92)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = textCol;
    ctx.font = "900 30px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(title, 0, -22, bw - 48);
    ctx.fillStyle = accent;
    ctx.font = "700 17px 'Segoe UI', sans-serif";
    ctx.fillText(sub, 0, 22, bw - 48);
    ctx.fillStyle = "rgba(148,163,184,0.85)";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.fillText("SẢN XUẤT BỞI ICTC FILM STUDIO", 0, 54);
  } else {
    // Lower-Third / Price Tag / KPI / Chapter / Subscribe / Countdown / Callout
    const bw = Math.min(w * 0.82, 460), bh = 88;
    ctx.fillStyle = "rgba(11,15,23,0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-bw / 2, -bh / 2 + 10, 6, bh - 20);
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = textCol;
    ctx.font = "900 24px 'Segoe UI', sans-serif";
    ctx.fillText(title, -bw / 2 + 24, -12, bw - 42);
    ctx.fillStyle = accent;
    ctx.font = "700 15px 'Segoe UI', sans-serif";
    ctx.fillText(sub, -bw / 2 + 24, 18, bw - 42);
  }
  ctx.restore();
}

export function renderFrame(canvas, {
  clips,
  captions,
  captionStyle = "hormozi",
  playheadSec,
  totalDuration,
  mediaMap,
  trackStates = {},
  overlays = {},
  activeEffect = "none",
  splitCompare = false,
  brandBug = null,
  selectedClipId = null,
  snapGuides = null,
}) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Studio background
  ctx.fillStyle = "#060911";
  ctx.fillRect(0, 0, w, h);

  const active = (clips || []).filter(
    (c) => !c.disabled && !trackStates[c.track]?.hidden && playheadSec >= c.start && playheadSec < c.start + c.duration
  );
  const adjLayer = active.find((c) => c.kind === "adjust") || null;

  // 1. Video / Image / Color / PIP tracks
  const visualClips = active.filter((c) => c.track.startsWith("V") && c.kind !== "vfx3d" && c.kind !== "adjust");
  if (!visualClips.length) {
    ctx.fillStyle = "rgba(148,163,184,0.35)";
    ctx.font = "700 18px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ICTC FILM STUDIO • Nhập Video / Ảnh hoặc chọn Mẫu biểu để bắt đầu", w / 2, h / 2);
  }

  for (const clip of visualClips) {
    const localSec = Math.max(0, playheadSec - clip.start);
    const anim = computeAnim(clip, localSec);
    const kf = sampleKeyframes(clip, localSec);
    const baseScale = kf?.scale ?? clip.scale ?? 1;
    const baseRot = kf?.rotation ?? clip.rotation ?? 0;
    const baseAlpha = kf?.opacity ?? anim.alpha;
    const sc = baseScale * anim.sc;
    const isPip = clip.track !== "V1";
    const boxW = (isPip ? w * 0.42 : w) * sc;
    const boxH = (isPip ? h * 0.42 : h) * sc;
    const cx = (kf?.x ?? clip.x ?? (isPip ? 0.76 : 0.5)) * w + anim.dx;
    const cy = (kf?.y ?? clip.y ?? (isPip ? 0.72 : 0.5)) * h + anim.dy;
    const bx = cx - boxW / 2, by = cy - boxH / 2;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, baseAlpha));
    ctx.globalCompositeOperation = clip.blendMode || "source-over";
    ctx.filter = splitCompare ? "none" : buildFilterCss(clip, adjLayer);
    ctx.translate(cx, cy);
    if (baseRot + anim.rot) ctx.rotate(((baseRot + anim.rot) * Math.PI) / 180);
    if (clip.flipH || clip.flipV) ctx.scale(clip.flipH ? -1 : 1, clip.flipV ? -1 : 1);
    ctx.translate(-cx, -cy);
    applyMask(ctx, clip.mask, bx, by, boxW, boxH);

    if (clip.kind === "color") {
      const g = ctx.createLinearGradient(bx, by, bx + boxW, by + boxH);
      g.addColorStop(0, clip.colorA || "#0B1224");
      g.addColorStop(1, clip.colorB || "#092D3A");
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, boxW, boxH);
    } else {
      const el = mediaMap?.get(clip.mediaId);
      if (el && (el.readyState === undefined || el.readyState >= 2)) {
        const mw = el.videoWidth || el.naturalWidth || 1280;
        const mh = el.videoHeight || el.naturalHeight || 720;
        const mr = mw / mh, br = boxW / boxH;
        let dw = boxW, dh = boxH, dx = bx, dy = by;
        if (mr > br) { dh = boxW / mr; dy = by + (boxH - dh) / 2; }
        else { dw = boxH * mr; dx = bx + (boxW - dw) / 2; }
        if (clip.canvasBlur) {
          ctx.save();
          ctx.filter = "blur(24px) brightness(65%)";
          ctx.drawImage(el, bx - 20, by - 20, boxW + 40, boxH + 40);
          ctx.restore();
        }
        if (clip.chromaKey?.enabled) {
          drawWithChromaKey(ctx, el, dx, dy, dw, dh, clip.chromaKey);
        } else {
          ctx.drawImage(el, dx, dy, dw, dh);
        }
      }
    }
    ctx.restore();

    // Direct selection bounding box for PIP/selected visual clip
    if (selectedClipId && clip.id === selectedClipId && isPip) {
      ctx.save();
      ctx.strokeStyle = "#00CAE0";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bx, by, boxW, boxH);
      ctx.restore();
    }
  }

  // 2. 3D VFX Layers
  for (const fx of active.filter((c) => c.kind === "vfx3d")) {
    draw3DVfx(ctx, fx.vfxId, w, h, playheadSec);
  }

  // 3. Global / Active Video Effect
  const eff = active.find((c) => c.effectId && c.effectId !== "none")?.effectId || activeEffect;
  if (eff === "vignette") {
    const r = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    r.addColorStop(0, "rgba(0,0,0,0)"); r.addColorStop(1, "rgba(0,0,0,0.68)");
    ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
  } else if (eff === "vhs" || eff === "crt") {
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  } else if (eff === "letterbox") {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillRect(0, h * 0.89, w, h * 0.11);
  } else if (eff === "light-leak") {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const lx = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(playheadSec)));
    const lg = ctx.createRadialGradient(lx, h * 0.2, 10, lx, h * 0.2, w * 0.5);
    lg.addColorStop(0, "rgba(251,191,36,0.28)"); lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 4. Text, Stickers & 13 Motion Graphics
  for (const clip of active.filter((c) => c.track.startsWith("T"))) {
    const localSec = Math.max(0, playheadSec - clip.start);
    if (clip.kind === "mograph") {
      drawMotionGraphic(ctx, clip, w, h, localSec);
      continue;
    }
    const anim = computeAnim(clip, localSec);
    const fs = Math.round((clip.fontSize || 40) * (clip.scale ?? 1) * anim.sc);
    const cx = (clip.x ?? 0.5) * w + anim.dx;
    const cy = (clip.y ?? 0.25) * h + anim.dy;
    const text = String(clip.text || "VĂN BẢN MỚI").replace(/\*/g, "");

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, anim.alpha));
    ctx.font = `${clip.bold === false ? "600" : "900"} ${clip.italic ? "italic" : ""} ${fs}px '${clip.fontFamily || "Segoe UI"}', sans-serif`;
    ctx.textAlign = clip.align || "center";
    ctx.textBaseline = "middle";
    const tw = Math.min(w * 0.88, ctx.measureText(text).width);
    if (clip.bgBox) {
      ctx.fillStyle = clip.bgColor || "rgba(0,202,224,0.88)";
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2 - 20, cy - fs * 0.68, tw + 40, fs * 1.36, 12);
      ctx.fill();
    }
    if (clip.outline !== false) {
      ctx.lineWidth = Math.max(4, Math.round(fs * 0.14));
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#020617";
      ctx.strokeText(text, cx, cy, w * 0.88);
    }
    ctx.fillStyle = clip.color || "#FFFFFF";
    ctx.fillText(text, cx, cy, w * 0.88);
    ctx.restore();
  }

  // 5. Captions (Single & Bilingual + MrBeast / Hormozi / Karaoke styles)
  const tMs = playheadSec * 1000;
  const activeCap = (captions || []).find((c) => tMs >= c.startMs && tMs <= c.endMs);
  if (activeCap) {
    const fs = h > w ? 28 : 34;
    ctx.save();
    ctx.font = `900 ${fs}px 'Segoe UI', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cy = h * 0.86;
    const tw = Math.min(w * 0.86, ctx.measureText(activeCap.text).width);
    if (captionStyle === "minimal" || captionStyle === "neon") {
      ctx.fillStyle = captionStyle === "neon" ? "rgba(30,11,43,0.82)" : "rgba(11,15,23,0.78)";
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2 - 22, cy - fs * 0.72, tw + 44, fs * 1.44 + (activeCap.secondary ? 30 : 0), 12);
      ctx.fill();
    }
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#020617";
    ctx.strokeText(activeCap.text, w / 2, cy, w * 0.86);
    ctx.fillStyle = captionStyle === "hormozi" ? "#FBBF24" : captionStyle === "mrbeast" ? "#00CAE0" : captionStyle === "neon" ? "#F472B6" : "#FFFFFF";
    ctx.fillText(activeCap.text, w / 2, cy, w * 0.86);

    if (activeCap.secondary) {
      ctx.font = `700 ${Math.round(fs * 0.68)}px 'Segoe UI', sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeText(activeCap.secondary, w / 2, cy + fs * 0.95, w * 0.84);
      ctx.fillStyle = "#38BDF8";
      ctx.fillText(activeCap.secondary, w / 2, cy + fs * 0.95, w * 0.84);
    }
    ctx.restore();
  }

  // 5b. Optional User Brand Bug / Channel Watermark (100% user-controlled)
  if (brandBug?.enabled && brandBug?.text) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, Math.min(1, brandBug.opacity ?? 0.72));
    ctx.font = "800 15px 'Segoe UI', sans-serif";
    const label = brandBug.text;
    const tw = ctx.measureText(label).width;
    const padX = 14, bh = 30, bw = tw + padX * 2;
    const pos = brandBug.position || "top-right";
    const bx = pos.includes("left") ? 20 : w - bw - 20;
    const by = pos.includes("bottom") ? h - bh - 20 : 20;
    ctx.fillStyle = "rgba(11,15,23,0.72)";
    ctx.strokeStyle = "rgba(0,202,224,0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx + padX, by + bh / 2);
    ctx.restore();
  }

  // 6. Player Guides: Rule of Thirds Grid & Safe Zone HUD
  if (overlays.grid3x3) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    for (let k = 1; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo((w * k) / 3, 0); ctx.lineTo((w * k) / 3, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (h * k) / 3); ctx.lineTo(w, (h * k) / 3); ctx.stroke();
    }
    ctx.restore();
  }
  if (overlays.safeZone) {
    ctx.save();
    ctx.strokeStyle = "rgba(0, 202, 224, 0.55)";
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(w * 0.08, h * 0.1, w * 0.84, h * 0.76);
    ctx.restore();
  }
  if (splitCompare) {
    ctx.save();
    ctx.strokeStyle = "#00CAE0";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    ctx.fillStyle = "#00CAE0";
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText("BEFORE", w / 2 - 62, 24);
    ctx.fillText("AFTER", w / 2 + 12, 24);
    ctx.restore();
  }

  // 7. Smart Snap Guides while dragging directly on Canvas
  if (snapGuides?.x) {
    ctx.save();
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    ctx.restore();
  }
  if (snapGuides?.y) {
    ctx.save();
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.restore();
  }
}
