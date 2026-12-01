import { useState } from "react";
import { Diagram, NodeCard, applyGraphChange, type GraphValue, type GraphNode } from "@/components/ui/diagram";
import { GraphViewport } from "@/components/ui/graph-viewport";
import { Avatar } from "@/components/ui/avatar";
import { diceAvatarUrl } from "@/components/ui/avatar-starters";
import { Progress } from "@/components/ui/progress";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { Popover } from "@/components/ui/popover";
import "./diagram-demo.css";

interface Person { role: string; agent?: boolean; note?: string; avatarSeed?: string; skinColor?: string }
const people: GraphValue<Person> = {
  nodes: [
    { id: "maya", label: "Maya Chen", data: { role: "CEO", skinColor: "f3c6a5" } },
    { id: "sam", label: "Sam Rivera", data: { role: "CPO", skinColor: "c58b62" } },
    { id: "alex", label: "Alex Morgan", data: { role: "CTO", skinColor: "895235" } },
    { id: "robin", label: "Robin Park", data: { role: "Head of Design", skinColor: "f9d8c4" } },
    { id: "taylor", label: "Taylor Kim", data: { role: "Head of Research", skinColor: "dfab81" } },
    { id: "jordan", label: "Jordan Lee", data: { role: "Platform manager", skinColor: "f3c6a5" } },
    { id: "casey", label: "Casey Allen", data: { role: "Product designer", skinColor: "a86d4f" } },
    { id: "avery", label: "Avery Singh", data: { role: "User researcher", skinColor: "c58b62" } },
    { id: "morgan", label: "Morgan Diaz", data: { role: "Product engineer", skinColor: "dfab81" } },
  ],
  edges: [
    { id: "maya-sam", source: "maya", target: "sam", role: "reporting" },
    { id: "maya-alex", source: "maya", target: "alex", role: "reporting" },
    { id: "sam-robin", source: "sam", target: "robin", role: "reporting" },
    { id: "sam-taylor", source: "sam", target: "taylor", role: "reporting" },
    { id: "alex-jordan", source: "alex", target: "jordan", role: "reporting" },
    { id: "robin-casey", source: "robin", target: "casey", role: "reporting" },
    { id: "taylor-avery", source: "taylor", target: "avery", role: "reporting" },
    { id: "jordan-morgan", source: "jordan", target: "morgan", role: "reporting" },
  ],
};
const compactPeople: GraphValue<Person> = { nodes: people.nodes.slice(0, 3), edges: people.edges.slice(0, 2) };
type PersonLayout = "inline" | "compact" | "stacked" | "centered";
function PersonCard({ node, layout = "inline" }: { node: GraphNode<Person>; layout?: PersonLayout }) {
  const seed = node.data?.avatarSeed ?? node.id;
  const skinColor = node.data?.skinColor;
  return <div className="diagram-demo-person" data-layout={layout}>
    <div className="diagram-demo-person-identity">
      <Avatar name={node.label} seed={seed} src={skinColor && diceAvatarUrl("dylan", { seed, skinColor })} kind={node.data?.agent ? "agent" : "human"} className={layout === "compact" ? "ui-avatar-small" : undefined} aria-hidden="true" />
      <div className="diagram-demo-person-copy"><span className="diagram-demo-name">{node.label}</span><span>{node.data?.role}</span></div>
    </div>
    {node.data?.note && <small className="diagram-demo-person-meta">{node.data.note}</small>}
  </div>;
}
function Organization({ initial = compactPeople, editable = false, compact = false, fail = false, viewport = false, connector = "elbow" }: { initial?: GraphValue<Person>; editable?: boolean; compact?: boolean; fail?: boolean; viewport?: boolean; connector?: "elbow" | "straight" | "bezier" }) {
  const [value, setValue] = useState(initial);
  const [reject, setReject] = useState(fail);
  return <div className={`diagram-demo${compact ? " diagram-demo--thumbnail" : viewport?" diagram-demo--viewport":""}`} inert={compact||undefined} aria-hidden={compact||undefined}>
    {!compact && <div className="diagram-demo-heading">{initial === people ? "Product organization" : initial === compactPeople ? "Product team" : "Product intelligence"}</div>}
    <Diagram value={value} viewport={viewport ? GraphViewport : undefined} connector={connector} editable={editable} aria-label="Product organization" nodeWidth={184}
      onChange={async change => { if (reject) { setReject(false); throw new Error("Could not save this change. Try again."); } setValue(current => applyGraphChange(current, change)); }}
      createNode={({id,label,formData}) => ({id,label,data:{role:String(formData?.get("role")||"Product team"),avatarSeed:String(formData?.get("avatarSeed")||id)}})}
      renderNode={node => <PersonCard node={node} />}
      relationshipTypes={[{value:"reporting",label:"Reporting line"},{value:"taskforce",label:"Taskforce"},{value:"paired",label:"Human–agent pairing"}]}
    />
  </div>;
}
export default function Demo() { return <Organization />; }
export function Thumbnail() { return <Organization compact />; }
export function ViewportOrganization() { return <Organization editable viewport />; }
export function ConnectorVariants() {
  const [connector, setConnector] = useState<"elbow" | "straight" | "bezier">("elbow");
  return <div className="diagram-demo diagram-alignment-demo"><ToggleGroup content="text" aria-label="Connector shape" value={[connector]} onValueChange={value => value[0] && setConnector(value[0] as typeof connector)}>{(["elbow", "straight", "bezier"] as const).map(shape => <Toggle key={shape} value={shape}>{shape === "elbow" ? "Elbow" : shape === "straight" ? "Straight" : "Bezier"}</Toggle>)}</ToggleGroup><Diagram value={compactPeople} connector={connector} aria-label="Product team connectors" renderNode={node => <PersonCard node={node} />} nodeWidth={184} /></div>;
}
export function EditableOrganization() { return <Organization editable />; }
const paired: GraphValue<Person> = {
  nodes: [...people.nodes.slice(0,6),
    {id:"research-agent",label:"Research agent",data:{role:"AI agent",agent:true,note:"Paired with Taylor Kim"}},
    {id:"code-agent",label:"Code agent",data:{role:"AI agent",agent:true,note:"Paired with Jordan Lee"}},
    {id:"partner",label:"Priya Shah",data:{role:"External researcher",note:"Northstar · Contractor",skinColor:"a86d4f"}},
  ],
  edges:[...people.edges.slice(0,5),
    {id:"taylor-agent",source:"taylor",target:"research-agent",role:"reporting"},
    {id:"jordan-agent",source:"jordan",target:"code-agent",role:"reporting"},
    {id:"shared-partner",source:"taylor",target:"partner",role:"reporting"},
    {id:"partner-taskforce",source:"jordan",target:"partner",role:"taskforce",line:"dashed",label:"Launch taskforce"},
    {id:"agent-pair",source:"robin",target:"research-agent",role:"paired",line:"dotted",label:"Design review"},
  ],
};
export function HumanAgents() { return <Organization initial={paired} editable />; }
const shared: GraphValue<Person> = {nodes:people.nodes.slice(0,6),edges:[...people.edges.slice(0,5),{id:"shared-research",source:"alex",target:"taylor",role:"reporting"},{id:"skip-level",source:"maya",target:"jordan",role:"advisory",line:"dashed",label:"Architecture review"}]};
export function SharedParents() { return <Organization initial={shared} editable />; }
export function SaveFailure() { return <Organization editable fail />; }
export function EmptyOrganization() { return <Organization initial={{nodes:[],edges:[]}} editable />; }

