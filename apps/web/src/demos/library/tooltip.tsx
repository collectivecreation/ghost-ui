import { useId, useState } from "react";
import { Copy, Globe, Info, Search } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Tooltip, TooltipContent } from "@/components/ui/tooltip";
import "./tooltip-examples.css";

export function BasicExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <IconButton
            aria-label="Copy answer"
            variant="ghost"
            icon={<Copy />}
          />
        }
      />
      <TooltipContent>Copy answer</TooltipContent>
    </Tooltip.Root>
  );
}

export function ShortcutExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <IconButton
            aria-label="Search chats"
            variant="ghost"
            icon={<Search />}
          />
        }
      />
      <TooltipContent>
        <div className="tooltip-content-row">
          Search chats
          <KbdGroup>
            <Kbd keyName="Command" size="sm" />
            <Kbd size="sm">K</Kbd>
          </KbdGroup>
        </div>
      </TooltipContent>
    </Tooltip.Root>
  );
}

export function MultilineExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<Button variant="outline" leadingIcon={<Globe />} />}
      >
        Web search
      </Tooltip.Trigger>
      <TooltipContent>
        Search the web for current sources before writing your answer.
      </TooltipContent>
    </Tooltip.Root>
  );
}

export function BadgeTextExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<Button variant="outline" leadingIcon={<Astroid />} />}
      >
        Deep research
      </Tooltip.Trigger>
      <TooltipContent>
        <span className="tooltip-content-row">
          <Badge size="sm">New</Badge>
          <span>Compare sources in depth.</span>
        </span>
      </TooltipContent>
    </Tooltip.Root>
  );
}

export function ContentExamples() {
  return (
    <Tooltip.Provider>
      <div className="tooltip-examples">
        <BasicExample />
        <ShortcutExample />
        <MultilineExample />
        <BadgeTextExample />
      </div>
    </Tooltip.Provider>
  );
}

export function PlacementExample() {
  return (
    <Tooltip.Provider>
      <div className="tooltip-examples">
        {(["top", "right", "bottom", "left"] as const).map((side) => (
          <Tooltip.Root key={side}>
            <Tooltip.Trigger render={<Button variant="outline" />}>
              {side[0].toUpperCase() + side.slice(1)}
            </Tooltip.Trigger>
            <TooltipContent side={side}>Copy answer</TooltipContent>
          </Tooltip.Root>
        ))}
      </div>
    </Tooltip.Provider>
  );
}

export function DisabledTriggerExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <span
            className="tooltip-disabled-trigger"
            tabIndex={0}
            aria-label="Generate answer unavailable"
          />
        }
      >
        <Button disabled>Generate answer</Button>
      </Tooltip.Trigger>
      <TooltipContent>Add a prompt to generate an answer.</TooltipContent>
    </Tooltip.Root>
  );
}

export function InputTipExample() {
  const id = useId();
  return (
    <Field.Root className="tooltip-instructions">
      <Field.Label htmlFor={id}>Instructions</Field.Label>
      <InputGroup.Root>
        <InputGroup.Control id={id} placeholder="e.g. Keep answers concise" />
        <InputGroup.Addon>
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                <IconButton
                  aria-label="About instructions"
                  variant="ghost"
                  size="icon-sm"
                  icon={<Info />}
                />
              }
            />
            <TooltipContent>
              Set the tone and level of detail for your assistant.
            </TooltipContent>
          </Tooltip.Root>
        </InputGroup.Addon>
      </InputGroup.Root>
    </Field.Root>
  );
}

export function Thumbnail() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setContainer} className="tooltip-preview">
      <Tooltip.Root defaultOpen>
        <Tooltip.Trigger
          render={
            <IconButton
              aria-label="Copy answer"
              variant="ghost"
              icon={<Copy />}
            />
          }
        />
        {container && (
          <Tooltip.Portal container={container}>
            <Tooltip.Positioner positionMethod="absolute">
              <Tooltip.Popup>
                Copy answer
                <Tooltip.Arrow />
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        )}
      </Tooltip.Root>
    </div>
  );
}

export default function Demo() {
  return (
    <Tooltip.Root defaultOpen>
      <Tooltip.Trigger
        render={
          <IconButton
            aria-label="Copy answer"
            variant="ghost"
            icon={<Copy />}
          />
        }
      />
      <TooltipContent>Copy answer</TooltipContent>
    </Tooltip.Root>
  );
}
