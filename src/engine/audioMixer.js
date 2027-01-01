// ICTC Film Studio v2.5 — WebAudio Multi-Track Export Mixer
// Routes all HTMLMediaElement tracks (Video original audio, BGM, Edge-TTS, Mic Voiceover) into a MediaStreamDestination
// so MediaRecorder captures synchronized Video + Multi-Track Audio cleanly without silent exports.

class MultiTrackAudioMixer {
  constructor() {
    this.ctx = null;
    this.dest = null;
    this.connected = new WeakSet();
  }

  ensureReady() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.dest = this.ctx.createMediaStreamDestination();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Attach an HTMLMediaElement (video/audio) once so its audio routes to BOTH speakers and the recording stream.
   */
  attachElement(el) {
    if (!el || !(el instanceof HTMLMediaElement)) return;
    if (this.connected.has(el)) return;
    const ctx = this.ensureReady();
    if (!ctx || !this.dest) return;
    try {
      const src = ctx.createMediaElementSource(el);
      src.connect(ctx.destination);
      src.connect(this.dest);
      this.connected.add(el);
    } catch {
      // Element may already be attached or cross-origin restricted; leave native playback intact
    }
  }

  /**
   * Attach all HTMLMediaElements inside a Map<mediaId, HTMLElement> and return the combined audio stream tracks.
   */
  getAudioTracksForExport(mediaMap) {
    this.ensureReady();
    if (mediaMap) {
      for (const el of mediaMap.values()) {
        if (el instanceof HTMLMediaElement) this.attachElement(el);
      }
    }
    return this.dest?.stream?.getAudioTracks?.() || [];
  }
}

export const audioMixer = new MultiTrackAudioMixer();
