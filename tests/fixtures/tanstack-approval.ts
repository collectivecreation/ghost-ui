import type { TanStackToolApproval } from "../../src/lib/chat-adapters/tanstack";

export function nativeApproval(resolveInterrupt: (approved: boolean) => void): TanStackToolApproval {
  return {
    kind: "tool-approval",
    id: "approval",
    interruptId: "approval",
    reason: "tool_call",
    threadId: "thread",
    interruptedRunId: "run",
    generation: 0,
    status: "pending",
    errors: [],
    canResolve: true,
    toolName: "save",
    toolCallId: "call",
    originalArgs: {},
    binding: {
      v: 1, kind: "tool-approval", interruptId: "approval", interruptedRunId: "run", generation: 0,
      toolName: "save", toolCallId: "call", originalArgs: {}, inputSchemaHash: "input", approvalSchemaHash: "approval", responseSchemaHash: "response",
    },
    responseSchema: { oneOf: [true, false].map(approved => ({ type: "object", properties: { approved: { const: approved } }, required: ["approved"], additionalProperties: false })) },
    resolveInterrupt,
    cancel() {},
    clearResolution() {},
  };
}
