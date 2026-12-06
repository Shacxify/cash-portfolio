import { Reorder, useDragControls } from "framer-motion";
import { ChevronDown, ChevronUp, GripVertical, Pin } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Stream } from "@/data/streams";

const iconBase =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-25 disabled:hover:bg-transparent";
const iconButton = `${iconBase} text-white/60 hover:bg-white/10 hover:text-white`;

function Row({
  stream,
  channel,
  pinned,
  first,
  last,
  onPin,
  onMove,
}: {
  stream: Stream;
  channel: number;
  pinned: boolean;
  first: boolean;
  last: boolean;
  onPin: () => void;
  onMove: (step: 1 | -1) => void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={stream.slug}
      dragListener={false}
      dragControls={controls}
      data-lineup-row={stream.slug}
      className="flex select-none items-center gap-1 rounded-xl bg-white/5 py-1.5 pl-1 pr-1.5"
    >
      <span
        aria-hidden
        onPointerDown={(e) => controls.start(e)}
        className="inline-flex h-8 w-7 shrink-0 cursor-grab touch-none items-center justify-center text-white/40 active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </span>
      <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-white/50">
        {String(channel).padStart(2, "0")}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-white">{stream.title}</span>
        <span className="block truncate text-[11px] text-white/50">{stream.location}</span>
      </span>
      <button
        type="button"
        aria-label={`Move ${stream.title} up`}
        disabled={first}
        onClick={() => onMove(-1)}
        className={iconButton}
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={`Move ${stream.title} down`}
        disabled={last}
        onClick={() => onMove(1)}
        className={iconButton}
      >
        <ChevronDown className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label={pinned ? `Unpin ${stream.title}` : `Pin ${stream.title}`}
        aria-pressed={pinned}
        onClick={onPin}
        className={pinned ? `${iconBase} bg-white text-black hover:bg-white/85` : iconButton}
      >
        <Pin className="h-4 w-4" />
      </button>
    </Reorder.Item>
  );
}

/** Side panel for arranging the channel lineup: pin favorites, drag to reorder. */
export function LineupTray({
  open,
  onOpenChange,
  channels,
  pinned,
  onOrder,
  onPin,
  onReset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Streams in channel order (pinned first). */
  channels: Stream[];
  pinned: string[];
  onOrder: (slugs: string[]) => void;
  onPin: (slug: string) => void;
  onReset: () => void;
}) {
  const groups = [
    { label: "Pinned", list: channels.filter((s) => pinned.includes(s.slug)) },
    { label: "Everything else", list: channels.filter((s) => !pinned.includes(s.slug)) },
  ];
  const slugs = groups.map((g) => g.list.map((s) => s.slug));
  const commit = (group: number, next: string[]) =>
    onOrder(group === 0 ? [...next, ...slugs[1]] : [...slugs[0], ...next]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[92vw] flex-col gap-0 border-white/10 bg-neutral-950 p-0 text-white sm:max-w-md"
      >
        <SheetHeader className="p-5 pb-3 text-left">
          <SheetTitle className="text-white">Your lineup</SheetTitle>
          <SheetDescription className="text-white/60">
            Pin favorites to the top and drag to set the channel order. Saved on this device.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {groups.map(
            (g, gi) =>
              g.list.length > 0 && (
                <section key={g.label} className="mt-3">
                  <h3 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
                    {g.label}
                  </h3>
                  <Reorder.Group
                    axis="y"
                    values={slugs[gi]}
                    onReorder={(next: string[]) => commit(gi, next)}
                    className="flex flex-col gap-1.5"
                  >
                    {g.list.map((s, i) => (
                      <Row
                        key={s.slug}
                        stream={s}
                        channel={channels.indexOf(s) + 1}
                        pinned={gi === 0}
                        first={i === 0}
                        last={i === g.list.length - 1}
                        onPin={() => onPin(s.slug)}
                        onMove={(step) => {
                          const next = [...slugs[gi]];
                          [next[i], next[i + step]] = [next[i + step], next[i]];
                          commit(gi, next);
                        }}
                      />
                    ))}
                  </Reorder.Group>
                </section>
              ),
          )}
        </div>
        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onReset}
            className="h-9 rounded-full bg-white/10 px-4 text-sm font-medium text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Reset to the default order
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
