import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";

type SectionHeaderProps = {
  badge?: string;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function SectionHeader({
  badge,
  title,
  description,
  action
}: SectionHeaderProps) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-2">
        {badge ? (
          <Badge variant="secondary" className="w-fit">
            {badge}
          </Badge>
        ) : null}
        <h1 className="font-display text-3xl">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </header>
  );
}