interface Goal { owner: string; progress: number; kind: string }
const goals: GraphValue<Goal> = {
  nodes:[
    {id:"trusted",label:"Make AI answers trustworthy",data:{owner:"Maya Chen",progress:68,kind:"Company objective"}},
    {id:"citations",label:"Citations in every grounded answer",data:{owner:"Sam Rivera",progress:82,kind:"Key result"}},
    {id:"quality",label:"Raise answer quality to 90%",data:{owner:"Taylor Kim",progress:64,kind:"Key result"}},
    {id:"grounding",label:"Ship source verification",data:{owner:"Jordan Lee",progress:75,kind:"Initiative"}},
    {id:"evals",label:"Evaluate 1,000 real questions",data:{owner:"Avery Singh",progress:48,kind:"Initiative"}},
  ],edges:[
    {id:"trusted-citations",source:"trusted",target:"citations",role:"alignment"},
    {id:"trusted-quality",source:"trusted",target:"quality",role:"alignment"},
    {id:"citations-grounding",source:"citations",target:"grounding",role:"alignment"},
    {id:"quality-evals",source:"quality",target:"evals",role:"alignment"},
  ],
};
export function StrategyMap() {
  const [value,setValue]=useState(goals);
  return <div className="diagram-demo"><div className="diagram-demo-heading">Q4 · Trustworthy answers</div>
    <Diagram value={value} hierarchyRole="alignment" connectionRole="alignment" editable nodeWidth={248} aria-label="Q4 strategy map"
      onChange={change=>setValue(current=>applyGraphChange(current,change,{hierarchyRole:"alignment"}))}
      renderNode={node=><div className="diagram-demo-goal"><small>{node.data?.kind}</small><span className="diagram-demo-name">{node.label}</span><span>{node.data?.owner}</span></div>}
      renderNodeFooter={node=><Progress.Root className="diagram-demo-goal-progress" value={node.data?.progress??0}><Progress.Label>Progress</Progress.Label><Progress.Value /><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>}
      createNode={({id,label})=>({id,label,data:{owner:"Unassigned",progress:0,kind:"Initiative"}})} />
  </div>;
}

