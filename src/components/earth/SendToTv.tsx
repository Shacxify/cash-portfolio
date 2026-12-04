import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Check, Copy, Tv } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Stream } from "@/data/streams";

function QrCode({ value }: { value: string }) {
  const path = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { d, size: n + 8 };
  }, [value]);
  return (
    <svg
      data-qr
      viewBox={`0 0 ${path.size} ${path.size}`}
      role="img"
      aria-label="QR code for this channel in TV mode"
      shapeRendering="crispEdges"
      className="h-56 w-56 rounded-xl bg-white"
    >
      <path d={path.d} fill="#000" />
    </svg>
  );
}

/** Control-bar button that shows a QR code and link for this channel in TV mode. */
export function SendToTv({ stream }: { stream: Stream }) {
  const [drift, setDrift] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const url = `${origin}/earth?s=${stream.slug}&tv=1${drift ? "&drift=5" : ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked: the link is on screen to type or select
    }
  };

  return (
    <Dialog onOpenChange={(open) => open && setOrigin(window.location.origin)}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Send to TV"
          title="Send to TV"
          className="inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-white/10 px-3 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Tv className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm border-white/10 bg-neutral-950 text-white">
        <DialogHeader>
          <DialogTitle>Send to TV</DialogTitle>
          <DialogDescription className="text-white/60">
            Scan this with another device, or type the link into your TV's browser. It opens{" "}
            {stream.title} in TV mode: no controls, a big clock, and the remote's arrow keys change
            channel.
          </DialogDescription>
        </DialogHeader>
        {origin && (
          <div className="flex flex-col items-center gap-4">
            <QrCode value={url} />
            <label className="flex cursor-pointer items-center gap-2 text-sm text-white/80">
              <input
                type="checkbox"
                checked={drift}
                onChange={(e) => setDrift(e.target.checked)}
                className="h-4 w-4 accent-white"
              />
              Drift to the next channel every 5 minutes
            </label>
            <div className="flex w-full items-center gap-2 rounded-lg bg-white/5 p-2">
              <code data-tv-url className="min-w-0 flex-1 break-all text-xs text-white/75">
                {url}
              </code>
              <button
                type="button"
                onClick={copy}
                aria-label="Copy link"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
