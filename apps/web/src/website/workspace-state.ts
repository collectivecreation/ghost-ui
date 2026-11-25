export type WorkspaceLayout = "preview" | "split" | "docs";
export type WorkspaceUtility = "code" | "install" | null;
export const readerAnchorInset = 20;
export { activeScrollSpyId as activeReadingId } from "../../../../src/components/ui/scroll-spy.ts";
export interface WorkspaceState {
  layout: WorkspaceLayout;
  hasEntered: boolean;
  exampleId: string | null;
  previousExampleId: string | null;
  sectionId: string;
  utility: WorkspaceUtility;
  returnLayout: WorkspaceLayout | null;
}
export type WorkspaceAction =
  | { type: "entry"; entered: boolean; mobile: boolean }
  | { type: "docs"; mobile: boolean }
  | { type: "layout"; layout: WorkspaceLayout }
  | { type: "choose"; id: string }
  | { type: "read"; sectionId: string; exampleId?: string }
  | {
      type: "utility";
      utility: Exclude<WorkspaceUtility, null>;
      mobile: boolean;
    }
  | { type: "close-utility" };

export function initialWorkspace(exampleId: string | null): WorkspaceState {
  return {
    layout: exampleId ? "preview" : "docs",
    hasEntered: false,
    exampleId,
    previousExampleId: exampleId,
    sectionId: "overview",
    utility: null,
    returnLayout: null,
  };
}
export function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  switch (action.type) {
    case "entry":
      return state.hasEntered || state.utility || !state.exampleId || !action.entered
        ? state
        : {
            ...state,
            hasEntered: true,
            layout: action.entered
              ? action.mobile
                ? "docs"
                : "split"
              : "preview",
          };
    case "docs":
      return {
        ...state,
        hasEntered: true,
        layout:
          state.layout === "preview"
            ? action.mobile
              ? "docs"
              : "split"
            : "preview",
        utility: null,
        returnLayout: null,
      };
    case "layout":
      return {
        ...state,
        hasEntered: true,
        layout: action.layout,
        utility: null,
        returnLayout: null,
      };
    case "choose":
      return { ...state, previousExampleId: state.exampleId, exampleId: action.id, sectionId: action.id };
    case "read":
      return state.utility || (state.sectionId === action.sectionId && (!action.exampleId || action.exampleId === state.exampleId))
        ? state
        : {
            ...state,
            sectionId: action.sectionId,
            previousExampleId: action.exampleId && action.exampleId !== state.exampleId ? state.exampleId : state.previousExampleId,
            exampleId: action.exampleId ?? state.exampleId,
          };
    case "utility":
      if (state.utility === action.utility)
        return {
          ...state,
          layout: state.returnLayout ?? state.layout,
          utility: null,
          returnLayout: null,
        };
      return {
        ...state,
        utility: action.utility,
        returnLayout: state.utility ? state.returnLayout : state.layout,
        layout:
          state.layout === "preview"
            ? action.mobile
              ? "docs"
              : "split"
            : state.layout,
      };
    case "close-utility":
      return {
        ...state,
        layout: state.returnLayout ?? state.layout,
        utility: null,
        returnLayout: null,
      };
  }
}
