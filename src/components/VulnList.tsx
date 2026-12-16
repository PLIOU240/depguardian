import { useGuardianStore } from '../store/guardianStore';

export function VulnList() {
  const { state, selectFinding, verifyFinding, fixAndReverify } = useGuardianStore();

  return (
    <section className="panel">
      <div className="panel__head">
        <h2>2. Discovered Vulnerabilities ({state.findings.length})</h2>
      </div>

      {!state.scanned ? (
        <p className="muted">Click "Run Scanner Agent" above to inspect dependencies for CVEs.</p>
      ) : state.findings.length === 0 ? (
        <p className="muted">No known vulnerabilities detected in this manifest.</p>
      ) : (
        <div className="vuln-list">
          {state.findings.map((finding) => {
            const active = finding.id === state.selectedFindingId;
            return (
              <div
                key={finding.id}
                role="button"
                tabIndex={0}
                onClick={() => selectFinding(finding.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectFinding(finding.id);
                  }
                }}
                className={`vuln-card ${active ? 'vuln-card--active' : ''}`}
              >
                <div className="vuln-card__top">
                  <strong>
                    {finding.pkg}@{finding.installedVersion}
                  </strong>
                  <div className="badge-row">
                    <span className={`pill pill--sev-${finding.severity.toLowerCase()}`}>
                      {finding.severity}
                    </span>
                    <span className={`pill pill--status-${finding.status}`}>
                      {finding.status === 'unverified'
                        ? 'UNVERIFIED'
                        : finding.status === 'exploitable'
                          ? 'EXPLOITABLE'
                          : 'VERIFIED FIXED'}
                    </span>
                  </div>
                </div>

                <div className="vuln-card__title">
                  {finding.cve} — {finding.title}
                </div>
                <p className="muted">{finding.summary}</p>

                <div className="vuln-card__actions">
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={finding.status === 'fixed'}
                    onClick={(e) => {
                      e.stopPropagation();
                      verifyFinding(finding.id);
                    }}
                  >
                    Run Live PoC
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--success"
                    disabled={finding.status === 'fixed'}
                    onClick={(e) => {
                      e.stopPropagation();
                      fixAndReverify(finding.id);
                    }}
                  >
                    {finding.status === 'fixed' ? 'Patched & Verified' : 'Apply Fix & Re-Verify'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
