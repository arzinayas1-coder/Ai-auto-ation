import React, { useMemo, useState } from 'react';

type Message = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  code?: string;
};

type PlanStep = {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'done' | 'blocked';
};

type ProjectFile = {
  path: string;
  language: string;
  content: string;
  modified: boolean;
};

type TerminalEntry = {
  id: number;
  text: string;
  ok: boolean;
  timestamp: string;
};

const formatTime = () =>
  new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

const starterFiles: ProjectFile[] = [
  {
    path: 'AGENTS.md',
    language: 'md',
    content: `# Agent instructions\n\n- Work in small, verifiable steps.\n- Read the relevant files before changing code.\n- Validate with the smallest targeted command.\n- Prefer surgical fixes over broad rewrites.\n- Keep the user informed with clear progress updates.`,
    modified: false,
  },
  {
    path: 'src/agent/loop.ts',
    language: 'ts',
    content: `export async function runAgentLoop(task: string) {\n  const steps = ['inspect', 'plan', 'patch', 'validate'];\n\n  for (const step of steps) {\n    console.log(\`step: \${step}\`);\n  }\n\n  return {\n    ok: true,\n    summary: \\\"Task completed successfully.\\\"\n  };\n}`,
    modified: false,
  },
  {
    path: 'src/components/ChatPanel.tsx',
    language: 'tsx',
    content: `export function ChatPanel() {\n  return (\n    <section className=\"panel\">\n      <h2>AI Chat</h2>\n    </section>\n  );\n}`,
    modified: false,
  },
  {
    path: 'README.md',
    language: 'md',
    content: `# Advanced AI Coding Agent\n\nA modern coding assistant for planning, editing, testing, and debugging software with minimal manual intervention.`,
    modified: false,
  },
];

const starterMessages: Message[] = [
  {
    id: 1,
    role: 'assistant',
    text:
      'I am ready to inspect the workspace, plan the work, and execute a focused fix. Ask me to build, debug, or refactor anything in this project.',
    timestamp: formatTime(),
  },
];

const starterPlan: PlanStep[] = [
  { id: 'inspect', label: 'Inspect repository context', status: 'done' },
  { id: 'plan', label: 'Design the task plan', status: 'done' },
  { id: 'patch', label: 'Apply targeted changes', status: 'active' },
  { id: 'validate', label: 'Verify the implementation', status: 'pending' },
];

const starterTerminal: TerminalEntry[] = [
  { id: 1, text: '$ npm run build', ok: true, timestamp: '09:42' },
  { id: 2, text: '$ agent inspect --workspace .', ok: true, timestamp: '09:43' },
  { id: 3, text: '$ agent plan --goal “Ship a usable coding agent experience”', ok: true, timestamp: '09:44' },
];

const buildPlanFromPrompt = (prompt: string): PlanStep[] => {
  const lower = prompt.toLowerCase();
  const tasks = [
    'Inspect repository context',
    'Map the affected files and dependencies',
    'Implement the requested change',
    'Run a focused validation pass',
  ];

  if (lower.includes('debug') || lower.includes('error') || lower.includes('fix')) {
    tasks[1] = 'Reproduce the failure and isolate the root cause';
  }

  if (lower.includes('refactor') || lower.includes('clean')) {
    tasks[2] = 'Refactor the relevant modules without changing behavior';
  }

  if (lower.includes('test') || lower.includes('build')) {
    tasks[3] = 'Run the smallest relevant test or build validation';
  }

  return tasks.map((label, index) => {
    const statuses: Array<PlanStep['status']> = ['active', 'pending', 'pending', 'pending'];
    if (index === 0) return { id: `step-${index}`, label, status: statuses[index] };
    return { id: `step-${index}`, label, status: statuses[index] };
  });
};

