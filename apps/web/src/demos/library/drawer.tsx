import * as React from "react";
import { Check, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DateInput } from "@/components/ui/date-input";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import "./drawer-demo.css";

export function BackdropAppearanceDemo() {
  const [dimmed, setDimmed] = React.useState(true);
  return <Drawer.Root>
    <Drawer.Trigger render={<Button variant="outline"/>}>Backdrop appearance</Drawer.Trigger>
    <Drawer.Portal><Drawer.Viewport><Drawer.Backdrop dimmed={dimmed}/>
      <Drawer.Popup>
        <Drawer.Content>
          <Drawer.Header><Drawer.Title>Backdrop appearance</Drawer.Title></Drawer.Header>
          <Drawer.Core><Switch.Row><Switch.Root checked={dimmed} onCheckedChange={setDimmed}><Switch.Thumb/></Switch.Root><span>Dim background</span></Switch.Row></Drawer.Core>
          <Drawer.Footer><Drawer.Close render={<Button variant="outline"/>}>Done</Drawer.Close></Drawer.Footer>
        </Drawer.Content>
      </Drawer.Popup>
    </Drawer.Viewport></Drawer.Portal>
  </Drawer.Root>;
}

export function FullOverlayDemo() {
  return <Drawer.Root snapPoints={[0.5, 1]} defaultSnapPoint={1}>
    <Drawer.Trigger render={<Button variant="outline"/>}>Review launch brief</Drawer.Trigger>
    <Drawer.Portal><Drawer.Viewport gap="flush" mobileSize="full"><Drawer.Backdrop/>
      <Drawer.Popup className="ui-drawer--snap">
        <Drawer.Content>
          <Drawer.Header><Drawer.Title>Launch brief</Drawer.Title></Drawer.Header>
          <Drawer.Core><p>Introduce the 14L Trailpack for weekday commuters and weekend day hikers.</p><p>Lead with the weatherproof shell, padded laptop sleeve, and quick-access side pockets. Use the approved product photography and publish the campaign after the final review.</p></Drawer.Core>
          <Drawer.Footer><Drawer.Close render={<Button variant="solid"/>}>Done</Drawer.Close></Drawer.Footer>
        </Drawer.Content>
      </Drawer.Popup>
    </Drawer.Viewport></Drawer.Portal>
  </Drawer.Root>;
}

