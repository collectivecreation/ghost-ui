import { useEffect, useRef, useState } from "react";
import { UserRoundPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/components/ui/chat-model";
import { Conversation, ConversationContent, ConversationItem } from "@/components/ui/conversation";
import { Marker } from "@/components/ui/marker";
import { Message, MessageAvatar, MessageBody, MessageContent, MessageFooter, MessageHeader } from "@/components/ui/message";
import "../component-thumbnails.css";

function message(id: string, actor: ChatMessage["actor"], text: string, author?: ChatMessage["author"]): ChatMessage {
  return { id, actor, author, parts: [{ type: "text", text }] };
}

function text(item: ChatMessage) {
  return item.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");
}

const MARTA = message("marta-request", "user", "Could I speak with a person about this delivery?");
const SOL = message("sol-reply", "assistant", "I’ll bring someone from support into the conversation.", { id: "sol", name: "Sol" });
const RINA = message("rina-reply", "user", "I’m here. I’ll review the delivery details with you.", { id: "rina", name: "Rina Hart" });

export function Thumbnail() {
  return <div className="thumbnail-marker"><Marker kind="date">Today</Marker></div>;
}

export function DateSeparatorDemo() {
  return <Marker kind="date">Today</Marker>;
}

export function HandoffNoteDemo() {
  return <Marker kind="note">Delivery details were updated.</Marker>;
}

export function WorkingStatusDemo() {
  return <Marker kind="status">Connecting Rina to the conversation</Marker>;
}

export function CompletionNoteDemo() {
  return <Marker variant="note">Delivery details were updated.</Marker>;
}

export function TimeDemo() { return <Marker kind="time">10:42 AM</Marker>; }
export function LastConversationDemo() { return <Marker kind="last-conversation">Previous conversation</Marker>; }
export function LastReadDemo() { return <Marker kind="last-read">Last read · 10:42 AM</Marker>; }
export function UnreadDemo() { return <Marker kind="unread">3 unread messages</Marker>; }
export function PersonJoinedDemo() { return <Marker kind="person-joined">Rina Hart joined the conversation.</Marker>; }
export function AgentJoinedDemo() { return <Marker kind="agent-joined">Support assistant joined the conversation.</Marker>; }
export function PersonLeftDemo() { return <Marker kind="person-left">Marta left the conversation.</Marker>; }
export function AgentLeftDemo() { return <Marker kind="agent-left">Support assistant left the conversation.</Marker>; }
export function HandoffDemo() { return <Marker kind="handoff">Rina took over from the support assistant.</Marker>; }
export function ConversationStartedDemo() { return <Marker kind="conversation-started">Conversation started</Marker>; }
export function ConversationEndedDemo() { return <Marker kind="conversation-ended">Conversation ended</Marker>; }

export function LongParticipantDemo() {
  return <Marker kind="person-joined">Alexandria-WillowbrookPartnershipOperationsandCustomerSuccess joined the delivery receipt review.</Marker>;
}

export function HandoffPreviewDemo() {
  const [phase, setPhase] = useState<"idle" | "connecting" | "joined">("idle");
  const timer = useRef<number | undefined>(undefined);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  useEffect(() => () => { if (timer.current !== undefined) window.clearTimeout(timer.current); }, []);
  const request = () => {
    if (phaseRef.current !== "idle") return;
    phaseRef.current = "connecting";
    setPhase("connecting");
    timer.current = window.setTimeout(() => {
      phaseRef.current = "joined";
      setPhase("joined");
    }, 900);
  };

  return (
    <div data-preview-wide>
      <Conversation label="Delivery support conversation" announcement={phase === "connecting" ? "Connecting Rina to the conversation." : phase === "joined" ? "Rina joined the conversation." : ""}>
        <ConversationContent>
          <Marker kind="date">Today</Marker>
          <ConversationItem id={MARTA.id} message={MARTA}>
            <Message actor="user"><MessageBody>{text(MARTA)}</MessageBody></Message>
          </ConversationItem>
          <ConversationItem id={SOL.id} message={SOL}>
            <Message actor="assistant">
              <MessageAvatar><Avatar name="Sol support agent" kind="agent" seed="Sol support agent" /></MessageAvatar>
              <MessageContent>
                <MessageHeader>Sol</MessageHeader>
                <MessageBody>{text(SOL)}</MessageBody>
                {phase !== "joined" && <MessageFooter>
                  <Button variant="outline" size="sm" leadingIcon={<UserRoundPlus />} disabled={phase === "connecting"} onClick={request}>
                    {phase === "idle" ? "Talk to a human agent" : "Connecting…"}
                  </Button>
                </MessageFooter>}
              </MessageContent>
            </Message>
          </ConversationItem>
          {phase === "connecting" && <Marker kind="status" role="presentation">Connecting Rina to the conversation</Marker>}
          {phase === "joined" && <Marker kind="person-joined" role="presentation">Rina joined the conversation.</Marker>}
          {phase === "joined" && <ConversationItem id={RINA.id} message={RINA}>
            <Message actor="user" self={false}>
              <MessageAvatar><Avatar name="Rina Hart" kind="human" seed="Rina Hart" /></MessageAvatar>
              <MessageContent><MessageHeader>Rina</MessageHeader><MessageBody>{text(RINA)}</MessageBody></MessageContent>
            </Message>
          </ConversationItem>}
        </ConversationContent>
      </Conversation>
    </div>
  );
}

export default function MarkerDemo() {
  return <HandoffPreviewDemo />;
}
