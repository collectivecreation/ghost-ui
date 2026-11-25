import { useState, type CSSProperties } from "react";
import { Signature, type SignatureProps, type SignatureValue } from "@/components/ui/signature";
import { Field } from "@/components/ui/field";
import "../component-thumbnails.css";

function SignatureExample(props: SignatureProps) {
  return (
    <Field.Root fullWidth data-preview-wide>
      <Signature header={<Field.Label>Signature</Field.Label>} {...props} />
    </Field.Root>
  );
}

const blank: SignatureValue = { draw: "", type: "", upload: null };

export function DrawSignatureDemo() {
  const [value, setValue] = useState(blank);
  return <SignatureExample defaultMode="draw" value={value} onValueChange={setValue} aria-label="Draw a signature" />;
}

export function TypeSignatureDemo() {
  return <SignatureExample defaultMode="type" aria-label="Type a signature" />;
}

export function SubtleSignatureDemo() {
  return <SignatureExample variant="subtle" aria-label="Draw a signature on a subtle pad" />;
}

export function SavedTypeSignatureDemo() {
  return <SignatureExample defaultMode="type" defaultValue={{ type: "Maya Chen" }} aria-label="Saved typed signature" />;
}

export function Thumbnail() {
  return <div className="thumbnail-signature"><Field.Root fullWidth><Signature defaultMode="draw" defaultValue={{ draw: "M 12 55 L 13.80 49.74 L 15.27 44.53 L 16.48 39.45 L 17.52 34.59 L 18.46 30.04 L 19.38 25.88 L 20.36 22.19 L 21.48 19.07 L 22.83 16.61 L 24.48 14.88 L 26.51 13.99 L 29.00 14.00 L 29.97 14.80 L 30.45 16.58 L 30.53 19.16 L 30.30 22.33 L 29.84 25.93 L 29.25 29.75 L 28.62 33.61 L 28.04 37.33 L 27.59 40.72 L 27.38 43.58 L 27.48 45.74 L 28.00 47.00 L 28.70 46.85 L 29.75 45.56 L 31.11 43.36 L 32.70 40.48 L 34.48 37.16 L 36.38 33.62 L 38.33 30.11 L 40.30 26.85 L 42.20 24.08 L 44.00 22.02 L 45.61 20.92 L 47.00 21.00 L 48.34 22.47 L 48.95 24.74 L 48.98 27.62 L 48.59 30.93 L 47.92 34.45 L 47.12 38.00 L 46.35 41.38 L 45.74 44.41 L 45.45 46.88 L 45.63 48.59 L 46.43 49.37 L 48.00 49.00 L 49.25 48.29 L 50.50 47.20 L 51.73 45.84 L 52.96 44.30 L 54.18 42.65 L 55.38 41.00 L 56.55 39.43 L 57.70 38.04 L 58.83 36.91 L 59.92 36.13 L 60.98 35.80 L 62.00 36.00 L 62.52 36.52 L 62.63 37.52 L 62.44 38.88 L 62.04 40.48 L 61.53 42.23 L 61.00 44.00 L 60.56 45.69 L 60.30 47.19 L 60.31 48.38 L 60.70 49.15 L 61.57 49.39 L 63.00 49.00 L 64.29 48.08 L 65.64 46.86 L 67.03 45.42 L 68.44 43.85 L 69.86 42.23 L 71.25 40.62 L 72.60 39.13 L 73.89 37.81 L 75.09 36.77 L 76.19 36.06 L 77.17 35.78 L 78.00 36.00 L 78.28 36.89 L 78.15 38.48 L 77.66 40.62 L 76.85 43.19 L 75.78 46.02 L 74.50 49.00 L 73.05 51.98 L 71.48 54.81 L 69.84 57.38 L 68.19 59.52 L 66.55 61.11 L 65.00 62.00 L 63.92 61.91 L 63.64 61.22 L 64.08 60.02 L 65.15 58.41 L 66.77 56.49 L 68.88 54.38 L 71.37 52.15 L 74.19 49.93 L 77.23 47.80 L 80.44 45.87 L 83.72 44.23 L 87.00 43.00 L 87.83 40.84 L 88.79 38.86 L 89.84 37.09 L 90.96 35.56 L 92.11 34.27 L 93.25 33.25 L 94.35 32.52 L 95.37 32.11 L 96.28 32.03 L 97.05 32.31 L 97.63 32.95 L 98.00 34.00 L 98.05 35.29 L 97.77 36.63 L 97.22 38.02 L 96.48 39.41 L 95.63 40.79 L 94.75 42.12 L 93.91 43.40 L 93.19 44.59 L 92.66 45.67 L 92.40 46.62 L 92.49 47.40 L 93.00 48.00 L 94.37 48.53 L 95.95 48.63 L 97.70 48.36 L 99.59 47.74 L 101.58 46.82 L 103.62 45.62 L 105.69 44.20 L 107.74 42.59 L 109.73 40.83 L 111.63 38.95 L 113.40 36.99 L 115.00 35.00 L 117.43 31.33 L 119.73 28.30 L 121.86 25.88 L 123.81 24.04 L 125.58 22.75 L 127.12 22.00 L 128.45 21.75 L 129.52 21.96 L 130.33 22.62 L 130.86 23.70 L 131.09 25.17 L 131.00 27.00 L 130.75 28.62 L 130.06 30.44 L 129.06 32.41 L 127.85 34.48 L 126.54 36.61 L 125.25 38.75 L 124.08 40.85 L 123.15 42.85 L 122.56 44.72 L 122.44 46.40 L 122.88 47.84 L 124.00 49.00 L 126.06 49.99 L 128.21 50.05 L 130.42 49.36 L 132.67 48.07 L 134.91 46.36 L 137.12 44.38 L 139.28 42.29 L 141.33 40.26 L 143.27 38.45 L 145.04 37.03 L 146.63 36.16 L 148.00 36.00 L 148.84 36.87 L 148.96 37.93 L 148.53 39.14 L 147.70 40.44 L 146.64 41.79 L 145.50 43.12 L 144.44 44.40 L 143.63 45.56 L 143.22 46.55 L 143.37 47.32 L 144.24 47.82 L 146.00 48.00 L 147.75 47.73 L 149.49 46.97 L 151.20 45.84 L 152.89 44.44 L 154.53 42.88 L 156.12 41.25 L 157.65 39.66 L 159.11 38.22 L 160.48 37.03 L 161.76 36.19 L 162.94 35.82 L 164.00 36.00 L 164.52 36.67 L 164.63 37.64 L 164.45 38.83 L 164.07 40.15 L 163.60 41.52 L 163.12 42.88 L 162.76 44.12 L 162.59 45.19 L 162.73 45.98 L 163.28 46.44 L 164.34 46.47 L 166.00 46.00 L 167.27 45.15 L 168.57 44.15 L 169.89 43.03 L 171.22 41.85 L 172.55 40.66 L 173.88 39.50 L 175.18 38.42 L 176.44 37.48 L 177.67 36.72 L 178.85 36.19 L 179.96 35.93 L 181.00 36.00 L 182.38 36.62 L 183.10 37.44 L 183.30 38.41 L 183.11 39.48 L 182.68 40.61 L 182.12 41.75 L 181.60 42.85 L 181.22 43.85 L 181.14 44.72 L 181.49 45.40 L 182.39 45.84 L 184.00 46.00 L 199 42", drawDimensions: { width: 208, height: 72 } }} style={{ "--signature-pad-height": "120px" } as CSSProperties} aria-label="Saved handwritten signature" /></Field.Root></div>;
}

export function UploadSignatureDemo() {
  return <SignatureExample defaultMode="upload" aria-label="Upload a signature" />;
}

export function SavedUploadSignatureDemo() {
  return <SignatureExample defaultMode="upload" aria-label="Saved signature image" defaultValue={{
    upload: { id: "steve-jobs-signature", name: "Steve Jobs signature.png", url: "/examples/signature.png", mediaType: "image/png", status: "ready" },
  }} />;
}

export function InvalidSignatureDemo() {
  return (
    <Field.Root fullWidth invalid data-preview-wide>
      <Signature header={<Field.Label>Signature</Field.Label>} defaultMode="type" aria-invalid="true" aria-label="Required signature" />
      <Field.Error match>Enter your signature.</Field.Error>
    </Field.Root>
  );
}

export function DisabledSignatureDemo() {
  return <SignatureExample disabled defaultMode="type" defaultValue={{ type: "Maya Chen" }} aria-label="Locked signature" />;
}

export default function Demo() { return <DrawSignatureDemo />; }
