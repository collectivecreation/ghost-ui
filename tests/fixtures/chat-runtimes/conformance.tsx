import { HumanMessage, AIMessage, ToolMessage } from '@langchain/core/messages';
import type { UseStreamReturn } from '@langchain/react';
import { HttpAgent } from '@ag-ui/client';
import { Message } from '@a2a-js/sdk';
import { createEvent } from '@google/adk';
import type { UseEveAgentReturn } from 'eve/react';
import { activeTurn } from 'eve/events';
import { normalizeLangChainMessages, normalizeA2aMessages, normalizeAdkEvents } from '@collectivecreation/ghost-ui/chat-normalizers';
import { createLangChainAdapter } from '@collectivecreation/ghost-ui/chat-adapter-langchain';
import { createEveAdapter } from '@collectivecreation/ghost-ui/chat-adapter-eve';
import { createAgUiRuntime } from '@collectivecreation/ghost-ui/chat-adapter-ag-ui';
const options={identity:{threadId:'thread',revision:0}};
export function nativeValues(){
 const messages=[new HumanMessage({id:'u',content:'hello'}),new AIMessage({id:'a',content:'answer',tool_calls:[{id:'call',name:'search',args:{}}]}),new ToolMessage({id:'result',tool_call_id:'call',content:'found'})];
 const a2a=Message.fromJSON({messageId:'a2a',role:'ROLE_AGENT',parts:[{text:'native answer'}]});
 const adk=createEvent({id:'adk',invocationId:'run',author:'agent',content:{parts:[{text:'native ADK'}]}});
 return [normalizeLangChainMessages(messages),normalizeA2aMessages([a2a]),normalizeAdkEvents([adk])];
}
export function langchainTypes(stream:UseStreamReturn){return createLangChainAdapter().getSnapshot(stream,options);}
export function eveTypes(stream:UseEveAgentReturn){return createEveAdapter().getSnapshot({...stream,canCancel:!!activeTurn(stream.view)},options);}
export function agUiTypes(agent:HttpAgent){return createAgUiRuntime(agent,{...options,run:native=>native.runAgent({forwardedProps:{page:'brief'}})});}
