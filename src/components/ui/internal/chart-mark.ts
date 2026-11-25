import type { ChartSpec, MarkRenderContext, MarkScene } from "@tanstack/charts";

type Mark = ChartSpec["marks"][number];

/** Preserve both native render paths, including marks whose geometry resolves after scales. */
export function mapChartMark<TMark extends Mark>(mark: TMark, map: (scene: MarkScene, authoredStates: boolean, context: MarkRenderContext) => MarkScene): TMark {
  return {
    ...mark,
    initialize(context) {
      const initialized = mark.initialize(context);
      const decorate = (render: typeof initialized.render, states = initialized.states): typeof initialized.render => context => map(render(context), Boolean(states), context);
      return {
        ...initialized,
        render: decorate(initialized.render),
        ...(initialized.resolveLayout ? {
          resolveLayout(context) {
            const resolved = initialized.resolveLayout!(context);
            return { ...resolved, render: decorate(resolved.render, resolved.states ?? initialized.states) };
          },
        } : {}),
      };
    },
  };
}
