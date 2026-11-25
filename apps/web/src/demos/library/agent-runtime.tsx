import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileText, FolderCheck, ListChecks } from "lucide-react";
import { useId, useRef, useState } from "react";
import { ActivityConversationTurn, ThinkingActivity, activityAgent } from "./activity-demo-turn";
import {
  simulateReadableStream,
  type ChatTransport,
  type UIMessage,
  type UIMessageChunk,
} from "ai";
import type {
  ConnectionAdapter,
  UIMessage as TanStackMessage,
} from "@tanstack/ai-client";
import {
  EventType,
  INTERRUPT_BINDING_VERSION,
  hashSchemaInput,
  normalizeApprovalSchema,
  toolDefinition,
  withInterruptBinding,
  type StreamChunk,
} from "@tanstack/ai";
import { z } from "zod";
import { useChat as useAiSdkChat } from "@ai-sdk/react";
import { useChat as useTanStackChat } from "@tanstack/ai-react";

import {
  Activity,
  ActivityContent,
  ActivityList,
  ActivitySummary,
  type ActivityEventNode,
} from "@/components/ui/activity";
import { AgentTodoList } from "@/components/ui/agent-todo-list";
import { Tool, ToolOutput } from "@/components/ui/tool";
import { ToolApproval } from "@/components/ui/tool-approval";
import type {
  ChatMessage,
  ToolPart,
} from "@/components/ui/chat-model";
import { createAiSdkAdapter } from "@/lib/chat-adapters/ai-sdk";
import { createTanStackAdapter } from "@/lib/chat-adapters/tanstack";

const toolCallId = "save-weekly-update-call";
const approvalId = "save-weekly-update-approval";
const output = { path: "docs/weekly-update.md", saved: true };
const answer = "The update is saved in docs/weekly-update.md.";
const activityEvents: ActivityEventNode[] = [
  {
    id: "read-update",
    kind: "read",
    state: "complete",
    label: "Read the weekly update",
    icon: <FileText />,
  },
  {
    id: "check-destination",
    kind: "check",
    state: "complete",
    label: "Check the destination",
    icon: <FolderCheck />,
  },
];
const todoItems = [
  {
    id: "review-draft",
    label: "Review the update",
    status: "complete" as const,
  },
  {
    id: "save-draft",
    label: "Save the approved update",
    status: "active" as const,
  },
];

const aiInitialMessages: UIMessage[] = [
  {
    id: "weekly-update-request",
    role: "user",
    parts: [{ type: "text", text: "Save the reviewed weekly update." }],
  },
  {
    id: "weekly-update-agent",
    role: "assistant",
    parts: [
      {
        type: "tool-saveWeeklyUpdate",
        toolCallId,
        state: "approval-requested",
        input: { path: "docs/weekly-update.md" },
        approval: {
          id: approvalId,
          requestReason: "Save the reviewed weekly update?",
        },
      },
    ],
  },
];
const tanStackInitialMessages: TanStackMessage<readonly [typeof saveTool]>[] = [
  {
    id: "weekly-update-request",
    role: "user",
    parts: [{ type: "text", content: "Save the reviewed weekly update." }],
  },
  {
    id: "weekly-update-agent",
    role: "assistant",
    parts: [
      {
        type: "tool-call",
        id: toolCallId,
        name: "saveWeeklyUpdate",
        arguments: '{"path":"docs/weekly-update.md"}',
        state: "approval-requested",
        input: { path: "docs/weekly-update.md" },
        approval: { id: approvalId, needsApproval: true },
      },
    ],
  },
];

const saveTool = toolDefinition({
  name: "saveWeeklyUpdate",
  description: "Save the reviewed weekly update.",
  needsApproval: true,
  inputSchema: z.object({ path: z.string() }),
  outputSchema: z.object({ path: z.string(), saved: z.boolean() }),
}).client();
const approvalSchema = normalizeApprovalSchema(undefined, saveTool.inputSchema);
// A recorded native pause, restored through the SDK's public hydration contract.
const tanStackResumeSnapshot = {
  resumeState: { threadId: "weekly-update", runId: "weekly-update-paused" },
  pendingInterrupts: [withInterruptBinding({
    id: approvalId,
    reason: "tool_call",
    toolCallId,
    message: "Save weekly update?",
    responseSchema: approvalSchema.responseSchema,
  }, {
    v: INTERRUPT_BINDING_VERSION,
    kind: "tool-approval",
    interruptId: approvalId,
    interruptedRunId: "weekly-update-paused",
    generation: 0,
    toolName: saveTool.name,
    toolCallId,
    originalArgs: { path: "docs/weekly-update.md" },
    inputSchemaHash: hashSchemaInput(saveTool.inputSchema),
    approvalSchemaHash: approvalSchema.approvalSchemaHash,
    responseSchemaHash: approvalSchema.responseSchemaHash,
  })],
};