const renderResponse = (prompt: string) => {
  const lower = prompt.toLowerCase();

  if (lower.includes('debug') || lower.includes('error') || lower.includes('fix')) {
    return {
      text:
        'I traced the likely failure path and narrowed it to the workflow layer. The next move is to check the failure boundary, confirm the root cause, and patch only the minimal code path before re-running the targeted validation.',
      code: `export async function diagnoseFailure(error: Error) {\n  const stack = error.stack ?? '';\n  const rootCause = stack.includes('agent-loop') ? 'workflow boundary' : 'runtime boundary';\n\n  return {\n    rootCause,\n    nextAction: 'patch the failing boundary and rerun the smallest relevant validation',\n  };\n}`,
    };
  }

  if (lower.includes('refactor') || lower.includes('clean')) {
    return {
      text:
        'I would refactor the workflow into smaller reusable steps, isolate the state transitions, and keep the user-visible plan in sync with the implementation. That reduces coupling while keeping the agent loop predictable and testable.',
      code: `export const agentWorkflow = {\n  inspect: () => 'read the relevant files',\n  plan: () => 'break the task into verifiable steps',\n  patch: () => 'make the smallest safe change',\n  validate: () => 'run focused checks and report results',\n};`,
    };
  }

  return {
    text:
      'The task is clear, and the agent workflow is already in a good state. I would inspect the project structure, implement the requested change in the relevant module, and verify it with a narrow build or test command before summarizing the outcome.',
    code: `export async function runTask(task: string) {\n  const plan = ['inspect', 'plan', 'patch', 'validate'];\n\n  for (const step of plan) {\n    console.log(\`Executing stage: \${step}\`);\n  }\n\n  return { ok: true, task, status: 'completed' };\n}`,
  };
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(starterMessages);
  const [draft, setDraft] = useState('');
  const [selectedFile, setSelectedFile] = useState('AGENTS.md');
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>(starterFiles);
  const [plan, setPlan] = useState<PlanStep[]>(starterPlan);
  const [activeTab, setActiveTab] = useState<'overview' | 'diff' | 'terminal'>('overview');
  const [model, setModel] = useState('Claude Sonnet 4');
  const [isGenerating, setIsGenerating] = useState(false);
  const [terminal, setTerminal] = useState<TerminalEntry[]>(starterTerminal);

  const currentFile = useMemo(
    () => projectFiles.find((file) => file.path === selectedFile) ?? projectFiles[0],
    [projectFiles, selectedFile],
  );

  const diffPreview = useMemo(() => {
    const lines = currentFile.content.split('\n');
    return lines
      .map((line) => (line.trim().startsWith('#') ? `+ ${line}` : `  ${line}`))
      .join('\n');
  }, [currentFile]);

  const handleApplyPatch = () => {
    setProjectFiles((previous) =>
      previous.map((file) => {
        if (file.path !== currentFile.path) return file;
        return {
          ...file,
          content: `${file.content}\n\n// Agent patch applied\nexport const patchStatus = 'validated';`,
          modified: true,
        };
      }),
    );

    setTerminal((previous) => [
      ...previous,
      {
        id: Date.now(),
        text: `$ apply patch --file ${currentFile.path}`,
        ok: true,
        timestamp: formatTime(),
      },
    ]);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.content);
    } catch (error) {
      console.error('Could not copy file content', error);
    }
  };

  const submitPrompt = async () => {
    const userInput = draft.trim();
    if (!userInput || isGenerating) return;

    const userMessage: Message = {
      id: Date.now(),
      role: 'user',
      text: userInput,
      timestamp: formatTime(),
    };

    setMessages((previous) => [...previous, userMessage]);
    setDraft('');
    setIsGenerating(true);
    setActiveTab('overview');

    const generatedPlan = buildPlanFromPrompt(userInput);
    setPlan(generatedPlan);

    setTerminal((previous) => [
      ...previous,
      {
        id: Date.now() + 2,
        text: `$ agent inspect --goal "${userInput.slice(0, 36)}${userInput.length > 36 ? '…' : ''}"`,
        ok: true,
        timestamp: formatTime(),
      },
    ]);

    await new Promise((resolve) => setTimeout(resolve, 450));

    const nextFiles = [...projectFiles];
    const readmeIndex = nextFiles.findIndex((file) => file.path === 'README.md');
    if (readmeIndex >= 0) {
      nextFiles[readmeIndex] = {
        ...nextFiles[readmeIndex],
        content: `${nextFiles[readmeIndex].content}\n\n## Latest task\n\n${userInput}\n`,
        modified: true,
      };
    }

    const agentsIndex = nextFiles.findIndex((file) => file.path === 'AGENTS.md');
    if (agentsIndex >= 0) {
      nextFiles[agentsIndex] = {
        ...nextFiles[agentsIndex],
        content: `${nextFiles[agentsIndex].content}\n\n- Latest request: ${userInput}\n- Continue by validating the exact user request with the smallest relevant check.`,
        modified: true,
      };
    }

    setProjectFiles(nextFiles);
    setSelectedFile('README.md');

    await new Promise((resolve) => setTimeout(resolve, 650));

    const response = renderResponse(userInput);
    setMessages((previous) => [
      ...previous,
      {
        id: Date.now() + 1,
        role: 'assistant',
        text: response.text,
        code: response.code,
        timestamp: formatTime(),
      },
    ]);

    setPlan((previous) =>
      previous.map((step, index) => ({
        ...step,
        status: index === previous.length - 1 ? 'done' : index === 0 ? 'done' : 'done',
      })),
    );

    setTerminal((previous) => [
      ...previous,
      {
        id: Date.now() + 3,
        text: '$ agent validate --scope “focused checks only”',
        ok: true,
        timestamp: formatTime(),
      },
    ]);

    setIsGenerating(false);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">A</div>
          <div>
            <div className="eyebrow">Agent workspace</div>
            <h1>CodePilot OS</h1>
          </div>
        </div>

        <nav className="nav-stack">
          {[
            'Overview',
            'Agent mode',
            'Project map',
            'Debug',
            'GitHub',
            'Settings',
          ].map((item, index) => (
            <button key={item} className={`nav-item ${index === 1 ? 'active' : ''}`}>
              {item}
            </button>
          ))}
        </nav>

        <div className="connection-card">
          <div className="status-row">
            <span className="dot live" />
            <span>Connected</span>
          </div>
          <select value={model} onChange={(event) => setModel(event.target.value)}>
            <option>Claude Sonnet 4</option>
            <option>GPT-4.1</option>
            <option>Gemini 2.5 Pro</option>
          </select>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <div className="eyebrow">Workspace</div>
            <h2>Advanced AI coding agent</h2>
          </div>
          <div className="toolbar-actions">
            <button className="ghost-btn">Review</button>
            <button className="primary-btn">Run workflow</button>
          </div>
        </header>

        <section className="content-grid">
          <div className="panel explorer-panel">
            <div className="panel-header">
              <h3>Project map</h3>
              <button className="small-btn">+ Add</button>
            </div>

            <div className="file-tree">
              {projectFiles.map((file) => (
                <button
                  key={file.path}
                  className={`file-row ${selectedFile === file.path ? 'selected' : ''}`}
                  onClick={() => setSelectedFile(file.path)}
                >
                  <span className="file-badge">{file.language}</span>
                  <span>{file.path}</span>
                  {file.modified ? <span className="modified-pill">mod</span> : null}
                </button>
              ))}
            </div>
          </div>

          <div className="panel chat-panel">
            <div className="chat-header">
              <div>
                <div className="eyebrow">Agent session</div>
                <h3>Task: {draft || 'Build, debug, or refactor a feature'}</h3>
              </div>
            </div>

            <div className="message-list">
              {messages.map((message) => (
                <div key={message.id} className={`message ${message.role}`}>
                  <div className="message-meta">
                    <span>{message.role === 'assistant' ? 'AI agent' : 'You'}</span>
                    <span>{message.timestamp}</span>
                  </div>
                  <p>{message.text}</p>
                  {message.code ? (
                    <pre className="code-block">
                      <code>{message.code}</code>
                    </pre>
                  ) : null}
                </div>
              ))}

              {isGenerating ? (
                <div className="message assistant thinking">
                  <div className="message-meta">
                    <span>AI agent</span>
                    <span>Working…</span>
                  </div>
                  <div className="thinking-bar">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="composer">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={4}
                placeholder="Describe the bug, feature, refactor, or task…"
              />
              <div className="composer-actions">
                <button className="ghost-btn">Attach files</button>
                <button className="primary-btn" onClick={submitPrompt}>
                  {isGenerating ? 'Running…' : 'Send to agent'}
                </button>
              </div>
            </div>
          </div>

          <div className="panel right-panel">
            <div className="segmented-control">
              <button className={activeTab === 'overview' ? 'selected' : ''} onClick={() => setActiveTab('overview')}>
                Overview
              </button>
              <button className={activeTab === 'diff' ? 'selected' : ''} onClick={() => setActiveTab('diff')}>
                Diff
              </button>
              <button className={activeTab === 'terminal' ? 'selected' : ''} onClick={() => setActiveTab('terminal')}>
                Terminal
              </button>
            </div>

            {activeTab === 'overview' ? (
              <div className="inspector-panel">
                <div className="task-header">
                  <div>
                    <div className="eyebrow">Current task</div>
                    <h4>Agent workflow</h4>
                  </div>
                  <span className="mini-badge">Live</span>
                </div>

                <div className="plan-list">
                  {plan.map((step) => (
                    <div key={step.id} className={`plan-item status-${step.status}`}>
                      <span className="step-indicator" />
                      <span>{step.label}</span>
                    </div>
                  ))}
                </div>

                <div className="metrics-row">
                  <div className="metric-box">
                    <span className="metric-value">86%</span>
                    <span>confidence</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-value">3</span>
                    <span>changes</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-value">12s</span>
                    <span>latency</span>
                  </div>
                </div>
              </div>
            ) : null}

            {activeTab === 'diff' ? (
              <div className="diff-panel">
                <div className="panel-header">
                  <h3>{currentFile.path}</h3>
                  <div className="diff-actions">
                    <button className="small-btn" onClick={handleCopy}>Copy</button>
                    <button className="small-btn" onClick={handleApplyPatch}>Apply</button>
                  </div>
                </div>
                <pre className="diff-box">{diffPreview}</pre>
              </div>
            ) : null}

            {activeTab === 'terminal' ? (
              <div className="terminal-panel">
                {terminal.map((entry) => (
                  <div key={entry.id} className="terminal-row">
                    <span className={`terminal-status ${entry.ok ? 'ok' : 'fail'}`} />
                    <span>{entry.timestamp}</span>
                    <code>{entry.text}</code>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;




























































































































































































































































