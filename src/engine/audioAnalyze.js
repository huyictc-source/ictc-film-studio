// ICTC Film Studio v2.0 — Real WebAudio Waveform Peak Extractor & RMS Silence Detector

async function decodeToAudioBuffer(fileOrBlob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  try {
    const arr = await fileOrBlob.arrayBuffer();
    return await ctx.decodeAudioData(arr);
  } catch {
    return null;
  } finally {
    try { await ctx.close(); } catch {}
  }
}

/**
 * Extract normalized waveform peaks [0.05 .. 1.0] for rendering real audio waveforms on Timeline clips.
 */
export async function extractWaveformPeaks(fileOrBlob, numBars = 64) {
  const buf = await decodeToAudioBuffer(fileOrBlob);
  if (!buf || !buf.length) return [];
  const ch = buf.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(ch.length / numBars));
  const peaks = [];
  let maxVal = 0.001;
  for (let i = 0; i < numBars; i++) {
    const start = i * blockSize;
    const end = Math.min(ch.length, start + blockSize);
    let peak = 0;
    const stride = Math.max(1, Math.floor((end - start) / 120));
    for (let j = start; j < end; j += stride) {
      const v = Math.abs(ch[j]);
      if (v > peak) peak = v;
    }
    peaks.push(peak);
    if (peak > maxVal) maxVal = peak;
  }
  return peaks.map((p) => Number(Math.max(0.08, Math.min(1, p / maxVal)).toFixed(2)));
}

/**
 * Detect active speech / sound segments (cutting out dead air / pauses > minSilenceSec).
 * Returns array of { start, end } in seconds relative to media start.
 */
export async function detectNonSilentSegments(fileOrBlob, { threshold = 0.022, minSilenceSec = 0.55, padSec = 0.1 } = {}) {
  const buf = await decodeToAudioBuffer(fileOrBlob);
  if (!buf || !buf.length) return [];
  const sr = buf.sampleRate;
  const ch = buf.getChannelData(0);
  const winSec = 0.05;
  const winSamples = Math.max(1, Math.floor(sr * winSec));
  const totalWins = Math.floor(ch.length / winSamples);
  const isLoud = new Array(totalWins).fill(false);

  for (let w = 0; w < totalWins; w++) {
    let sumSq = 0;
    const base = w * winSamples;
    const stride = Math.max(1, Math.floor(winSamples / 64));
    let cnt = 0;
    for (let i = 0; i < winSamples; i += stride) {
      const s = ch[base + i];
      sumSq += s * s;
      cnt++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, cnt));
    isLoud[w] = rms >= threshold;
  }

  // Merge tiny silent gaps shorter than minSilenceSec
  const minSilentWins = Math.ceil(minSilenceSec / winSec);
  let i = 0;
  while (i < totalWins) {
    if (!isLoud[i]) {
      let j = i;
      while (j < totalWins && !isLoud[j]) j++;
      if (j - i < minSilentWins && i > 0 && j < totalWins) {
        for (let k = i; k < j; k++) isLoud[k] = true;
      }
      i = j;
    } else {
      i++;
    }
  }

  // Collect contiguous loud segments with breath padding
  const segments = [];
  const dur = buf.duration;
  let k = 0;
  while (k < totalWins) {
    if (isLoud[k]) {
      let e = k;
      while (e < totalWins && isLoud[e]) e++;
      const sSec = Math.max(0, k * winSec - padSec);
      const eSec = Math.min(dur, e * winSec + padSec);
      if (eSec - sSec >= 0.35) {
        if (segments.length && sSec <= segments[segments.length - 1].end + 0.05) {
          segments[segments.length - 1].end = Number(eSec.toFixed(2));
        } else {
          segments.push({ start: Number(sSec.toFixed(2)), end: Number(eSec.toFixed(2)) });
        }
      }
      k = e;
    } else {
      k++;
    }
  }
  return segments;
}
