import { ToolWorkspace } from "../../components/app/ToolWorkspace";
import { getWorkspaceInitial } from "../../lib/workspace-preview";

export default async function ToolPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const initial = await getWorkspaceInitial(await searchParams);
  return <ToolWorkspace key={(initial.preview?.board.sid ?? "") + "|" + initial.question} initial={initial}/>;
}
