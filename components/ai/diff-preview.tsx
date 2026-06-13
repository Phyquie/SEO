import { cn } from "@/lib/utils";

type DiffPreviewProps = {
  diff: string;
  className?: string;
};

export function DiffPreview({ diff, className }: DiffPreviewProps) {
  return (
    <pre
      className={cn(
        "whitespace-pre-wrap rounded-lg border border-border/70 bg-muted/20 p-3 text-xs text-muted-foreground",
        className
      )}
    >
      {diff}
    </pre>
  );
}
