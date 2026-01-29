"use client";

import { useRef, useEffect } from "react";
import {
  trackVideoPlay,
  trackVideoPause,
  trackVideoComplete,
} from "@/lib/analytics";

interface TrackedVideoProps {
  src: string;
  title: string;
  location: string;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
  poster?: string;
}

/**
 * TrackedVideo Component
 *
 * A video component that automatically tracks play, pause, and completion events
 */
export function TrackedVideo({
  src,
  title,
  location,
  className,
  controls = true,
  autoPlay = false,
  loop = false,
  muted = false,
  poster,
}: TrackedVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasTrackedPlay = useRef(false);
  const hasTrackedComplete = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlay = () => {
      if (!hasTrackedPlay.current) {
        trackVideoPlay(title, location, {
          video_src: src,
          auto_play: autoPlay,
        });
        hasTrackedPlay.current = true;
      }
    };

    const handlePause = () => {
      if (video.currentTime > 0 && !video.ended) {
        trackVideoPause(title, video.currentTime, {
          video_src: src,
          duration: video.duration,
          progress_percentage: (video.currentTime / video.duration) * 100,
        });
      }
    };

    const handleEnded = () => {
      if (!hasTrackedComplete.current) {
        trackVideoComplete(title, video.duration, {
          video_src: src,
        });
        hasTrackedComplete.current = true;
      }
    };

    // Add event listeners
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    // Cleanup
    return () => {
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
    };
  }, [src, title, location, autoPlay]);

  return (
    <video
      ref={videoRef}
      src={src}
      className={className}
      controls={controls}
      autoPlay={autoPlay}
      loop={loop}
      muted={muted}
      poster={poster}
    />
  );
}
