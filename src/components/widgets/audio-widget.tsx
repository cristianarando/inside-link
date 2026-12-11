"use client";

import React, { useRef, useState } from "react";
import {
  Disc3,
  ExternalLink,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { parseAudioSource, type ProWidgetsConfig } from "@/lib/pro-widgets";
import { cn } from "@/lib/utils";

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface AudioWidgetProps {
  config: ProWidgetsConfig["audio"];
  className?: string;
}

export function AudioWidget({ config, className }: AudioWidgetProps) {
  const parsed = parseAudioSource(config.sourceUrl);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [coverFailed, setCoverFailed] = useState(false);
  const [embedLoaded, setEmbedLoaded] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  if (!config.enabled || !parsed) {
    return null;
  }

  const title = config.title?.trim() || "Ambient Audio";
  const artist = config.artist?.trim() || null;

  if (parsed.kind === "spotify" || parsed.kind === "soundcloud") {
    return (
      <article
        aria-label={`Audio player: ${title}`}
        className={cn(
          "il-themed-card relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {config.coverUrl && !coverFailed ? (
              <img
                src={config.coverUrl}
                alt={title}
                onError={() => setCoverFailed(true)}
                className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover"
              />
            ) : (
              <span className="il-icon-box flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(var(--il-accent-rgb),0.35)] text-[var(--il-accent)]">
                <Music className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="il-accent-pill rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                  {parsed.label}
                </span>
              </div>
              <h3 className="il-text-primary mt-1 truncate text-sm font-semibold">
                {title}
              </h3>
              {artist ? (
                <p className="il-text-muted truncate text-xs">{artist}</p>
              ) : null}
            </div>
          </div>

          <a
            href={parsed.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="il-chip-idle inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition hover:border-[var(--il-accent)]"
            aria-label={`Open ${title} on ${parsed.label}`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {embedLoaded ? (
          <iframe
            src={parsed.embedUrl}
            title={title}
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            className="h-38 w-full rounded-xl border border-white/10 bg-black/40"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEmbedLoaded(true)}
            className="il-accent-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Load {parsed.label} Player (Opt-in)</span>
          </button>
        )}
      </article>
    );
  }

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError(null);
    try {
      if (el.paused) {
        await el.play();
      } else {
        el.pause();
      }
    } catch {
      setAudioError("Could not start audio playback in this browser.");
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    const nextTime = Number(e.target.value);
    if (!el || !Number.isFinite(nextTime)) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPct =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <article
      aria-label={`Audio player: ${title}`}
      className={cn(
        "il-themed-card relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4",
        className,
      )}
    >
      <audio
        ref={audioRef}
        src={parsed.audioUrl}
        preload="none"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setAudioError("Audio stream unavailable.");
        }}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {config.coverUrl && !coverFailed ? (
            <img
              src={config.coverUrl}
              alt={title}
              onError={() => setCoverFailed(true)}
              className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover"
            />
          ) : (
            <span className="il-icon-box flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(var(--il-accent-rgb),0.35)] text-[var(--il-accent)]">
              <Disc3
                className={cn(
                  "h-5 w-5",
                  isPlaying && "animate-spin motion-reduce:animate-none",
                )}
              />
            </span>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="il-accent-pill rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                {isPlaying ? "Playing" : "Now Ready"} · {parsed.format}
              </span>

              {/* 5-bar CSS Equalizer */}
              <span
                className="inline-flex h-3.5 items-end gap-0.5"
                aria-hidden="true"
              >
                {[45, 85, 60, 95, 50].map((heightPct, idx) => (
                  <span
                    key={idx}
                    style={{
                      height: isPlaying ? `${heightPct}%` : "25%",
                      animationDelay: `${idx * 120}ms`,
                    }}
                    className={cn(
                      "w-0.5 rounded-full bg-[var(--il-accent)] transition-all duration-200",
                      isPlaying && "animate-pulse motion-reduce:animate-none",
                    )}
                  />
                ))}
              </span>
            </div>
            <h3 className="il-text-primary mt-1 truncate text-sm font-semibold">
              {title}
            </h3>
            {artist ? (
              <p className="il-text-muted truncate text-xs">{artist}</p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            className="il-chip-idle inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition hover:border-[var(--il-accent)]"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
            className="il-accent-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl shadow-sm transition hover:brightness-110"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.5}
          value={duration > 0 ? currentTime : 0}
          onChange={handleSeek}
          disabled={duration <= 0}
          aria-label="Audio seek slider"
          style={{
            background: `linear-gradient(to right, var(--il-accent) ${progressPct}%, rgba(128,128,128,0.22) ${progressPct}%)`,
          }}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[var(--il-accent)] disabled:cursor-default"
        />
        <div className="il-text-subtle flex items-center justify-between font-mono text-[10px]">
          <span>{formatAudioTime(currentTime)}</span>
          {audioError ? (
            <span className="text-rose-400">{audioError}</span>
          ) : (
            <span>{duration > 0 ? formatAudioTime(duration) : "Opt-in"}</span>
          )}
        </div>
      </div>
    </article>
  );
}
