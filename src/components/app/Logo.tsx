import { Scale } from "lucide-react";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold text-primary-foreground shadow-gold">
        <Scale className="h-4 w-4" />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight">
        Legal<span className="text-gold">Box</span>
      </span>
    </span>
  );
}

export function DevCredit() {
  return (
    <p className="text-xs text-muted-foreground">
      Dasturchi: <span className="text-foreground">Baxtiyorov Shohjaxon</span> ·{" "}
      <a href="https://t.me/MrUiik" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
        @MrUiik
      </a>
    </p>
  );
}
