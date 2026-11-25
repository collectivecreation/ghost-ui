import * as React from "react";
import { Plus } from "lucide-react";
import { FileUpload, type FileUploadRejection, type FileUploadSelection } from "@/components/ui/file-upload";
import { Attachment, AttachmentList, type AttachmentFile } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Field } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Composer, ComposerInput, ComposerToolbar, ComposerSubmit, ComposerAttachments } from "@/components/ui/composer";
import "./file-upload.css";

type RecordFile = { view: AttachmentFile; native?: File };
type Variant = "default" | "empty" | "compact" | "trigger" | "single" | "images" | "subtle" | "disabled" | "full" | "rejected" | "long";
const starter: RecordFile[] = [
  { view: { id: "interviews", name: "Interview notes.pdf", mediaType: "application/pdf", size: 2_516_582 } },
  { view: { id: "survey", name: "Survey results.csv", mediaType: "text/csv", size: 188_416 } },
];

function useSelectedFiles(initial: RecordFile[], maxFiles: number, single = false) {
  const [files, setFiles] = React.useState(initial);
  const [rejected, setRejected] = React.useState<FileUploadRejection[]>([]);
  const current = React.useRef(files);
  const urls = React.useRef(new Set<string>());
  const sequence = React.useRef(0);
  React.useEffect(() => () => { for (const url of urls.current) URL.revokeObjectURL(url); urls.current.clear(); }, []);
  const commit = (next: RecordFile[]) => { current.current = next; setFiles(next); };
  const release = (file: RecordFile) => {
    if (file.view.url && urls.current.delete(file.view.url)) URL.revokeObjectURL(file.view.url);
  };
  const select = (selection: FileUploadSelection) => {
    const available = single ? 1 : Math.max(0, maxFiles - current.current.length);
    const accepted = selection.accepted.slice(0, available);
    const overflow = selection.accepted.slice(available).map(file => ({ file, name: file.name, errors: [{ code: "file-count", message: "Remove a file to add another." }] }));
    setRejected([...selection.rejected, ...overflow]);
    const added = accepted.map((native): RecordFile => {
      const id = `selected-${++sequence.current}`;
      const url = /^(image\/(png|jpeg|webp|gif|avif))$/.test(native.type) && typeof URL.createObjectURL === "function" ? URL.createObjectURL(native) : undefined;
      if (url) urls.current.add(url);
      return { native, view: { id, name: native.name, mediaType: native.type, size: native.size, url } };
    });
    if (!added.length) return;
    if (single) current.current.forEach(release);
    commit(single ? added : [...current.current, ...added]);
  };
  const remove = (file: AttachmentFile) => {
    const found = current.current.find(item => item.view.id === file.id);
    if (found) release(found);
    commit(current.current.filter(item => item.view.id !== file.id));
  };
  return { files, rejected, select, remove, dismiss: () => setRejected([]) };
}

function restoreFocus(ref: React.RefObject<HTMLElement | null>) {
  requestAnimationFrame(() => {
    const node = ref.current;
    if (!node) return;
    const target = node instanceof HTMLButtonElement && !node.disabled ? node
      : (node.closest(".ui-file-upload") ?? node).querySelector<HTMLButtonElement>("button:not(:disabled):not(.ui-sr-only)");
    target?.focus();
  });
}

function SelectionErrors({ rejected, onDismiss, id, focusRef }: { rejected: FileUploadRejection[]; onDismiss: () => void; id?: string; focusRef: React.RefObject<HTMLElement | null> }) {
  if (!rejected.length) return null;
  return <Banner id={id} className="file-upload-example__errors" tone="danger" icon={null} width="fill" role="note" dismissLabel="Dismiss file errors"
    onDismiss={() => { onDismiss(); restoreFocus(focusRef); }}>
    {rejected.map((item, index) => <React.Fragment key={`${item.name}-${index}`}>{index ? <br /> : null}{item.name}: {item.errors.map(error => error.message).join(" ")}</React.Fragment>)}
  </Banner>;
}

