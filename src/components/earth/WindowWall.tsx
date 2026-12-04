import { useRef } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import type { Stream } from "@/data/streams";
import { WindowCard, type WindowSize } from "./WindowCard";

type Props = {
  streams: Stream[];
  /** Channel number for a slug, from the visitor's lineup. */
  channelOf: (slug: string) => number;
  host: string;
  canPreview: boolean;
  liveThumbs: boolean;
  /** Slug whose hover preview is running, if any. */
  preview: string | null;
  /** Nothing on the wall plays while the channel view is open. */
  paused: boolean;
  onHover: (slug: string | null) => void;
  onPreview: (slug: string | null) => void;
  onOpen: (stream: Stream) => void;
};

/** The first window is the large featured one; a few others are medium. */
function sizeFor(index: number): WindowSize {
  if (index === 0) return "l";
  return index % 5 === 3 ? "m" : "s";
}

/**
 * The home view: streams as a wall of mixed-size windows. Moving the cursor
 * across the wall shifts every scene slightly, as if you moved your head.
 */
export function WindowWall({
  streams,
  channelOf,
  host,
  canPreview,
  liveThumbs,
  preview,
  paused,
  onHover,
  onPreview,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLUListElement>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    // CSS variables, so head movement never re-renders React.
    ref.current.style.setProperty("--head-x", String((e.clientX / window.innerWidth) * 2 - 1));
    ref.current.style.setProperty("--head-y", String((e.clientY / window.innerHeight) * 2 - 1));
  };

  // Arrow keys move between windows; Enter and Space are native button behavior.
  const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    const cards = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-stream-card]"));
    const target = cards[cards.indexOf(document.activeElement as HTMLElement) + step];
    if (target && document.activeElement?.hasAttribute("data-stream-card")) {
      e.preventDefault();
      target.focus();
    }
  };

  return (
    <div className="[container-type:inline-size]">
      <ul
        ref={ref}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
        className="grid grid-flow-dense gap-x-4 gap-y-5 [--cols:2] [--gap:1rem] md:[--cols:4] xl:[--cols:6]"
        style={{
          gridTemplateColumns: "repeat(var(--cols), minmax(0, 1fr))",
          // One unit is a 16:9 pane plus the 40px sill.
          gridAutoRows:
            "calc((100cqw - (var(--cols) - 1) * var(--gap)) / var(--cols) * 0.5625 + 40px)",
        }}
      >
        <AnimatePresence mode="popLayout">
          {streams.map((stream, i) => {
            const featured = i === 0;
            return (
              <WindowCard
                key={stream.slug}
                stream={stream}
                index={i}
                size={sizeFor(i)}
                channel={channelOf(stream.slug)}
                host={host}
                canPreview={canPreview && !paused && !featured}
                liveThumbs={liveThumbs}
                playing={!paused && (featured ? liveThumbs && !reduce : preview === stream.slug)}
                onHover={onHover}
                onPreview={onPreview}
                onOpen={onOpen}
              />
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
