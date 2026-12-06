// Sun position for the sky-aware backdrop on /earth. Low-precision solar
// position (good to a fraction of a degree), which is plenty for picking a
// color phase.

export type SkyPhase = "night" | "dawn" | "day" | "golden" | "dusk";

/** Monterey Bay Aquarium. Every stream on the page sits within about 100 miles. */
export const MONTEREY = { lat: 36.618, lon: -121.902, timeZone: "America/Los_Angeles" };

const RAD = Math.PI / 180;

/** Sun elevation above the horizon, in degrees. */
export function sunElevation(date: Date, lat: number, lon: number): number {
  const n = date.getTime() / 86_400_000 - 10_957.5; // days since J2000.0
  const meanLon = (280.46 + 0.9856474 * n) % 360;
  const anomaly = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const eclLon = (meanLon + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = (23.439 - 0.0000004 * n) * RAD;
  const rightAsc = Math.atan2(Math.cos(tilt) * Math.sin(eclLon), Math.cos(eclLon));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(eclLon));
  const siderealDeg = ((18.697374558 + 24.06570982441908 * n) % 24) * 15;
  const hourAngle = (siderealDeg + lon) * RAD - rightAsc;
  const latRad = lat * RAD;
  return (
    Math.asin(
      Math.sin(latRad) * Math.sin(declination) +
        Math.cos(latRad) * Math.cos(declination) * Math.cos(hourAngle),
    ) / RAD
  );
}

export function skyPhase(date: Date, lat = MONTEREY.lat, lon = MONTEREY.lon): SkyPhase {
  const now = sunElevation(date, lat, lon);
  if (now < -6) return "night";
  if (now > 8) return "day";
  const rising = sunElevation(new Date(date.getTime() + 600_000), lat, lon) > now;
  if (rising) return "dawn";
  return now >= 0 ? "golden" : "dusk";
}

/**
 * Sunrise and sunset for the solar day around `date` at a place, found by
 * stepping through the day a minute at a time. Null where the sun does not
 * cross the horizon that day.
 */
export function sunTimes(date: Date, lat: number, lon: number) {
  const HORIZON = -0.833; // sun's upper edge on the horizon, with refraction
  // Solar noon nearest to now, then look half a day either side of it.
  const dayMs = 86_400_000;
  const noonOffset = dayMs / 2 - (lon / 360) * dayMs;
  const noon = Math.round((date.getTime() - noonOffset) / dayMs) * dayMs + noonOffset;
  let sunrise: Date | null = null;
  let sunset: Date | null = null;
  let previous = sunElevation(new Date(noon - dayMs / 2), lat, lon);
  for (let t = noon - dayMs / 2 + 60_000; t <= noon + dayMs / 2; t += 60_000) {
    const now = sunElevation(new Date(t), lat, lon);
    if (previous < HORIZON && now >= HORIZON) sunrise = new Date(t);
    if (previous >= HORIZON && now < HORIZON) sunset = new Date(t);
    previous = now;
  }
  return { sunrise, sunset };
}

export const SKY_LABEL: Record<SkyPhase, string> = {
  night: "night",
  dawn: "dawn",
  day: "daylight",
  golden: "golden hour",
  dusk: "dusk",
};

/** Backdrop colors per phase: page base, and the two drifting glows. */
export const SKY_PALETTE: Record<SkyPhase, { base: string; high: string; low: string }> = {
  night: { base: "#07090c", high: "#1d3a5f", low: "#141b3a" },
  dawn: { base: "#0e0d16", high: "#c8707a", low: "#e6a56b" },
  day: { base: "#0a1622", high: "#3d8fd1", low: "#7cc4e8" },
  golden: { base: "#130d0a", high: "#e08a3c", low: "#c9566b" },
  dusk: { base: "#0c0a15", high: "#6b4fa3", low: "#d0605e" },
};
