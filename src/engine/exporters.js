// TDOCUT Studio — Sidecar Exporters (SRT, VTT, ASS, EDL, XML, YouTube Chapters, FFmpeg GPU CLI Script)

function pad2(n) { return String(Math.floor(n)).padStart(2, "0"); }
function pad3(n) { return String(Math.floor(n)).padStart(3, "0"); }

export function msToSrt(ms) {
  const s = Math.max(0, Math.round(ms || 0));
  return `${pad2(s / 3600000)}:${pad2((s % 3600000) / 60000)}:${pad2((s % 60000) / 1000)},${pad3(s % 1000)}`;
}

export function msToVtt(ms) {
  return msToSrt(ms).replace(",", ".");
}

export function exportSrt(cues) {
  return (cues || [])
    .map((c, i) => `${i + 1}\n${msToSrt(c.startMs)} --> ${msToSrt(c.endMs)}\n${c.text}${c.secondary ? `\n${c.secondary}` : ""}\n`)
    .join("\n");
}

export function exportVtt(cues) {
  return (
    "WEBVTT\n\n" +
    (cues || [])
      .map((c) => `${msToVtt(c.startMs)} --> ${msToVtt(c.endMs)}\n${c.text}${c.secondary ? `\n${c.secondary}` : ""}\n`)
      .join("\n")
  );
}

export function exportAss(cues, w = 1280, h = 720) {
  const hdr = `[Script Info]\nTitle: TDOCUT Studio Subtitles\nScriptType: v4.00+\nPlayResX: ${w}\nPlayResY: ${h}\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Segoe UI,46,&H0000CAE0,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,40,40,56,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  const toAss = (ms) => {
    const s = Math.max(0, Math.round(ms || 0));
    return `${Math.floor(s / 3600000)}:${pad2((s % 3600000) / 60000)}:${pad2((s % 60000) / 1000)}.${pad2((s % 1000) / 10)}`;
  };
  return (
    hdr +
    (cues || [])
      .map((c) => `Dialogue: 0,${toAss(c.startMs)},${toAss(c.endMs)},Default,,0,0,0,,${String(c.text || "").replace(/\n/g, "\\N")}`)
      .join("\n")
  );
}

export function exportEdl(clips, projectName = "TDOCUT") {
  const toTc = (sec) => {
    const s = Math.max(0, sec || 0);
    return `${pad2(s / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}:${pad2((s % 1) * 30)}`;
  };
  const lines = [`TITLE: ${projectName}`, "FCM: NON-DROP FRAME", ""];
  clips
    .filter((c) => c.track.startsWith("V"))
    .sort((a, b) => a.start - b.start)
    .forEach((c, idx) => {
      const n = String(idx + 1).padStart(3, "0");
      const srcIn = toTc(c.offset || 0);
      const srcOut = toTc((c.offset || 0) + c.duration);
      const recIn = toTc(c.start);
      const recOut = toTc(c.start + c.duration);
      lines.push(`${n}  AX       V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
      lines.push(`* FROM CLIP NAME: ${c.name}`);
    });
  return lines.join("\n");
}

export function exportFcpXml(clips, projectName = "TDOCUT", fps = 30) {
  const items = clips
    .filter((c) => c.track.startsWith("V"))
    .map(
      (c, i) =>
        `    <clipitem id="clip-${i + 1}"><name>${c.name}</name><start>${Math.round(c.start * fps)}</start><end>${Math.round((c.start + c.duration) * fps)}</end></clipitem>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<xmeml version="4">\n  <sequence><name>${projectName}</name><rate><timebase>${fps}</timebase></rate><media><video><track>\n${items}\n  </track></video></media></sequence>\n</xmeml>`;
}

export function exportYouTubeChapters(markers) {
  if (!markers?.length) return "00:00 Intro";
  return markers
    .slice()
    .sort((a, b) => a.time - b.time)
    .map((m, i) => `${pad2(m.time / 60)}:${pad2(m.time % 60)} ${m.label || `Chapter ${i + 1}`}`)
    .join("\n");
}

export function buildFfmpegScript({ projectName, encoder = "h264_amf", crf = 18, fps = 60, width = 1920, height = 1080, ext = "mp4", os = "win" }) {
  const out = `${projectName.replace(/\s+/g, "_")}_${width}x${height}.${ext}`;
  const cmd = `ffmpeg -y -i input.webm -vf "scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2" -r ${fps} -c:v ${encoder} -crf ${crf} -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "${out}"`;
  if (os === "win") return `@echo off\necho Rendering ${out} via ${encoder}...\n${cmd}\npause\n`;
  return `#!/usr/bin/env bash\nset -e\necho "Rendering ${out} via ${encoder}..."\n${cmd}\n`;
}

export function downloadTextFile(content, filename, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

export function parseSrtText(raw) {
  const blocks = String(raw || "").replace(/\r/g, "").trim().split(/\n\n+/);
  const toMs = (t) => {
    const m = String(t || "").trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return +m[1] * 3600000 + +m[2] * 60000 + +m[3] * 1000 + +m[4].padEnd(3, "0").slice(0, 3);
  };
  const cues = [];
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti === -1) continue;
    const [s, e] = lines[ti].split("-->");
    const text = lines.slice(ti + 1).join(" ").trim();
    if (text) cues.push({ id: `cap-${cues.length + 1}-${Date.now()}`, startMs: toMs(s), endMs: Math.max(toMs(s) + 300, toMs(e)), text, secondary: "" });
  }
  return cues;
}
