"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The home page showreel: plays muted on load, with a sound button.
 *
 * The effect mutes the element and starts playback by hand, for browsers that skip the `autoplay`
 * attribute. If the browser still refuses (Low Power Mode on iOS, for example) the sound button
 * also starts it.
 */
export function Showreel({ src, label }: { src: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    const start = () => {
      if (video.paused) video.play().catch(() => {});
    };
    start();

    const onVolume = () => setMuted(video.muted);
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
      video.removeEventListener("volumechange", onVolume);
      video.removeEventListener("canplay", start);
    };
  }, [src]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted) {
      video.volume = 1;
      if (video.paused) video.play().catch(() => {});
    }
  };

  return (
    <div className="showreel">
      <video ref={videoRef} src={src} autoPlay loop muted playsInline preload="auto" aria-label={label} />
      <div className="showreel-controls">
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
