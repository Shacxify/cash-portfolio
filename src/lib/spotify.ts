// Spotify, entirely in the browser: sign-in with PKCE (no secret, no server)
// and the few Web API calls /earth uses. It controls whichever device the
// listener's Spotify is already playing on; no audio plays in this page.

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined;
const TOKENS = "earth:spotify";
const PENDING = "earth:spotify:pending";
const SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "playlist-read-private",
  "playlist-read-collaborative",
].join(" ");

/** False when no Client ID is configured: every Spotify control stays hidden. */
export const spotifyEnabled = Boolean(CLIENT_ID);

type Tokens = { access: string; refresh: string; expiresAt: number };

export class SpotifyError extends Error {
  constructor(public status: number) {
    super(`Spotify request failed (${status})`);
  }
}

const redirectUri = () => `${window.location.origin}/earth`;

function base64url(bytes: Uint8Array) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function readTokens(): Tokens | null {
  try {
    return JSON.parse(window.localStorage.getItem(TOKENS) ?? "null");
  } catch {
    return null;
  }
}

function saveTokens(body: { access_token: string; refresh_token?: string; expires_in: number }) {
  const tokens: Tokens = {
    access: body.access_token,
    refresh: body.refresh_token ?? readTokens()?.refresh ?? "",
    expiresAt: Date.now() + body.expires_in * 1000,
  };
  window.localStorage.setItem(TOKENS, JSON.stringify(tokens));
  return tokens;
}

async function tokenRequest(params: Record<string, string>) {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID ?? "", ...params }),
  });
  if (!res.ok) throw new SpotifyError(res.status);
  return saveTokens(await res.json());
}

export function spotifyConnected() {
  return spotifyEnabled && Boolean(readTokens()?.refresh);
}

export function spotifyDisconnect() {
  window.localStorage.removeItem(TOKENS);
}

/** Leave for Spotify's sign-in page. `returnSlug` is reopened on the way back. */
export async function spotifyBeginLogin(returnSlug: string | null) {
  if (!CLIENT_ID) return;
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(64)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const state = `e${base64url(crypto.getRandomValues(new Uint8Array(12)))}`;
  window.sessionStorage.setItem(PENDING, JSON.stringify({ verifier, state, slug: returnSlug }));
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: redirectUri(),
    scope: SCOPES,
    state,
    code_challenge_method: "S256",
    code_challenge: base64url(new Uint8Array(digest)),
  });
  window.location.assign(`https://accounts.spotify.com/authorize?${query}`);
}

/** Finish sign-in after Spotify redirects back. Returns the channel to reopen. */
export async function spotifyFinishLogin(code: string, state: string): Promise<string | null> {
  const pending = JSON.parse(window.sessionStorage.getItem(PENDING) ?? "null") as {
    verifier: string;
    state: string;
    slug: string | null;
  } | null;
  window.sessionStorage.removeItem(PENDING);
  if (!pending || pending.state !== state) throw new SpotifyError(400);
  await tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri(),
    code_verifier: pending.verifier,
  });
  return pending.slug;
}

async function accessToken(force = false) {
  const tokens = readTokens();
  if (!tokens?.refresh) throw new SpotifyError(401);
  if (!force && tokens.expiresAt - Date.now() > 60_000) return tokens.access;
  try {
    return (await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refresh }))
      .access;
  } catch (e) {
    // A rejected refresh token means the sign-in is over.
    if (e instanceof SpotifyError && e.status >= 400 && e.status < 500) spotifyDisconnect();
    throw new SpotifyError(401);
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T | null> {
  const call = async (force: boolean) =>
    fetch(`https://api.spotify.com/v1${path}`, {
      ...init,
      headers: { ...init?.headers, Authorization: `Bearer ${await accessToken(force)}` },
    });
  let res = await call(false);
  if (res.status === 401) res = await call(true);
  if (!res.ok) throw new SpotifyError(res.status);
  if (res.status === 204) return null;
  const text = await res.text();
  try {
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null; // some player endpoints answer with a bare token
  }
}

export type SpotifyPlaylist = { uri: string; name: string; image: string | null };

export async function spotifyPlaylists(): Promise<SpotifyPlaylist[]> {
  const body = await api<{
    items: ({ uri: string; name: string; images?: { url: string }[] | null } | null)[];
  }>("/me/playlists?limit=50");
  return (body?.items ?? []).flatMap((p) =>
    p ? [{ uri: p.uri, name: p.name, image: p.images?.at(-1)?.url ?? null }] : [],
  );
}

export type SpotifyPlayback = {
  trackId: string;
  title: string;
  artist: string;
  art: string | null;
  context: string | null;
  volume: number | null;
  playing: boolean;
};

/** What is playing now, or null when nothing is. */
export async function spotifyPlayback(): Promise<SpotifyPlayback | null> {
  const body = await api<{
    is_playing: boolean;
    device?: { volume_percent?: number | null };
    context?: { uri?: string } | null;
    item?: {
      id: string;
      name: string;
      artists?: { name: string }[];
      album?: { images?: { url: string }[] };
      show?: { name: string; images?: { url: string }[] };
    } | null;
  }>("/me/player?additional_types=episode");
  if (!body?.item) return null;
  const { item } = body;
  return {
    trackId: item.id,
    title: item.name,
    artist: item.artists?.map((a) => a.name).join(", ") ?? item.show?.name ?? "",
    art: (item.album?.images ?? item.show?.images)?.at(-1)?.url ?? null,
    context: body.context?.uri ?? null,
    volume: body.device?.volume_percent ?? null,
    playing: body.is_playing,
  };
}

export function spotifyPlay(contextUri: string) {
  return api("/me/player/play", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context_uri: contextUri }),
  });
}

export function spotifyVolume(percent: number) {
  const v = Math.round(Math.min(100, Math.max(0, percent)));
  return api(`/me/player/volume?volume_percent=${v}`, { method: "PUT" });
}

/** A vivid average of an image's colors, for tinting the backdrop. */
export function imageColor(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 16;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);
        let r = 0;
        let g = 0;
        let b = 0;
        let weight = 0;
        for (let i = 0; i < data.length; i += 4) {
          // Weight colorful pixels so grays and blacks do not wash the result out.
          const w =
            Math.max(data[i], data[i + 1], data[i + 2]) -
            Math.min(data[i], data[i + 1], data[i + 2]) +
            8;
          r += data[i] * w;
          g += data[i + 1] * w;
          b += data[i + 2] * w;
          weight += w;
        }
        const hex = [r, g, b].map((c) =>
          Math.round(c / weight)
            .toString(16)
            .padStart(2, "0"),
        );
        resolve(`#${hex.join("")}`);
      } catch {
        resolve(null); // image served without CORS headers
      }
    };
    img.src = url;
  });
}
