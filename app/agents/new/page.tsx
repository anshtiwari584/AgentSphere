
"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BrainCircuit,
  Check,
  Copy,
  Edit3,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

type AgentTool = {
  id: string;
  name: string;
};

type AgentDraft = {
  id: string;
  name: string;
  description: string;
  instructions?: string;
  model?: string;
  tools?: AgentTool[];
  memoryEnabled?: boolean;
  maxToolCalls?: number;
  timeoutMs?: number;
  createdAt?: string;
  status?: string;
};

const STORAGE_KEY = "agentsphere-drafts";
const THEME_KEY = "agentsphere-theme";
const STORAGE_EVENT = "agentsphere:storage-change";

const toolCatalog: AgentTool[] = [
  { id: "web_search", name: "Web search" },
  { id: "calculator", name: "Calculator" },
  { id: "weather", name: "Weather" },
  { id: "read_webpage", name: "Read webpage" },
];

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getAgentsSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getThemeSnapshot() {
  try {
    return window.localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot() {
  return null;
}

function isAgent(value: unknown): value is AgentDraft {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.description === "string"
  );
}

function saveAgents(agents: AgentDraft[]) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(agents)
    );

    window.dispatchEvent(new Event(STORAGE_EVENT));
    return true;
  } catch {
    return false;
  }
}

