import { useState } from "react";
import { FileText, X } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const initialFiles = ["Product brief.md", "User interviews.pdf", "Release notes.md"];

export default function Demo() {
  const [files, setFiles] = useState(initialFiles);

  return <ul aria-label="AI context files" style={{ width: "min(100%, 320px)", margin: 0, padding: 0, listStyle: "none" }}>
    {files.map((file, index) => <li key={file}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <FileText aria-hidden="true" style={{ flex: "none", width: "var(--icon-size)", height: "var(--icon-size)", strokeWidth: "var(--icon-stroke)" }} />
        <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{file}</span>
        <IconButton variant="ghost" size="icon-sm" aria-label={`Remove ${file}`} icon={<X />}
          onClick={() => setFiles(current => current.filter(value => value !== file))} />
      </div>
      {index < files.length - 1 && <Separator aria-hidden="true" />}
    </li>)}
    {files.length === 0 && <li role="status">No context files attached.</li>}
  </ul>;
}
