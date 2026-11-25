import { useEffect, useRef, useState } from "react";
import { FileImage } from "lucide-react";

import { Attachment, AttachmentGroup, AttachmentList, type AttachmentFile } from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import { useDemoAssetUrl } from "./demo-source-url";
import assets from "./attachment-assets.json";

type DemoVariant = "group" | "small" | "small-group" | "file" | "sent" | "list" | "uploading" | "failed" | "long" | "unknown" | "images";

const receipt: AttachmentFile = { id: "receipt", name: "briefing-notes.pdf", mediaType: "application/pdf", size: assets["briefing-notes.pdf"].size, status: "ready" };
const details: AttachmentFile = { id: "details", name: "workspace-notes.csv", mediaType: "text/csv", size: assets["workspace-notes.csv"].size, status: "ready" };
const image: AttachmentFile = { id: "image", name: "workspace.jpg", mediaType: "image/jpeg", size: assets["workspace.jpg"].size, status: "ready" };
const code: AttachmentFile = { id: "code", name: "message-renderer.tsx", mediaType: "text/typescript", size: assets["message-renderer.tsx"].size, status: "ready" };

function LocalThumbnail({ filename = "workspace.jpg" }: { filename?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <FileImage aria-hidden="true" /> : <img src={`/attachments/${filename}`} alt="" onError={() => setFailed(true)} />;
}

function GroupDemo({ readOnly = false, compact = false }: { readOnly?: boolean; compact?: boolean }) {
  const [files, setFiles] = useState<AttachmentFile[]>([receipt, image, code, details]);
  const originUrl = useDemoAssetUrl("/attachments/");
  const remove = (file: AttachmentFile) => setFiles((current) => current.filter((item) => item.id !== file.id));
  return (
    <section aria-label={readOnly ? "Sent attachments" : "Selected attachments"} data-preview-wide>
      <AttachmentGroup aria-label={readOnly ? "Sent files" : "Files selected for the message"}>
        {files.map((file) => (
          <Attachment
            key={file.id}
            file={{ ...file, url: originUrl ? new URL(file.name, originUrl).href : undefined }}
            media={file.id === image.id ? <LocalThumbnail /> : undefined}
            size={compact ? "sm" : "default"}
            onRemove={readOnly ? undefined : remove}
          />
        ))}
      </AttachmentGroup>
      {!files.length ? <p className="ui-caption" role="status">No files selected.</p> : null}
    </section>
  );
}

export default function Demo({ variant = "group" }: { variant?: DemoVariant }) {
  const [files, setFiles] = useState<AttachmentFile[]>([receipt, details]);
  const [upload, setUpload] = useState<AttachmentFile | null>({ id: "upload", name: "receipt-upload.pdf", mediaType: "application/pdf", size: 0, status: "uploading", progress: 0 });
  const [failed, setFailed] = useState<AttachmentFile | null>({ id: "failed", name: "receipt-error.pdf", mediaType: "application/pdf", size: 1024, status: "error", error: "The receipt could not be uploaded because the workspace is full." });
  const documentUrl = useDemoAssetUrl("/attachments/briefing-notes.pdf");
  const originUrl = useDemoAssetUrl("/attachments/");
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearInterval(timer.current); }, []);
  const startUpload = (setValue: (next: AttachmentFile | null | ((current: AttachmentFile | null) => AttachmentFile | null)) => void, initial: AttachmentFile) => {
    if (timer.current !== null) window.clearInterval(timer.current);
    setValue((current) => ({ ...(current ?? initial), status: "uploading", progress: 0, error: undefined }));
    timer.current = window.setInterval(() => setValue((current) => {
      if (!current) return current;
      const next = typeof current.progress === "number" ? current.progress + 4 : 4;
      if (next >= 100) { if (timer.current !== null) window.clearInterval(timer.current); timer.current = null; return { ...current, status: "ready", progress: 100 }; }
      return { ...current, status: "uploading", progress: next };
    }), 100);
  };

  if (variant === "group") return <GroupDemo />;
  if (variant === "small-group") return <GroupDemo compact />;
  if (variant === "small") {
    const row = files.find((file) => file.id === receipt.id);
    return <section aria-label="Small file row">{row ? <Attachment size="sm" file={{ ...row, url: documentUrl }} onRemove={(file) => setFiles((current) => current.filter((item) => item.id !== file.id))} /> : <p role="status">File removed.</p>}</section>;
  };
  if (variant === "images") return <AttachmentGroup aria-label="Workspace image references">{(["workspace.jpg", "desk.jpg", "office.jpg"] as const).map((name) => <Attachment key={name} orientation="vertical" file={{ id: name, name, mediaType: "image/jpeg", size: assets[name].size, status: "ready", url: originUrl ? new URL(name, originUrl).href : undefined }} media={<LocalThumbnail filename={name} />} />)}</AttachmentGroup>;
  if (variant === "sent") return <GroupDemo readOnly />;
  if (variant === "file") {
    const row = files.find((file) => file.id === "receipt");
    return <section aria-label="File row">{row ? <Attachment size="sm" file={{ ...row, url: documentUrl }} onRemove={(file) => setFiles((current) => current.filter((item) => item.id !== file.id))} /> : <p>Receipt removed.</p>}</section>;
  }
  if (variant === "list") return <section aria-label="File list"><AttachmentList aria-label="Receipt files">{files.map((file) => <li key={file.id}><Attachment file={file} onRemove={(item) => setFiles((current) => current.filter((entry) => entry.id !== item.id))} /></li>)}</AttachmentList></section>;
  if (variant === "uploading") return <section className="ui-stack" aria-label="Uploading">{upload ? <Attachment file={upload} onCancel={() => { if (timer.current !== null) window.clearInterval(timer.current); timer.current = null; setUpload((current) => current ? ({ ...current, status: "cancelled" }) : current); }} onRemove={() => setUpload(null)} /> : <p>File removed.</p>}<Button type="button" onClick={() => startUpload(setUpload, { id: "upload", name: "receipt-upload.pdf", mediaType: "application/pdf", status: "ready" })}>Start local upload</Button></section>;
  if (variant === "failed") return <section aria-label="Failed upload">{failed ? <Attachment file={failed} onRetry={() => startUpload(setFailed, { id: "failed", name: "receipt-error.pdf", mediaType: "application/pdf", status: "ready" })} onRemove={() => setFailed(null)} /> : <p>Failed file removed.</p>}</section>;
  if (variant === "unknown") return <section aria-label="Unknown file"><Attachment file={{ id: "unknown", name: "receipt-export.bin", mediaType: "application/octet-stream", status: "ready" }} /></section>;
  return <section aria-label="Long filename"><Attachment file={{ id: "long", name: "receipt-details-from-the-invoice-export-with-the-original-customer-reference.csv", mediaType: "text/csv", size: 1024, status: "ready" }} /></section>;
}
