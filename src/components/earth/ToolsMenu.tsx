import { forwardRef, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import type { Stream } from "@/data/streams";

type RowProps = {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  href?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const rowClass = (active?: boolean) =>
  `inline-flex h-10 items-center gap-3 rounded-full pl-4 pr-3 text-sm font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${active ? "bg-white text-black hover:bg-white/85" : "bg-black/65 text-white hover:bg-white hover:text-black"}`;

/** One tool in the menu: a label with its icon on the right. */
export const ToolRow = forwardRef<HTMLButtonElement, RowProps>(function ToolRow(
  { label, icon, active, href, ...rest },
  ref,
) {
  const content = (
    <>
      <span className="whitespace-nowrap">{label}</span>
      <span className="flex h-5 w-5 items-center justify-center">{icon}</span>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        role="menuitem"
        className={rowClass(active)}
      >
        {content}
      </a>
    );
  }
  return (
    <button ref={ref} type="button" role="menuitem" className={rowClass(active)} {...rest}>
      {content}
    </button>
  );
});

/**
 * The single control on an expanded stream: a round button in the bottom
 * right corner that opens upward into a stack of tools.
 */
export function ToolsMenu({
  visible,
  open,
  onOpenChange,
  buttonRef,
  children,
}: {
  /** False while the viewer is idle: the button fades away with the menu. */
  visible: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buttonRef?: React.Ref<HTMLButtonElement>;
  children: React.ReactNode;
}) {
  return (
    <div
      data-tools
      className={`absolute bottom-0 right-0 z-40 flex max-h-full flex-col items-end gap-2 p-4 transition-opacity duration-500 sm:p-6 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
      style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Stream tools"
            data-tools-menu
            initial="closed"
            animate="open"
            exit="closed"
            variants={{
              open: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
              closed: { transition: { staggerChildren: 0.012 } },
            }}
            className="flex min-h-0 flex-col items-end gap-1.5 overflow-y-auto overflow-x-hidden py-1 pl-6 [scrollbar-width:none]"
          >
            {(Array.isArray(children) ? children : [children]).flat().map(
              (child, i) =>
                child && (
                  <motion.div
                    key={i}
                    className="shrink-0"
                    variants={{
                      open: { opacity: 1, y: 0, scale: 1 },
                      closed: { opacity: 0, y: 14, scale: 0.92 },
                    }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {child}
                  </motion.div>
                ),
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        ref={buttonRef}
        type="button"
        data-tools-button
        aria-label={open ? "Close tools" : "Tools"}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Tools"
        onClick={() => onOpenChange(!open)}
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-[0_6px_24px_rgba(0,0,0,0.5)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        {open ? <X className="h-5 w-5" /> : <SlidersHorizontal className="h-5 w-5" />}
      </button>
    </div>
  );
}

function useClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () =>
      setTime(
        new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(
          new Date(),
        ),
      );
    update();
    const id = window.setInterval(update, 5000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

/** The HUD: a clock and place label that stay when everything else has faded. */
export function AmbientClock({
  stream,
  tv,
  children,
}: {
  stream: Stream;
  tv: boolean;
  children?: React.ReactNode;
}) {
  const time = useClock();
  return (
    <div
      data-ambient
      className="pointer-events-none absolute right-0 top-0 z-20 p-5 pr-20 sm:p-8 sm:pr-24"
      style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}
    >
      <div className="earth-wander flex flex-col items-end gap-2 text-right [text-shadow:0_2px_18px_rgba(0,0,0,0.75)]">
        <p
          data-ambient-clock
          className={`font-extralight tabular-nums leading-none tracking-tight text-white/90 ${tv ? "text-7xl md:text-9xl" : "text-5xl sm:text-6xl"}`}
        >
          {time}
        </p>
        <p className={`text-white/70 ${tv ? "text-lg md:text-2xl" : "text-sm"}`}>
          {stream.title} · {stream.location}
        </p>
        {children}
      </div>
    </div>
  );
}
