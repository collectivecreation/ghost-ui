import * as React from "react";
import { Check, ChevronDown, ChevronRight, Copy, Ellipsis, Folder, FolderInput, Pencil, Plus, Search } from "lucide-react";
import { Breadcrumb, type BreadcrumbItemData, type BreadcrumbSize } from "@/components/ui/breadcrumb";
import { IconButton } from "@/components/ui/button";
import { InputGroup } from "@/components/ui/input-group";
import { Select } from "@/components/ui/select";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Combobox } from "@/components/ui/combobox";
import { EmojiIconPicker, emojiIconPickerDefaultItems, type EmojiIconSelection } from "@/components/ui/emoji-icon-picker";
import "../breadcrumb-examples.css";

const pageIcons = [{ id: "search", label: "Search", content: { type: "emoji" as const, text: "🔎" } }, ...emojiIconPickerDefaultItems];

const path: BreadcrumbItemData[] = [
  { id: "workspace", label: "Workspace", href: "#workspace" },
  { id: "product", label: "Product", href: "#product" },
  { id: "ai", label: "AI workspace", href: "#ai" },
  { id: "projects", label: "Projects", href: "#projects" },
  { id: "agents", label: "Agents", href: "#agents" },
  { id: "research", label: "Research assistant", href: "#research" },
];
const pages: BreadcrumbItemData[] = [path[5],{id:"evaluation",label:"Evaluation plan",href:"#evaluation"},{id:"launch",label:"Launch checklist",href:"#launch"}];
const short = [path[0],path[4],path[5]];
function Example({children,name}:{children:React.ReactNode;name?:string}) {return <div className="web-breadcrumb-example" data-breadcrumb-case={name}>{children}</div>}
// Native hrefs remain copyable/openable. This local demo owns its in-page route.
function useLocation(initial:readonly BreadcrumbItemData[]) {
  const [items,setItems]=React.useState(initial);
  return {items,onClick:(event:React.MouseEvent<HTMLElement>)=>{
    const a=(event.target as Element).closest("a");const index=items.findIndex(item=>item.href===a?.getAttribute("href"));
    if(index>=0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();setItems(items.slice(0,index+1));}
  }};
}
export default function BreadcrumbDemo(){
 const [items,setItems]=React.useState<readonly BreadcrumbItemData[]>(path);
 const current=items[items.length-1];
 return <Example name="default"><Breadcrumb>
  <Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/>
  <Breadcrumb.Item><DropdownMenu.Root><DropdownMenu.Trigger render={<MoreButton label="Browse ancestor hierarchy"/>}/><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup><NestedItems items={items.slice(1,-1)} onPick={id=>setItems(items.slice(0,items.findIndex(item=>item.id===id)+1))}/></DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root></Breadcrumb.Item><Breadcrumb.Separator/>
  <Breadcrumb.Current><GroupedCurrentEditor key={current.id} initialName={current.label}/></Breadcrumb.Current>
 </Breadcrumb></Example>
}
export function Thumbnail(){return <Example name="thumbnail"><Breadcrumb.Trail items={short.slice(1)}/></Example>}
export function BasicBreadcrumbDemo(){const location=useLocation(short);return <Example name="basic"><Breadcrumb.Trail {...location}/></Example>}
export function WithIconsBreadcrumbDemo(){const location=useLocation(short.map((item,i)=>({...item,icon:i===0?<Folder/>:undefined})));return <Example name="icons"><Breadcrumb.Trail {...location}/></Example>}
export function SizeBreadcrumbDemo(){return <Example name="sizes">{(["xs","sm","base","lg"] as const).map(size=><Breadcrumb.Trail key={size} items={short} size={size} renderCurrent={item=><GroupedCurrentEditor initialName={item.label} controlSize={size}/>}/>)}</Example>}
export function CustomSeparatorBreadcrumbDemo(){const location=useLocation(short);return <Example name="separator"><Breadcrumb.Trail {...location} separator="/"/></Example>}
export function LongTrailBreadcrumbDemo(){const location=useLocation([path[0],path[4],{...path[5],label:"Research assistant handoff recommendations"}]);return <Example name="long"><div className="web-breadcrumb-constrained"><Breadcrumb.Trail {...location} maxItems={0}/></div></Example>}
export function CollapsedBreadcrumbDemo(){const location=useLocation(path);return <Example name="collapsed"><Breadcrumb.Trail {...location}/></Example>}

