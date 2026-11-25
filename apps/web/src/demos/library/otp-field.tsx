import { Fragment, useId, useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { OTPField } from "@/components/ui/otp-field";

const CODE = "246810";
type FieldProps = {
  id?: string;
  length?: number;
  grouped?: boolean;
  layout?: "separate" | "joined";
  mask?: boolean;
  placeholder?: string;
  autoComplete?: string;
  labelAction?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  validationType?: "numeric" | "alphanumeric";
  value?: string;
  disabled?: boolean;
  invalid?: boolean;
  onValueChange?: (value: string) => void;
  onValueComplete?: (value: string) => void;
  onValueInvalid?: () => void;
  helper?: string;
  label?: string;
  required?: boolean;
};
function CodeField({
  id: providedId,
  length = 6,
  grouped = false,
  layout = "separate",
  mask = false,
  placeholder,
  autoComplete = "one-time-code",
  labelAction,
  leading,
  trailing,
  validationType = "numeric",
  value,
  disabled,
  invalid,
  onValueChange,
  onValueComplete,
  onValueInvalid,
  helper = "Use 246810 for this local preview.",
  label = "Verification code",
  required = false,
}: FieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const helpId = `${id}-help`;
  return (
    <Field.Root disabled={disabled} invalid={invalid} style={{ maxWidth: "100%" }}>
      {label && <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}><Field.Label htmlFor={id}>{label}</Field.Label>{labelAction}</div>}
      <OTPField.Group>
      {leading && <OTPField.Addon>{leading}</OTPField.Addon>}
      <OTPField.Root
        aria-label={label ? undefined : "Verification code"}
        id={id}
        length={length}
        layout={layout}
        mask={mask}
        value={value}
        onValueChange={onValueChange}
        onValueComplete={onValueComplete}
        onValueInvalid={onValueInvalid}
        disabled={disabled}
        validationType={validationType}
        required={required}
        inputMode={validationType === "numeric" ? "numeric" : "text"}
        autoComplete={autoComplete}
        aria-describedby={helper ? helpId : undefined}
      >
        {Array.from({ length }, (_, index) => (
          <Fragment key={index}>
            {grouped && index === Math.floor(length / 2) && (
              <OTPField.Separator aria-hidden="true">−</OTPField.Separator>
            )}
            <OTPField.Input
              placeholder={placeholder}
              aria-label={
                index === 0
                  ? undefined
                  : `${validationType === "numeric" ? "Digit" : "Character"} ${index + 1} of ${length}`
              }
              aria-invalid={invalid || undefined}
            />
          </Fragment>
        ))}
      </OTPField.Root>
      {trailing && <OTPField.Addon>{trailing}</OTPField.Addon>}
      </OTPField.Group>
      {helper && (invalid
        ? <Field.Error id={helpId} match>{helper}</Field.Error>
        : <Field.Description id={helpId}>{helper}</Field.Description>)}
    </Field.Root>
  );
}
export default function OtpFieldDemo() {
  const [value, setValue] = useState("");
  const [invalidCharacter, setInvalidCharacter] = useState(false);
  const [wrongCode, setWrongCode] = useState(false);
  const [complete, setComplete] = useState(false);
  return (
    <div className="web-demo">
      <CodeField
        invalid={invalidCharacter || wrongCode}
        helper={
          invalidCharacter
            ? "Digits only. The other character was ignored."
            : wrongCode
              ? "That code is not valid. Try again."
              : complete
                ? "Code accepted for this local preview."
                : ""
        }
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setInvalidCharacter(false);
          setWrongCode(false);
          setComplete(false);
        }}
        onValueInvalid={() => setInvalidCharacter(true)}
        onValueComplete={(next) => {
          setComplete(next === CODE);
          setWrongCode(next !== CODE);
        }}
      />
    </div>
  );
}
export function Thumbnail() {
  return (
    <div className="web-demo">
      <CodeField helper="" label="" />
    </div>
  );
}
export function SixDigitOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField />
    </div>
  );
}
export function FourDigitOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField length={4} helper="Enter the four digit access code." />
    </div>
  );
}
export function GroupedOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField grouped />
    </div>
  );
}
export function NoPlaceholderOtpDemo() {
  return <div className="web-demo"><CodeField placeholder="" helper="" /></div>;
}
export function JoinedOtpDemo() {
  return <div className="web-demo"><CodeField layout="joined" helper="" /></div>;
}
export function LeadingTextOtpDemo() {
  return <CodeField leading={<>G <span aria-hidden="true">−</span></>} helper="" />;
}
export function TrailingTextOtpDemo() {
  return <CodeField trailing="− ACME" layout="joined" label="Workspace access code" helper="" />;
}
export function PinDemo() {
  return <div className="web-demo"><CodeField length={4} mask autoComplete="off" label="Workspace PIN" helper="" /></div>;
}
export function JoinedPinDemo() {
  return <div className="web-demo"><CodeField length={4} layout="joined" mask autoComplete="off" label="Workspace PIN" helper="" /></div>;
}
export function RevealPinDemo() {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="web-demo">
      <CodeField
        id={id}
        length={4}
        mask={!visible}
        autoComplete="off"
        label="Workspace PIN"
        helper=""
        labelAction={<IconButton
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={visible ? "Hide PIN" : "Show PIN"}
          aria-pressed={visible}
          aria-controls={[id, `${id}-2`, `${id}-3`, `${id}-4`].join(" ")}
          icon={visible ? <EyeOff size={14} /> : <Eye size={14} />}
          onClick={() => setVisible((current) => !current)}
        />}
      />
    </div>
  );
}
export function AlphanumericOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField
        validationType="alphanumeric"
        helper="Use letters and numbers from your invitation."
      />
    </div>
  );
}
export function FormOtpDemo() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(
      value === CODE
        ? "Code accepted for this local preview."
        : "Enter the valid six digit code to continue.",
    );
  }
  return (
    <form style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start", maxWidth: "100%" }} onSubmit={submit}>
      <CodeField
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setResult("");
        }}
        label="Workspace access code"
        helper="Enter the code to continue."
      />
      <Button type="submit">Continue</Button>
      {result && (
        <p className="ui-hint" role={result.startsWith("Enter") ? "alert" : "status"}>{result}</p>
      )}
    </form>
  );
}
export function EmptyOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField helper="Enter the six digit code." />
    </div>
  );
}
export function PartialOtpDemo() {
  const [value, setValue] = useState("246");
  return (
    <div className="web-demo">
      <CodeField
        value={value}
        onValueChange={setValue}
        helper={`Enter ${6 - value.length} more digits.`}
      />
    </div>
  );
}
export function FocusedOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField />
    </div>
  );
}
export function InvalidOtpDemo() {
  const [value, setValue] = useState("135790");
  const invalid = value.length === 6 && value !== CODE;
  return (
    <div className="web-demo">
      <CodeField
        layout="joined"
        value={value}
        onValueChange={setValue}
        invalid={invalid}
        helper={
          invalid
            ? "That code is not valid for this preview. Try again."
            : "Edit the code to try again."
        }
      />
    </div>
  );
}
export function DisabledOtpDemo() {
  return (
    <div className="web-demo">
      <CodeField disabled helper="Code entry is unavailable." />
    </div>
  );
}
export function CompleteOtpDemo() {
  const [value, setValue] = useState(CODE);
  const accepted = value === CODE;
  return (
    <div className="web-demo">
      <CodeField
        value={value}
        onValueChange={setValue}
        helper={
          accepted
            ? "Code accepted for this local preview."
            : "Edit the code to try again."
        }
      />
    </div>
  );
}
