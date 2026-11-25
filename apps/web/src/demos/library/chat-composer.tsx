import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, FolderPlus, Plus } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";

import { Composer, ComposerAction, ComposerAttachments, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { FileUpload } from "@/components/ui/file-upload";
import type { AttachmentFile, ComposerSubmission } from "@/components/ui/chat-model";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { ModelSelect, MODEL_OPTIONS } from "./model-select";

export interface ChatComposerContext {
  model: string;
  skills: readonly string[];
  projects: readonly string[];
}

export interface ChatComposerProps {
  defaultValue?: string;
  defaultAttachments?: readonly AttachmentFile[];
  value?: string;
  onValueChange?: (text: string) => void;
  status?: "ready" | "submitting" | "streaming" | "error";
  feedbackPlacement?: "inline" | "conversation";
  initialRows?: number;
  maxRows?: number;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: ReactNode;
  secondary?: ReactNode;
  attachmentSize?: React.ComponentProps<typeof ComposerAttachments>["size"];
  onSubmit: (submission: ComposerSubmission, context: ChatComposerContext) => void | Promise<void>;
  onStop?: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
}

function fileFromNative(file: File, id: string, url?: string): AttachmentFile {
  return {
    id,
    name: file.name,
    mediaType: file.type || undefined,
    size: file.size,
    url,
    status: "ready",
  };
}

export const ChatComposer = forwardRef<HTMLFormElement, ChatComposerProps>(function ChatComposer({ defaultValue = "", defaultAttachments = [], value, onValueChange, status = "ready", feedbackPlacement = "inline", initialRows, maxRows, disabled, readOnly, error, description, secondary, attachmentSize = "sm", onSubmit, onStop, onRetry }, ref) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fileCounter = useRef(0);
  const objectUrls = useRef(new Map<string, string>());
  const pendingUrls = useRef(new Map<string, string>());
  const acknowledgedFiles = useRef(new WeakMap<ComposerSubmission, ReadonlyMap<string, AttachmentFile>>());
  const mounted = useRef(true);
  const [files, setFiles] = useState<readonly AttachmentFile[]>(defaultAttachments);
  const filesRef = useRef<readonly AttachmentFile[]>(files);
  const [model, setModel] = useState<string>(MODEL_OPTIONS[0].value);
  const [skills, setSkills] = useState<readonly string[]>([]);
  const [projects, setProjects] = useState<readonly string[]>([]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const url of objectUrls.current.values()) URL.revokeObjectURL(url);
      objectUrls.current.clear();
      pendingUrls.current.clear();
      acknowledgedFiles.current = new WeakMap();
    };
  }, []);

  const updateFiles = (next: readonly AttachmentFile[] | ((current: readonly AttachmentFile[]) => readonly AttachmentFile[])) => {
    const resolved = typeof next === "function" ? next(filesRef.current) : next;
    filesRef.current = resolved;
    setFiles(resolved);
  };

  const releaseUrl = (file: AttachmentFile) => {
    if (!file.url || pendingUrls.current.has(file.id)) return;
    const url = objectUrls.current.get(file.id);
    if (url) {
      objectUrls.current.delete(file.id);
      URL.revokeObjectURL(url);
    }
  };

  const remove = (file: AttachmentFile) => {
    updateFiles((current) => current.filter((item) => item.id !== file.id));
    releaseUrl(file);
  };

  const submit = async (submission: ComposerSubmission) => {
    const submittedIds = new Set(submission.attachments.map((file) => file.id));
    // Keep the identities that were actually in the draft. A caller can remove
    // a submitted file while transport is pending; the acknowledgement must
    // then release its object URL without touching a newer draft file.
    const submittedFiles = new Map(filesRef.current.filter((file) => submittedIds.has(file.id)).map((file) => [file.id, file]));
    for (const file of submission.attachments) {
      if (file.url) pendingUrls.current.set(file.id, file.url);
    }
    try {
      await onSubmit(submission, { model, skills, projects });
      for (const id of submittedIds) pendingUrls.current.delete(id);
      if (!mounted.current) return;
      for (const [id, file] of submittedFiles) {
        if (!filesRef.current.some((item) => item.id === id)) releaseUrl(file);
      }
      // Composer must check/reset its text snapshot before this caller changes files.
      acknowledgedFiles.current.set(submission, submittedFiles);
    } catch (error) {
      for (const file of submission.attachments) {
        pendingUrls.current.delete(file.id);
        const captured = submittedFiles.get(file.id) ?? file;
        if (!filesRef.current.some((current) => current.id === file.id)) releaseUrl(captured);
      }
      throw error;
    }
  };

  const submitted = (submission: ComposerSubmission) => {
    const captured = acknowledgedFiles.current.get(submission);
    acknowledgedFiles.current.delete(submission);
    if (!captured || !mounted.current) return;
    updateFiles((current) => current.filter((file) => !captured.has(file.id)));
  };

  return (
    <FileUpload.Root multiple disabled={disabled || readOnly} aria-label="Message files" onFilesSelect={({ accepted }) => {
      const selected = accepted.map((file) => {
        fileCounter.current += 1;
        const previewable = /^(image\/(png|jpeg|webp|gif|avif)|application\/pdf|text\/(plain|csv))$/.test(file.type);
        const url = previewable && typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : undefined;
        if (url) objectUrls.current.set(`local-file-${fileCounter.current}`, url);
        return fileFromNative(file, `local-file-${fileCounter.current}`, url);
      });
      if (selected.length) updateFiles((current) => [...current, ...selected]);
    }}>
    <Composer
      ref={ref}
      defaultValue={defaultValue}
      value={value}
      onValueChange={onValueChange}
      attachments={files}
      status={status}
      feedbackPlacement={feedbackPlacement}
      initialRows={initialRows}
      maxRows={maxRows}
      disabled={disabled}
      readOnly={readOnly}
      error={error}
      description={description}
      onStop={onStop}
      onRetry={onRetry}
      onSubmit={submit}
      onSubmitted={submitted}
      secondary={secondary}
      attachmentContent={<ComposerAttachments size={attachmentSize} onRemove={remove} />}
    >
      <ComposerInput placeholder="Ask a follow-up…" />
      <ComposerToolbar>
        <ComposerToolbar.Start>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger disabled={disabled || readOnly} render={<ComposerAction aria-label="Add context" icon={<Plus size={14} />} />} />
            <DropdownMenu.Portal>
              <DropdownMenu.Positioner>
                <DropdownMenu.Popup>
                  <DropdownMenu.Item onClick={() => inputRef.current?.click()}>Upload files</DropdownMenu.Item>
                  <DropdownMenu.SubmenuRoot>
                    <DropdownMenu.SubmenuTrigger><Astroid size={14} aria-hidden="true" /> Add skills <ChevronRight size={14} aria-hidden="true" /></DropdownMenu.SubmenuTrigger>
                    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Skills">
                      {["Receipt review", "Design critique"].map((skill) => <DropdownMenu.CheckboxItem key={skill} checked={skills.includes(skill)} onCheckedChange={(checked) => setSkills((current) => checked ? [...current, skill] : current.filter((item) => item !== skill))}>{skill}</DropdownMenu.CheckboxItem>)}
                    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
                  </DropdownMenu.SubmenuRoot>
                  <DropdownMenu.SubmenuRoot>
                    <DropdownMenu.SubmenuTrigger><FolderPlus size={14} aria-hidden="true" /> Add to projects <ChevronRight size={14} aria-hidden="true" /></DropdownMenu.SubmenuTrigger>
                    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Projects">
                      {["April receipts", "Product refresh"].map((project) => <DropdownMenu.CheckboxItem key={project} checked={projects.includes(project)} onCheckedChange={(checked) => setProjects((current) => checked ? [...current, project] : current.filter((item) => item !== project))}>{project}</DropdownMenu.CheckboxItem>)}
                    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
                  </DropdownMenu.SubmenuRoot>
                </DropdownMenu.Popup>
              </DropdownMenu.Positioner>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <ModelSelect disabled={disabled || readOnly} value={model} onValueChange={(value) => { if (value) setModel(value); }} />
        </ComposerToolbar.Start>
        <ComposerToolbar.End><ComposerSubmit /></ComposerToolbar.End>
      </ComposerToolbar>
      <FileUpload.Input ref={inputRef} />
      {(skills.length || projects.length) ? <span aria-live="polite">Using {[...skills, ...projects].join(" and ")}</span> : null}
    </Composer>
    </FileUpload.Root>
  );
});
