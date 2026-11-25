import "./foundation.css";
import * as React from "react"
import { Group as PrimitiveGroup, Panel as PrimitivePanel, Separator as PrimitiveSeparator } from "react-resizable-panels"
import { cn } from "@/lib/utils"
import { ResizeGrip } from "./resize-grip"
import './resizable.css'

export type ResizableGroupProps = React.ComponentProps<typeof PrimitiveGroup>
export type ResizablePanelProps = React.ComponentProps<typeof PrimitivePanel>
export type ResizableHandleProps = React.ComponentProps<typeof PrimitiveSeparator> & { grip?: boolean }
function Group({ className, ...props }: ResizableGroupProps) {
  return <PrimitiveGroup {...props} className={cn("ui-resizable-group", className)} />
}
function Panel({ className, ...props }: ResizablePanelProps) {
  return <PrimitivePanel {...props} className={cn("ui-resizable-panel", className)} />
}
function Handle({ className, children, grip = false, ...props }: ResizableHandleProps) {
  return <PrimitiveSeparator {...props} className={cn("ui-resizable-handle", grip && "ui-resizable-handle--grip", className)}>
    {children ?? (grip ? <ResizeGrip className="ui-resizable-handle__grip" /> : null)}
  </PrimitiveSeparator>
}
export const Resizable = Object.assign(Group, { Group, Panel, Handle, Grip: ResizeGrip })
export { Group, Panel, Handle, ResizeGrip }
