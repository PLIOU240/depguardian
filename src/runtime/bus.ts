// Browser-native typed Agent Message Bus with chronological log trace
import { AgentId, AgentMessage } from '../types';

export type MessageListener = (msg: AgentMessage) => void;

export class AgentBus {
  private listeners = new Set<MessageListener>();
  private counter = 0;

  subscribe(listener: MessageListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(
    from: AgentId,
    to: AgentId,
    type: AgentMessage['type'],
    summary: string,
    durationMs: number,
  ): AgentMessage {
    this.counter += 1;
    const msg: AgentMessage = {
      id: `msg-${this.counter}-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      from,
      to,
      type,
      summary,
      durationMs: Math.max(0.1, Number(durationMs.toFixed(2))),
    };
    for (const listener of this.listeners) {
      listener(msg);
    }
    return msg;
  }
}
