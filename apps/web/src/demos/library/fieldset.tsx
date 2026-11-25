import { useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Fieldset } from "@/components/ui/fieldset";
import { Input } from "@/components/ui/input";
import { InputGroup } from "@/components/ui/input-group";
import { NumberField } from "@/components/ui/number-field";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

const countries = [{ value: "ID", label: "Indonesia" }, { value: "SG", label: "Singapore" }, { value: "AU", label: "Australia" }];
function ExampleFrame({ children }: { children: ReactNode }) { return <div data-preview-wide style={{ width: 520, maxWidth: "100%", display: "grid", gap: "var(--space-4)" }}>{children}</div>; }
function validCard(value: string) { const digits = value.replace(/[ -]/g, ""); if (!/^\d{12,19}$/.test(digits)) return false; let sum = 0; for (let i = digits.length - 1, double = false; i >= 0; i--, double = !double) { let digit = Number(digits[i]); if (double) { digit *= 2; if (digit > 9) digit -= 9; } sum += digit; } return sum % 10 === 0; }
function validExpiry(value: string) { const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(value); if (!match) return false; const now = new Date(), year = 2000 + Number(match[2]), month = Number(match[1]); return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1); }
function digitsOnly(value: string, max: number) { return value.replace(/\D/g, "").slice(0, max); }
function formatExpiry(value: string) { const digits = digitsOnly(value, 4); return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits; }

export function PaymentJointIFTA() {
  const [cardholder, setCardholder] = useState("Maya Chen"); const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242"); const [expiry, setExpiry] = useState("12 / 28"); const [cvv, setCvv] = useState("123"); const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (name: string) => setTouched((current) => ({ ...current, [name]: true }));
  const showVisa = validCard(cardNumber) && /^4(?:\d{12}|\d{15}|\d{18})$/.test(cardNumber.replace(/[ -]/g, ""));
  const nameInvalid = touched.cardholder && !cardholder.trim(); const cardInvalid = touched.cardNumber && !validCard(cardNumber); const expiryInvalid = touched.expiry && !validExpiry(expiry); const cvvInvalid = touched.cvv && !/^\d{3}$/.test(cvv);
  return <ExampleFrame><form noValidate><Fieldset.Root><Fieldset.Legend>Payment method</Fieldset.Legend><Fieldset.Joint aria-label="Payment details">
    <Fieldset.Cell><Field.Root placement="ifta" invalid={nameInvalid}><Field.Label>Cardholder name</Field.Label><Input required aria-invalid={nameInvalid || undefined} name="cardholder" autoComplete="cc-name" value={cardholder} onChange={(event) => { setCardholder(event.currentTarget.value); touch("cardholder"); }} onBlur={() => touch("cardholder")} />{nameInvalid ? <Field.Error match>Enter the cardholder name.</Field.Error> : null}</Field.Root></Fieldset.Cell>
    <Fieldset.Cell><Field.Root placement="ifta" invalid={cardInvalid}><Field.Label>Card number</Field.Label><InputGroup.Root><InputGroup.Control required aria-invalid={cardInvalid || undefined} name="cardNumber" inputMode="numeric" autoComplete="cc-number" value={cardNumber} onChange={(event) => { setCardNumber(event.currentTarget.value); touch("cardNumber"); }} onBlur={() => touch("cardNumber")} />{showVisa ? <InputGroup.Addon><Badge variant="outline" tone="info" size="sm" label="Visa">VISA</Badge></InputGroup.Addon> : null}</InputGroup.Root>{cardInvalid ? <Field.Error match>Check the card number.</Field.Error> : null}</Field.Root></Fieldset.Cell>
    <Fieldset.Row><Fieldset.Cell><Field.Root placement="ifta" invalid={expiryInvalid}><Field.Label>Expiry date</Field.Label><Input required name="expiry" inputMode="numeric" autoComplete="cc-exp" value={expiry} aria-invalid={expiryInvalid || undefined} onChange={(event) => { setExpiry(formatExpiry(event.currentTarget.value)); touch("expiry"); }} onBlur={() => touch("expiry")} />{expiryInvalid ? <Field.Error match>Use a current or future MM / YY.</Field.Error> : null}</Field.Root></Fieldset.Cell>
      <Fieldset.Cell><Field.Root placement="ifta" invalid={cvvInvalid}><Field.Label>CVV</Field.Label><Input required name="cvv" type="password" inputMode="numeric" autoComplete="cc-csc" value={cvv} aria-invalid={cvvInvalid || undefined} onChange={(event) => { setCvv(digitsOnly(event.currentTarget.value, 3)); touch("cvv"); }} onBlur={() => touch("cvv")} />{cvvInvalid ? <Field.Error match>Enter 3 digits.</Field.Error> : null}</Field.Root></Fieldset.Cell></Fieldset.Row>
  </Fieldset.Joint></Fieldset.Root></form></ExampleFrame>;
}

