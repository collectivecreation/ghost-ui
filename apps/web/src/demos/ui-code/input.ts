import logoSource from "../library/payment-network-logo.tsx?raw";
import examplePolicySource from "../library/input-mask.ts?raw";

/** Copyable static compositions for the Input and Input Group pages. */
const input = (control: string) => `import { Input } from "@/components/ui/input";

<Input aria-label="Email" ${control} />`;

const field = (label: string, control: string, placement?: string) => `import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

<Field.Root${placement ? ` placement="${placement}"` : ""}>
  <Field.Label>${label}</Field.Label>
  <Input ${control} />
</Field.Root>`;

const group = (label: string, before: string, control: string, after = "", extraImports = "") => `import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";
${extraImports ? `${extraImports}\n` : ""}

<Field.Root>
  <Field.Label>${label}</Field.Label>
  <InputGroup.Root>
${before ? `    <InputGroup.Addon>${before}</InputGroup.Addon>\n` : ""}    <InputGroup.Control ${control} />
${after ? `    <InputGroup.Addon>${after}</InputGroup.Addon>\n` : ""}  </InputGroup.Root>
</Field.Root>`;

const copyGroup = `import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

export default function Example() {
  const [value, setValue] = useState("https://api.example.com/v1");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  return <Field.Root invalid={Boolean(error)}>
    <Field.Label>Model endpoint</Field.Label>
    <InputGroup.Root>
      <InputGroup.Control value={value} onChange={(event) => { setValue(event.currentTarget.value); setCopied(false); setError(""); }} />
      <InputGroup.Addon><Button type="button" variant="ghost" size="sm" disabled={!value} onClick={async () => {
        try { await navigator.clipboard.writeText(value); setCopied(true); }
        catch { setError("Copy failed. Select the link and copy it manually."); }
      }}>{copied ? "Copied" : "Copy"}</Button></InputGroup.Addon>
    </InputGroup.Root>
    {error && <Field.Error match>{error}</Field.Error>}
  </Field.Root>;
}`;

const passwordGroup = `import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

export default function Example() {
  const [visible, setVisible] = useState(false);
  return <Field.Root>
    <Field.Label>Provider API key</Field.Label>
    <InputGroup.Root>
      <InputGroup.Control name="apiKey" type={visible ? "text" : "password"} autoComplete="off" placeholder="sk-…" />
      <InputGroup.Addon><IconButton type="button" variant="ghost" size="icon-sm" aria-label={visible ? "Hide API key" : "Show API key"} aria-pressed={visible} icon={visible ? <EyeOff size={16} /> : <Eye size={16} />} onClick={() => setVisible((current) => !current)} /></InputGroup.Addon>
    </InputGroup.Root>
  </Field.Root>;
}`;

const currencyPolicy = examplePolicySource.slice(examplePolicySource.indexOf("export const CURRENCY_FORMATS"), examplePolicySource.indexOf("export function cardDetails")).replace("export const", "const");
const cardPolicy = examplePolicySource.slice(examplePolicySource.indexOf("export function cardDetails"), examplePolicySource.indexOf("export function parseDate")).replace("export function", "function");

const currencyGroup = `import { useState } from "react";
import { NumericFormat } from "react-number-format";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

${currencyPolicy}
export default function Example() {
  const [amount, setAmount] = useState("1250");
  const [currency, setCurrency] = useState<keyof typeof CURRENCY_FORMATS>("USD");
  return <Field.Root>
    <Field.Label>Monthly budget</Field.Label>
    <InputGroup.Root>
      <NumericFormat customInput={InputGroup.Control} name="amount" inputMode="decimal"
        value={amount} valueIsNumericString {...CURRENCY_FORMATS[currency]}
        decimalScale={2} fixedDecimalScale allowNegative={false}
        onValueChange={(next, source) => { if (source.source === "event") setAmount(next.value); }} />
      <InputGroup.Addon>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger aria-label={"Currency: " + currency}
            render={<Button type="button" variant="ghost" size="sm" trailingIcon={<ChevronDown size={14} />} />}>{currency}</DropdownMenu.Trigger>
          <DropdownMenu.Portal><DropdownMenu.Positioner sideOffset={6} align="end"><DropdownMenu.Popup aria-label="Currency">
            {(Object.keys(CURRENCY_FORMATS) as Array<keyof typeof CURRENCY_FORMATS>).map((code) => <DropdownMenu.Item key={code} onClick={() => setCurrency(code)}>{code}{code === currency && <Check size={14} aria-hidden="true" />}</DropdownMenu.Item>)}
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
      </InputGroup.Addon>
    </InputGroup.Root>
  </Field.Root>;
}`;

