"use client";
import { productName } from "../../lib/presentation";
import { Icon } from "../ui/Icons";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function FollowUps() {
  const { board, askFollowUp, busy } = useOpenState();
  if (!board) return null;
  const quiet = board.themes.some(theme => /loud|noise|sound/i.test(theme.label));
  const themed = quiet ? "Which is quietest?" : "Which has the least " + board.themes[0]?.label.toLowerCase() + "?";
  const product = board.products[0];
  return <Card name="FollowUps" title="Ask a follow-up">
    {[themed,"Show me the worst reviews", "Tell me about " + productName(product)].map(question => <button key={question} disabled={busy} onClick={() => askFollowUp(question)}
      className="flex min-h-[52px] w-full items-center gap-3 border-b border-hairline text-left text-sm text-secondary transition duration-150 last:border-0 hover:translate-x-1 hover:text-ink active:scale-[.98]">
      <Icon name="arrow" className="size-4 text-lime"/>{question}</button>)}
  </Card>;
}