function AgentManagement() {
  const agentsSnapshot = useSyncExternalStore(
    subscribe,
    getAgentsSnapshot,
    getServerSnapshot
  );

  const savedTheme = useSyncExternalStore(
    subscribe,
    getThemeSnapshot,
    getServerSnapshot
  );

  const theme = savedTheme === "light" ? "light" : "dark";

  const agents = useMemo<AgentDraft[]>(() => {
    if (!agentsSnapshot) return [];

    try {
      const parsed: unknown = JSON.parse(agentsSnapshot);
      return Array.isArray(parsed) ? parsed.filter(isAgent) : [];
    } catch {
      return [];
    }
  }, [agentsSnapshot]);

  const [search, setSearch] = useState("");
  const [editingAgent, setEditingAgent] = useState<AgentDraft | null>(null);
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [model, setModel] = useState("gpt-4o-mini");
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [memoryEnabled, setMemoryEnabled] = useState(false);

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return agents;

    return agents.filter(
      (agent) =>
        agent.name.toLowerCase().includes(query) ||
        agent.description.toLowerCase().includes(query)
    );
  }, [agents, search]);

  function openEditor(agent: AgentDraft) {
    setEditingAgent(agent);
    setName(agent.name);
    setDescription(agent.description);
    setInstructions(agent.instructions ?? "");
    setModel(agent.model ?? "gpt-4o-mini");
    setSelectedTools(agent.tools?.map((tool) => tool.id) ?? []);
    setMemoryEnabled(agent.memoryEnabled ?? false);
    setMessage("");
  }

  function closeEditor() {
    setEditingAgent(null);
    setMessage("");
  }

  function handleEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingAgent || !name.trim()) return;

    const updatedAgents = agents.map((agent) => {
      if (agent.id !== editingAgent.id) return agent;

      return {
        ...agent,
        name: name.trim(),
        description: description.trim(),
        instructions: instructions.trim(),
        model,
        tools: toolCatalog.filter((tool) =>
          selectedTools.includes(tool.id)
        ),
        memoryEnabled,
      };
    });

    if (saveAgents(updatedAgents)) {
      closeEditor();
    } else {
      setMessage("Unable to save changes. Browser storage may be full.");
    }
  }

  function duplicateAgent(agent: AgentDraft) {
    const duplicate: AgentDraft = {
      ...agent,
      id: crypto.randomUUID(),
      name: `${agent.name} (Copy)`,
      createdAt: new Date().toISOString(),
    };

    if (!saveAgents([duplicate, ...agents])) {
      setMessage("Unable to duplicate this agent.");
    } else {
      setMessage(`${agent.name} duplicated successfully.`);
    }
  }

  function deleteAgent(agent: AgentDraft) {
    const confirmed = window.confirm(
      `Delete "${agent.name}"? This removes its local browser draft.`
    );

    if (!confirmed) return;

    const updatedAgents = agents.filter(
      (item) => item.id !== agent.id
    );

    if (saveAgents(updatedAgents)) {
      setMessage(`${agent.name} deleted.`);
    } else {
      setMessage("Unable to delete this agent.");
    }
  }

  return (
    <main className="app-shell" data-theme={theme}>
      <div className="min-h-screen">

        {/* HEADER */}

        <header className="topbar">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="icon-button"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={17} />
            </Link>

            <div className="breadcrumbs">
              Workspace <span className="mx-2">/</span>
              <span className="breadcrumb-current">AI Agents</span>
            </div>
          </div>

          <Link href="/agents/new" className="primary-button">
            <Plus size={15} />
            Create agent
          </Link>
        </header>

        <div className="page-content max-w-6xl">

          {/* PAGE INTRO */}

          <section className="page-heading">
            <div>
              <p className="page-eyebrow">AGENT WORKSPACE</p>
              <h1 className="page-title">AI Agents</h1>
              <p className="page-description">
                Manage your agent configurations, instructions and
                available capabilities.
              </p>
            </div>
          </section>

          {/* SUMMARY */}

          <section className="stats-grid">
            <article className="stat-card">
              <div className="stat-head">
                <span className="stat-label">TOTAL AGENTS</span>
                <Bot size={18} className="stat-icon" />
              </div>
              <div className="stat-value">{agents.length}</div>
              <p className="stat-foot">Saved agent drafts</p>
            </article>

            <article className="stat-card">
              <div className="stat-head">
                <span className="stat-label">CONFIGURED TOOLS</span>
                <BrainCircuit size={18} className="stat-icon" />
              </div>
              <div className="stat-value">
                {agents.reduce(
                  (total, agent) => total + (agent.tools?.length ?? 0),
                  0
                )}
              </div>
              <p className="stat-foot">Tool selections across agents</p>
            </article>

            <article className="stat-card">
              <div className="stat-head">
                <span className="stat-label">MEMORY ENABLED</span>
                <FileText size={18} className="stat-icon" />
              </div>
              <div className="stat-value">
                {agents.filter((agent) => agent.memoryEnabled).length}
              </div>
              <p className="stat-foot">Agent configurations</p>
            </article>

            <article className="stat-card">
              <div className="stat-head">
                <span className="stat-label">EXECUTIONS</span>
                <Check size={18} className="stat-icon" />
              </div>
              <div className="stat-value">0</div>
              <p className="stat-foot">Execution engine not connected</p>
            </article>
          </section>

          {/* SEARCH */}

          <section className="panel mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="panel-title">Your agents</h2>
                <p className="panel-subtitle">
                  {agents.length} saved configuration(s)
                </p>
              </div>

              <label className="search-field w-full sm:w-64">
                <Search size={15} />
                <input
                  type="search"
                  placeholder="Search agents..."
                  aria-label="Search agents"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            {message && (
              <p
                role="status"
                className="mt-4 text-xs"
                style={{ color: "var(--success)" }}
              >
                {message}
              </p>
            )}

            {/* EMPTY STATE */}

            {filteredAgents.length === 0 && (
              <div className="empty-state mt-5">
                <div className="empty-icon">
                  <Bot size={21} />
                </div>

                <h3 className="empty-title">
                  {agents.length === 0
                    ? "No agents created yet"
                    : "No matching agents"}
                </h3>

                <p className="empty-text">
                  {agents.length === 0
                    ? "Create your first agent to get started with AgentSphere."
                    : "Try another search term."}
                </p>

                {agents.length === 0 && (
                  <Link
                    href="/agents/new"
                    className="primary-button mt-4"
                  >
                    <Plus size={14} />
                    Create first agent
                  </Link>
                )}
              </div>
            )}

            {/* AGENT LIST */}

            {filteredAgents.length > 0 && (
              <div className="mt-5 grid gap-3">
                {filteredAgents.map((agent) => (
                  <article
                    key={agent.id}
                    className="agent-row flex-wrap"
                  >
                    <div className="agent-row-icon">
                      <Bot size={19} />
                    </div>

                    <div className="agent-row-content min-w-[180px]">
                      <div className="agent-row-name">
                        {agent.name}
                      </div>

                      <div className="agent-row-description">
                        {agent.description || "No description provided."}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="draft-badge">
                          {agent.model ?? "Model not specified"}
                        </span>

                        <span className="draft-badge">
                          {agent.tools?.length ?? 0} tools
                        </span>

                        {agent.memoryEnabled && (
                          <span className="draft-badge">Memory</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="icon-button"
                        title="Edit agent"
                        aria-label={`Edit ${agent.name}`}
                        onClick={() => openEditor(agent)}
                      >
                        <Edit3 size={15} />
                      </button>

                      <button
                        type="button"
                        className="icon-button"
                        title="Duplicate agent"
                        aria-label={`Duplicate ${agent.name}`}
                        onClick={() => duplicateAgent(agent)}
                      >
                        <Copy size={15} />
                      </button>

                      <button
                        type="button"
                        className="icon-button"
                        title="Delete agent"
                        aria-label={`Delete ${agent.name}`}
                        onClick={() => deleteAgent(agent)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 flex items-center justify-between">
            <Link
              href="/"
              className="link-button"
            >
              <ArrowLeft size={14} />
              Return to overview
            </Link>

            <Link
              href="/agents/new"
              className="link-button"
            >
              New agent <ArrowRight size={14} />
            </Link>
          </div>

          <footer className="app-footer">
            <span>AgentSphere · Agent management</span>
            <span>Browser-local storage · Backend pending</span>
          </footer>
        </div>
      </div>

      {/* EDIT AGENT DIALOG */}

      {editingAgent && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditor();
          }}
        >
          <section
            className="modal-panel max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-agent-title"
          >
            <div className="modal-header">
              <div>
                <h2 className="modal-title" id="edit-agent-title">
                  Edit agent
                </h2>
                <p className="modal-description">
                  Update your agent configuration.
                </p>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label="Close editor"
                onClick={closeEditor}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="field-label" htmlFor="edit-name">
                  Agent name
                </label>

                <input
                  id="edit-name"
                  className="form-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  required
                />
              </div>

              <div className="form-group">
                <label className="field-label" htmlFor="edit-description">
                  Description
                </label>

                <textarea
                  id="edit-description"
                  className="form-textarea"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="field-label" htmlFor="edit-instructions">
                  System instructions
                </label>

                <textarea
                  id="edit-instructions"
                  className="form-textarea"
                  style={{ minHeight: 130 }}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="field-label" htmlFor="edit-model">
                  AI model configuration
                </label>

                <select
                  id="edit-model"
                  className="form-input"
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                >
                  <option value="gpt-4o-mini">GPT-4o Mini</option>
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
                  <option value="gpt-4.1">GPT-4.1</option>
                </select>
              </div>

              <div className="form-group">
                <label className="field-label">
                  Available tools
                </label>

                <div className="grid gap-2 sm:grid-cols-2">
                  {toolCatalog.map((tool) => (
                    <label
                      key={tool.id}
                      className="flex items-center gap-2 rounded-lg border p-3 text-xs"
                      style={{
                        borderColor: selectedTools.includes(tool.id)
                          ? "var(--accent)"
                          : "var(--border)",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedTools.includes(tool.id)}
                        onChange={(event) => {
                          setSelectedTools((current) =>
                            event.target.checked
                              ? [...current, tool.id]
                              : current.filter((id) => id !== tool.id)
                          );
                        }}
                      />
                      {tool.name}
                    </label>
                  ))}
                </div>
              </div>

              <label className="mb-3 flex items-center justify-between gap-3 py-2 text-xs">
                Conversation memory
                <input
                  type="checkbox"
                  checked={memoryEnabled}
                  onChange={(event) =>
                    setMemoryEnabled(event.target.checked)
                  }
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeEditor}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  <Check size={14} />
                  Save changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AgentManagement;
