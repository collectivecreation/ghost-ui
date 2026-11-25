import { SnippetPreview } from "@/components/ui/snippet-preview";
import previewCss from "@/components/ui/snippet-preview.css?raw";

const exampleCode = '<p>Inception, but make it a UI component library.</p>';

export const previewCode = `import { SnippetPreview } from "@/components/ui/snippet-preview";

<SnippetPreview
  code="${exampleCode}"
  filename="inception.tsx"
  minHeight={120}
  maxWidth="wide"
>
  ${exampleCode}
</SnippetPreview>`;

export function SnippetPreviewSpecimen() {
  return (
    <SnippetPreview code={exampleCode} filename="inception.tsx" minHeight={120} maxWidth="wide">
      <p>Inception, but make it a UI component library.</p>
    </SnippetPreview>
  );
}

export function Thumbnail() {
  return (
    <SnippetPreview code="<p>Hello, preview.</p>" filename="hello.tsx" minHeight={120} maxWidth="wide">
      <p>Hello, preview.</p>
    </SnippetPreview>
  );
}

export default function SnippetPreviewDemo() {
  return (
    <SnippetPreview code={previewCode} filename="snippet-preview.tsx" cssCode={previewCss} cssFilename="snippet-preview.css" maxWidth="wide">
      <SnippetPreviewSpecimen />
    </SnippetPreview>
  );
}
