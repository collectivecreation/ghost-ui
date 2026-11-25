import { useEffect, useId, useRef, useState } from "react";
import { Image, Replace, Trash2 } from "lucide-react";
import { Button, IconButton } from "../../../../../src/components/ui/button";
import { Input } from "../../../../../src/components/ui/input";
import { Textarea } from "../../../../../src/components/ui/textarea";
import { Select } from "../../../../../src/components/ui/select";
import { FileUpload } from "../../../../../src/components/ui/file-upload";
import { NodeCard } from "../../../../../src/components/ui/node-card";

export type DraftContent = { type: "text" | "image"; title: string; text: string; image?: string };

export function DraftNodeCard({ initialType = "text", onSave, onCancel }: { initialType?: DraftContent["type"]; onSave: (content: DraftContent) => boolean; onCancel: () => void }) {
  const id = useId();
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const current = useRef<{ url?: string; version: number; saved: boolean }>({ version: 0, saved: false });
  useEffect(() => () => {
    current.current.version++;
    if (current.current.url && !current.current.saved) URL.revokeObjectURL(current.current.url);
  }, []);
  const remove = () => {
    current.current.version++;
    if (current.current.url) URL.revokeObjectURL(current.current.url);
    current.current.url = undefined;
    setImage(undefined); setReading(false); setError("");
  };
  const upload = async (file: File) => {
    const version = ++current.current.version;
    const url = URL.createObjectURL(file);
    setReading(true); setError("");
    try {
      const preview = new window.Image();
      preview.src = url;
      await preview.decode();
      if (current.current.version !== version) { URL.revokeObjectURL(url); return; }
      if (current.current.url) URL.revokeObjectURL(current.current.url);
      current.current.url = url;
      setImage(url);
    } catch {
      URL.revokeObjectURL(url);
      if (current.current.version === version) setError("This image could not be read. Choose another image.");
    } finally { if (current.current.version === version) setReading(false); }
  };
  return <NodeCard.Root variant="outline" className="graph-creative-demo__node node-canvas-draft nopan nowheel">
    <NodeCard.Header className="node-canvas-draft__drag-handle"><NodeCard.Title>New node</NodeCard.Title></NodeCard.Header>
    <NodeCard.Content>
      <form className="nodrag nopan nowheel" aria-label="New node" onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented) { event.stopPropagation(); onCancel(); } }} onSubmit={event => {
        event.preventDefault();
        if (!title.trim() || (type === "text" ? !text.trim() : !image) || reading) return;
        const saved = onSave({ type, title: title.trim(), text: text.trim(), image: type === "image" ? image : undefined });
        if (saved && type === "image") current.current.saved = true;
        if (!saved) setError("Choose a matching type and check that the starting port is still available.");
      }}>
        <div className="node-canvas-draft__field"><label id={`${id}-type`}>Type</label>
          <Select.Root value={type} onValueChange={value => { if (value === "text" || value === "image") { setType(value); setError(""); } }} items={[{ label: "Text", value: "text" }, { label: "Image", value: "image" }]}>
            <Select.Trigger variant="subtle" aria-labelledby={`${id}-type`}><Select.Value /><Select.Icon /></Select.Trigger>
            <Select.Portal><Select.Positioner><Select.Popup>{["text", "image"].map(value => <Select.Item key={value} value={value}><Select.ItemText>{value === "text" ? "Text" : "Image"}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
          </Select.Root>
        </div>
        <div className="node-canvas-draft__field"><label htmlFor={`${id}-title`}>Title</label><Input id={`${id}-title`} autoFocus variant="subtle" required maxLength={120} value={title} onChange={event => setTitle(event.target.value)} /></div>
        {type === "text" ? <div className="node-canvas-draft__field"><label htmlFor={`${id}-text`}>Text</label><Textarea id={`${id}-text`} variant="subtle" rows={4} required value={text} onChange={event => setText(event.target.value)} /></div> :
          <FileUpload.Root accept="image/png,image/jpeg,image/webp,image/gif,image/avif" maxFileSize={10 * 1024 * 1024} onFilesSelect={selection => {
            if (selection.accepted[0]) void upload(selection.accepted[0]);
            else if (selection.rejected.length) setError(selection.rejected.flatMap(item => item.errors.map(issue => issue.message)).join(" "));
          }}>
            <FileUpload.Input />
            <FileUpload.Dropzone variant="subtle" className="node-canvas-draft__upload" aria-label="Node image" aria-busy={reading || undefined}>
              {image ? <><img src={image} alt="New node preview" /><div className="node-canvas-draft__image-actions"><FileUpload.Trigger render={<Button variant="subtle" size="sm" leadingIcon={<Replace />}>Replace</Button>} /><IconButton aria-label="Remove image" variant="subtle" size="icon-sm" icon={<Trash2 />} onClick={remove} /></div></> : <FileUpload.Trigger render={<Button variant="ghost" leadingIcon={<Image />}>{reading ? "Reading image…" : "Upload image"}</Button>} />}
            </FileUpload.Dropzone>
          </FileUpload.Root>}
        {error && <p role="alert">{error}</p>}
        <div className="node-canvas-draft__actions"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" variant="solid" disabled={!title.trim() || (type === "text" ? !text.trim() : !image) || reading}>Save</Button></div>
      </form>
    </NodeCard.Content>
  </NodeCard.Root>;
}
