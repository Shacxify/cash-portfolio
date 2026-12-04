// Drives an embedded YouTube player from the page. The embed must be loaded
// with enablejsapi=1 (see embedUrl). Commands are fire-and-forget messages.

type YouTubeCommand = "mute" | "unMute" | "playVideo" | "pauseVideo" | "setVolume";

export function youtubeCommand(
  iframe: HTMLIFrameElement | null,
  func: YouTubeCommand,
  args: unknown[] = [],
) {
  iframe?.contentWindow?.postMessage(
    JSON.stringify({ event: "command", func, args }),
    "https://www.youtube.com",
  );
}

/** Applies the mute state. Sent twice because the player ignores early messages. */
export function setYoutubeMuted(iframe: HTMLIFrameElement | null, muted: boolean) {
  const send = () => {
    youtubeCommand(iframe, muted ? "mute" : "unMute");
    if (!muted) {
      youtubeCommand(iframe, "setVolume", [100]);
      youtubeCommand(iframe, "playVideo");
    }
  };
  send();
  return window.setTimeout(send, 1500);
}
