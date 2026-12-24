"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, RotateCcw } from "lucide-react";

export type ReelScene = {
  _id: string;
  title: string;
  voiceoverScript: string;
  videoUrl?: string;
  audioUrl?: string;
  imageUrl?: string;
};

export function ReelPlayer({ scenes }: { scenes: ReelScene[] }) {
  const playable = scenes.filter((scene) => scene.videoUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const current = playable[index];

  const [seenScenes, setSeenScenes] = useState(scenes);
  if (seenScenes !== scenes) {
    setSeenScenes(scenes);
    setIndex(0);
    setPlaying(false);
    setProgress(0);
  }

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !current) {
      return;
    }
    video.src = current.videoUrl ?? "";
    if (audio) {
      audio.src = current.audioUrl ?? "";
    }
    setProgress(0);
    if (playing) {
      void video.play().catch(() => setPlaying(false));
      void audio?.play().catch(() => undefined);
    }
  }, [current, playing]);

  if (!current) {
    return (
      <div className="rounded-[22px] border border-black/[0.06] bg-white px-6 py-16 text-center text-sm text-muted-foreground">
        the reel shows up when all three scenes have a clip.
      </div>
    );
  }

  function toggle() {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video) {
      return;
    }
    if (playing) {
      video.pause();
      audio?.pause();
      setPlaying(false);
    } else {
      if (video.ended) {
        video.currentTime = 0;
      }
      void video.play().catch(() => undefined);
      void audio?.play().catch(() => undefined);
      setPlaying(true);
    }
  }

  function selectScene(sceneIndex: number) {
    setIndex(sceneIndex);
    setPlaying(false);
    setProgress(0);
  }

  return (
    <div className="shadow-lift overflow-hidden rounded-[26px] bg-[#0e0d0c] p-2.5 text-white sm:p-3">
      <div className="relative aspect-video overflow-hidden rounded-[18px] bg-black">
        <video
          ref={videoRef}
          poster={current.imageUrl}
          className="h-full w-full object-cover"
          playsInline
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            if (video.duration > 0) {
              setProgress(video.currentTime / video.duration);
            }
          }}
          onEnded={() => {
            if (index < playable.length - 1) {
              setIndex((value) => value + 1);
            } else {
              setPlaying(false);
              setProgress(0);
            }
          }}
        />
        <audio ref={audioRef} />

        {!playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={`Play scene ${index + 1}: ${current.title}`}
            className="group absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/20"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_20px_40px_-16px_rgba(0,0,0,0.6)] transition-transform group-hover:scale-105">
              <Play className="ml-1 h-6 w-6 fill-current" />
            </span>
          </button>
        ) : null}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-5 pt-16 sm:block">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/65">
            scene 0{index + 1} / 0{playable.length} · {current.title}
          </p>
          <p className="mt-1.5 max-w-2xl text-balance text-[14px] leading-6 text-white sm:text-[15px]">
            {current.voiceoverScript}
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div
            className="h-full bg-white/90 transition-[width] duration-200"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>

      <div className="px-2 pt-3 sm:hidden">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/55">
          scene 0{index + 1} / 0{playable.length} · {current.title}
        </p>
        <p className="mt-1 text-[13px] leading-5 text-white/90">{current.voiceoverScript}</p>
      </div>

      <div className="flex flex-col gap-3 px-1.5 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          {playable.map((scene, sceneIndex) => (
            <button
              key={scene._id}
              type="button"
              onClick={() => selectScene(sceneIndex)}
              aria-label={`Show scene ${sceneIndex + 1}: ${scene.title}`}
              className={`relative aspect-video w-20 overflow-hidden rounded-[10px] ring-2 ring-offset-2 ring-offset-[#0e0d0c] transition-all sm:w-24 ${
                sceneIndex === index
                  ? "ring-white"
                  : "opacity-55 ring-transparent hover:opacity-90"
              }`}
            >
              {scene.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={scene.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-white/10 text-[10px] text-white/60">
                  0{sceneIndex + 1}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3 text-left text-[9px] uppercase tracking-[0.14em] text-white/90">
                0{sceneIndex + 1}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            {playing ? (
              <>
                <Pause className="h-4 w-4 fill-current" /> pause
              </>
            ) : progress > 0 && progress < 1 ? (
              <>
                <Play className="h-4 w-4 fill-current" /> resume
              </>
            ) : progress >= 1 ? (
              <>
                <RotateCcw className="h-4 w-4" /> replay
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" /> play the reel
              </>
            )}
          </button>
          {current.videoUrl ? (
            <a
              href={current.videoUrl}
              download
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-white/80 transition-colors hover:border-white/35 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> clip
            </a>
          ) : null}
          {current.audioUrl ? (
            <a
              href={current.audioUrl}
              download
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-[13px] text-white/80 transition-colors hover:border-white/35 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> voice
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
