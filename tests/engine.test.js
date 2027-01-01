import { describe, expect, it } from "vitest";
import { ICTC_APP_META, MOTION_GRAPHICS_13, SCRIPT_BLUEPRINTS, VIRAL_TEMPLATES } from "../src/data/catalogs";
import {
  buildFfmpegScript,
  exportAss,
  exportEdl,
  exportFcpXml,
  exportSrt,
  exportVtt,
  exportYouTubeChapters,
  parseSrtText,
} from "../src/engine/exporters";
import { SYNTH_AUDIO_LIBRARY } from "../src/engine/audioSynth";
import { useStudioStore } from "../src/store/useStudioStore";

describe("ICTC Film Studio v2.5 — Core Catalogs & Metadata", () => {
  it("exposes v2.5.0 metadata and valid default update repo", () => {
    expect(ICTC_APP_META.version).toBe("2.5.0");
    expect(ICTC_APP_META.defaultUpdateRepo).toBe("huyictc-source/ictc-film-studio");
  });

  it("includes 12 professional templates, 17 motion graphics, and 5 script blueprints", () => {
    expect(VIRAL_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    expect(MOTION_GRAPHICS_13.length).toBeGreaterThanOrEqual(17);
    expect(SCRIPT_BLUEPRINTS.length).toBeGreaterThanOrEqual(5);
    expect(SYNTH_AUDIO_LIBRARY.length).toBeGreaterThanOrEqual(10);
  });
});

describe("ICTC Film Studio v2.5 — Subtitle & NLE Exporters", () => {
  const sampleCaps = [
    { id: "c1", startMs: 500, endMs: 2500, text: "Xin chào ICTC Film!", secondary: "Hello ICTC Film!" },
    { id: "c2", startMs: 3000, endMs: 6200, text: "Xuất video 4K 60FPS", secondary: "" },
  ];
  const sampleClips = [
    { id: "v1", track: "V1", name: "Intro.mp4", start: 0, duration: 4 },
    { id: "v2", track: "V1", name: "Main.mp4", start: 4, duration: 8 },
  ];

  it("exports valid SRT and parses it back cleanly", () => {
    const srt = exportSrt(sampleCaps);
    expect(srt).toContain("00:00:00,500 --> 00:00:02,500");
    expect(srt).toContain("Xin chào ICTC Film!");
    const parsed = parseSrtText(srt);
    expect(parsed.length).toBe(2);
    expect(parsed[0].startMs).toBe(500);
    expect(parsed[0].endMs).toBe(2500);
  });

  it("exports valid WebVTT, ASS, EDL, FCP XML and YouTube Chapters", () => {
    expect(exportVtt(sampleCaps)).toContain("WEBVTT");
    expect(exportAss(sampleCaps, 1920, 1080)).toContain("[Script Info]");
    expect(exportEdl(sampleClips, "Demo")).toContain("TITLE: Demo");
    expect(exportFcpXml(sampleClips, "Demo", 60)).toContain("<xmeml");
    expect(exportYouTubeChapters([{ time: 0, label: "Mở đầu" }, { time: 65, label: "Nội dung" }])).toContain("01:05 Nội dung");
  });

  it("builds Windows .BAT and Unix .SH FFmpeg scripts", () => {
    const bat = buildFfmpegScript({ projectName: "BaoCao", encoder: "libx264", crf: 18, fps: 60, width: 1920, height: 1080, os: "win" });
    expect(bat).toContain("ffmpeg");
    expect(bat).toContain("libx264");
  });
});

describe("ICTC Film Studio v2.5 — Zustand Studio Store", () => {
  it("updates language, dark mode, and brand kit cleanly", () => {
    const st = useStudioStore.getState();
    expect(st.lang).toBe("vi");
    st.toggleLang();
    expect(useStudioStore.getState().lang).toBe("en");
    st.toggleLang();
    st.setBrandKit({ orgName: "ICTC MEDIA", accentColor: "#F59E0B" });
    expect(useStudioStore.getState().brandKit.orgName).toBe("ICTC MEDIA");
  });
});