const MoreButton = React.forwardRef<HTMLButtonElement, Omit<React.ComponentPropsWithoutRef<typeof IconButton>, "icon"> & {label?:string}>(function MoreButton({label="Show hidden ancestors", ...props}, ref) {return <IconButton variant="ghost" size="icon-sm" aria-label={label} {...props} ref={ref} icon={<Ellipsis/>}/>});
function FlatMenu({items,onPick,label,children,value=null}:{items:readonly BreadcrumbItemData[];onPick:(id:string)=>void;label:string;children:React.ReactElement;value?:string|null}) {
 return <Select.Root items={items.map(item=>({value:item.id,label:item.label}))} value={value} onValueChange={value=>{if(value)onPick(value)}}>
   <Select.Trigger compact variant="ghost" aria-label={label} render={children}/>
   <Select.Portal><Select.Positioner><Select.Popup><Select.List>{items.map(item=><Select.Item key={item.id} value={item.id}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator><Check/></Select.ItemIndicator></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
 </Select.Root>
}
function SearchMenu({items,onPick,label,children}:{items:readonly BreadcrumbItemData[];onPick:(id:string)=>void;label:string;children:React.ReactElement}){
 const [open,setOpen]=React.useState(false);
 return <Combobox.Root<BreadcrumbItemData> items={[...items]} open={open} onOpenChange={setOpen} itemToStringLabel={(item:BreadcrumbItemData)=>item.label} onValueChange={(item:BreadcrumbItemData|null)=>{if(item){onPick(item.id);setOpen(false)}}}>
  <Combobox.Trigger aria-label={label} render={children}/><Combobox.Portal><Combobox.Positioner sideOffset={8}><Combobox.Popup className="web-breadcrumb-search">
   <Combobox.InputGroup><InputGroup.Addon><Search aria-hidden="true"/></InputGroup.Addon><Combobox.Input aria-label={label} placeholder="Search pages…"/></Combobox.InputGroup>
   <Combobox.List>{(item:BreadcrumbItemData)=><Combobox.Item key={item.id} value={item}>{item.label}</Combobox.Item>}</Combobox.List>
   <Combobox.Empty>No pages found</Combobox.Empty>
  </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
 </Combobox.Root>
}
function NestedItems({items,onPick}:{items:readonly BreadcrumbItemData[];onPick:(id:string)=>void}){
 const [first,...rest]=items;if(!first)return null;
 return <><DropdownMenu.Item onClick={()=>onPick(first.id)}>Open {first.label}</DropdownMenu.Item>{rest.length>0&&<DropdownMenu.SubmenuRoot><DropdownMenu.SubmenuTrigger>{rest[0].label}<ChevronRight/></DropdownMenu.SubmenuTrigger><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup><NestedItems items={rest} onPick={onPick}/></DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.SubmenuRoot>}</>
}
function OverflowExample({kind}:{kind:"select"|"nested"|"search"}){
 const [items,setItems]=React.useState<readonly BreadcrumbItemData[]>(path);
 const pick=(id:string)=>{const index=items.findIndex(item=>item.id===id);setItems(items.slice(0,index+1))};
 return <Example name={`overflow-${kind}`}><Breadcrumb.Trail items={items} renderOverflow={hidden=>kind==="select"?<FlatMenu items={hidden} onPick={pick} label="Select ancestor"><MoreButton label="Select ancestor"/></FlatMenu>:kind==="search"?<SearchMenu items={hidden} onPick={pick} label="Search ancestors"><MoreButton label="Search ancestors"/></SearchMenu>:<DropdownMenu.Root><DropdownMenu.Trigger render={<MoreButton label="Browse ancestor hierarchy"/>}/><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup><NestedItems items={hidden} onPick={pick}/></DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>}/></Example>
}
export function SelectOverflowBreadcrumbDemo(){return <OverflowExample kind="select"/>}
export function NestedOverflowBreadcrumbDemo(){return <OverflowExample kind="nested"/>}
export function SearchOverflowBreadcrumbDemo(){return <OverflowExample kind="search"/>}

type RenderPageAction = (name: string, select: (name: string) => void) => React.ReactNode;

function CurrentEditor({initialName="Research assistant",sizing="content",maxWidth="18rem",render}:{initialName?:string;sizing?:"content"|"fill";maxWidth?:React.CSSProperties["maxWidth"];render?:(input:React.ReactElement,name:string,select:(name:string)=>void)=>React.ReactNode}){
 const [name,setName]=React.useState(initialName);const [draft,setDraft]=React.useState(name);
 const cancel=React.useRef(false);
 function commit(){if(cancel.current){cancel.current=false;return}const next=draft.trim();if(next){setName(next);setDraft(next)}else setDraft(name)}
 const input=<Breadcrumb.Editable aria-label="Page name" value={draft} onValueChange={setDraft} maxWidth={maxWidth} sizing={sizing} onBlur={commit} onKeyDown={event=>{
  if(event.nativeEvent.isComposing)return;
  if(event.key==="Enter"){event.preventDefault();commit();event.currentTarget.blur()}
  if(event.key==="Escape"){event.preventDefault();cancel.current=true;setDraft(name);event.currentTarget.blur()}
 }}/>;
 return render ? render(input, name, next => { setName(next); setDraft(next); }) : input;
}
function GroupedCurrentEditor({initialName,controlSize="sm",renderAction}:{initialName?:string;controlSize?:BreadcrumbSize;renderAction?:RenderPageAction}) {
 const [icon,setIcon]=React.useState<EmojiIconSelection|null>({id:"search"});
 return <CurrentEditor initialName={initialName} render={(input,name,select)=><InputGroup.Root variant="ghost" controlSize={controlSize}><InputGroup.Addon><EmojiIconPicker items={pageIcons} value={icon} onValueChange={setIcon} triggerProps={{"aria-label":"Choose page emoji"}}/></InputGroup.Addon>{input}{renderAction&&<InputGroup.Addon>{renderAction(name,select)}</InputGroup.Addon>}</InputGroup.Root>}/>;
}
export function EditableBreadcrumbDemo(){return <Example name="editable"><Breadcrumb><Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Link href="#agents">Agents</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Current><CurrentEditor/></Breadcrumb.Current></Breadcrumb></Example>}
export function InputGroupBreadcrumbDemo(){return <Example name="editable-input-group"><Breadcrumb><Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Link href="#agents">Agents</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Current><GroupedCurrentEditor renderAction={(name,select)=><FlatMenu items={pages} value={pages.find(page=>page.label===name)?.id??null} onPick={id=>{const page=pages.find(page=>page.id===id);if(page)select(page.label)}} label="Switch editable page"><IconButton variant="ghost" size="icon-sm" aria-label="Switch editable page" icon={<ChevronDown/>}/></FlatMenu>}/></Breadcrumb.Current></Breadcrumb></Example>}
export const EmojiBreadcrumbDemo=InputGroupBreadcrumbDemo;
export function FillEditableBreadcrumbDemo(){return <Example name="editable-fill"><div className="web-breadcrumb-constrained"><Breadcrumb><Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Current><CurrentEditor sizing="fill" maxWidth="100%"/></Breadcrumb.Current></Breadcrumb></div></Example>}
export function CurrentPageBreadcrumbDemo({select=false}:{select?:boolean}){
 const [current,setCurrent]=React.useState(pages[0]);const choose=(id:string)=>setCurrent(pages.find(page=>page.id===id)!);
 const trigger=<IconButton variant="ghost" size="icon-sm" aria-label="Switch page" icon={<ChevronDown/>}/>;
 return <Example name={select?"current-select":"current-search"}><Breadcrumb><Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Link href="#agents">Agents</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Current trailing={select?<FlatMenu items={pages} value={current.id} onPick={choose} label="Switch page" children={trigger}/>:<SearchMenu items={pages} onPick={choose} label="Switch page" children={trigger}/>}>{current.label}</Breadcrumb.Current></Breadcrumb></Example>
}
export function CurrentSelectBreadcrumbDemo(){return <CurrentPageBreadcrumbDemo select/>}
export function ActionsBreadcrumbDemo(){
 const [name,setName]=React.useState("Research assistant");const [draft,setDraft]=React.useState(name);const [editing,setEditing]=React.useState(false);const [parent,setParent]=React.useState("Agents");const [notice,setNotice]=React.useState("");
 const input=React.useRef<HTMLElement>(null);React.useEffect(()=>{if(editing)(input.current as HTMLInputElement)?.focus()},[editing]);
 function rename(){const next=draft.trim();if(next)setName(next);else setDraft(name);setEditing(false)}
 return <Example name="actions"><Breadcrumb><Breadcrumb.Link href="#workspace">Workspace</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Link href={`#${parent.toLowerCase()}`}>{parent}</Breadcrumb.Link><Breadcrumb.Separator/><Breadcrumb.Current trailing={<DropdownMenu.Root><DropdownMenu.Trigger render={<MoreButton label="Page actions"/>}/><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
  <DropdownMenu.Item onClick={()=>{setDraft(name);setEditing(true)}}><Pencil/>Rename</DropdownMenu.Item>
  <DropdownMenu.SubmenuRoot><DropdownMenu.SubmenuTrigger><FolderInput/>Move to<ChevronRight/></DropdownMenu.SubmenuTrigger><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>{["Agents","Projects","Archive"].map(p=><DropdownMenu.Item key={p} onClick={()=>{setParent(p);setNotice(`Moved to ${p}`)}}>{p}</DropdownMenu.Item>)}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.SubmenuRoot>
  <DropdownMenu.Item onClick={()=>{setName(`${name} copy`);setNotice("Page duplicated")}}><Plus/>Duplicate</DropdownMenu.Item>
  <DropdownMenu.Separator/><DropdownMenu.Item onClick={async()=>{try{await navigator.clipboard.writeText(`${location.origin}${location.pathname}#research`);setNotice("Link copied")}catch{setNotice("Could not copy link")}}}><Copy/>Copy link</DropdownMenu.Item>
 </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>}>{editing?<Breadcrumb.Editable ref={input} aria-label="Rename page" value={draft} onValueChange={setDraft} onBlur={rename} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)rename();if(e.key==="Escape"){setDraft(name);setEditing(false)}}}/>:name}</Breadcrumb.Current></Breadcrumb><span className="web-breadcrumb-result" role="status">{notice}</span></Example>
}
