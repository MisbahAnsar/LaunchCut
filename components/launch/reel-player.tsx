"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Captions,
  Download,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DEMO_REELS } from "@/lib/demo-reels";

export type ReelScene = {
  _id: string;
  title: string;
  voiceoverScript: string;
  videoUrl?: string;
  audioUrl?: string;
  imageUrl?: string;
};

const FALLBACK_DURATION = 10;

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function sceneLabel(title: string) {
  if (title === "cta") return "CTA";
  const label = title.replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function carriesAudio(scene: ReelScene) {
  return Boolean(scene.videoUrl && DEMO_REELS[scene.videoUrl]);
}

export function ReelPlayer({ scenes }: { scenes: ReelScene[] }) {
  const playable = scenes.filter((scene) => scene.videoUrl);
  const signature = playable.map((scene) => scene.videoUrl).join("|");
  const videoA = useRef<HTMLVideoElement>(null);
  const videoB = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const slotScene = useRef<[number, number]>([-1, -1]);
  const scrubRef = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState(0);
  const [index, setIndex] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const [seenSignature, setSeenSignature] = useState(signature);

  if (seenSignature !== signature) {
    setSeenSignature(signature);
    setIndex(0);
    setTime(0);
    setPlaying(false);
    setEnded(false);
    setStarted(false);
    setSlot(0);
  }

  const durations = playable.map(
    (scene) =>
      DEMO_REELS[scene.videoUrl ?? ""]?.duration ??
      measured[scene.videoUrl ?? ""] ??
      FALLBACK_DURATION,
  );
  const total = durations.reduce((sum, value) => sum + value, 0);
  const offsets = durations.map((_, i) =>
    durations.slice(0, i).reduce((sum, value) => sum + value, 0),
  );
  const current = playable[index];
  const globalTime = (offsets[index] ?? 0) + time;

  const el = useCallback(
    (which: number) => (which === 0 ? videoA.current : videoB.current),
    [],
  );

  const load = useCallback(
    (which: number, sceneIndex: number) => {
      const video = el(which);
      const scene = playable[sceneIndex];
      if (!video || !scene?.videoUrl) {
        return;
      }
      if (slotScene.current[which] !== sceneIndex) {
        slotScene.current[which] = sceneIndex;
        video.src = scene.videoUrl;
        video.preload = "auto";
        video.load();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature, el],
  );

  useEffect(() => {
    slotScene.current = [-1, -1];
    load(0, 0);
    if (playable.length > 1) {
      load(1, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const syncAudio = useCallback(
    (sceneIndex: number, at: number, play: boolean) => {
      const audio = audioRef.current;
      const scene = playable[sceneIndex];
      if (!audio) {
        return;
      }
      if (!scene || carriesAudio(scene) || !scene.audioUrl) {
        audio.pause();
        return;
      }
      if (!audio.src.endsWith(scene.audioUrl)) {
        audio.src = scene.audioUrl;
      }
      audio.currentTime = at;
      if (play) {
        void audio.play().catch(() => undefined);
      } else {
        audio.pause();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature],
  );

  const goTo = useCallback(
    (sceneIndex: number, at: number, play: boolean) => {
      const target =
        slotScene.current[0] === sceneIndex
          ? 0
          : slotScene.current[1] === sceneIndex
            ? 1
            : slot;
      const other = target === 0 ? 1 : 0;
      load(target, sceneIndex);
      const video = el(target);
      const previous = el(other);
      if (!video) {
        return;
      }
      const start = () => {
        video.currentTime = at;
        if (play) {
          setLoading(true);
          void video
            .play()
            .then(() => setError(null))
            .catch(() => {
              setPlaying(false);
              setError(
                "The browser blocked playback. Press play to try again.",
              );
            })
            .finally(() => setLoading(false));
        } else {
          video.pause();
        }
      };
      if (video.readyState >= 1) {
        start();
      } else {
        video.addEventListener("loadedmetadata", start, { once: true });
      }
      if (target !== slot) {
        previous?.pause();
      }
      setSlot(target);
      setIndex(sceneIndex);
      setTime(at);
      setPlaying(play);
      setEnded(false);
      syncAudio(sceneIndex, at, play);
      if (sceneIndex + 1 < playable.length) {
        window.setTimeout(() => load(other, sceneIndex + 1), 400);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slot, signature, load, el, syncAudio],
  );

  useEffect(() => {
    if (!playing) {
      return;
    }
    let frame = 0;
    const tick = () => {
      const video = el(slot);
      if (video && !video.paused) {
        setTime(video.currentTime);
        const audio = audioRef.current;
        if (
          audio &&
          !audio.paused &&
          Math.abs(audio.currentTime - video.currentTime) > 0.25
        ) {
          audio.currentTime = video.currentTime;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, slot, el]);

  useEffect(() => {
    [videoA.current, videoB.current].forEach((video) => {
      if (video) {
        video.muted = muted || !(current && carriesAudio(current));
      }
    });
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted, current, slot]);

  if (!current) {
    return (
      <div className="rounded-[24px] border border-dashed border-line bg-white px-6 py-16 text-center text-[14px] text-ink-muted">
        The reel shows up once all three scenes have a clip.
      </div>
    );
  }

  function toggle() {
    const video = el(slot);
    if (!video) {
      return;
    }
    setStarted(true);
    if (playing) {
      video.pause();
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    if (ended) {
      goTo(0, 0, true);
      return;
    }
    goTo(index, video.currentTime, true);
  }

  function seekTo(fraction: number) {
    const target = Math.min(total - 0.05, Math.max(0, fraction * total));
    let sceneIndex = offsets.findIndex(
      (offset, i) => target >= offset && target < offset + durations[i],
    );
    if (sceneIndex < 0) {
      sceneIndex = playable.length - 1;
    }
    setStarted(true);
    goTo(sceneIndex, target - offsets[sceneIndex], playing);
  }

  function onScrub(event: ReactPointerEvent<HTMLDivElement>) {
    const bar = scrubRef.current;
    if (!bar) {
      return;
    }
    const rect = bar.getBoundingClientRect();
    seekTo((event.clientX - rect.left) / rect.width);
  }

  function onEnded(which: number) {
    if (which !== slot) {
      return;
    }
    if (index < playable.length - 1) {
      goTo(index + 1, 0, true);
    } else {
      setPlaying(false);
      setEnded(true);
      setTime(durations[index]);
    }
  }

  const cues = DEMO_REELS[current.videoUrl ?? ""]?.cues;
  const cue = cues
    ? cues.find((item) => time >= item.start - 0.05 && time <= item.end + 0.35)
    : { text: current.voiceoverScript };
  const progress = total > 0 ? Math.min(1, globalTime / total) : 0;

  return (
    <div
      className="overflow-hidden rounded-[28px] bg-ink p-2 text-white shadow-media ring-1 ring-black/[0.06] sm:p-2.5"
      data-reel-scene={index}
      data-reel-playing={playing ? "true" : "false"}
    >
      <div className="group/player relative aspect-video overflow-hidden rounded-[20px] bg-black">
        {[0, 1].map((which) => (
          <video
            key={which}
            ref={which === 0 ? videoA : videoB}
            poster={which === 0 ? playable[0]?.imageUrl : undefined}
            playsInline
            preload="metadata"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              slot === which ? "opacity-100" : "opacity-0"
            }`}
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              const src = playable[slotScene.current[which]]?.videoUrl;
              if (src && Number.isFinite(video.duration) && !DEMO_REELS[src]) {
                setMeasured((value) =>
                  value[src] === video.duration
                    ? value
                    : { ...value, [src]: video.duration },
                );
              }
            }}
            onWaiting={() => slot === which && playing && setLoading(true)}
            onPlaying={() => slot === which && setLoading(false)}
            onError={() =>
              slot === which &&
              setError("This clip could not load. Try another scene.")
            }
            onEnded={() => onEnded(which)}
          />
        ))}
        <audio ref={audioRef} preload="auto" />

        {!started ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={playable[0]?.imageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}

        <span className="pointer-events-none absolute left-3 top-3 hidden items-center sm:inline-flex gap-2 rounded-full bg-[#131316]/70 px-3 py-1.5 text-[13px] font-medium text-white backdrop-blur-md sm:left-4 sm:top-4">
          <span className="font-mono text-white/60">0{index + 1}</span>
          {sceneLabel(current.title)}
        </span>

        {!playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={
              ended
                ? "Replay the reel"
                : started
                  ? "Resume the reel"
                  : "Play the reel"
            }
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
        ) : (
          <button
            type="button"
            onClick={toggle}
            aria-label="Pause the reel"
            className="absolute inset-0"
          />
        )}

        {loading && playing ? (
          <span className="pointer-events-none absolute right-4 top-4 h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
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
        <p
          className="min-h-[48px] px-3 pt-3 text-[14px] leading-6 text-white/85 sm:hidden"
          aria-hidden
        >
          {cue?.text ?? ""}
        </p>
      ) : null}

      {error ? (
        <p className="px-3 pt-3 text-[13px] text-[#ffb4a6]">{error}</p>
      ) : null}

      <div className="flex items-center gap-3 px-2 pb-1 pt-3 sm:px-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : ended ? "Replay" : "Play"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform hover:scale-105 active:scale-95"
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
          {clock(globalTime)} / {clock(total)}
        </span>
        <div
          ref={scrubRef}
          role="slider"
          tabIndex={0}
          aria-label="Seek the reel"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(globalTime)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            onScrub(event);
          }}
          onPointerMove={(event) => {
            if (event.buttons === 1) {
              onScrub(event);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") seekTo((globalTime + 2) / total);
            if (event.key === "ArrowLeft") seekTo((globalTime - 2) / total);
          }}
          className="group/scrub relative flex h-8 flex-1 cursor-pointer items-center gap-1"
        >
          {durations.map((duration, i) => {
            const fill = Math.min(
              1,
              Math.max(0, (globalTime - offsets[i]) / duration),
            );
            return (
              <span
                key={playable[i]._id}
                className="relative h-1.5 overflow-hidden rounded-full bg-white/15 transition-[height] group-hover/scrub:h-2"
                style={{ flexGrow: duration, flexBasis: 0 }}
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-white"
                  style={{ width: `${fill * 100}%` }}
                />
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
            captions
              ? "bg-white/15 text-white"
              : "text-white/55 hover:text-white"
          }`}
        >
          <Captions className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setMuted((value) => !value)}
          aria-pressed={muted}
          aria-label={muted ? "Unmute" : "Mute"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
        >
          {muted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 px-2 pb-2 pt-2 sm:gap-3 sm:px-3 sm:pb-3">
        {playable.map((scene, sceneIndex) => {
          const active = sceneIndex === index;
          const fill = active
            ? Math.min(1, time / durations[sceneIndex])
            : sceneIndex < index
              ? 1
              : 0;
          return (
            <button
              key={scene._id}
              type="button"
              onClick={() => {
                setStarted(true);
                goTo(sceneIndex, 0, playing);
              }}
              aria-label={`Scene ${sceneIndex + 1}: ${scene.title}`}
              aria-current={active}
              className={`group/thumb flex min-w-0 items-center gap-3 rounded-[14px] p-1.5 text-left transition-colors ${
                active ? "bg-white/10" : "hover:bg-white/[0.06]"
              }`}
            >
              <span
                className={`relative aspect-video w-full shrink-0 overflow-hidden rounded-[10px] ring-1 sm:w-24 ${
                  active ? "ring-white/70" : "ring-white/10"
                }`}
              >
                {scene.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={scene.imageUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/20">
                  <span
                    className="block h-full bg-white"
                    style={{ width: `${fill * 100}%` }}
                  />
                </span>
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block font-mono text-[12px] text-white/50">
                  0{sceneIndex + 1}
                </span>
                <span className="block truncate text-[13px] text-white/90">
                  {sceneLabel(scene.title)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] px-3 pb-2 pt-3 text-[12px] text-white/60">
        <span>
          {carriesAudio(current)
            ? "Pre-rendered sample reel · motion graphics + local TTS voiceover"
            : "Rendered clips with the voiceover track played alongside"}
        </span>
        <span className="flex items-center gap-1.5">
          {current.videoUrl ? (
            <a
              href={current.videoUrl}
              download
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 text-white/80 transition-colors hover:border-white/40 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> Clip
            </a>
          ) : null}
          {current.audioUrl ? (
            <a
              href={current.audioUrl}
              download
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 px-3 text-white/80 transition-colors hover:border-white/40 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> Voice
            </a>
          ) : null}
        </span>
      </div>
    </div>
  );
}