export function NodeCards() {
  const examples: { layout: PersonLayout; label: string; node: GraphNode<Person> }[] = [
    { layout: "inline", label: "Inline", node: { id: "priya", label: "Priya Shah", data: { role: "External researcher", note: "Northstar · Contractor", skinColor: "a86d4f" } } },
    { layout: "compact", label: "Smaller avatar", node: { id: "sam", label: "Sam Rivera", data: { role: "CPO", note: "Product organization", skinColor: "c58b62" } } },
    { layout: "stacked", label: "Avatar row", node: { id: "research", label: "Research agent", data: { role: "AI research", agent: true, note: "Paired with Taylor Kim" } } },
    { layout: "centered", label: "Centered", node: { id: "code", label: "Code agent", data: { role: "AI engineering", agent: true, note: "Paired with Jordan Lee" } } },
  ];
  return <div className="diagram-demo-node-cards">{examples.map(({ layout, label, node }) =>
    <div className="diagram-demo-card-example" key={layout}>
      <span className="diagram-demo-card-label">{label}</span>
      <NodeCard.Root tabIndex={0} aria-label={`${label} node card`}><NodeCard.Content><PersonCard node={node} layout={layout} /></NodeCard.Content></NodeCard.Root>
    </div>
  )}</div>;
}

export function NodeCardSurfaces() {
  const node: GraphNode<Person> = { id: "research", label: "Research agent", data: { role: "AI research", agent: true, note: "Paired with Taylor Kim" } };
  return <div className="diagram-demo-node-cards">{(["outline", "subtle", "ghost"] as const).map((variant, index) =>
    <div className="diagram-demo-card-example" key={variant}>
      <span className="diagram-demo-card-label">{variant}</span>
      <NodeCard.Root variant={variant} tabIndex={0} aria-label={`${variant} node card`}>
        <NodeCard.Content><PersonCard node={node} /></NodeCard.Content>
        <NodeCard.Footer>{["Ready", "Reviewing sources", "Waiting for review"][index]}</NodeCard.Footer>
      </NodeCard.Root>
    </div>
  )}</div>;
}

export function AlignmentOrganization() {
  const [align, setAlign] = useState<"center" | "start">("center");
  return <div className="diagram-demo diagram-alignment-demo"><ToggleGroup content="text" aria-label="Hierarchy alignment" value={[align]} onValueChange={value => value[0] && setAlign(value[0] as "center" | "start")}>
    <Toggle value="center">Top center</Toggle><Toggle value="start">Top left</Toggle>
  </ToggleGroup><Diagram value={compactPeople} align={align} aria-label="Product team hierarchy" renderNode={node => <PersonCard node={node} />} nodeWidth={184} /></div>;
}
export function OutlineOrganization() { return <AlignmentOrganization />; }

export function ConditionalWorkflow() {
  const [rule, setRule] = useState("Contains a product image");
  const [draft, setDraft] = useState(rule);
  const [open, setOpen] = useState(false);
  const usesImage = rule === "Contains a product image";
  const value: GraphValue<{ description: string }> = {
    nodes: [
      { id: "request", label: "New request", data: { description: "Creative intake" } },
      { id: "rule", label: "Request type", data: { description: rule } },
      { id: "image", label: "Generate image", data: { description: usesImage ? "Image request" : "Otherwise" } },
      { id: "copy", label: "Draft copy", data: { description: usesImage ? "Otherwise" : "Copy request" } },
    ],
    edges: [
      { id: "request-rule", source: "request", target: "rule", role: "condition" },
      { id: "image", source: "rule", target: "image", role: "condition", label: "Image" },
      { id: "copy", source: "rule", target: "copy", role: "condition", label: "Copy" },
    ],
  };
  return <div className="diagram-demo diagram-conditional"><div className="diagram-conditional-heading"><span>Request routing</span><Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger render={<Button variant="outline" size="sm" />}>Configure rule</Popover.Trigger><Popover.Portal><Popover.Positioner><Popover.Popup><Popover.Arrow /><Popover.Header><Popover.Title>Configure branch</Popover.Title><Popover.Close aria-label="Close rule editor" /></Popover.Header><Popover.Core><Field.Root><Field.Label>Request type</Field.Label><Input value={draft} onValueChange={setDraft} /></Field.Root></Popover.Core><Popover.Footer><Button variant="ghost" onClick={() => { setDraft(rule); setOpen(false); }}>Cancel</Button><Button onClick={() => { setRule(draft.trim() || rule); setOpen(false); }}>Save rule</Button></Popover.Footer></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root></div>
    <Diagram value={value} hierarchyRole="condition" collapsible={false} aria-label="Request type branches" nodeWidth={184} renderNode={node => <><NodeCard.Header><NodeCard.Title>{node.label}</NodeCard.Title></NodeCard.Header><NodeCard.Content>{node.data?.description}</NodeCard.Content></>} />
  </div>;
}
