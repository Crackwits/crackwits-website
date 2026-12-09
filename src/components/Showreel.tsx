"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The home page showreel: plays muted on load, with a play/pause button and a sound button.
 *
 * Safari only autoplays a video that is muted when it decides, and React does not write the `muted`
 * attribute into server-rendered HTML, so Safari refused the autoplay and left a black box. The effect
 * below mutes the element itself and starts playback by hand; if the browser still refuses (Low Power
 * Mode on iOS, for example) the play button stays available.
 */
export function Showreel({ src, label }: { src: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  /** True once the visitor pressed pause, so scrolling back to the video does not restart it. */
  const pausedByVisitor = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    const start = () => {
      if (pausedByVisitor.current || !video.paused) return;
      video.play().catch(() => setPlaying(false));
    };
    start();

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onVolume = () => setMuted(video.muted);
    video.addEventListener("play", onPlay);
    video.addEventListener("playing", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("volumechange", onVolume);
    video.addEventListener("canplay", start, { once: true });

    // Off screen the video stops, so its sound does not carry on under the rest of the page.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
        else video.pause();
      },
      { threshold: 0.1 },
    );
    observer.observe(video);

    return () => {
      observer.disconnect();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("playing", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("volumechange", onVolume);
      video.removeEventListener("canplay", start);
    };
  }, [src]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      pausedByVisitor.current = false;
      video.play().catch(() => setPlaying(false));
    } else {
      pausedByVisitor.current = true;
      video.pause();
    }
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted) {
      video.volume = 1;
      if (video.paused) {
        pausedByVisitor.current = false;
        video.play().catch(() => setPlaying(false));
      }
    }
  };

  return (
    <div className="showreel">
      <video ref={videoRef} src={src} autoPlay loop muted playsInline preload="auto" aria-label={label} />
      <div className="showreel-controls">
        <button
          type="button"
          className="showreel-control"
          aria-label={playing ? "Pause showreel" : "Play showreel"}
          onClick={togglePlay}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}
          </svg>
        </button>
        <button
          type="button"
          className="showreel-control"
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          aria-pressed={!muted}
          onClick={toggleSound}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
            {muted ? (
              <path className="showreel-control__line" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
            ) : (
              <path className="showreel-control__line" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
            )}
          </svg>
        </button>
      </div>
    </div>
  );
}
