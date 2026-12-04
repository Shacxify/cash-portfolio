import { useEffect, useState } from "react";
import { Music } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Stream } from "@/data/streams";
import { spotifyPlaylists, type SpotifyPlaylist } from "@/lib/spotify";

type Soundtrack = { uri: string; name: string };

const pill =
  "h-9 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** Control-bar button for connecting Spotify and giving this window a playlist. */
export function SoundtrackPicker({
  stream,
  connected,
  soundtrack,
  onConnect,
  onDisconnect,
  onPick,
}: {
  stream: Stream;
  connected: boolean;
  soundtrack: Soundtrack | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onPick: (soundtrack: Soundtrack | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || !connected || playlists) return;
    let stale = false;
    setFailed(false);
    spotifyPlaylists()
      .then((list) => !stale && setPlaylists(list))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [open, connected, playlists]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-soundtrack
          aria-label={soundtrack ? `Soundtrack: ${soundtrack.name}` : "Soundtrack"}
          title={soundtrack ? `Soundtrack: ${soundtrack.name}` : "Soundtrack"}
          className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 backdrop-blur transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${soundtrack && connected ? "bg-[#1ed760] text-black hover:bg-[#1ed760]/85" : "bg-white/10 text-white hover:bg-white/25"}`}
        >
          <Music className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 border-white/10 bg-neutral-950/95 text-white">
        <p className="text-sm font-semibold">Soundtrack for {stream.title}</p>
        {!connected ? (
          <>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              Connect Spotify to give every window its own playlist. Changing channel changes the
              music on whatever device your Spotify is playing on.
            </p>
            <button
              type="button"
              onClick={onConnect}
              className={`${pill} mt-4 w-full bg-[#1ed760] text-black hover:bg-[#1ed760]/85`}
            >
              Connect Spotify
            </button>
          </>
        ) : (
          <>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              Pick a playlist. It starts whenever you land on this channel.
            </p>
            <div className="mt-3 max-h-64 overflow-y-auto pr-1">
              {failed && (
                <p className="py-3 text-xs text-white/60">
                  Could not load your playlists. Close this and try again.
                </p>
              )}
              {!failed && !playlists && <p className="py-3 text-xs text-white/60">Loading...</p>}
              {playlists && (
                <ul className="flex flex-col gap-1">
                  <li>
                    <button
                      type="button"
                      aria-pressed={!soundtrack}
                      onClick={() => onPick(null)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm ${!soundtrack ? "bg-white text-black" : "hover:bg-white/10"}`}
                    >
                      No soundtrack
                    </button>
                  </li>
                  {playlists.map((p) => {
                    const selected = soundtrack?.uri === p.uri;
                    return (
                      <li key={p.uri}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onPick({ uri: p.uri, name: p.name })}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm ${selected ? "bg-white text-black" : "hover:bg-white/10"}`}
                        >
                          {p.image ? (
                            <img src={p.image} alt="" className="h-8 w-8 rounded object-cover" />
                          ) : (
                            <span className="h-8 w-8 rounded bg-white/10" />
                          )}
                          <span className="min-w-0 flex-1 truncate">{p.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={onDisconnect}
              className="mt-3 text-xs text-white/50 underline-offset-2 hover:text-white hover:underline"
            >
              Disconnect Spotify
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** The current track, as a quiet line beside the ambient clock. */
export function NowPlaying({
  title,
  artist,
  color,
  tv,
}: {
  title: string;
  artist: string;
  color: string | null;
  tv: boolean;
}) {
  return (
    <p
      data-now-playing
      className={`flex max-w-[40vw] items-center gap-2 pb-1 text-white/80 ${tv ? "text-xl" : "text-sm"}`}
    >
      <span
        aria-hidden
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ background: color ?? "#1ed760" }}
      />
      <span className="truncate">
        {title}
        {artist && ` · ${artist}`}
      </span>
    </p>
  );
}
