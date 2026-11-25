import { useState } from "react";
import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";

const answer = "Start with a small pilot, measure the results, then expand.";

export default function Demo() {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      setError("");
    } catch {
      setError("Could not copy the answer. Check clipboard access and try again.");
    }
  }

  function downloadAnswer() {
    const url = URL.createObjectURL(new Blob([answer], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "answer.md";
    link.click();
    queueMicrotask(() => URL.revokeObjectURL(url));
  }

  return <div>
    <ButtonGroup aria-label="AI answer actions">
      <Button variant="ghost" leadingIcon={<Copy aria-hidden="true" />} onClick={() => { void copyAnswer(); }}>
        {copied ? "Copied" : "Copy answer"}
      </Button>
      <ButtonGroupSeparator />
      <Button variant="ghost" leadingIcon={<Download aria-hidden="true" />} onClick={downloadAnswer}>Download</Button>
    </ButtonGroup>
    {error && <p role="alert">{error}</p>}
  </div>;
}
