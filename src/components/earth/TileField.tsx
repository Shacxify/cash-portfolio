import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { Stream } from "@/data/streams";
import { Tile } from "./Tile";

const GAP = 10;
const ASPECT = 16 / 9;
const LIFT_MS = 1200;
const FILL = 0.66; // share of the largest tile size that still fits the screen
// The mound: a bell curve of height around the cursor.
const PEAK = 0.5; // extra scale at the top
const SPREAD = 0.85; // width of the bell, in tile widths
const PUSH = 0.75; // how far tiles slide outward to make room
const TILT = 15; // degrees, on the steepest part of the slope
const LIFT = 0.16; // extra scale once a tile lifts off the mound

type Props = {
  streams: Stream[];
  /** Channel number for a slug, from the visitor's lineup. */
  channelOf: (slug: string) => number;
  host: string;
  /** A mouse is in use and motion is allowed: run the mound and live lift. */
  canPreview: boolean;
  liveThumbs: boolean;
  /** Everything rests while a stream is expanded. */
  paused: boolean;
  onHover: (slug: string | null) => void;
  onOpen: (stream: Stream) => void;
};

/** Error function (Abramowitz and Stegun 7.1.26), for the lens displacement. */
function erf(x: number) {
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return 1 - poly * Math.exp(-x * x);
}

/** Tile width and column count that fit every tile on screen, largest first. */
function fit(count: number, width: number, height: number) {
  const padX = Math.max(16, width * 0.05);
  const padY = Math.max(48, height * 0.07);
  if (width < 640) {
    const cols = 2;
    return { cols, tile: (width - 24 - GAP) / cols };
  }
  let best = { cols: 1, tile: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const byWidth = (width - 2 * padX - (cols - 1) * GAP) / cols;
    const byHeight = ((height - 2 * padY - (rows - 1) * GAP) / rows) * ASPECT;
    const tile = Math.min(byWidth, byHeight);
    if (tile > best.tile) best = { cols, tile };
  }
  // Keep the tiles small, so the field has room to swell into a mound.
  return { cols: best.cols, tile: best.tile * FILL };
}

/**
 * The home view: every stream as a small tile. Under a mouse the tiles swell
 * into a mound around the cursor, and holding still over the middle of one
 * lifts it off the mound and starts it playing.
 */
