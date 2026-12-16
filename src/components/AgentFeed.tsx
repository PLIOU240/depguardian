import { useGuardianStore } from '../store/guardianStore';

export function AgentFeed() {
  const { state, clearLogs } = useGuardianStore();

  return (
    <section className="panel">
      <div className="panel__head">
        <h2>4. Browser Agent Runtime Bus ({state.messages.length})</h2>
        <button type="button" className="btn btn--sm" onClick={clearLogs}>
          Clear Log
        </button>
      </div>

      {state.messages.length === 0 ? (
        <p className="muted">No agent messages yet. Run the Scanner Agent to start the loop.</p>
      ) : (
        <div className="feed-list">
          {state.messages.map((msg) => (
            <div key={msg.id} className="feed-row">
              <div className="feed-row__meta">
                <span className="feed-time">{msg.timestamp}</span>
                <span className="feed-route">
                  {msg.from} → {msg.to}
                </span>
                <span className="feed-type">{msg.type}</span>
                <span className="feed-ms">{msg.durationMs}ms</span>
              </div>
              <div className="feed-row__text">{msg.summary}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