export default function FileUploadExample({ variant = "default" }: { variant?: Variant }) {
  const single = variant === "single";
  const initial = variant === "empty" || variant === "compact" || variant === "subtle" || variant === "disabled" ? []
    : variant === "long" ? [{ view: { ...starter[0].view, name: "Customer_interview_findings_and_product_recommendations_November_2026.pdf" } }]
    : variant === "full" ? [...starter, ...["Product brief.pdf", "Research plan.txt", "Support themes.csv"].map((name, index) => ({ view: { id: `sample-${index}`, name, size: 24_576 } }))]
    : variant === "images" ? [{ view: { id: "workspace", name: "Workspace.jpg", mediaType: "image/jpeg", size: 493_568, url: "/attachments/desk.jpg" } }, { view: { id: "team", name: "Team space.jpg", mediaType: "image/jpeg", size: 753_664, url: "/attachments/office.jpg" } }]
    : single || variant === "trigger" || variant === "rejected" ? starter.slice(0, 1) : starter;
  const selection = useSelectedFiles(initial, 5, single);
  const [showSampleErrors, setShowSampleErrors] = React.useState(variant === "rejected");
  const id = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const count = selection.files.length;
  const showCount = !single && variant !== "trigger";
  const errors = showSampleErrors ? [
    { name: "Customer_interview_recording_November_2026.mov", errors: [{ code: "file-type", message: "Use a PDF, TXT or CSV file." }] },
    { name: "Findings.pdf", errors: [{ code: "file-size", message: "The file exceeds 20 MB." }] },
  ] : selection.rejected;
  const choose = <FileUpload.Trigger ref={trigger} id={`${id}-trigger`} aria-label="Browse files">
    Browse files
  </FileUpload.Trigger>;
  const remove = (file: AttachmentFile) => {
    selection.remove(file);
    restoreFocus(trigger);
  };
  return <Field.Root invalid={errors.length > 0} className={`file-upload-example${variant === "long" ? " file-upload-example--narrow" : ""}`}>
    <FileUpload.Root aria-labelledby={`${id}-label`} aria-describedby={`${id}-help${showCount ? ` ${id}-count` : ""}${errors.length ? ` ${id}-errors` : ""}`} accept={variant === "images" ? "image/png,image/jpeg,image/webp" : ".pdf,.txt,.csv"}
      multiple={!single} maxFiles={single ? 1 : 5} selectedCount={count} maxFileSize={20 * 1024 * 1024} disabled={variant === "disabled"}
      onFilesSelect={result => { setShowSampleErrors(false); selection.select(result); }}>
      <FileUpload.Input />
      <div className="file-upload-example__heading">
        <Field.Label id={`${id}-label`} htmlFor={`${id}-trigger`}>{single ? "Source document" : variant === "images" ? "Visual references" : "Research sources"}</Field.Label>
        {showCount ? <Field.Description id={`${id}-count`} className="file-upload-example__count">{count} of 5 files</Field.Description> : null}
      </div>
      {variant === "trigger" || single ? <div className="file-upload-example__inline">{choose}<Field.Description id={`${id}-help`}>{single ? "One PDF, TXT or CSV · Up to 20 MB" : "PDF, TXT or CSV · Up to 20 MB each"}</Field.Description></div>
        : <FileUpload.Dropzone density={variant === "compact" ? "compact" : "default"} layout={variant === "compact" ? "inline" : "stacked"} variant={variant === "subtle" ? "subtle" : "outline"}>
          {state => <>
            <span>{state.rejected ? "This file type is not supported" : state.dragging ? "Drop files to add" : state.pending ? "Reading files…" : variant === "images" ? "Choose an image or drop it here" : "Choose a file or drop it here"}</span>
            {choose}
            <Field.Description id={`${id}-help`}>{variant === "disabled" ? "File uploads are disabled for this project" : count === 5 ? "Remove a file to add another" : variant === "images" ? "PNG, JPG or WebP · 20 MB each" : "PDF, TXT or CSV · 20 MB each"}</Field.Description>
          </>}
        </FileUpload.Dropzone>}
      {variant !== "disabled" && <SelectionErrors id={`${id}-errors`} rejected={errors} focusRef={trigger} onDismiss={() => { setShowSampleErrors(false); selection.dismiss(); }} />}
      {count ? <AttachmentList aria-label="Selected research files" className={variant === "images" ? "file-upload-example__images" : undefined}>
        {selection.files.map(({ view }) => <li key={view.id}><Attachment file={view} media={variant === "images" && view.url ? <img src={view.url} alt="" /> : undefined} size={variant === "long" ? "sm" : "default"} orientation={variant === "images" ? "vertical" : "horizontal"} onRemove={remove} /></li>)}
      </AttachmentList> : null}
    </FileUpload.Root>
  </Field.Root>;
}

export function Thumbnail() {
  const selection = useSelectedFiles(starter.slice(0, 1), 5);
  return <div className="file-upload-thumbnail"><FileUpload.Root multiple maxFiles={5} selectedCount={selection.files.length} accept=".pdf,.txt,.csv" maxFileSize={20 * 1024 * 1024} onFilesSelect={selection.select} aria-label="Research sources">
    <FileUpload.Input /><FileUpload.Dropzone density="compact"><span>Choose a file or drop it here</span><FileUpload.Trigger>Browse files</FileUpload.Trigger><span className="ui-caption">PDF, TXT or CSV · 20 MB each</span></FileUpload.Dropzone>
    <AttachmentList aria-label="Selected files">{selection.files.map(({ view }) => <li key={view.id}><Attachment file={view} onRemove={selection.remove} /></li>)}</AttachmentList>
    {selection.rejected.length ? <span role="status">Some files could not be added.</span> : null}
  </FileUpload.Root></div>;
}