export function AddressJointIFTA() {
  const [line1, setLine1] = useState("Jl. Melati 12"); const [line2, setLine2] = useState(""); const [city, setCity] = useState("Bandung"); const [postal, setPostal] = useState("40115"); const [country, setCountry] = useState<string | null>("ID"); const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (name: string) => setTouched((current) => ({ ...current, [name]: true })); const postalLength = country === "SG" ? 6 : country === "AU" ? 4 : 5;
  const lineInvalid = touched.line1 && !line1.trim(); const cityInvalid = touched.city && !city.trim(); const postalInvalid = touched.postal && !(new RegExp(`^\\d{${postalLength}}$`)).test(postal);
  return <ExampleFrame><form noValidate><Fieldset.Root><Fieldset.Legend>Delivery address</Fieldset.Legend><Fieldset.Joint aria-label="Delivery address details">
    <Fieldset.Cell><Field.Root placement="ifta" invalid={lineInvalid}><Field.Label>Address line 1</Field.Label><Input required aria-invalid={lineInvalid || undefined} name="address-line-1" autoComplete="address-line1" value={line1} onChange={(event) => { setLine1(event.currentTarget.value); touch("line1"); }} onBlur={() => touch("line1")} />{lineInvalid ? <Field.Error match>Enter an address.</Field.Error> : null}</Field.Root></Fieldset.Cell>
    <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Address line 2 (optional)</Field.Label><Input name="address-line-2" autoComplete="address-line2" value={line2} onChange={(event) => setLine2(event.currentTarget.value)} /></Field.Root></Fieldset.Cell>
    <Fieldset.Row stackOnMobile><Fieldset.Cell><Field.Root placement="ifta" invalid={cityInvalid}><Field.Label>City</Field.Label><Input required aria-invalid={cityInvalid || undefined} name="city" autoComplete="address-level2" value={city} onChange={(event) => { setCity(event.currentTarget.value); touch("city"); }} onBlur={() => touch("city")} />{cityInvalid ? <Field.Error match>Enter a city.</Field.Error> : null}</Field.Root></Fieldset.Cell>
      <Fieldset.Cell><Field.Root placement="ifta" invalid={postalInvalid}><Field.Label>Postal code</Field.Label><Input required name="postal-code" inputMode="numeric" autoComplete="postal-code" value={postal} aria-invalid={postalInvalid || undefined} onChange={(event) => { setPostal(event.currentTarget.value); touch("postal"); }} onBlur={() => touch("postal")} />{postalInvalid ? <Field.Error match>Enter a {postalLength}-digit postal code.</Field.Error> : null}</Field.Root></Fieldset.Cell></Fieldset.Row>
    <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Country</Field.Label><Select.Root name="country" required items={countries} value={country} onValueChange={setCountry}><Select.Trigger aria-label="Country"><Select.Value /><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup aria-label="Country options">{countries.map((item) => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root></Field.Root></Fieldset.Cell>
  </Fieldset.Joint></Fieldset.Root></form></ExampleFrame>;
}

const responseLengths = [{ value: "concise", label: "Concise" }, { value: "balanced", label: "Balanced" }, { value: "detailed", label: "Detailed" }];

function SourceLinksField() {
  return <Field.Root name="showSources"><Checkbox.Row><Checkbox.Root defaultChecked><Checkbox.Indicator /></Checkbox.Root><Field.Label nativeLabel={false} render={<span />}>Show sources</Field.Label></Checkbox.Row></Field.Root>;
}

export function ResponsePreferences({ compact = false, disabled = false }: { compact?: boolean; disabled?: boolean }) {
  return <Fieldset.Root disabled={disabled}><Fieldset.Legend>Response preferences</Fieldset.Legend><div style={{ display: "grid", gap: "var(--space-4)" }}>
    <Field.Root name="responseLength"><Field.Label nativeLabel={false} render={<span />}>Response length</Field.Label><Select.Root name="responseLength" items={responseLengths} defaultValue="concise"><Select.Trigger><Select.Value /><Select.Icon /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup aria-label="Response lengths">{responseLengths.map((item) => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root></Field.Root>
    {!compact && <Field.Root name="instructions"><Field.Label>Instructions</Field.Label><Field.Control name="instructions" render={<Textarea rows={2} style={{ minHeight: 72 }} defaultValue="Summarize the key points. Link to your sources." />} /></Field.Root>}
    <SourceLinksField />
  </div></Fieldset.Root>;
}

export default function Demo() { return <div style={{ width: 400, maxWidth: "100%" }}><ResponsePreferences /></div>; }
export function Thumbnail() { return <div style={{ width: "min(100%, 312px)" }}><ResponsePreferences compact /></div>; }
export function PlainFieldsDemo() { return <ExampleFrame><Fieldset.Root><Fieldset.Legend>Workspace details</Fieldset.Legend><div style={{ display: "grid", gap: "var(--space-4)" }}><Field.Root name="workspace"><Field.Label>Workspace name</Field.Label><Input defaultValue="Acme design" /></Field.Root><Field.Root name="workspaceUrl"><Field.Label>Workspace URL</Field.Label><InputGroup.Root><InputGroup.Control defaultValue="acme-design" /><InputGroup.Addon>.ghost.ai</InputGroup.Addon></InputGroup.Root></Field.Root></div></Fieldset.Root></ExampleFrame>; }
export function DisabledWorkspaceDemo() { return <ExampleFrame><Fieldset.Root disabled><Fieldset.Legend>Workspace details</Fieldset.Legend><div style={{ display: "grid", gap: "var(--space-4)" }}><Field.Root name="workspace"><Field.Label>Workspace name</Field.Label><Input defaultValue="Acme design" /></Field.Root><Field.Root name="workspaceUrl"><Field.Label>Workspace URL</Field.Label><InputGroup.Root><InputGroup.Control defaultValue="acme-design" /><InputGroup.Addon>.ghost.ai</InputGroup.Addon></InputGroup.Root></Field.Root></div></Fieldset.Root></ExampleFrame>; }
export function DisabledFieldsetDemo() { return <ExampleFrame><Fieldset.Root disabled><Fieldset.Legend>Saved billing contact</Fieldset.Legend><Fieldset.Joint><Fieldset.Cell><Field.Root disabled placement="ifta"><Field.Label>Contact name</Field.Label><Input name="saved-contact" defaultValue="A long billing contact name remains readable when this saved group is locked" disabled /></Field.Root></Fieldset.Cell></Fieldset.Joint></Fieldset.Root></ExampleFrame>; }

export function JoinedFieldsDemo() {
  return <ExampleFrame><Fieldset.Root><Fieldset.Legend>Contact name</Fieldset.Legend><Fieldset.Joint><Fieldset.Row>
    <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>First name</Field.Label><Input defaultValue="Maya" /></Field.Root></Fieldset.Cell>
    <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Last name</Field.Label><Input defaultValue="Chen" /></Field.Root></Fieldset.Cell>
  </Fieldset.Row></Fieldset.Joint></Fieldset.Root></ExampleFrame>;
}
export function SegmentedColorDemo() {
  return <ExampleFrame><Fieldset.Root><Fieldset.Legend>Color</Fieldset.Legend><Fieldset.Joint layout="segmented">
    {([{ name: "red", label: "R", value: 128 }, { name: "green", label: "G", value: 96 }, { name: "blue", label: "B", value: 240 }]).map(channel => <Fieldset.Cell key={channel.name}>
      <Field.Root><NumberField.Root name={channel.name} min={0} max={255} step={1} defaultValue={channel.value}><NumberField.Group placement="stacked">
        <InputGroup.Addon><Field.Label>{channel.label}</Field.Label></InputGroup.Addon>
        <NumberField.Input aria-label={channel.name} />
        <NumberField.Increment aria-label={`Increase ${channel.name}`}><ChevronUp aria-hidden="true" /></NumberField.Increment>
        <NumberField.Decrement aria-label={`Decrease ${channel.name}`}><ChevronDown aria-hidden="true" /></NumberField.Decrement>
      </NumberField.Group></NumberField.Root></Field.Root>
    </Fieldset.Cell>)}
  </Fieldset.Joint></Fieldset.Root></ExampleFrame>;
}
export function MultiRowFieldsDemo() {
  return <ExampleFrame><Fieldset.Root><Fieldset.Legend>Project details</Fieldset.Legend><Fieldset.Joint>
    <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Title</Field.Label><Input defaultValue="Release brief" /></Field.Root></Fieldset.Cell>
    <Fieldset.Row>
      <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Owner</Field.Label><Input defaultValue="Maya" /></Field.Root></Fieldset.Cell>
      <Fieldset.Cell><Field.Root placement="ifta"><Field.Label>Team</Field.Label><Input defaultValue="Product" /></Field.Root></Fieldset.Cell>
    </Fieldset.Row>
  </Fieldset.Joint></Fieldset.Root></ExampleFrame>;
}
