import { useEffect, useRef } from "react";
import type Hls from "hls.js";

type Props = {
  src: string;
  /** false: load one frame and stop (a live thumbnail). true: play the stream. */
  playing: boolean;
  muted?: boolean;
  controls?: boolean;
  className?: string;
  onFrame?: () => void;
  onError?: () => void;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
};

/**
 * Plays an HLS (.m3u8) stream. Safari plays HLS natively; everywhere else
 * hls.js is loaded on demand so it stays out of the main bundle.
 */
export function HlsVideo({
  src,
  playing,
  muted = true,
  controls = false,
  className,
  onFrame,
  onError,
  videoRef,
}: Props) {
  const innerRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const playingRef = useRef(playing);
  const callbacks = useRef({ onFrame, onError });

  useEffect(() => {
    playingRef.current = playing;
    callbacks.current = { onFrame, onError };
  });

  useEffect(() => {
    const video = innerRef.current;
    if (!video) return;
    let cancelled = false;

    const onLoaded = () => {
      callbacks.current.onFrame?.();
      if (!playingRef.current) {
        video.pause();
        hlsRef.current?.stopLoad();
      }
    };
    const onNativeError = () => callbacks.current.onError?.();
    video.addEventListener("loadeddata", onLoaded);

    const playNative = () => {
      video.addEventListener("error", onNativeError);
      video.src = src;
      video.play().catch(() => {});
    };
    const canPlayNative = video.canPlayType("application/vnd.apple.mpegurl") !== "";
    const isSafari = /^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(
      navigator.userAgent,
    );

    // Safari's own HLS player is the reliable one there (and keeps AirPlay).
    // Other browsers go through hls.js, even where they claim native support,
    // because it can retry a dropped live stream.
    if (canPlayNative && isSafari) {
      playNative();
    } else {
      import("hls.js").then(({ default: HlsLib }) => {
        if (cancelled) return;
        if (!HlsLib.isSupported()) {
          if (canPlayNative) playNative();
          else callbacks.current.onError?.();
          return;
        }
        const hls = new HlsLib({ maxBufferLength: 12 });
        hlsRef.current = hls;
        // Live streams drop segments now and then, so retry a few times
        // before deciding the camera is really offline.
        let retries = 0;
        hls.on(HlsLib.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (retries++ >= 3) {
            callbacks.current.onError?.();
          } else if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            window.setTimeout(() => {
              if (cancelled) return;
              hls.loadSource(src);
              hls.startLoad(-1);
            }, 1000 * retries);
          }
        });
        hls.loadSource(src);
        hls.attachMedia(video);
        video.play().catch(() => {});
      });
    }

    return () => {
      cancelled = true;
      video.removeEventListener("loadeddata", onLoaded);
      video.removeEventListener("error", onNativeError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  useEffect(() => {
    const video = innerRef.current;
    if (!video) return;
    if (playing) {
      hlsRef.current?.startLoad(-1);
      video.play().catch(() => {});
    } else if (video.readyState >= 2) {
      video.pause();
      hlsRef.current?.stopLoad();
    }
  }, [playing]);

  return (
    <video
      ref={(el) => {
        innerRef.current = el;
        if (videoRef) videoRef.current = el;
      }}
      className={className}
      // Lets a card copy a frame to a canvas when Safari plays the stream natively.
      crossOrigin="anonymous"
      muted={muted}
      controls={controls}
      playsInline
      autoPlay
    />
  );
}
