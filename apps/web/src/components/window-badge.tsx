import type { OpportunityWindow } from "@/lib/opportunity-window";

/** Open / Closing soon / Closed badge for a grant or scholarship, with its date as the tooltip. */
export function WindowBadge({ window }: { window: OpportunityWindow }) {
  return (
    <span className="window-badge" data-state={window.state} title={window.detail}>
      <span className="window-dot" aria-hidden="true" />
      {window.label}
      <span className="sr-only">. {window.detail}</span>
    </span>
  );
}
