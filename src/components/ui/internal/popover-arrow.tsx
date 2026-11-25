/** Shared arrow artwork. Floating primitives retain their own positioning context. */
export function PopoverArrowShape() {
  // The filled base covers the panel edge; only the outer shoulder is outlined.
  return <svg aria-hidden="true" viewBox="0 0 20 10" focusable="false"><path d="M0 8h2c1 0 2-.4 2.8-1.1l4.5-4.1a1.1 1.1 0 0 1 1.4 0l4.5 4.1C16 7.6 17 8 18 8h2v2H0Z" fill="currentColor" /><path d="M0 8h2c1 0 2-.4 2.8-1.1l4.5-4.1a1.1 1.1 0 0 1 1.4 0l4.5 4.1C16 7.6 17 8 18 8h2" fill="none" stroke="var(--ui-popover-border, var(--border))" strokeWidth="1" /></svg>;
}
