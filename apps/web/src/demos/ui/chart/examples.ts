import { presentationExamples } from "./native-presentation";
import { inspectionExamples } from "./inspection";
import { guideExamples } from "./guides";
import { cursorExamples } from "./cursors";
import { renderingExamples } from "./rendering";
import { exportExamples } from "./exports";
import type { ComponentType } from "react";
import { lineExamples } from "./lines";
import { barExamples } from "./bars";
import { relationshipExamples } from "./relationships";
import { intervalExamples } from "./intervals";
import { distributionExamples } from "./distributions";
import { densityExamples } from "./density";
import { compositionExamples } from "./composition";
import { viewExamples } from "./views";
import { dataViewExamples } from "./data-views";
import { networkExamples } from "./network";
import { mapExamples } from "./maps";
import { polarExamples } from "./polar";
import { interactionExamples } from "./interactions";
import { ChartPreview, ChartThumbnail } from "./preview";

// Documentation composition only. Chart has no recipe registry or type switch.
export const chartExamples: Record<string,ComponentType>={preview:ChartPreview,thumbnail:ChartThumbnail,...lineExamples,...barExamples,...relationshipExamples,...intervalExamples,...distributionExamples,...densityExamples,...compositionExamples,...viewExamples,...presentationExamples, ...dataViewExamples,...networkExamples,...mapExamples,...polarExamples,...interactionExamples,...inspectionExamples,...guideExamples,...cursorExamples,...renderingExamples,...exportExamples};
