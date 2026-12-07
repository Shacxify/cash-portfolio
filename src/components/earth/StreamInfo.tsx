import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { ArrowUp, ExternalLink, Share2 } from "lucide-react";
import { streamInfo } from "@/data/stream-info";
import type { Stream } from "@/data/streams";
import { SKY_LABEL, skyPhase, sunTimes, MONTEREY } from "@/lib/sky";
import { watchLabel, watchUrl } from "@/lib/stream-embed";

function useConditions(lat: number, lon: number, timeZone: string) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  const time = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone }).format(
          d,
        )
      : "none today";
  const { sunrise, sunset } = sunTimes(now, lat, lon);
  return {
    time: time(now),
    sky: SKY_LABEL[skyPhase(now, lat, lon)].replace(/^./, (c) => c.toUpperCase()),
    sunrise: time(sunrise),
    sunset: time(sunset),
  };
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
        {label}
      </dt>
      <dd className="mt-1 text-xl font-light tabular-nums text-white">{value}</dd>
    </div>
  );
}

/** Everything about a stream, shown below it when the viewer scrolls down. */
export function StreamInfo({
  stream,
  channel,
  onShare,
  onBack,
}: {
  stream: Stream;
  channel: number;
  onShare: () => void;
  onBack: () => void;
}) {
  const info = streamInfo[stream.slug];
  const place = info ?? MONTEREY;
  const conditions = useConditions(place.lat, place.lon, place.timeZone);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInView = useInView(mapRef, { once: true, margin: "100px" });

  const span = 0.02;
  const mapSrc =
    info &&
    `https://www.openstreetmap.org/export/embed.html?bbox=${info.lon - span * 1.6},${info.lat - span},${info.lon + span * 1.6},${info.lat + span}&layer=mapnik&marker=${info.lat},${info.lon}`;

  const action =
    "inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

  return (
    <div
      data-stream-info
      className="relative min-h-[100dvh] bg-[#07090c] text-white"
      style={{
        backgroundImage: `radial-gradient(90% 60% at 20% 0%, ${stream.accent}2e, transparent 70%)`,
      }}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-28 pt-14 sm:px-8 md:grid-cols-[1.2fr_1fr] md:gap-14 md:pt-20">
        <div>
          <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            Live · CH {String(channel).padStart(2, "0")} · {stream.category}
          </p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">{stream.title}</h2>
          <p className="mt-2 text-lg text-white/60">{stream.location}</p>

          {info && (
            <>
              <p className="mt-8 text-lg leading-relaxed text-white/85">{info.about}</p>
              <ul className="mt-8 flex flex-col gap-4">
                {info.facts.map((fact) => (
                  <li key={fact} className="flex gap-3 leading-relaxed text-white/70">
                    <span
                      aria-hidden
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: stream.accent }}
                    />
                    {fact}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-10 flex flex-wrap gap-2">
            <button type="button" onClick={onBack} className={action}>
              <ArrowUp className="h-4 w-4" />
              Back to the stream
            </button>
            <a href={watchUrl(stream)} target="_blank" rel="noopener noreferrer" className={action}>
              <ExternalLink className="h-4 w-4" />
              {watchLabel(stream)}
            </a>
            <button type="button" onClick={onShare} className={action}>
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <section className="rounded-2xl bg-white/5 p-6">
            <h3 className="text-sm font-semibold text-white">Right now, on location</h3>
            <dl data-conditions className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
              <Stat label="Local time" value={conditions?.time ?? "..."} />
              <Stat label="Sky" value={conditions?.sky ?? "..."} />
              <Stat label="Sunrise" value={conditions?.sunrise ?? "..."} />
              <Stat label="Sunset" value={conditions?.sunset ?? "..."} />
            </dl>
          </section>

          {mapSrc && info && (
            <section className="overflow-hidden rounded-2xl bg-white/5">
              <div ref={mapRef} className="relative aspect-[16/10] bg-black/40">
                {mapInView && (
                  <iframe
                    data-map
                    src={mapSrc}
                    title={`Map showing where ${stream.title} is`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full border-0 [filter:invert(0.92)_hue-rotate(180deg)_saturate(0.55)_brightness(0.95)]"
                  />
                )}
              </div>
              <p className="flex items-center justify-between gap-3 px-5 py-3 text-xs text-white/50">
                <span>
                  {info.lat.toFixed(3)}, {info.lon.toFixed(3)}
                  {stream.category === "Highways" && " (approximate)"}
                </span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${info.lat}&mlon=${info.lon}#map=14/${info.lat}/${info.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-2 hover:text-white hover:underline"
                >
                  Open the map
                </a>
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
