"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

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
  const current = playable[index];

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [scenes]);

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
    if (playing) {
      void video.play();
      void audio?.play();
    }
  }, [current, playing]);

  if (!current) {
    return (
      <div className="rounded-[28px] border border-border bg-card px-6 py-16 text-center text-sm text-muted-foreground">
        the reel shows up when all three scenes have a clip.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-border bg-[#111] text-white shadow-sm">
      <div className="relative aspect-video bg-black">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          playsInline
          onEnded={() => {
            if (index < playable.length - 1) {
              setIndex((value) => value + 1);
            } else {
              setPlaying(false);
            }
          }}
        />
        <audio ref={audioRef} />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 py-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/70">
            scene {index + 1} · {current.title}
          </p>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-white">
            {current.voiceoverScript}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex gap-2">
          {playable.map((scene, sceneIndex) => (
            <button
              key={scene._id}
              type="button"
              onClick={() => {
                setIndex(sceneIndex);
                setPlaying(false);
              }}
              className={`h-2.5 w-8 rounded-full ${
                sceneIndex === index ? "bg-white" : "bg-white/30"
              }`}
              aria-label={`Play scene ${sceneIndex + 1}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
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
                void video.play();
                void audio?.play();
                setPlaying(true);
              }
            }}
          >
            {playing ? "pause" : "play the reel"}
          </Button>
          {current.videoUrl ? (
            <Button asChild variant="outline" className="border-white/20 bg-transparent text-white">
              <a href={current.videoUrl} download>
                download clip
              </a>
            </Button>
          ) : null}
          {current.audioUrl ? (
            <Button asChild variant="outline" className="border-white/20 bg-transparent text-white">
              <a href={current.audioUrl} download>
                download voice
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
