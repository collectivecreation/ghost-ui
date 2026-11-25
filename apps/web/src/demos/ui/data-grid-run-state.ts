/** Private, deterministic state transitions for the enrichment demo. */
export type OutputExecution =
  | "not-run"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "stopped";
export type ReviewState = "none" | "needs-review" | "accepted";
export type GeneratedValue = {
  value: string;
  sourceUrl?: string;
  excerpt?: string;
  generatedAt: string;
  fingerprint?: string;
};
export type OutputCell = {
  generated?: GeneratedValue;
  accepted?: { value: string; acceptedAt: string };
  review: ReviewState;
  execution: OutputExecution;
  error?: string;
  runId?: string;
  instruction?: string;
  tone?: RunSnapshot["tone"];
  length?: RunSnapshot["length"];
};
export type RunPhase =
  | "running"
  | "stopping"
  | "completed"
  | "failed"
  | "stopped";
export type RunSnapshot = {
  id: string;
  phase: RunPhase;
  rowIds: readonly string[];
  outputColumnId: "industry" | "summary";
  instruction: string;
  tone?: "neutral" | "friendly" | "confident";
  length?: "concise" | "standard" | "detailed";
  fingerprints?: Readonly<Record<string, string>>;
  estimatedCredits: number | null;
  completedIds: readonly string[];
  failedIds: readonly string[];
};

export const idleOutput = (): OutputCell => ({
  review: "none",
  execution: "not-run",
});

export function createRun(
  id: string,
  rowIds: readonly string[],
  instruction: string,
  options: {
    outputColumnId?: RunSnapshot["outputColumnId"];
    tone?: RunSnapshot["tone"];
    length?: RunSnapshot["length"];
    fingerprints?: Readonly<Record<string, string>>;
  } = {},
): RunSnapshot | null {
  const scope = [...new Set(rowIds)];
  if (!scope.length) return null;
  return {
    id,
    phase: "running",
    rowIds: scope,
    outputColumnId: options.outputColumnId ?? "industry",
    instruction,
    tone: options.tone,
    length: options.length,
    fingerprints: options.fingerprints,
    estimatedCredits: scope.length,
    completedIds: [],
    failedIds: [],
  };
}

export function acceptRunResult(
  run: RunSnapshot,
  rowId: string,
  output: OutputCell,
  result: GeneratedValue | Error,
): { run: RunSnapshot; output: OutputCell; accepted: boolean } {
  if (run.phase !== "running" && run.phase !== "stopping")
    return { run, output, accepted: false };
  if (
    !run.rowIds.includes(rowId) ||
    output.runId !== run.id ||
    output.execution !== "running" ||
    (run.fingerprints !== undefined &&
      !(result instanceof Error) &&
      result.fingerprint !== run.fingerprints[rowId])
  )
    return { run, output, accepted: false };
  const failed = result instanceof Error;
  const nextOutput: OutputCell = failed
    ? { ...output, execution: "failed", error: result.message }
    : {
        ...output,
        generated: result,
        execution: "completed",
        review: "needs-review",
        error: undefined,
      };
  const completedIds = failed
    ? run.completedIds
    : [...new Set([...run.completedIds, rowId])];
  const failedIds = failed
    ? [...new Set([...run.failedIds, rowId])]
    : run.failedIds;
  const settled = completedIds.length + failedIds.length >= run.rowIds.length;
  const nextRun = {
    ...run,
    completedIds,
    failedIds,
    phase:
      run.phase === "stopping"
        ? ("stopping" as const)
        : settled
          ? failedIds.length
            ? ("failed" as const)
            : ("completed" as const)
          : run.phase,
  };
  return { run: nextRun, output: nextOutput, accepted: true };
}

export function requestStop(run: RunSnapshot): RunSnapshot {
  return run.phase === "running" ? { ...run, phase: "stopping" } : run;
}

export function acknowledgeStop(
  run: RunSnapshot,
  outputs: Readonly<Record<string, OutputCell>>,
): { run: RunSnapshot; outputs: Record<string, OutputCell> } {
  if (run.phase !== "stopping") return { run, outputs: { ...outputs } };
  const next = { ...outputs };
  for (const id of run.rowIds) {
    const key = run.outputColumnId === "summary" ? `${id}:summary` : id;
    const output = next[key];
    if (!output || output.runId !== run.id) continue;
    if (output.execution === "running")
      next[key] = { ...output, execution: "stopped" };
    else if (output.execution === "queued")
      next[key] = { ...output, execution: "not-run", runId: undefined };
  }
  return { run: { ...run, phase: "stopped" }, outputs: next };
}

export function retryFailed(
  runId: string,
  previous: RunSnapshot,
  existingIds: readonly string[] = previous.rowIds,
): RunSnapshot | null {
  const failed = previous.failedIds.filter((id) => existingIds.includes(id));
  return previous.phase === "failed" && failed.length
    ? createRun(runId, failed, previous.instruction, {
        outputColumnId: previous.outputColumnId,
        tone: previous.tone,
        length: previous.length,
        fingerprints: Object.fromEntries(failed.flatMap((id) => previous.fingerprints?.[id] ? [[id, previous.fingerprints[id]!]] : [])),
      })
    : null;
}

export function acceptGenerated(
  output: OutputCell,
  acceptedAt: string,
): OutputCell {
  if (!output.generated) return output;
  return {
    ...output,
    accepted: { value: output.generated.value, acceptedAt },
    review: "accepted",
  };
}
