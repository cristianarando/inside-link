"use client";

import React, { useEffect, useRef } from "react";
import type { AmbientParticleMode } from "@/lib/themes";
import { cn } from "@/lib/utils";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
}

export interface AmbientParticlesCanvasProps {
  mode: AmbientParticleMode;
  accentRgb: string;
  accentHex: string;
  isLight?: boolean;
  previewContained?: boolean;
  className?: string;
}

function createParticle(
  mode: AmbientParticleMode,
  width: number,
  height: number,
): Particle {
  if (mode === "embers") {
    return {
      x: Math.random() * width,
      y: height + Math.random() * height * 0.2,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.4 + Math.random() * 0.9),
      size: 1.3 + Math.random() * 2.2,
      alpha: 0.28 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      speed: 0.025 + Math.random() * 0.025,
    };
  }
  if (mode === "snow") {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 0.35 + Math.random() * 0.75,
      size: 1.2 + Math.random() * 2.3,
      alpha: 0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.02,
    };
  }
  if (mode === "matrix") {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 1.4 + Math.random() * 2.1,
      size: 1.5 + Math.random() * 1.2,
      alpha: 0.3 + Math.random() * 0.55,
      phase: 8 + Math.random() * 18,
      speed: 0.02,
    };
  }
  // starfield
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.08,
    vy: (Math.random() - 0.5) * 0.08,
    size: 0.9 + Math.random() * 1.8,
    alpha: 0.2 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    speed: 0.02 + Math.random() * 0.03,
  };
}

export function AmbientParticlesCanvas({
  mode,
  accentRgb,
  accentHex,
  isLight = false,
  previewContained = false,
  className = "",
}: AmbientParticlesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mode === "none") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    if (motionQuery?.matches) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let width = 0;
    let height = 0;
    const particleCount = previewContained ? 22 : 40;
    let particles: Particle[] = [];
    let rafId = 0;
    let paused = typeof document !== "undefined" ? document.hidden : false;

    const measure = () => {
      const parent = canvas.parentElement;
      const rect =
        previewContained && parent
          ? parent.getBoundingClientRect()
          : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(120, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        particles = Array.from({ length: particleCount }, () => {
          const p = createParticle(mode, width, height);
          if (mode === "embers") p.y = Math.random() * height;
          return p;
        });
      }
    };

    const drawFrame = () => {
      if (paused) return;
      ctx.clearRect(0, 0, width, height);
      const baseAlphaScale = isLight ? 0.55 : 0.85;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        p.phase += p.speed;

        if (mode === "embers") {
          p.x += p.vx + Math.sin(p.phase) * 0.25;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          const glow =
            p.alpha * (0.65 + 0.35 * Math.sin(p.phase)) * baseAlphaScale;
          ctx.fillStyle = `rgba(${accentRgb}, ${glow.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === "snow") {
          p.x += p.vx + Math.sin(p.phase) * 0.2;
          p.y += p.vy;
          if (p.y > height + 12) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          const snowColor = isLight ? "71, 85, 105" : "248, 250, 252";
          ctx.fillStyle = `rgba(${snowColor}, ${(p.alpha * baseAlphaScale).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === "matrix") {
          p.y += p.vy;
          if (p.y - p.phase > height) {
            p.y = -8;
            p.x = Math.random() * width;
          }
          const tailGrad = ctx.createLinearGradient(
            p.x,
            p.y - p.phase,
            p.x,
            p.y,
          );
          tailGrad.addColorStop(0, `rgba(${accentRgb}, 0)`);
          tailGrad.addColorStop(
            1,
            `rgba(${accentRgb}, ${(p.alpha * baseAlphaScale).toFixed(3)})`,
          );
          ctx.fillStyle = tailGrad;
          ctx.fillRect(p.x, p.y - p.phase, p.size, p.phase);
          ctx.fillStyle = accentHex;
          ctx.fillRect(p.x, p.y, p.size, 2);
        } else {
          // starfield
          p.x = (p.x + p.vx + width) % width;
          p.y = (p.y + p.vy + height) % height;
          const twinkle =
            p.alpha * (0.45 + 0.55 * Math.sin(p.phase)) * baseAlphaScale;
          ctx.fillStyle = `rgba(${accentRgb}, ${twinkle.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleReducedChange = () => {
      if (motionQuery?.matches) {
        window.cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      }
    };

    measure();
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery?.addEventListener("change", handleReducedChange);
    if (!paused) {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery?.removeEventListener("change", handleReducedChange);
    };
  }, [mode, accentRgb, accentHex, isLight, previewContained]);

  if (mode === "none") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        previewContained
          ? "pointer-events-none absolute inset-0 z-0 h-full w-full"
          : "pointer-events-none fixed inset-0 z-0 h-full w-full",
        className,
      )}
    />
  );
}