export function TileField({
  streams,
  channelOf,
  host,
  canPreview,
  liveThumbs,
  paused,
  onHover,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const fieldRef = useRef<HTMLUListElement>(null);
  const [grid, setGrid] = useState<{ cols: number; tile: number } | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);
  const onHoverRef = useRef(onHover);
  useEffect(() => {
    onHoverRef.current = onHover;
  }, [onHover]);

  const count = streams.length;
  useLayoutEffect(() => {
    const measure = () => setGrid(fit(count, window.innerWidth, window.innerHeight));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [count]);

  const moundOn = canPreview && !reduce && !paused && Boolean(grid);
  const order = streams.map((s) => s.slug).join(",");

  useEffect(() => {
    const field = fieldRef.current;
    if (!field || !moundOn) return;
    const cells = Array.from(field.querySelectorAll<HTMLElement>("[data-tile-cell]"));
    const tiles = cells.map((c) => c.querySelector<HTMLElement>("[data-tile]"));
    const slugs = tiles.map((t) => t?.dataset.tile ?? "");
    // Resting centers, measured from layout so the transforms never feed back.
    const base = cells.map((c) => ({
      x: c.offsetLeft + c.offsetWidth / 2,
      y: c.offsetTop + c.offsetHeight / 2,
      w: c.offsetWidth,
      h: c.offsetHeight,
    }));
    const cur = cells.map(() => ({ h: 0, dx: 0, dy: 0, rx: 0, ry: 0, l: 0 }));
    const pointer = { x: 0, y: 0, active: false };
    let liftedAt = -1;
    let dwellAt = -1;
    let hoverAt = -1;
    let dwellTimer: number | undefined;
    let frame = 0;
    let dim = 0;

    const drop = () => {
      window.clearTimeout(dwellTimer);
      dwellAt = -1;
      if (liftedAt !== -1) {
        liftedAt = -1;
        setLifted(null);
      }
    };

    const step = () => {
      frame = 0;
      const sigma = (base[0]?.w ?? 200) * SPREAD;
      let moving = false;
      dim += ((pointer.active ? 1 : 0) - dim) * 0.12;
      cur.forEach((c, i) => {
        const b = base[i];
        const ox = b.x - pointer.x;
        const oy = b.y - pointer.y;
        const r = Math.hypot(ox, oy);
        const h = pointer.active ? Math.exp(-(r * r) / (2 * sigma * sigma)) : 0;
        // Slide outward by the room the taller tiles inside this radius need.
        const slide =
          pointer.active && r > 0.5
            ? (PUSH * PEAK * sigma * 1.2533 * erf(r / (sigma * Math.SQRT2))) / r
            : 0;
        const slope = (r / sigma) * h * 1.65; // 0..1, steepest one sigma out
        const target = {
          h,
          dx: ox * slide,
          dy: oy * slide,
          ry: r > 0.5 ? (ox / r) * slope * TILT : 0,
          rx: r > 0.5 ? (-oy / r) * slope * TILT : 0,
          l: i === liftedAt ? 1 : 0,
        };
        (Object.keys(target) as (keyof typeof target)[]).forEach((k) => {
          const d = target[k] - c[k];
          c[k] += d * 0.16;
          if (Math.abs(d) > 0.002) moving = true;
        });
        const el = tiles[i];
        if (!el) return;
        const scale = 1 + PEAK * c.h + LIFT * c.l;
        el.style.transform = `perspective(900px) translate3d(${c.dx.toFixed(2)}px, ${(c.dy - 8 * c.l).toFixed(2)}px, 0) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.setProperty("--h", c.h.toFixed(3));
        el.style.setProperty("--l", c.l.toFixed(3));
        el.style.setProperty("--b", (1 - 0.3 * dim * (1 - c.h)).toFixed(3));
        cells[i].style.zIndex = String(Math.round((c.h + c.l) * 100));
      });
      if (moving || Math.abs((pointer.active ? 1 : 0) - dim) > 0.01) schedule();
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(step);
    };

    const point = (x: number, y: number) => {
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
      const over = base.findIndex(
        (b) => Math.abs(x - b.x) <= b.w / 2 + GAP / 2 && Math.abs(y - b.y) <= b.h / 2 + GAP / 2,
      );
      if (over !== hoverAt) {
        hoverAt = over;
        onHoverRef.current(over === -1 ? null : slugs[over]);
        if (liftedAt !== -1 && liftedAt !== over) drop();
      }
      // Holding near the middle of a tile lifts it off the mound.
      const b = base[over];
      const centered =
        b && Math.abs(x - b.x) < b.w * 0.32 && Math.abs(y - b.y) < b.h * 0.32 ? over : -1;
      if (centered !== dwellAt) {
        window.clearTimeout(dwellTimer);
        dwellAt = centered;
        if (centered !== -1 && centered !== liftedAt) {
          dwellTimer = window.setTimeout(() => {
            liftedAt = centered;
            setLifted(slugs[centered]);
            schedule();
          }, LIFT_MS);
        }
      }
      schedule();
    };
    const rest = () => {
      if (!pointer.active) return;
      pointer.active = false;
      hoverAt = -1;
      onHoverRef.current(null);
      drop();
      schedule();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = field.getBoundingClientRect();
      const margin = (base[0]?.h ?? 100) * 0.6;
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      if (x < -margin || y < -margin || x > box.width + margin || y > box.height + margin) rest();
      else point(x, y);
    };
    // Keyboard focus raises the mound around the focused tile.
    const onFocus = (e: FocusEvent) => {
      const i = tiles.indexOf(e.target as HTMLElement);
      if (i !== -1 && (e.target as HTMLElement).matches(":focus-visible"))
        point(base[i].x, base[i].y);
    };

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", rest);
    field.addEventListener("focusin", onFocus);
    field.addEventListener("focusout", rest);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", rest);
      field.removeEventListener("focusin", onFocus);
      field.removeEventListener("focusout", rest);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(dwellTimer);
      onHoverRef.current(null);
      setLifted(null);
      tiles.forEach((el, i) => {
        if (!el) return;
        el.style.transform = "";
        ["--h", "--l", "--b"].forEach((v) => el.style.removeProperty(v));
        cells[i].style.zIndex = "";
      });
    };
  }, [moundOn, grid, order]);

  // Arrow keys move between tiles; Enter and Space are native button behavior.
  const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const cols = grid?.cols ?? 1;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (!step) return;
    const tiles = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-tile]"));
    const target = tiles[tiles.indexOf(document.activeElement as HTMLElement) + step];
    if (target) {
      e.preventDefault();
      target.focus();
    }
  };

  return (
    <ul
      ref={fieldRef}
      onKeyDown={onKeyDown}
      className="relative mx-auto flex flex-wrap justify-center transition-opacity duration-300"
      style={{
        gap: GAP,
        // Before the screen is measured (and without JavaScript): six across.
        ["--tile-w" as string]: grid ? `${grid.tile}px` : `calc((100% - ${5 * GAP}px) / 6)`,
        maxWidth: grid ? grid.cols * grid.tile + (grid.cols - 1) * GAP + 1 : undefined,
        opacity: grid ? 1 : 0,
      }}
    >
      {streams.map((stream, i) => (
        <Tile
          key={stream.slug}
          stream={stream}
          index={i}
          channel={channelOf(stream.slug)}
          host={host}
          liveThumbs={liveThumbs}
          playing={!paused && lifted === stream.slug}
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
}
