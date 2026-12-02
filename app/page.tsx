
"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Moon,
  MoreHorizontal,
  Network,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";

type Theme = "dark" | "light";

type AgentDraft = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
};

type Template = {
  name: string;
  category: string;
  description: string;
  icon: LucideIcon;
};

const STORAGE_EVENT = "agentsphere:storage-change";
const THEME_KEY = "agentsphere-theme";
const AGENTS_KEY = "agentsphere-drafts";

const navigation = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", href: "#overview", icon: LayoutDashboard },
      { label: "AI Agents", href: "#agents", icon: Bot },
      { label: "Workflows", href: "#workflows", icon: Workflow },
      { label: "Execution history", href: "#activity", icon: Activity },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { label: "Knowledge hub", href: "#knowledge", icon: BookOpen },
      { label: "Data analyst", href: "#analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Preferences",
    items: [
      { label: "Settings", href: "#settings", icon: Settings },
      { label: "Help center", href: "#help", icon: CircleHelp },
    ],
  },
];

const templates: Template[] = [
  {
    name: "Research assistant",
    category: "RESEARCH",
    description:
      "Gather information, compare sources and prepare structured research summaries.",
    icon: Search,
  },
  {
    name: "CSV data analyst",
    category: "ANALYTICS",
    description:
      "Explore datasets, identify trends and prepare analytical findings.",
    icon: BarChart3,
  },
  {
    name: "Document assistant",
    category: "KNOWLEDGE",
    description:
      "Work with documents and answer questions using relevant information.",
    icon: FileText,
  },
];

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    console.error("Unable to save AgentSphere data in this browser.");
  }
}

function getThemeSnapshot() {
  return readStorage(THEME_KEY);
}

function getAgentsSnapshot() {
  return readStorage(AGENTS_KEY);
}

