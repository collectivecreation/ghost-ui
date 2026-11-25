export type LabelPresentationOptions = {
  required?: boolean;
  optional?: boolean;
};

export type LabelClassName<State = unknown> =
  | string
  | ((state: State) => string | undefined)
  | undefined;

/** Shared class and visual-indicator contract for native and contextual labels. */
export function labelPresentationClassName(className: string | undefined): string;
export function labelPresentationClassName<State>(
  className: ((state: State) => string | undefined) | undefined,
  legacyClassName?: string,
): (state: State) => string;
export function labelPresentationClassName<State>(
  className: LabelClassName<State>,
  legacyClassName?: string,
): LabelClassName<State>;
export function labelPresentationClassName<State>(
  className: LabelClassName<State>,
  legacyClassName?: string,
): string | ((state: State) => string) {
  const compose = (value: string | undefined) =>
    [legacyClassName, "ui-form-label", value].filter(Boolean).join(" ");

  return typeof className === "function"
    ? (state: State) => compose(className(state))
    : compose(className);
}

export function labelPresentationAttributes({
  required = false,
  optional = false,
}: LabelPresentationOptions) {
  return {
    "data-required": required || undefined,
    "data-optional": !required && optional || undefined,
  } as const;
}
