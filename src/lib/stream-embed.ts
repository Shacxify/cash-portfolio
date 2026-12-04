import type { Stream } from "@/data/streams";

/** Streams that play inside the page. "link" streams open in a new tab instead. */
export function isPlayable(stream: Stream) {
  return stream.platform !== "link";
}

/**
 * URL for an embedded player iframe, or null when the stream does not use one
 * (hls plays in a <video>, link opens externally). `host` is the page hostname,
 * which Twitch requires as its `parent` parameter.
 */
export function embedUrl(
  stream: Stream,
  opts: { mode: "preview" | "channel"; host: string },
): string | null {
  if (stream.platform === "youtube") {
    const base = stream.videoId
      ? `https://www.youtube.com/embed/${stream.videoId}`
      : `https://www.youtube.com/embed/live_stream`;
    // Both modes start muted (so autoplay is always allowed) and hide
    // YouTube's own controls: the page draws its own. Channel mode also turns
    // on the player API so the page can unmute it.
    const params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
      playsinline: "1",
      rel: "0",
      controls: "0",
      disablekb: "1",
      fs: "0",
      iv_load_policy: "3",
    });
    if (opts.mode === "channel") params.set("enablejsapi", "1");
    if (!stream.videoId && stream.channelId) params.set("channel", stream.channelId);
    return `${base}?${params}`;
  }
  if (stream.platform === "twitch") {
    const params = new URLSearchParams({
      channel: stream.channel,
      parent: opts.host,
      muted: "true",
      autoplay: "true",
      controls: "false",
    });
    return `https://player.twitch.tv/?${params}`;
  }
  return null;
}

/** Thumbnail candidates, best first. The card walks down the list on load errors. */
export function thumbnailUrls(stream: Stream): string[] {
  const urls: string[] = [];
  if (stream.thumbnail) urls.push(stream.thumbnail);
  if (stream.platform === "youtube" && stream.videoId) {
    urls.push(
      `https://i.ytimg.com/vi/${stream.videoId}/maxresdefault_live.jpg`,
      `https://i.ytimg.com/vi/${stream.videoId}/hqdefault.jpg`,
    );
  }
  if (stream.platform === "twitch") {
    urls.push(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${stream.channel}-640x360.jpg`);
  }
  return urls;
}

/** Where "Open on ..." sends you: the native site, where casting to a TV works. */
export function watchUrl(stream: Stream): string {
  switch (stream.platform) {
    case "youtube":
      return stream.videoId
        ? `https://www.youtube.com/watch?v=${stream.videoId}`
        : `https://www.youtube.com/channel/${stream.channelId}/live`;
    case "twitch":
      return `https://www.twitch.tv/${stream.channel}`;
    default:
      return stream.url;
  }
}

export function watchLabel(stream: Stream): string {
  switch (stream.platform) {
    case "youtube":
      return "Open on YouTube";
    case "twitch":
      return "Open on Twitch";
    default:
      return "Open stream";
  }
}
