import * as React from "react";

type Control = HTMLInputElement | HTMLTextAreaElement;

export function isFirstInvalidControl(control: Control | HTMLSelectElement) {
  return !control.form || Array.from(control.form.elements).find(element =>
    "willValidate" in element && element.willValidate && "validity" in element && !(element.validity as ValidityState).valid,
  ) === control;
}

/** Keep native validity and replace only the browser's unstyled bubble. */
export function useValidationTooltip<T extends Control>(props: Pick<React.HTMLAttributes<T>, "onInvalid" | "onInput" | "onBlur">, focusTarget?: React.RefObject<HTMLElement | null>) {
  const [message, setMessage] = React.useState("");
  const [input, setInput] = React.useState<T | null>(null);
  const showInvalid = React.useCallback((control: T, event: Pick<Event, "defaultPrevented" | "preventDefault">) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (!isFirstInvalidControl(control)) { setMessage(""); return; }
    setMessage(control.validationMessage);
    (focusTarget?.current ?? control).focus();
  }, [focusTarget]);
  React.useEffect(() => {
    if (!input) return;
    const invalid = (event: Event) => showInvalid(input, event);
    const clear = () => setMessage("");
    input.addEventListener("invalid", invalid);
    input.addEventListener("input", clear);
    input.addEventListener("change", clear);
    return () => {
      input.removeEventListener("invalid", invalid);
      input.removeEventListener("input", clear);
      input.removeEventListener("change", clear);
    };
  }, [input, showInvalid]);
  React.useEffect(() => { if (input?.validity.valid) setMessage(""); });
  const handlers: typeof props = {
    onInvalid(event) {
      props.onInvalid?.(event);
      showInvalid(event.currentTarget, event);
    },
    onInput(event) {
      setMessage("");
      props.onInput?.(event);
    },
    onBlur(event) {
      setMessage("");
      props.onBlur?.(event);
    },
  };
  return {
    message,
    inputRef: setInput,
    onOpenChange: (open: boolean) => { if (!open) setMessage(""); },
    handlers,
  };
}
