import { dateLabel } from "../../lib/presentation";
import type { SavedNotice } from "../../lib/ui-composition";

export function WorkspaceNotice({ notice, simpler }: { notice?: SavedNotice; simpler?: boolean }) {
  if (!notice && !simpler) return null;
  return <div role="status" className="grid gap-2 text-sm text-body">
    {notice && <div>
      <p className="text-secondary">{notice.date ? `Showing saved results from ${dateLabel(notice.date)}` : "No close saved comparison for this question."}</p>
      <p>{notice.reason}</p>
      {notice.options?.length ? <><p className="mt-2">Saved categories</p><ul className="flex flex-wrap gap-x-4 gap-y-1">
        {notice.options.map(option => <li key={option.sid}><a className="underline hover:text-ink" href={"/app?sid=" + encodeURIComponent(option.sid)}>{option.category}</a></li>)}
      </ul></> : null}
    </div>}
    {simpler && <p>Model busy, showing a simpler layout.</p>}
  </div>;
}
