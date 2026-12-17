import { totalReviews } from "../../lib/presentation";
export function Answered({ counts }: { counts: Record<string, number> }) {
  return <p className="mt-4 border-t border-hairline pt-3 font-mono text-[11px] text-body">Answered from the {totalReviews(counts)} reviews already read. No new reads, $0.0000.</p>;
}