// This deterministic transport demonstrates the native SDK protocol locally.
// It does not call a model, network service, or filesystem. Replace it with an
// application transport when connecting a real agent.
const aiSdkTransport: ChatTransport<UIMessage> = {
  async sendMessages({ messages }) {
    await new Promise((resolve) => setTimeout(resolve, 35));
    const tool = messages
      .flatMap((message) => ("parts" in message ? message.parts : []))
      .find((part) => part.type === "tool-saveWeeklyUpdate");
    if (!tool || tool.type !== "tool-saveWeeklyUpdate")
      throw new Error("The weekly update request is unavailable.");
    const messageId = "weekly-update-result";
    const chunks: UIMessageChunk[] =
      tool.state === "approval-responded" && tool.approval?.approved
        ? [
            { type: "tool-output-available", toolCallId, output },
            { type: "start", messageId },
            { type: "text-start", id: "weekly-update-answer" },
            ...answer.match(/\S+\s*/g)!.map(delta => ({ type: "text-delta" as const, id: "weekly-update-answer", delta })),
            { type: "text-end", id: "weekly-update-answer" },
            { type: "finish", finishReason: "stop" },
          ]
        : tool.state === "approval-responded" &&
            tool.approval?.approved === false
          ? [
              { type: "tool-output-denied", toolCallId },
              { type: "finish", finishReason: "stop" },
            ]
          : [];
    return simulateReadableStream({ chunks, chunkDelayInMs: 80 });
  },
  async reconnectToStream() {
    return null;
  },
};

const tanStackConnection: ConnectionAdapter = {
  async *connect(
    _messages,
    _data,
    signal,
    context,
  ): AsyncGenerator<StreamChunk> {
    await new Promise((resolve) => setTimeout(resolve, 35));
    const resolution = context?.resume?.find(item => item.interruptId === approvalId);
    const payload = resolution?.status === "resolved" ? resolution.payload : undefined;
    if (context?.parentRunId !== tanStackResumeSnapshot.resumeState.runId || context.resume?.length !== 1
      || !payload || typeof payload !== "object" || !("approved" in payload) || typeof payload.approved !== "boolean") {
      throw new Error("The native approval continuation is unavailable.");
    }
    const approved = payload.approved;
    const threadId = context?.threadId ?? "weekly-update";
    const runId = context?.runId ?? "weekly-update-run";
    yield { type: EventType.RUN_STARTED, threadId, runId };
    if (!approved) {
      yield { type: EventType.RUN_FINISHED, threadId, runId };
      return;
    }
    if (signal?.aborted) return;
    yield {
      type: EventType.TOOL_CALL_RESULT,
      messageId: "weekly-update-result",
      toolCallId,
      content: JSON.stringify(output),
      role: "tool",
    };
    yield {
      type: EventType.TEXT_MESSAGE_START,
      messageId: "weekly-update-answer",
      role: "assistant",
    };
    for (const delta of answer.match(/\S+\s*/g)!) {
      await new Promise(resolve => setTimeout(resolve, 80));
      if (signal?.aborted) return;
      yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "weekly-update-answer", delta };
    }
    yield {
      type: EventType.TEXT_MESSAGE_END,
      messageId: "weekly-update-answer",
    };
    yield { type: EventType.RUN_FINISHED, threadId, runId };
  },
};

const aiSdkAdapter = createAiSdkAdapter();
const tanStackAdapter = createTanStackAdapter();


function AgentWork({
  messages,
  onApprove,
  onDeny,
  onReplay,
  status,
  onStop,
}: {
  messages: readonly ChatMessage[];
  onApprove: () => Promise<void>;
  onDeny: () => Promise<void>;
  onReplay: () => void;
  status: ChatMessage["status"];
  onStop: () => void;
}) {
  const currentTool = messages
    .flatMap((message) => message.parts)
    .find((part): part is ToolPart => part.type === "tool");
  const approvalGranted =
    currentTool?.approval?.state === "approved" ||
    currentTool?.state === "output-ready";
  const completed = currentTool?.state === "output-ready";
  const denied =
    currentTool?.approval?.state === "denied" ||
    currentTool?.state === "cancelled";
  const decisionState = approvalGranted
    ? "approved"
    : denied
      ? "denied"
      : "pending";
  const currentTodos = todoItems.map((item) =>
    item.id === "save-draft"
      ? {
          ...item,
          status: completed
            ? ("complete" as const)
            : denied
              ? ("cancelled" as const)
              : ("active" as const),
        }
      : item,
  );
  const parts = messages.filter(message => message.actor === "assistant").flatMap(message => message.parts).filter(part => part.type === "text").map(part => ({ ...part, state: status === "streaming" ? "streaming" as const : "complete" as const }));
  const response: ChatMessage = {
    id: "weekly-update-response", actor: "assistant", author: activityAgent, status,
    parts: parts.length ? parts : denied ? [{ type: "text", id: "denied", text: "The save was declined. No update was saved." }] : [],
  };
  return (
    <ActivityConversationTurn prompt="Review the weekly update and save it." response={response} onReplay={onReplay} pendingIndicator={<ThinkingActivity />} footer={status === "streaming" ? <Button type="button" variant="outline" size="sm" onClick={onStop}>Stop</Button> : status === "stopped" ? <span role="status">Response stopped.</span> : null}>
      <div style={{ display: "grid", gap: "var(--space-1)" }}>
        <Activity status="complete" defaultOpen>
          <ActivitySummary icon={<ListChecks />} state="complete">
            Reviewed the weekly update
          </ActivitySummary>
          <ActivityContent>
            <ActivityList events={activityEvents} />
          </ActivityContent>
        </Activity>
        <AgentTodoList title="Weekly update" items={currentTodos} />
        {!completed && !denied ? (
          <ToolApproval approvalId={approvalId} state={decisionState} prompt="Save weekly update?" onApprove={onApprove} onDeny={onDeny}>
            <Card.Root density="compact"><code>docs/weekly-update.md</code></Card.Root>
          </ToolApproval>
        ) : denied ? null : (
          <Tool name="Save weekly update" state="output-ready" defaultOpen><ToolOutput><code>{typeof currentTool?.output === "string" ? currentTool.output : JSON.stringify(currentTool?.output)}</code></ToolOutput></Tool>
        )}
      </div>
    </ActivityConversationTurn>
  );
}