const paymentGroup = `import { useState } from "react";
import { PatternFormat } from "react-number-format";
import creditCardType from "credit-card-type";
import { CreditCard } from "lucide-react";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

${logoSource.replace("export function", "function")}
${cardPolicy}
export default function Example() {
  const [number, setNumber] = useState("");
  const card = cardDetails(number);
  return <Field.Root>
    <Field.Label>Payment card</Field.Label>
    <InputGroup.Root>
      <InputGroup.Addon><CreditCard size={16} aria-hidden="true" /></InputGroup.Addon>
      <PatternFormat customInput={InputGroup.Control} name="card" inputMode="numeric" autoComplete="cc-number"
        value={number} format={card.format} mask={card.mask} placeholder="4242 4242 4242 4242" onChange={(event) => setNumber(event.currentTarget.value)} />
      {card.network && <InputGroup.Addon><PaymentNetworkLogo network={card.network} /></InputGroup.Addon>}
    </InputGroup.Root>
  </Field.Root>;
}`;

const dateGroup = String.raw`import { useState } from "react";
import { PatternFormat } from "react-number-format";
import { CalendarDays } from "lucide-react";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

export default function Example() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const validate = (input: HTMLInputElement) => {
    if (!value) { setError(""); input.setCustomValidity(""); return; }
    const match = value.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/);
    const day = Number(match?.[1]), month = Number(match?.[2]), year = Number(match?.[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid = !!match && year >= 1000 && date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
    const message = valid ? "" : "Enter a valid date as DD / MM / YYYY.";
    if (valid) setValue([String(day).padStart(2, "0"), String(month).padStart(2, "0"), year].join(" / "));
    setError(message);
    input.setCustomValidity(message);
  };
  return <Field.Root invalid={!!error}>
    <Field.Label>Review date</Field.Label>
    <InputGroup.Root>
      <PatternFormat customInput={InputGroup.Control} format="## / ## / ####" name="date" inputMode="numeric" placeholder="DD / MM / YYYY" value={value} aria-invalid={!!error || undefined} onChange={(event) => { setValue(event.currentTarget.value); setError(""); event.currentTarget.setCustomValidity(""); }} onBlur={(event) => validate(event.currentTarget)} />
      <InputGroup.Addon><CalendarDays size={16} aria-hidden="true" /></InputGroup.Addon>
    </InputGroup.Root>
    {error && <Field.Error match>{error}</Field.Error>}
  </Field.Root>;
}`;

const timeGroup = String.raw`import { useState } from "react";
import { PatternFormat } from "react-number-format";
import { Clock3 } from "lucide-react";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

export default function Example() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const validate = (input: HTMLInputElement) => {
    if (!value) { setError(""); input.setCustomValidity(""); return; }
    const match = value.match(/^(\d{2}):(\d{2})$/);
    const hours = Number(match?.[1]), minutes = Number(match?.[2]);
    const valid = !!match && hours <= 23 && minutes <= 59;
    const message = valid ? "" : "Enter a valid 24-hour time as HH:MM.";
    if (valid) setValue(String(hours).padStart(2, "0") + ":" + String(minutes).padStart(2, "0"));
    setError(message);
    input.setCustomValidity(message);
  };
  return <Field.Root invalid={!!error}>
    <Field.Label>Daily digest time</Field.Label>
    <InputGroup.Root>
      <PatternFormat customInput={InputGroup.Control} format="##:##" name="time" inputMode="numeric" placeholder="HH:MM" value={value} aria-invalid={!!error || undefined} onChange={(event) => { setValue(event.currentTarget.value); setError(""); event.currentTarget.setCustomValidity(""); }} onBlur={(event) => validate(event.currentTarget)} />
      <InputGroup.Addon><Clock3 size={16} aria-hidden="true" /></InputGroup.Addon>
    </InputGroup.Root>
    {error && <Field.Error match>{error}</Field.Error>}
  </Field.Root>;
}`;

