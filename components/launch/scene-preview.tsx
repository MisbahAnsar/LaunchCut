"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Captions,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { breadcrumb, reportError, traced } from "@/lib/telemetry";

export type PreviewScene = {
  _id: string;
  title: string;
  visualPrompt: string;
  voiceoverScript: string;
};

export type PreviewProject = {
  _id: string;
  title: string;
  url: string;
  brandColors: string[];
  ogImage?: string;
};

type Cue = { scene: number; start: number; end: number; text: string };
type TemplateInfo = {
  duration: number;
  scenes: { start: number; duration: number }[];
  cues: Cue[];
  speech: number[];
};
type TemplateWindow = Window & {
  __load?: (board: unknown) => Promise<TemplateInfo>;
  __seek?: (t: number) => void;
};

const STAGE_W = 1280;
const subscribeNothing = () => () => undefined;
const HOLD_LIMIT = 6;

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function sceneLabel(title: string) {
  if (title === "cta") return "CTA";
  const label = title.replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function hostOf(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "github.com") {
      const [owner, repo] = parsed.pathname.split("/").filter(Boolean);
      if (owner && repo) return `github.com/${owner}/${repo}`;
    }
    return host;
  } catch {
    return url;
  }
}

function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((voice) => /en-US/i.test(voice.lang) && /natural|google|samantha|aria|jenny/i.test(voice.name)) ??
    voices.find((voice) => /^en/i.test(voice.lang)) ??
    null
  );
}

