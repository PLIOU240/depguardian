import { GuardianProvider } from './store/guardianStore';
import { ProjectSelector } from './components/ProjectSelector';
import { VulnList } from './components/VulnList';
import { ExploitConsole } from './components/ExploitConsole';
import { AgentFeed } from './components/AgentFeed';

export default function App() {
  return (
    <GuardianProvider>
      <div className="app">
        <header className="header">
          <div>
            <h1>DepGuardian · Live Exploit Verifier</h1>
            <p className="muted">
              Browser-native 3-Agent Network (Scanner → Verifier → Fixer → Re-Verify) · 100% Offline
            </p>
          </div>
          <a
            href="/agent-network.json"
            target="_blank"
            rel="noreferrer"
            className="btn btn--sm"
          >
            View agent-network.json ↗
          </a>
        </header>

        <main className="layout">
          <div className="col">
            <ProjectSelector />
            <VulnList />
          </div>
          <div className="col">
            <ExploitConsole />
            <AgentFeed />
          </div>
        </main>
      </div>
    </GuardianProvider>
  );
}