export function TransferExample({ state = "uploading" }: { state?: "uploading" | "unknown" | "failed" | "cancelled" | "processing" }) {
  const [file, setFile] = React.useState<AttachmentFile | null>(() => ({ ...starter[0].view, status: state === "failed" ? "error" : state === "cancelled" ? "cancelled" : state === "processing" ? "ready" : "uploading", progress: state === "uploading" ? 64 : undefined, error: state === "failed" ? "Connection lost. Try again." : undefined }));
  const root = React.useRef<HTMLDivElement>(null);
  return <div ref={root} className="file-upload-example">{file ? <Attachment file={file} aria-busy={state === "processing" || file.status === "uploading" || undefined}
    onRemove={() => { setFile(null); restoreFocus(root); }} onCancel={() => { setFile(current => current && ({ ...current, status: "cancelled", progress: undefined })); restoreFocus(root); }}
    onRetry={() => { setFile(current => current && ({ ...current, status: "uploading", error: undefined, progress: undefined })); restoreFocus(root); }}>
    {state === "processing" ? <><Progress.Background value={null} label={`Processing ${file.name}`} /><span className="file-upload-example__processing">Processing…</span></> : null}
  </Attachment> : <FileUploadExample variant="empty" />}</div>;
}

export function FormExample() {
  const selection = useSelectedFiles([], 1, true);
  const [message, setMessage] = React.useState("");
  const id = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  return <form className="file-upload-example" onSubmit={event => {
    event.preventDefault(); const data = new FormData();
    for (const record of selection.files) if (record.native) data.append("files", record.native);
    const selected = data.get("files");
    setMessage(selected instanceof File ? `${selected.name} is ready to import.` : "Choose a CSV file.");
  }}>
    <Field.Root invalid={selection.rejected.length > 0}>
      <FileUpload.Root aria-labelledby={id} aria-describedby={`${id}-help${selection.rejected.length ? ` ${id}-errors` : ""}`} accept=".csv" maxFileSize={20 * 1024 * 1024} onFilesSelect={result => { selection.select(result); setMessage(""); }}>
        <Field.Label id={id} htmlFor={`${id}-trigger`}>Import customer feedback</Field.Label><FileUpload.Input />
        <FileUpload.Dropzone><span>Choose a CSV file or drop it here</span><FileUpload.Trigger ref={trigger} id={`${id}-trigger`} aria-label="Browse files">Browse files</FileUpload.Trigger><span id={`${id}-help`} className="ui-caption">CSV · Up to 20 MB</span></FileUpload.Dropzone>
        <SelectionErrors id={`${id}-errors`} rejected={selection.rejected} focusRef={trigger} onDismiss={selection.dismiss} />
        {selection.files.map(({ view }) => <Attachment key={view.id} file={view} onRemove={file => { selection.remove(file); setMessage(""); restoreFocus(trigger); }} />)}
        <div className="file-upload-example__submit"><Button type="submit" variant="solid" disabled={!selection.files.length}>Prepare import</Button></div>
        {message ? <span role="status">{message}</span> : null}
      </FileUpload.Root>
    </Field.Root>
  </form>;
}

export function ComposerExample() {
  const selection = useSelectedFiles(starter.slice(0, 1), 5);
  const id = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [message, setMessage] = React.useState("");
  return <Field.Root className="file-upload-example"><FileUpload.Root multiple selectedCount={selection.files.length} maxFiles={5} maxFileSize={20 * 1024 * 1024} aria-label="Message files" aria-describedby={selection.rejected.length ? `${id}-errors` : undefined} onFilesSelect={selection.select}>
    <FileUpload.Input />
    <Composer aria-label="Message draft" defaultValue="Find the main themes in these interviews." attachments={selection.files.map(record => record.view)}
      attachmentContent={<ComposerAttachments onRemove={selection.remove} />} onSubmit={() => { setMessage("The draft and its files are ready to send."); }}>
      <ComposerInput /><ComposerToolbar><ComposerToolbar.Start><FileUpload.Trigger ref={trigger} render={<Button variant="ghost" leadingIcon={<Plus size={14} />} />}>Add files</FileUpload.Trigger></ComposerToolbar.Start><ComposerToolbar.End><ComposerSubmit /></ComposerToolbar.End></ComposerToolbar>
      <SelectionErrors id={`${id}-errors`} rejected={selection.rejected} focusRef={trigger} onDismiss={selection.dismiss} />
      {message ? <span role="status">{message}</span> : null}
    </Composer>
  </FileUpload.Root></Field.Root>;
}
