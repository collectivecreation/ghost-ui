import { useState, type ReactNode } from "react";
import { CalendarDays, Check, ChevronDown, Clock3, CreditCard, Eye, EyeOff, Mail } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup } from "@/components/ui/input-group";
import { NumericFormat, PatternFormat } from "react-number-format";
import { CURRENCY_FORMATS, PHONE_FORMATS, cardDetails, parseDate, parseTime } from "./input-mask";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { PaymentNetworkLogo } from "./payment-network-logo";

type Variant =
  | "default"
  | "leading-icon"
  | "leading-text"
  | "phone"
  | "payment"
  | "currency"
  | "copy"
  | "password"
  | "date"
  | "time"
  | "multiline";

function Icon({ children }: { children: ReactNode }) {
  return <span aria-hidden="true" style={{ display: "inline-flex", lineHeight: 0 }}>{children}</span>;
}

function MenuAddon({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        render={<Button type="button" variant="ghost" size="sm" trailingIcon={<ChevronDown size={14} />} />}
        aria-label={`${label}: ${value}`}
      >
        {value}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner sideOffset={6} align="end">
          <DropdownMenu.Popup aria-label={label}>
            {options.map((option) => (
              <DropdownMenu.Item key={option} onClick={() => onChange(option)}>
                {option}{option === value && <Check size={14} aria-hidden="true" />}
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function PlainInputDemo() {
  return (
    <div style={{ width: 360, maxWidth: "100%" }}>
      <Input
        aria-label="Email"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="name@example.com"
      />
    </div>
  );
}

function GroupInputDemo({ variant }: { variant: Exclude<Variant, "default" | "multiline"> }) {
  const [value, setValue] = useState(variant === "copy" ? "https://api.example.com/v1" : variant === "leading-icon" ? "alex@example.com" : variant === "currency" ? "1250" : "");
  const [country, setCountry] = useState<keyof typeof PHONE_FORMATS>("US +1");
  const [currency, setCurrency] = useState<keyof typeof CURRENCY_FORMATS>("USD");
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const masked = variant === "phone" || variant === "payment" || variant === "date" || variant === "time";
  const card = cardDetails(variant === "payment" ? value : "");
  const pattern = variant === "phone" ? PHONE_FORMATS[country].format : variant === "payment" ? card.format : variant === "date" ? "## / ## / ####" : "##:##";
  const change = (control: HTMLInputElement) => {
    control.setCustomValidity("");
    setValue(control.value); setError(""); setCopied(false);
  };
  const labels: Record<Exclude<Variant, "default" | "multiline">, string> = {
    "leading-icon": "Workspace email",
    "leading-text": "Deployment address",
    phone: "Contact number",
    payment: "Payment card",
    currency: "Monthly budget",
    copy: "Model endpoint",
    password: "Provider API key",
    date: "Review date",
    time: "Daily digest time",
  };

  let leading: ReactNode;
  let trailing: ReactNode;
  if (variant === "leading-icon") leading = <Icon><Mail size={16} /></Icon>;
  if (variant === "leading-text") leading = <span>https://</span>;
  if (variant === "phone") leading = <MenuAddon label="Country calling code" value={country} options={Object.keys(PHONE_FORMATS)} onChange={(next) => { if (next in PHONE_FORMATS) { setCountry(next as keyof typeof PHONE_FORMATS); setValue(""); setError(""); } }} />;
  if (variant === "leading-text") trailing = <span>.workers.dev</span>;
  if (variant === "payment") {
    leading = <Icon><CreditCard size={16} /></Icon>;
    trailing = card.network ? <PaymentNetworkLogo network={card.network} /> : null;
  }
  if (variant === "currency") trailing = <MenuAddon label="Currency" value={currency} options={Object.keys(CURRENCY_FORMATS)} onChange={(next) => { if (next in CURRENCY_FORMATS) setCurrency(next as keyof typeof CURRENCY_FORMATS); }} />;
  if (variant === "copy") {
    trailing = <Button type="button" variant="ghost" size="sm" disabled={!value} onClick={async () => {
      try { await navigator.clipboard.writeText(value); setCopied(true); }
      catch { setError("Copy failed. Select the link and copy it manually."); }
    }}>{copied ? "Copied" : "Copy"}</Button>;
  }
  if (variant === "password") {
    trailing = <IconButton type="button" variant="ghost" size="icon-sm" aria-label={visible ? "Hide API key" : "Show API key"} aria-pressed={visible} icon={visible ? <EyeOff size={16} /> : <Eye size={16} />} onClick={() => setVisible((current) => !current)} />;
  }
  if (variant === "date") trailing = <Icon><CalendarDays size={16} /></Icon>;
  if (variant === "time") trailing = <Icon><Clock3 size={16} /></Icon>;

  const onBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    if (!value) {
      setError("");
      event.currentTarget.setCustomValidity("");
      return;
    }
    let message = "";
    if (variant === "date") {
      const result = parseDate(value);
      if (!result) message = "Enter a valid date as DD / MM / YYYY.";
    }
    if (variant === "time") {
      const result = parseTime(value);
      if (!result) message = "Enter a valid 24-hour time as HH:MM.";
    }
    setError(message);
    event.currentTarget.setCustomValidity(message);
  };

  const controlProps = {
    "aria-label": labels[variant],
    value: value,
    type: variant === "phone" ? "tel" : variant === "password" && !visible ? "password" : variant === "leading-icon" ? "email" : "text",
    inputMode: variant === "date" || variant === "time" || variant === "payment" ? "numeric" : variant === "phone" ? "tel" : variant === "currency" ? "decimal" : undefined,
    autoComplete: variant === "phone" ? "tel-national" : variant === "payment" ? "cc-number" : variant === "password" ? "off" : variant === "leading-icon" ? "email" : undefined,
    placeholder: variant === "date" ? "DD / MM / YYYY" : variant === "time" ? "HH:MM" : variant === "phone" ? PHONE_FORMATS[country].placeholder : variant === "payment" ? "4242 4242 4242 4242" : variant === "leading-text" ? "research-agent" : variant === "password" ? "sk-…" : variant === "currency" ? "1,250.00" : undefined,
    "aria-invalid": Boolean(error) || undefined,
    onChange: (event) => change(event.currentTarget),
    onBlur: onBlur,
  } satisfies React.ComponentProps<typeof InputGroup.Control>;

  return (
    <div data-preview-wide style={{ width: 420, maxWidth: "100%" }}>
      <Field.Root invalid={Boolean(error)}>
        <InputGroup.Root>
          {leading != null && <InputGroup.Addon>{leading}</InputGroup.Addon>}
          {variant === "currency" ? <NumericFormat
            customInput={InputGroup.Control}
            {...controlProps}
            {...CURRENCY_FORMATS[currency]}
            type="text"
            valueIsNumericString
            decimalScale={2}
            fixedDecimalScale
            allowNegative={false}
            onChange={undefined}
            onValueChange={(next, source) => { if (source.source === "event") { setValue(next.value); setError(""); } }}
          /> : masked ? <PatternFormat customInput={InputGroup.Control} format={pattern} mask={variant === "payment" ? card.mask : undefined} {...controlProps} type={variant === "phone" ? "tel" : "text"} /> : <InputGroup.Control {...controlProps} />}
          {trailing != null && <InputGroup.Addon>{trailing}</InputGroup.Addon>}
        </InputGroup.Root>
        {error && <Field.Error match>{error}</Field.Error>}
      </Field.Root>
    </div>
  );
}

function MultilineGroupDemo() {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <div data-preview-wide style={{ width: 420, maxWidth: "100%" }}>
      <Field.Root>
      <InputGroup.Root layout="floating">
        <InputGroup.Multiline aria-label="Review note" placeholder="Call out the tradeoffs in the recommendation." value={value} onChange={(event) => { setValue(event.currentTarget.value); setSaved(false); }} />
        <InputGroup.Addon>
          <Button type="button" variant="solid" size="sm" disabled={!value.trim()} onClick={() => setSaved(true)}>Save note</Button>
        </InputGroup.Addon>
      </InputGroup.Root>
      </Field.Root>
      {saved ? <span className="ui-caption" role="status">Note saved.</span> : null}
    </div>
  );
}

export default function Demo({ variant = "default" }: { variant?: Variant }) {
  if (variant === "default") return <PlainInputDemo />;
  if (variant === "multiline") return <MultilineGroupDemo />;
  return <GroupInputDemo variant={variant} />;
}

export function InputGroupPreview() { return <Demo variant="leading-icon" />; }
export function InputGroupThumbnail() { return <div style={{ width: 300, maxWidth: "100%" }}><Demo variant="leading-icon" /></div>; }