function getServerSnapshot() {
  return null;
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        {description && (
          <p className="section-description">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export default function Home() {
  const savedTheme = useSyncExternalStore(
    subscribeToStorage,
    getThemeSnapshot,
    getServerSnapshot
  );

  const savedAgents = useSyncExternalStore(
    subscribeToStorage,
    getAgentsSnapshot,
    getServerSnapshot
  );

  const theme: Theme = savedTheme === "light" ? "light" : "dark";

  const agents = useMemo<AgentDraft[]>(() => {
    if (!savedAgents) return [];

    try {
      const parsed: unknown = JSON.parse(savedAgents);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [savedAgents]);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [agentName, setAgentName] = useState("");
  const [agentDescription, setAgentDescription] = useState("");
  const [selectedTemplate, setSelectedTemplate] =
    useState<Template | null>(null);

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return templates;

    return templates.filter(
      (template) =>
        template.name.toLowerCase().includes(query) ||
        template.category.toLowerCase().includes(query) ||
        template.description.toLowerCase().includes(query)
    );
  }, [search]);

  function changeTheme() {
    writeStorage(
      THEME_KEY,
      theme === "dark" ? "light" : "dark"
    );
  }

  function openCreateDialog(template?: Template) {
    setSelectedTemplate(template ?? null);
    setAgentName(template?.name ?? "");
    setAgentDescription(template?.description ?? "");
    setModalOpen(true);
  }

  function closeDialog() {
    setModalOpen(false);
    setSelectedTemplate(null);
    setAgentName("");
    setAgentDescription("");
  }

  function createAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = agentName.trim();

    if (!name) return;

    const newAgent: AgentDraft = {
      id: crypto.randomUUID(),
      name,
      description: agentDescription.trim(),
      createdAt: new Date().toISOString(),
    };

    writeStorage(
      AGENTS_KEY,
      JSON.stringify([newAgent, ...agents])
    );

    closeDialog();
  }

  const metrics = [
    {
      title: "Agents created",
      value: String(agents.length),
      detail: "Saved in this browser",
      icon: Bot,
    },
    {
      title: "Workflows",
      value: "0",
      detail: "No workflows created yet",
      icon: Workflow,
    },
    {
      title: "Executions",
      value: "0",
      detail: "No runs recorded yet",
      icon: Activity,
    },
    {
      title: "Knowledge sources",
      value: "0",
      detail: "No documents uploaded",
      icon: BookOpen,
    },
  ];

  return (
    <main className="app-shell" data-theme={theme}>
      <div className="app-layout">

        {mobileOpen && (
          <button
            type="button"
            className="mobile-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* SIDEBAR */}

        <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
          <div className="brand-row">
            <a href="#overview" className="brand-row">
              <div className="brand-mark">
                <Network size={20} strokeWidth={1.7} />
              </div>
              <div>
                <div className="brand-name">AgentSphere</div>
                <div className="brand-caption">AGENT WORKSPACE</div>
              </div>
            </a>

            <button
              type="button"
              className="icon-button sidebar-mobile-close"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          <div className="workspace-picker">
            <div className="workspace-label">CURRENT WORKSPACE</div>
            <div className="workspace-name">
              <span>Personal workspace</span>
              <ChevronDown size={14} />
            </div>
          </div>

          <nav aria-label="Main navigation">
            {navigation.map((group) => (
              <div className="nav-group" key={group.title}>
                <p className="nav-group-title">{group.title}</p>

                <div className="nav-list">
                  {group.items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <a
                        key={item.label}
                        href={item.href}
                        className={`nav-link ${
                          item.label === "Overview" ? "active" : ""
                        }`}
                        onClick={() => setMobileOpen(false)}
                      >
                        <Icon size={16} strokeWidth={1.7} />
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            ))}
            <a href="/playground" className="nav-link">
  <span>◈</span>
  <span>AI Playground</span>
</a>

<a href="/weather" className="nav-link">
  <span>☁</span>
  <span>Weather Center</span>
</a>
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-note">
              <div className="sidebar-note-title">
                Build with purpose
              </div>
              <p className="sidebar-note-text">
                Create specialized agents and connect them into useful,
                observable workflows.
              </p>
            </div>

            <div className="sidebar-user">
              <div className="avatar">AS</div>
              <div>
                <div className="user-name">Personal workspace</div>
                <div className="user-caption">Local development</div>
              </div>
              <MoreHorizontal size={17} />
            </div>
          </div>
        </aside>

        {/* MAIN PANEL */}

        <div className="main-panel">
          <header className="topbar">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="icon-button mobile-menu-button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={18} />
              </button>

              <div className="breadcrumbs">
                Workspace <span className="mx-2">/</span>
                <span className="breadcrumb-current">Overview</span>
              </div>
            </div>

            <div className="topbar-actions">
              <label className="search-field">
                <Search size={15} />
                <input
                  type="search"
                  aria-label="Search templates"
                  placeholder="Search templates..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <button
                type="button"
                className="icon-button"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={16} />
              </button>

              <button
                type="button"
                className="icon-button"
                aria-label="Switch theme"
                title={
                  theme === "dark"
                    ? "Switch to light theme"
                    : "Switch to dark theme"
                }
                onClick={changeTheme}
              >
                {theme === "dark" ? (
                  <Sun size={16} />
                ) : (
                  <Moon size={16} />
                )}
              </button>
            </div>
          </header>

          <div className="page-content" id="overview">

            {/* PAGE HEADING */}

            <section className="page-heading">
              <div>
                <p className="page-eyebrow">WORKSPACE OVERVIEW</p>
                <h1 className="page-title">Your workspace</h1>
                <p className="page-description">
                  Create agents, organize workflows and monitor your
                  automation from one place.
                </p>
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={() => openCreateDialog()}
              >
                <Plus size={15} />
                Create agent
              </button>
            </section>

            {/* METRICS */}

            <section className="stats-grid">
              {metrics.map((metric) => {
                const Icon = metric.icon;

                return (
                  <article className="stat-card" key={metric.title}>
                    <div className="stat-head">
                      <span className="stat-label">{metric.title}</span>
                      <Icon
                        className="stat-icon"
                        size={18}
                        strokeWidth={1.7}
                      />
                    </div>
                    <div className="stat-value">{metric.value}</div>
                    <div className="stat-foot">{metric.detail}</div>
                  </article>
                );
              })}
            </section>

            {/* EXECUTION ACTIVITY */}

            <section className="content-grid">
              <article className="panel">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Execution activity</h2>
                    <p className="panel-subtitle">
                      Workflow activity will appear after your first run.
                    </p>
                  </div>
                  <span className="status-value">All time</span>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">
                    <Activity size={20} />
                  </div>
                  <h3 className="empty-title">No executions yet</h3>
                  <p className="empty-text">
                    Workflow status, duration and execution history
                    will appear here.
                  </p>
                </div>
              </article>

              {/* WORKSPACE STATUS */}

              <article className="panel" id="settings">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Workspace status</h2>
                    <p className="panel-subtitle">
                      Current application configuration
                    </p>
                  </div>
                  <ShieldCheck size={18} className="stat-icon" />
                </div>

                <div className="status-list">
                  <div className="status-row">
                    <span className="status-label">Application</span>
                    <span className="status-value">
                      <span className="status-dot" />
                      Local preview
                    </span>
                  </div>
                  <div className="status-row">
                    <span className="status-label">Database</span>
                    <span className="status-value">Not connected</span>
                  </div>
                  <div className="status-row">
                    <span className="status-label">AI provider</span>
                    <span className="status-value">Not configured</span>
                  </div>
                  <div className="status-row">
                    <span className="status-label">Authentication</span>
                    <span className="status-value">Not configured</span>
                  </div>
                </div>
              </article>
            </section>

            {/* CREATED AGENTS */}

            <section className="section-block" id="agents">
              <SectionHeading
                eyebrow="YOUR WORKSPACE"
                title="Your agents"
                description="Agents drafted in this browser."
                action={
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => openCreateDialog()}
                  >
                    <Plus size={14} />
                    New agent
                  </button>
                }
              />

              {agents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <Bot size={21} />
                  </div>
                  <h3 className="empty-title">
                    Your agent workspace is empty
                  </h3>
                  <p className="empty-text">
                    Create an agent from scratch or choose a starter
                    template below.
                  </p>
                </div>
              ) : (
                <div className="agent-list">
                  {agents.map((agent) => (
                    <article className="agent-row" key={agent.id}>
                      <div className="agent-row-icon">
                        <Bot size={17} />
                      </div>

                      <div className="agent-row-content">
                        <div className="agent-row-name">
                          {agent.name}
                        </div>
                        <div className="agent-row-description">
                          {agent.description || "No description provided."}
                        </div>
                      </div>

                      <span className="draft-badge">Local draft</span>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* STARTER TEMPLATES */}

            <section className="section-block" id="templates">
              <SectionHeading
                eyebrow="STARTER CATALOG"
                title="Start with a template"
                description="Choose a starting point for your next agent."
              />

              {filteredTemplates.length === 0 ? (
                <div className="empty-state">
                  <Search size={20} />
                  <h3 className="empty-title">No templates found</h3>
                  <p className="empty-text">
                    Try a different search term.
                  </p>
                </div>
              ) : (
                <div className="template-grid">
                  {filteredTemplates.map((template) => {
                    const Icon = template.icon;

                    return (
                      <article
                        className="template-card"
                        key={template.name}
                      >
                        <div className="template-top">
                          <div className="template-icon">
                            <Icon size={19} />
                          </div>
                          <span className="template-category">
                            {template.category}
                          </span>
                        </div>

                        <h3 className="template-name">
                          {template.name}
                        </h3>
                        <p className="template-description">
                          {template.description}
                        </p>

                        <button
                          type="button"
                          className="link-button"
                          onClick={() => openCreateDialog(template)}
                        >
                          Use template <ArrowRight size={13} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* WORKFLOW PREVIEW */}

            <section className="section-block" id="workflows">
              <SectionHeading
                eyebrow="AUTOMATION"
                title="Workflow studio"
                description="A preview of the AgentSphere workflow experience."
              />

              <div className="workflow-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">
                      A simple agent workflow
                    </h3>
                    <p className="panel-subtitle">
                      Illustrative structure, not an executable workflow.
                    </p>
                  </div>
                  <span className="status-value">Design preview</span>
                </div>

                <div className="workflow-steps">
                  <div className="workflow-node">
                    <Clock3 className="workflow-node-icon" size={19} />
                    <span>Trigger</span>
                  </div>
                  <div className="workflow-connector" />
                  <div className="workflow-node">
                    <Bot className="workflow-node-icon" size={19} />
                    <span>AI agent</span>
                  </div>
                  <div className="workflow-connector" />
                  <div className="workflow-node">
                    <FileText className="workflow-node-icon" size={19} />
                    <span>Result</span>
                  </div>
                </div>
              </div>
            </section>

            {/* KNOWLEDGE AND ANALYTICS */}

            <section className="content-grid section-block">
              <article className="panel" id="knowledge">
                <div className="panel-header">
                  <div>
                    <p className="page-eyebrow">DOCUMENT INTELLIGENCE</p>
                    <h2 className="panel-title">Knowledge hub</h2>
                  </div>
                  <BookOpen size={19} className="stat-icon" />
                </div>

                <p className="section-description">
                  Organize documents that your future AI agents can
                  search and reference through RAG.
                </p>

                <div className="status-row" style={{ marginTop: 18 }}>
                  <span className="status-label">Knowledge sources</span>
                  <span className="status-value">0 uploaded</span>
                </div>
              </article>

              <article className="panel" id="analytics">
                <div className="panel-header">
                  <div>
                    <p className="page-eyebrow">DATA INTELLIGENCE</p>
                    <h2 className="panel-title">AI data analyst</h2>
                  </div>
                  <BarChart3 size={19} className="stat-icon" />
                </div>

                <p className="section-description">
                  Analyze CSV datasets, identify patterns and create
                  business reports.
                </p>

                <div className="status-row" style={{ marginTop: 18 }}>
                  <span className="status-label">Datasets</span>
                  <span className="status-value">0 uploaded</span>
                </div>
              </article>
            </section>

            {/* RECENT ACTIVITY */}

            <section className="section-block" id="activity">
              <SectionHeading
                eyebrow="MONITORING"
                title="Recent activity"
                description="A record of agent and workflow operations."
              />

              <div className="panel">
                <div className="empty-state">
                  <div className="empty-icon">
                    <FolderKanban size={20} />
                  </div>
                  <h3 className="empty-title">Nothing to show yet</h3>
                  <p className="empty-text">
                    Your agent and workflow activity will appear here
                    when you start using the workspace.
                  </p>
                </div>
              </div>
            </section>

            <footer className="app-footer" id="help">
              <span>AgentSphere · Independent development project</span>
              <span>Local prototype · Backend integration pending</span>
            </footer>
          </div>
        </div>
      </div>

      {/* CREATE AGENT DIALOG */}

      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-agent-title"
          >
            <div className="modal-header">
              <div>
                <h2 className="modal-title" id="create-agent-title">
                  Create an agent
                </h2>
                <p className="modal-description">
                  Create a local draft. AI execution will be connected
                  in a later phase.
                </p>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label="Close dialog"
                onClick={closeDialog}
              >
                <X size={16} />
              </button>
            </div>

            {selectedTemplate && (
              <p className="workspace-label" style={{ marginBottom: 16 }}>
                STARTING FROM: {selectedTemplate.category}
              </p>
            )}

            <form onSubmit={createAgent}>
              <div className="form-group">
                <label className="field-label" htmlFor="agent-name">
                  Agent name
                </label>
                <input
                  className="form-input"
                  id="agent-name"
                  value={agentName}
                  onChange={(event) => setAgentName(event.target.value)}
                  placeholder="e.g. Prayagraj Weather Assistant"
                  maxLength={60}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label
                  className="field-label"
                  htmlFor="agent-description"
                >
                  Agent purpose
                </label>
                <textarea
                  className="form-textarea"
                  id="agent-description"
                  value={agentDescription}
                  onChange={(event) =>
                    setAgentDescription(event.target.value)
                  }
                  placeholder="Describe what this agent should do..."
                  maxLength={500}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeDialog}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  <Plus size={14} />
                  Save local draft
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
