import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Stream } from "@/data/streams";

/** Search box for jumping straight to a channel. Opens with the K key. */
export function QuickJump({
  open,
  onOpenChange,
  channels,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channels: Stream[];
  onPick: (stream: Stream) => void;
}) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">Jump to a channel</DialogTitle>
      <DialogDescription className="sr-only">
        Search the channels by name, place or number.
      </DialogDescription>
      <CommandInput placeholder="Jump to a channel..." />
      <CommandList>
        <CommandEmpty>No channel matches.</CommandEmpty>
        <CommandGroup heading="Channels">
          {channels.map((s, i) => (
            <CommandItem
              key={s.slug}
              value={`${i + 1} ${s.title} ${s.location} ${s.category}`}
              onSelect={() => {
                onOpenChange(false);
                onPick(s);
              }}
            >
              <span className="w-7 font-mono text-xs tabular-nums text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-medium">{s.title}</span>
              <span className="ml-auto text-xs text-muted-foreground">{s.location}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