export function AiSdkAgentDemo() {
  const sessionId = useId();
  const [run, setRun] = useState(0);
  return <AiSdkAgentRun key={run} sessionId={`${sessionId}-${run}`} onReplay={() => setRun(value => value + 1)} />;
}

function AiSdkAgentRun({ onReplay, sessionId }: { onReplay: () => void; sessionId: string }) {
  const [stopped, setStopped] = useState(false);
  const { messages, addToolApprovalResponse, error, status, stop } = useAiSdkChat({
    id: sessionId,
    messages: aiInitialMessages,
    transport: aiSdkTransport,
    sendAutomaticallyWhen: ({ messages: current }) =>
      current.some((message) =>
        message.parts.some(
          (part) =>
            part.type === "tool-saveWeeklyUpdate" &&
            part.state === "approval-responded" &&
            part.approval?.approved !== undefined,
        ),
      ),
  });
  const normalized = aiSdkAdapter.normalizeMessages(messages);
  const latestTool = normalized
    .flatMap((message) => message.parts)
    .find((part): part is ToolPart => part.type === "tool");
  const current = useRef<ToolPart | undefined>(latestTool);
  current.current = latestTool;
  const bind = (id: string) =>
    aiSdkAdapter.bindApproval({
      approvalId: id,
      addToolApprovalResponse: async (response) => {
        await addToolApprovalResponse(response);
      },
      getCurrent: () => current.current,
    });
  return (
    <div data-preview-wide style={{ width: 560, maxWidth: "100%" }}>
      {error ? <p role="alert">{error.message}</p> : null}
      <AgentWork
        messages={normalized}
        status={stopped ? "stopped" : status === "streaming" || status === "submitted" ? "streaming" : status === "error" ? "error" : "complete"}
        onReplay={onReplay}
        onStop={() => { setStopped(true); void stop(); }}
        onApprove={async () => {
          await bind(approvalId)(true);
        }}
        onDeny={async () => {
          await bind(approvalId)(false);
        }}
      />
    </div>
  );
}

export function TanStackAgentDemo() {
  const sessionId = useId();
  const [run, setRun] = useState(0);
  return <TanStackAgentRun key={run} sessionId={`${sessionId}-${run}`} onReplay={() => setRun(value => value + 1)} />;
}

function TanStackAgentRun({ onReplay, sessionId }: { onReplay: () => void; sessionId: string }) {
  const [stopped, setStopped] = useState(false);
  const [resumeSnapshot] = useState(() => ({ ...tanStackResumeSnapshot, resumeState: { ...tanStackResumeSnapshot.resumeState, threadId: sessionId } }));
  const chat = useTanStackChat({
      threadId: sessionId,
      initialMessages: tanStackInitialMessages,
      initialResumeSnapshot: resumeSnapshot,
      tools: [saveTool],
      connection: tanStackConnection,
    });
  const { messages, error, interruptErrors, status, stop } = chat;
  const normalized = tanStackAdapter.normalizeMessages(messages);
  const current = useRef(chat);
  current.current = chat;
  const decide = async (approved: boolean) => {
    const interrupt = current.current.interrupts.find(item => item.id === approvalId);
    if (interrupt?.kind !== "tool-approval") throw new Error("This approval is no longer available.");
    await tanStackAdapter.bindApproval({ interrupt, getCurrent: () => current.current })(approved);
  };
  return (
    <div data-preview-wide style={{ width: 560, maxWidth: "100%" }}>
      {error ? <p role="alert">{error.message}</p> : null}
      {interruptErrors.map((issue, index) => <p key={index} role="alert">{issue.message}</p>)}
      <AgentWork
        messages={normalized}
        status={stopped ? "stopped" : status === "streaming" || status === "submitted" ? "streaming" : status === "error" ? "error" : "complete"}
        onReplay={onReplay}
        onStop={() => { setStopped(true); void stop(); }}
        onApprove={async () => {
          await decide(true);
        }}
        onDeny={async () => {
          await decide(false);
        }}
      />
    </div>
  );
}