const multilineGroup = `import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

export default function Example() {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);
  return <Field.Root>
    <Field.Label htmlFor="review-note">Review note</Field.Label>
    <InputGroup.Root layout="multiline">
      <InputGroup.Multiline id="review-note" placeholder="Call out the tradeoffs in the recommendation." value={value} onChange={(event) => { setValue(event.currentTarget.value); setSaved(false); }} />
      <InputGroup.Addon>
        <Button type="button" variant="solid" size="sm" disabled={!value.trim()} onClick={() => setSaved(true)}>Save note</Button>
      </InputGroup.Addon>
    </InputGroup.Root>
    {saved && <span role="status">Note saved.</span>}
  </Field.Root>;
}`;

const phoneGroup = String.raw`import { useState } from "react";
import { PatternFormat } from "react-number-format";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { InputGroup } from "@/components/ui/input-group";

const formats = {
  "US +1": { format: "(###) ###-####", placeholder: "(415) 555-0123" },
  "UK +44": { format: "#### ######", placeholder: "7700 900123" },
  "ID +62": { format: "### #### #####", placeholder: "812 3456 78901" },
} as const;

export default function Example() {
  const [country, setCountry] = useState<keyof typeof formats>("US +1");
  const [value, setValue] = useState("");
  return <Field.Root>
    <Field.Label>Contact number</Field.Label>
    <InputGroup.Root>
      <InputGroup.Addon>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger aria-label={"Country calling code: " + country} render={<Button type="button" variant="ghost" size="sm" trailingIcon={<ChevronDown size={14} />} />}>{country}</DropdownMenu.Trigger>
          <DropdownMenu.Portal><DropdownMenu.Positioner sideOffset={6} align="end"><DropdownMenu.Popup aria-label="Country calling code">
            {(Object.keys(formats) as (keyof typeof formats)[]).map((option) => <DropdownMenu.Item key={option} onClick={() => { setCountry(option); setValue(""); }}>{option}{option === country && <Check size={14} aria-hidden />}</DropdownMenu.Item>)}
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
      </InputGroup.Addon>
      <PatternFormat customInput={InputGroup.Control} format={formats[country].format} type="tel" name="phone" inputMode="tel" autoComplete="tel-national" placeholder={formats[country].placeholder} value={value} onChange={(event) => setValue(event.currentTarget.value)} />
    </InputGroup.Root>
  </Field.Root>;
}`;

export const INPUT_SNIPPETS = {
  default: input('type="email" name="email" autoComplete="email" placeholder="name@example.com"'),
  ifta: field("Display name", 'name="displayName"', "ifta"),
  left: field("Workspace", 'name="workspace"', "left"),
  placeholder: field("Search people", 'name="search" placeholder="Search people"', "placeholder"),
  "leading-icon": group("Workspace email", '<Mail size={16} aria-hidden="true" />', 'type="email" name="email" autoComplete="email" defaultValue="alex@example.com"', "", 'import { Mail } from "lucide-react";'),
  "leading-text": group("Deployment address", "https://", 'name="deployment" placeholder="research-agent"', ".workers.dev"),
  phone: phoneGroup,
  payment: paymentGroup,
  currency: currencyGroup,
  copy: copyGroup,
  password: passwordGroup,
  date: dateGroup,
  time: timeGroup,
  multiline: multilineGroup,
} as const;
