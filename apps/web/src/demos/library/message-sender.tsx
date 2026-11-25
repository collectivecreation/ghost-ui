import { AgentProviderMark } from "./agent-provider-mark";
import { MessageSender } from "@/components/ui/message-sender";
import { Message, MessageAvatar, MessageBody, MessageContent, MessageHeader } from "@/components/ui/message";

const openAiMark = <AgentProviderMark provider="openai" />;

export function MessageSenderPreviewDemo() {
  return <div style={{ display: "grid", gap: "var(--space-6)", width: "100%", maxWidth: 576 }}>
    <div style={{ display: "grid", gap: "var(--space-2)" }}><MessageSender name="Marta Chen" /><p style={{ margin: 0, paddingInlineStart: "calc(24px + var(--space-2))" }}>What could block Friday’s launch?</p></div>
    <div style={{ display: "grid", gap: "var(--space-2)" }}><MessageSender kind="agent" providerLabel="OpenAI" providerMark={openAiMark} /><p style={{ margin: 0, paddingInlineStart: "calc(24px + var(--space-2))" }}>The mobile handoff needs an owner. Ask Priya to confirm coverage before the review.</p></div>
  </div>;
}

export function MessageSenderThumbnailDemo() {
  return <div style={{ display: "grid", gap: "var(--space-5)", width: "100%", maxWidth: 272 }}>
    <div style={{ display: "grid", gap: "var(--space-2)" }}><MessageSender name="Marta Chen" /><p style={{ margin: 0, paddingInlineStart: "calc(24px + var(--space-2))" }}>Ready for Friday?</p></div>
    <div style={{ display: "grid", gap: "var(--space-2)" }}><MessageSender kind="agent" providerLabel="OpenAI" providerMark={openAiMark} /><p style={{ margin: 0, paddingInlineStart: "calc(24px + var(--space-2))" }}>One handoff still needs an owner.</p></div>
  </div>;
}

export function MessageSenderHumanDemo() {
  return <div style={{ display: "grid", gap: "var(--space-3)" }}><MessageSender name="Marta Chen" /><MessageSender name="Priya Nair" /></div>;
}

export function MessageSenderAgentDemo() {
  return <MessageSender kind="agent" avatarUrl="/avatars/agent-openai.svg" providerLabel="OpenAI" providerMark={openAiMark} />;
}

export function HiddenRepeatedNameDemo() {
  return <Message actor="user" self={false} align="start"><MessageAvatar><MessageSender name="Marta Chen" showName={false} /></MessageAvatar><MessageContent><MessageHeader>Marta Chen</MessageHeader><MessageBody>I’ll own the mobile handoff.</MessageBody></MessageContent></Message>;
}

export function ProviderDisclosureDemo() {
  return <div style={{ display: "grid", gap: "var(--space-3)" }}><MessageSender kind="agent" providerLabel="OpenAI" providerMark={openAiMark} /><MessageSender kind="agent" providerLabel="Anthropic Claude" providerMark={<AgentProviderMark provider="anthropic" />} /></div>;
}

export function FailedIdentityImageDemo() {
  return <MessageSender kind="agent" avatarUrl="data:image/png;base64,broken" providerLabel="OpenAI" providerMark={openAiMark} />;
}

export function LongIdentityNameDemo() {
  return <div style={{ width: 192, maxWidth: "100%" }}><MessageSender name="Alexandria Montgomery-Silalahi" /></div>;
}

export function UnknownSenderDemo() {
  return <MessageSender name=" " />;
}

export default function MessageSenderDemo() { return <MessageSenderPreviewDemo />; }