export default function Demo() {
  const briefId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("Trailpack spring launch");
  const [brief, setBrief] = React.useState(
    "Launch the 14L Trailpack for weekday commuters and weekend day hikers.",
  );
  const [owner, setOwner] = React.useState<string | null>("Nora Nguyen");
  const [due, setDue] = React.useState<string | null>("2027-03-12");
  const [campaigns, setCampaigns] = React.useState<
    { id: string; name: string; detail: string; brief?: string }[]
  >([
    {
      id: "autumn",
      name: "Autumn layers",
      detail: "12 assets · Ready for review",
    },
    { id: "everyday", name: "Everyday carry", detail: "6 assets · Draft" },
  ]);
  const [created, setCreated] = React.useState("");
  const nextId = React.useRef(1);

  return (
    <div className="drawer-workspace">
      <div className="drawer-media-toolbar drawer-media-toolbar--center">
        <div className="drawer-placeholder" aria-hidden="true">
          <Skeleton style={{ width: "38%", height: 18 }} />
          <Skeleton style={{ width: "58%" }} />
        </div>
        <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="right">
          <Drawer.Trigger render={<Button variant="outline" />}>
            New campaign
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Viewport gap="flush" mobileSize="full" className="ui-drawer-viewport--right">
              <Drawer.Backdrop />
              <Drawer.Popup>
                <Drawer.Content>
                  <form
                    className="drawer-create-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!name.trim()) return;
                      const title = name.trim();
                      const id = `created-${nextId.current++}`;
                      setCampaigns((current) => [
                        {
                          id,
                          name: title,
                          brief,
                          detail: `${owner ?? "Unassigned"} · ${due || "No due date"}`,
                        },
                        ...current,
                      ]);
                      setCreated(title);
                      setName("");
                      setOpen(false);
                    }}
                  >
                    <Drawer.Header>
                      <div>
                        <Drawer.Title>New campaign</Drawer.Title>
                        <Drawer.Description>
                          Fieldwork workspace
                        </Drawer.Description>
                      </div>
                      <Drawer.Close
                        render={
                          <IconButton
                            variant="ghost"
                            aria-label="Close new campaign"
                            icon={<X />}
                          />
                        }
                      />
                    </Drawer.Header>
                    <Drawer.Core>
                      <Field.Root>
                        <Field.Label>Campaign name</Field.Label>
                        <Input
                          required
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Campaign name"
                        />
                      </Field.Root>
                      <Field.Root>
                        <Field.Label htmlFor={briefId}>Brief</Field.Label>
                        <Textarea
                          id={briefId}
                          rows={3}
                          value={brief}
                          onChange={(event) => setBrief(event.target.value)}
                        />
                      </Field.Root>
                      <Field.Root>
                        <Field.Label>Owner</Field.Label>
                        <Combobox.Root
                          items={["Nora Nguyen", "You", "Alex Rivera"]}
                          value={owner}
                          onValueChange={setOwner}
                          autoHighlight
                        >
                          <Combobox.InputGroup>
                            <Combobox.Input aria-label="Owner" placeholder="Search people" />
                            <InputGroup.Addon>
                              <Combobox.Clear aria-label="Clear owner search" />
                              <Combobox.Trigger aria-label="Open people list" />
                            </InputGroup.Addon>
                          </Combobox.InputGroup>
                          <Combobox.Portal>
                            <Combobox.Positioner>
                              <Combobox.Popup aria-label="People">
                                <Combobox.Empty>No people match.</Combobox.Empty>
                                <Combobox.List>
                                  {(person: string) => (
                                    <Combobox.Item key={person} value={person}>
                                      {person}
                                      <Combobox.ItemIndicator>
                                        <Check aria-hidden="true" />
                                      </Combobox.ItemIndicator>
                                    </Combobox.Item>
                                  )}
                                </Combobox.List>
                              </Combobox.Popup>
                            </Combobox.Positioner>
                          </Combobox.Portal>
                        </Combobox.Root>
                      </Field.Root>
                      <DateInput
                        label="Due date"
                        name="campaign-due-date"
                        value={due}
                        onValueChange={(value) =>
                          setDue(typeof value === "string" ? value : null)
                        }
                      />
                    </Drawer.Core>
                    <Drawer.Footer>
                      <Button
                        type="submit"
                        variant="solid"
                        disabled={!name.trim()}
                      >
                        Create campaign
                      </Button>
                      <Drawer.Close
                        render={<Button type="button" variant="outline" />}
                      >
                        Cancel
                      </Drawer.Close>
                    </Drawer.Footer>
                  </form>
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
      <div className="drawer-placeholder" aria-hidden="true">
        {campaigns.map((campaign) => <React.Fragment key={campaign.id}>
          <Skeleton style={{ width: "82%" }} />
          <Skeleton style={{ width: "62%" }} />
        </React.Fragment>)}
      </div>
      {created && <p role="status">Created {created}</p>}
    </div>
  );
}

export function ResponsivePresentationDemo() {
  const [open, setOpen] = React.useState(false);
  return <div className="drawer-workspace">
    <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="right">
      <Drawer.Trigger render={<Button variant="outline" />}>Source details</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Viewport gap="flush" mobileSize="full" className="ui-drawer-viewport--right">
          <Drawer.Backdrop />
          <Drawer.Popup aria-label="Campaign source details">
            <Drawer.Content>
              <Drawer.Header><Drawer.Title>Trailpack launch brief</Drawer.Title><Drawer.Description>Fieldwork · Spring 2027</Drawer.Description></Drawer.Header>
              <Drawer.Core><p>Review the approved audience, product facts, and image direction for the launch.</p></Drawer.Core>
              <Drawer.Footer><Drawer.Close render={<Button variant="outline" />}>Done</Drawer.Close></Drawer.Footer>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </div>;
}
