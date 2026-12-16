import { SAMPLE_PROJECTS } from '../data/samples';
import { useGuardianStore } from '../store/guardianStore';

export function ProjectSelector() {
  const { state, currentProject, selectProject, scanCurrentProject } = useGuardianStore();

  return (
    <section className="panel">
      <div className="panel__head">
        <h2>1. Target Repository (package.json)</h2>
        <button type="button" className="btn btn--primary" onClick={scanCurrentProject}>
          Run Scanner Agent
        </button>
      </div>

      <div className="project-tabs">
        {SAMPLE_PROJECTS.map((proj) => (
          <button
            key={proj.id}
            type="button"
            className={`tab-btn ${proj.id === currentProject.id ? 'tab-btn--active' : ''}`}
            onClick={() => selectProject(proj.id)}
          >
            {proj.name}
          </button>
        ))}
      </div>

      <p className="muted">{currentProject.description}</p>

      <pre className="code-block">
        {JSON.stringify(
          {
            name: currentProject.name,
            version: '1.0.0',
            dependencies: state.dependencies,
          },
          null,
          2,
        )}
      </pre>
    </section>
  );
}
