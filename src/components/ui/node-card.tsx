import * as React from "react";
import { Card, type CardRootProps } from "./card";
import "./node-card.css";
import { styled } from "./base-styled";

export interface NodeCardRootProps extends Omit<CardRootProps, "ref"> {
  selected?: boolean;
  interactive?: boolean;
  stagedParent?: boolean;
  disabled?: boolean;
  dragging?: boolean;
  status?: "idle" | "running" | "success" | "error";
}
const Root = React.forwardRef<HTMLDivElement, NodeCardRootProps>(function Root(
  {
    selected,
    interactive,
    stagedParent,
    disabled = false,
    dragging = false,
    status = "idle",
    className,
    density = "compact",
    ...props
  },
  ref,
) {
  return (
    <Card.Root
      {...props}
      ref={ref}
      className={["ui-graph-node", className].filter(Boolean).join(" ")}
      data-selected={selected || undefined}
      data-interactive={interactive || undefined}
      data-staged-parent={stagedParent || undefined}
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-status={status !== "idle" ? status : undefined}
      density={density}
    />
  );
});
Root.displayName = "NodeCard.Root";

export const NodeCard = {
  Root,
  Header: styled(Card.Header, "ui-graph-node__header"),
  Title: styled(Card.Title, "ui-graph-node__title"),
  Description: styled(Card.Description, "ui-graph-node__description"),
  Content: styled(Card.Content, "ui-graph-node__content"),
  Footer: styled(Card.Footer, "ui-graph-node__footer"),
  Actions: styled(Card.Action, "ui-graph-node__actions"),
};

export namespace NodeCard {
  export type RootProps = React.ComponentProps<typeof Root>;
}

export default NodeCard;