export function ScenePreview({
  project,
  scenes,
  jump,
}: {
  project: PreviewProject;
  scenes: PreviewScene[];
  jump?: { scene: number; nonce: number } | null;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const spokenRef = useRef(-1);
  const speakingRef = useRef(false);
  const holdRef = useRef(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [scale, setScale] = useState(0);
  const [info, setInfo] = useState<TemplateInfo | null>(null);
  const [frameReady, setFrameReady] = useState(false);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [voice, setVoice] = useState(true);
  const [captions, setCaptions] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const speechSupported = useSyncExternalStore(
    subscribeNothing,
    () => "speechSynthesis" in window,
    () => true,
  );

  const board = useMemo(
    () => ({
      name: project.title,
      host: hostOf(project.url),
      colors: project.brandColors,
      ogImage: project.ogImage,
      tagline: (scenes[0]?.visualPrompt ?? "").split("\n")[1] ?? "",
      scenes: scenes.map((scene) => ({
        title: scene.title,
        onScreen: scene.visualPrompt,
        script: scene.voiceoverScript,
      })),
    }),
    [project.title, project.url, project.brandColors, project.ogImage, scenes],
  );
  const boardKey = JSON.stringify(board);

  const template = useCallback(
    () => frameRef.current?.contentWindow as TemplateWindow | null | undefined,
    [],
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    speakingRef.current = false;
  }, []);

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(entry.contentRect.width / STAGE_W);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!frameReady) return;
    const win = template();
    if (!win?.__load) return;
    let cancelled = false;
    void traced(
      "preview.render",
      "ui.render",
      { projectId: project._id, scenes: board.scenes.length },
      async () => {
        const next = await win.__load!(JSON.parse(boardKey));
        if (cancelled) return;
        setInfo(next);
        const at = Math.min(timeRef.current, Math.max(0, next.duration - 0.05));
        timeRef.current = at;
        win.__seek?.(at);
        setTime(at);
        setError(null);
      },
    ).catch((err) => {
      if (!cancelled) setError("The preview could not render this storyboard.");
      reportError(err, { where: "preview.render" });
    });
    return () => {
      cancelled = true;
    };
  }, [frameReady, boardKey, template, project._id, board.scenes.length]);

  const sceneAt = useCallback(
    (t: number) => {
      if (!info) return 0;
      const index = info.scenes.findIndex(
        (scene) => t >= scene.start && t < scene.start + scene.duration,
      );
      return index < 0 ? info.scenes.length - 1 : index;
    },
    [info],
  );

  const speak = useCallback(
    (index: number) => {
      if (!("speechSynthesis" in window)) return;
      const script = scenes[index]?.voiceoverScript;
      if (!script) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      const chosen = pickVoice();
      if (chosen) utterance.voice = chosen;
      utterance.lang = chosen?.lang ?? "en-US";
      utterance.rate = 1.02;
      utterance.onend = () => {
        speakingRef.current = false;
      };
      utterance.onerror = (event) => {
        speakingRef.current = false;
        if (event.error !== "interrupted" && event.error !== "canceled") {
          breadcrumb("preview", "speech synthesis error", { error: event.error });
        }
      };
      utteranceRef.current = utterance;
      speakingRef.current = true;
      window.speechSynthesis.speak(utterance);
    },
    [scenes],
  );

  const seekTo = useCallback(
    (t: number, keepVoice = false) => {
      if (!info) return;
      const at = Math.min(Math.max(0, t), info.duration - 0.05);
      timeRef.current = at;
      holdRef.current = 0;
      const index = sceneAt(at);
      const speechAt = info.scenes[index].start + (info.speech[index] ?? 1);
      if (!keepVoice) {
        stopSpeech();
        spokenRef.current = at > speechAt + 0.25 ? index : index - 1;
      }
      template()?.__seek?.(at);
      setTime(at);
      setEnded(false);
    },
    [info, sceneAt, stopSpeech, template],
  );

  useEffect(() => {
    if (!playing || !info) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let next = timeRef.current + dt;
      const index = sceneAt(timeRef.current);
      const scene = info.scenes[index];
      const speechAt = scene.start + (info.speech[index] ?? 1);
      if (voice && speechSupported && spokenRef.current < index && next >= speechAt) {
        spokenRef.current = index;
        speak(index);
      }
      const end = scene.start + scene.duration - 0.04;
      if (voice && speakingRef.current && spokenRef.current === index && next >= end) {
        holdRef.current += dt;
        next = end;
        if (holdRef.current > HOLD_LIMIT) {
          stopSpeech();
        }
      } else if (next < end) {
        holdRef.current = 0;
      }
      if (next >= info.duration - 0.02) {
        timeRef.current = info.duration - 0.02;
        template()?.__seek?.(timeRef.current);
        setTime(timeRef.current);
        setPlaying(false);
        setEnded(true);
        breadcrumb("preview", "preview finished", { projectId: project._id });
        return;
      }
      timeRef.current = next;
      template()?.__seek?.(next);
      setTime(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, info, voice, speechSupported, sceneAt, speak, stopSpeech, template, project._id]);

  const play = useCallback(
    (from?: number) => {
      if (!info) return;
      setStarted(true);
      if (from !== undefined) {
        seekTo(from);
      } else if (ended) {
        seekTo(0);
      }
      if (voice && speechSupported) {
        window.speechSynthesis.resume();
      }
      setPlaying(true);
      breadcrumb("preview", "preview play", {
        projectId: project._id,
        at: Math.round((from ?? timeRef.current) * 10) / 10,
        voice,
      });
    },
    [info, ended, seekTo, voice, speechSupported, project._id],
  );

  useEffect(() => {
    if (!jump || !info) return;
    const scene = info.scenes[jump.scene];
    if (!scene) return;
    const frame = requestAnimationFrame(() => {
      breadcrumb("preview", "scene rerun", { projectId: project._id, scene: jump.scene + 1 });
      play(scene.start);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump?.nonce, info]);

  function toggle() {
    if (playing) {
      setPlaying(false);
      stopSpeech();
      const index = sceneAt(timeRef.current);
      spokenRef.current = index;
      breadcrumb("preview", "preview pause", { projectId: project._id });
      return;
    }
    play();
  }

  function onScrub(event: ReactPointerEvent<HTMLDivElement>) {
    const bar = scrubRef.current;
    if (!bar || !info) return;
    const rect = bar.getBoundingClientRect();
    setStarted(true);
    seekTo(((event.clientX - rect.left) / rect.width) * info.duration);
  }

  const total = info?.duration ?? 0;
  const index = sceneAt(time);
  const cue = info?.cues.find(
    (item) => time >= item.start - 0.05 && time <= item.end + 0.35,
  );
  const progress = total > 0 ? Math.min(1, time / total) : 0;

  return (
    <div
      className="overflow-hidden rounded-[28px] bg-ink p-2 text-white shadow-media ring-1 ring-black/[0.06] sm:p-2.5"
      data-preview-scene={index}
      data-preview-playing={playing ? "true" : "false"}
    >
      <div
        ref={boxRef}
        className="group/player relative aspect-video overflow-hidden rounded-[20px] bg-black"
      >
        <iframe
          ref={frameRef}
          src="/reels/storyboard.html"
          title={`${project.title} storyboard preview`}
          tabIndex={-1}
          aria-hidden
          onLoad={() => setFrameReady(true)}
          className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
          style={{
            width: STAGE_W,
            height: 720,
            transform: `scale(${scale})`,
            visibility: scale > 0 && info ? "visible" : "hidden",
          }}
        />
        {!info ? (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-[14px] text-white/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Rendering the preview…
          </div>
        ) : null}

        <span className="pointer-events-none absolute left-3 top-3 hidden items-center gap-2 rounded-full bg-[#131316]/70 px-3 py-1.5 text-[13px] font-medium text-white backdrop-blur-md sm:inline-flex sm:left-4 sm:top-4">
          <span className="font-mono text-white/60">0{index + 1}</span>
          {sceneLabel(scenes[index]?.title ?? "")}
        </span>

        {info && !playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={ended ? "Replay the preview" : started ? "Resume the preview" : "Play the preview"}
            className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/20"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink shadow-media transition-transform duration-200 hover:scale-105 sm:h-20 sm:w-20">
              {ended ? (
                <RotateCcw className="h-7 w-7" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
              )}
            </span>
          </button>
        ) : info ? (
          <button type="button" onClick={toggle} aria-label="Pause the preview" className="absolute inset-0" />
        ) : null}

        {captions && cue && started ? (
          <p
            aria-live="polite"
            className="pointer-events-none absolute inset-x-4 bottom-4 mx-auto hidden w-fit max-w-[90%] text-balance rounded-[12px] bg-[#131316]/75 px-4 py-2 text-center text-[15px] font-medium leading-6 text-white backdrop-blur-sm sm:block md:text-[17px]"
          >
            {cue.text}
          </p>
        ) : null}
      </div>

      {captions && started ? (
        <p className="min-h-[48px] px-3 pt-3 text-[14px] leading-6 text-white/85 sm:hidden" aria-hidden>
          {cue?.text ?? ""}
        </p>
      ) : null}

      {error ? <p className="px-3 pt-3 text-[13px] text-[#ffb4a6]">{error}</p> : null}

      <div className="flex items-center gap-3 px-2 pb-1 pt-3 sm:px-3">
        <button
          type="button"
          onClick={toggle}
          disabled={!info}
          aria-label={playing ? "Pause" : ended ? "Replay" : "Play"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
        >
          {playing ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : ended ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>
        <span className="shrink-0 whitespace-nowrap font-mono text-[12px] tabular-nums text-white/70">
          {clock(time)} / {clock(total)}
        </span>
        <div
          ref={scrubRef}
          role="slider"
          tabIndex={0}
          aria-label="Seek the preview"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(time)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            onScrub(event);
          }}
          onPointerMove={(event) => {
            if (event.buttons === 1) onScrub(event);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") seekTo(time + 2);
            if (event.key === "ArrowLeft") seekTo(time - 2);
          }}
          className="group/scrub relative flex h-8 flex-1 cursor-pointer items-center gap-1"
        >
          {(info?.scenes ?? [{ start: 0, duration: 1 }]).map((scene, i) => {
            const fill = Math.min(1, Math.max(0, (time - scene.start) / scene.duration));
            return (
              <span
                key={i}
                className="relative h-1.5 overflow-hidden rounded-full bg-white/15 transition-[height] group-hover/scrub:h-2"
                style={{ flexGrow: scene.duration, flexBasis: 0 }}
              >
                <span className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${fill * 100}%` }} />
              </span>
            );
          })}
          <span
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow transition-opacity group-hover/scrub:opacity-100"
            style={{ left: `${progress * 100}%` }}
          />
        </div>
        <button
          type="button"
          onClick={() => setCaptions((value) => !value)}
          aria-pressed={captions}
          aria-label="Toggle captions"
          className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors sm:flex ${
            captions ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
          }`}
        >
          <Captions className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setVoice((value) => !value);
            if (voice) stopSpeech();
          }}
          aria-pressed={!voice}
          aria-label={voice ? "Mute the voice" : "Unmute the voice"}
          disabled={!speechSupported}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          {voice && speechSupported ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 px-2 pb-2 pt-2 sm:gap-3 sm:px-3 sm:pb-3">
        {scenes.map((scene, sceneIndex) => {
          const span = info?.scenes[sceneIndex];
          const active = sceneIndex === index;
          const fill = span ? Math.min(1, Math.max(0, (time - span.start) / span.duration)) : 0;
          return (
            <button
              key={scene._id}
              type="button"
              onClick={() => {
                if (!span) return;
                setStarted(true);
                if (playing) play(span.start);
                else seekTo(span.start);
              }}
              aria-label={`Scene ${sceneIndex + 1}: ${scene.title}`}
              aria-current={active}
              className={`flex min-w-0 flex-col gap-1.5 rounded-[14px] p-2 text-left transition-colors ${
                active ? "bg-white/10" : "hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-[12px] text-white/50">0{sceneIndex + 1}</span>
                <span className="truncate text-[13px] text-white/90">{sceneLabel(scene.title)}</span>
              </span>
              <span className="h-0.5 overflow-hidden rounded-full bg-white/15">
                <span className="block h-full bg-white" style={{ width: `${fill * 100}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-white/[0.08] px-3 pb-2 pt-3 text-[12px] leading-[1.5] text-white/60">
        Live preview: HTML scenes rendered in your browser
        {speechSupported ? ", voiced by your browser's speech synthesis" : " (this browser has no speech synthesis, so captions only)"}
        . The MP4 comes from the built-in renderer.
      </div>
    </div>
  );
}
