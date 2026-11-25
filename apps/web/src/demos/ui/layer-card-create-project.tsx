import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LayerCard } from "@/components/ui/layer-card";
import { Banner } from "@/components/ui/banner";
import "./layer-card-demo.css";

export type LayerCardCreateProjectProps = {
  variant?: "basic" | "compact";
  secondaryPlacement?: "top" | "bottom";
  primarySurface?: "card" | "secondary";
};

export default function LayerCardCreateProject({ variant = "basic", secondaryPlacement = "top", primarySurface = "card" }: LayerCardCreateProjectProps) {
  const [name, setName] = useState("Website redesign");
  const [result, setResult] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);

  async function importProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setImporting(true);
    setImportError("");
    try {
      const project: unknown = JSON.parse(await file.text());
      if (!project || typeof project !== "object" || !("name" in project) || typeof project.name !== "string" || !project.name.trim()) {
        throw new Error("Choose a JSON project file with a name.");
      }
      setName(project.name.trim());
      setResult(`Project “${project.name.trim()}” imported.`);
      setImportOpen(false);
    } catch {
      setImportError("Choose a valid JSON project file with a name.");
    } finally {
      setImporting(false);
    }
  }

  return <div className="layer-card-example">
    <LayerCard variant={variant} secondaryPlacement={secondaryPlacement} primarySurface={primarySurface} aria-label="Create project">
      <LayerCard.Primary>
        <div className="layer-card-create-project">
          <h3>Create project</h3>
          <form onSubmit={(event) => { event.preventDefault(); if (name.trim()) setResult(`Project “${name.trim()}” created.`); }}>
            <Field.Root name="project-name">
              <Field.Label>Project name</Field.Label>
              <Input required value={name} onChange={(event) => { setName(event.target.value); setResult(""); }} />
            </Field.Root>
            <Button type="submit" variant="solid" disabled={!name.trim()}>Create project</Button>
          </form>
          {result ? <p role="status">{result}</p> : null}
        </div>
      </LayerCard.Primary>
      <LayerCard.Secondary>
        <span>Have an existing project?</span>
        <Dialog.Root open={importOpen} onOpenChange={(open) => { setImportOpen(open); if (open) { setFile(null); setImportError(""); } }}>
          <Dialog.Trigger render={<Button type="button" variant="ghost" />}>Import project</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop />
            <Dialog.Popup>
              <Dialog.Title>Import project</Dialog.Title>
              <Dialog.Description>Choose a JSON file containing your project name.</Dialog.Description>
              <form className="layer-card-import-form" onSubmit={importProject}>
                <Field.Root name="project-file">
                  <Field.Label>Project file</Field.Label>
                  <Input type="file" accept=".json,application/json" required onChange={(event) => { setFile(event.target.files?.[0] ?? null); setImportError(""); }} />
                </Field.Root>
                {importError ? <Banner tone="warning" role="alert" width="fill">{importError}</Banner> : null}
                <div className="layer-card-import-actions">
                  <Dialog.Close render={<Button type="button" variant="ghost" />}>Cancel</Dialog.Close>
                  <Button type="submit" loading={importing} disabled={!file || importing}>Import project</Button>
                </div>
              </form>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </LayerCard.Secondary>
    </LayerCard>
  </div>;
}
