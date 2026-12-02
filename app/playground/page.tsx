
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Loader2,
  Moon,
  Plus,
  Send,
  Sparkles,
  Sun,
} from "lucide-react";

type AgentDraft = {
  id: string;
  name: string;
  description?: string;
  instructions?: string;
  model?: string;
};

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

type ApiResponse = {
  success?: boolean;
  provider?: string;
  model?: string;
  reply?: string;
  error?: string;
};

type Theme = "dark" | "light";

function isAgentDraft(value: unknown): value is AgentDraft {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.name === "string"
  );
}

// Subscribe to changes in browser storage.
function subscribeToStorage(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("storage", callback);
  window.addEventListener("agentsphere:storage-change", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("agentsphere:storage-change", callback);
  };
}

// Read the saved theme without setting React state in an effect.
function getThemeSnapshot(): Theme {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem("agentsphere-theme") === "light"
    ? "light"
    : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

// Read saved agents directly from browser storage.
function getAgentsSnapshot(): string {
  if (typeof window === "undefined") {
    return "[]";
  }

  return window.localStorage.getItem("agentsphere-drafts") ?? "[]";
}

function getServerAgentsSnapshot(): string {
  return "[]";
}

export default function PlaygroundPage() {
  const theme = useSyncExternalStore(
    subscribeToStorage,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const agentsJson = useSyncExternalStore(
    subscribeToStorage,
    getAgentsSnapshot,
    getServerAgentsSnapshot
  );

  // Convert the saved JSON into a validated list of agents.
  const agents = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(agentsJson);

      if (Array.isArray(parsed)) {
        return parsed.filter(isAgentDraft);
      }
    } catch {
      // Invalid saved data is treated as an empty agent list.
    }

    return [];
  }, [agentsJson]);

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(
    null
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);

  // Automatically select the first saved agent when no selection exists.
  const effectiveAgentId =
    selectedAgentId === null
      ? agents[0]?.id ?? ""
      : selectedAgentId;

  const selectedAgent =
    agents.find((agent) => agent.id === effectiveAgentId) ?? null;

  function toggleTheme() {
    const nextTheme: Theme =
      theme === "dark" ? "light" : "dark";

    localStorage.setItem("agentsphere-theme", nextTheme);

    window.dispatchEvent(
      new Event("agentsphere:storage-change")
    );
  }

  function startNewChat() {
    setMessages([]);
    setError("");
  }

  // Scroll to the latest message when the conversation changes.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();

    if (!text || sending) {
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: text,
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    setInput("");
    setError("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
          instructions:
            selectedAgent?.instructions?.trim() ||
            `You are ${
              selectedAgent?.name || "AgentSphere"
            }, a helpful AI assistant. Answer clearly, accurately and honestly.`,
        }),
      });

      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success || !data.reply) {
        throw new Error(
          data.error || "The AI could not generate a response."
        );
      }

      const assistantMessage: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: data.reply,
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.";

      setError(message);
    } finally {
      setSending(false);
    }
  }

  return (
    <main
      className="app-shell"
      data-theme={theme}
      style={{
        minHeight: "100vh",
        background: "var(--page)",
        color: "var(--text)",
        padding: "24px",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
            marginBottom: "28px",
          }}
        >
          <div>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                color: "var(--text-secondary)",
                textDecoration: "none",
                marginBottom: "18px",
                fontSize: "13px",
              }}
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.8px",
              }}
            >
              AI Playground
            </h1>

            <p
              style={{
                color: "var(--text-secondary)",
                marginTop: "6px",
                fontSize: "14px",
              }}
            >
              Test and interact with your local AI agents.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              padding: "10px",
              borderRadius: "10px",
              cursor: "pointer",
            }}
          >
            {theme === "dark" ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>
        </header>

        <section
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "16px",
            padding: "18px",
            marginBottom: "18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ flex: "1 1 220px" }}>
            <label
              htmlFor="agent-select"
              style={{
                display: "block",
                fontSize: "12px",
                color: "var(--text-secondary)",
                marginBottom: "8px",
              }}
            >
              SELECT YOUR AI AGENT
            </label>

            <select
              id="agent-select"
              value={effectiveAgentId}
              onChange={(event) => {
                setSelectedAgentId(event.target.value);
                startNewChat();
              }}
              style={{
                width: "100%",
                maxWidth: "420px",
                padding: "11px",
                borderRadius: "9px",
                background: "var(--surface-raised)",
                color: "var(--text)",
                border: "1px solid var(--border)",
              }}
            >
              <option value="">
                General AgentSphere Assistant
              </option>

              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>

            {selectedAgent?.description && (
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "12px",
                  marginTop: "8px",
                }}
              >
                {selectedAgent.description}
              </p>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "var(--success)",
              fontSize: "12px",
            }}
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                background: "var(--success)",
                borderRadius: "50%",
              }}
            />
            Local AI · Qwen3
          </div>
        </section>

        <section
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "16px",
            overflow: "hidden",
            minHeight: "590px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Bot size={21} color="var(--accent)" />

              <div>
                <strong style={{ fontSize: "14px" }}>
                  {selectedAgent?.name || "AgentSphere Assistant"}
                </strong>

                <div
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "11px",
                  }}
                >
                  Powered by your local Qwen3 model
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startNewChat}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "9px 12px",
                color: "var(--text)",
                background: "var(--surface-raised)",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              <Plus size={15} />
              New chat
            </button>
          </div>

          <div
            style={{
              flex: 1,
              padding: "22px",
              minHeight: "380px",
              maxHeight: "540px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            {messages.length === 0 && (
              <div
                style={{
                  margin: "auto",
                  maxWidth: "430px",
                  textAlign: "center",
                  padding: "35px 10px",
                }}
              >
                <div
                  style={{
                    width: "58px",
                    height: "58px",
                    display: "grid",
                    placeItems: "center",
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                    borderRadius: "17px",
                    margin: "0 auto 20px",
                  }}
                >
                  <Sparkles size={26} />
                </div>

                <h2 style={{ fontSize: "19px", fontWeight: 650 }}>
                  Start a conversation
                </h2>

                <p
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    lineHeight: 1.7,
                    marginTop: "9px",
                  }}
                >
                  {selectedAgent
                    ? `Chat with ${selectedAgent.name} and test its saved instructions.`
                    : "Send your first message to the AgentSphere local AI assistant."}
                </p>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                style={{
                  display: "flex",
                  justifyContent:
                    message.role === "user"
                      ? "flex-end"
                      : "flex-start",
                  gap: "10px",
                  alignItems: "flex-start",
                }}
              >
                {message.role === "assistant" && (
                  <div
                    style={{
                      color: "var(--accent)",
                      paddingTop: "9px",
                    }}
                  >
                    <Bot size={20} />
                  </div>
                )}

                <div
                  style={{
                    maxWidth: "78%",
                    padding: "13px 16px",
                    borderRadius: "13px",
                    background:
                      message.role === "user"
                        ? "var(--accent-soft)"
                        : "var(--surface-raised)",
                    border: "1px solid var(--border)",
                    lineHeight: 1.7,
                    fontSize: "13px",
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                  }}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {sending && (
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  alignItems: "center",
                  color: "var(--text-secondary)",
                  fontSize: "12px",
                }}
              >
                <Loader2 size={17} className="animate-spin" />
                Qwen3 is thinking...
                <span style={{ color: "var(--text-muted)" }}>
                  The first response can take longer while the model loads.
                </span>
              </div>
            )}

            {error && (
              <div
                style={{
                  background: "var(--surface-raised)",
                  border: "1px solid var(--danger)",
                  color: "var(--danger)",
                  borderRadius: "10px",
                  padding: "12px",
                  fontSize: "13px",
                }}
              >
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={sendMessage}
            style={{
              padding: "16px",
              borderTop: "1px solid var(--border)",
              display: "flex",
              alignItems: "flex-end",
              gap: "10px",
            }}
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Message your AI agent..."
              aria-label="Your message"
              rows={2}
              maxLength={6000}
              disabled={sending}
              style={{
                flex: 1,
                resize: "vertical",
                minHeight: "48px",
                maxHeight: "140px",
                padding: "13px",
                borderRadius: "10px",
                background: "var(--surface-raised)",
                color: "var(--text)",
                border: "1px solid var(--border)",
                outline: "none",
                fontFamily: "inherit",
                fontSize: "13px",
              }}
            />

            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              style={{
                width: "48px",
                height: "48px",
                display: "grid",
                placeItems: "center",
                borderRadius: "10px",
                border: "none",
                background: "var(--accent)",
                color: "#17140f",
                cursor:
                  input.trim() && !sending
                    ? "pointer"
                    : "not-allowed",
                opacity: input.trim() && !sending ? 1 : 0.5,
              }}
            >
              {sending ? (
                <Loader2 size={19} />
              ) : (
                <Send size={19} />
              )}
            </button>
          </form>
        </section>

        <footer
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginTop: "14px",
            color: "var(--text-muted)",
            fontSize: "11px",
          }}
        >
          <span>
            Conversations are temporary and stay in this page&apos;s memory.
          </span>

          <span>AgentSphere · Local AI mode</span>
        </footer>

        {agents.length === 0 && (
          <p
            style={{
              textAlign: "center",
              fontSize: "12px",
              color: "var(--text-muted)",
              marginTop: "18px",
            }}
          >
            No saved agents found. Create one in{" "}
            <Link
              href="/agents/new"
              style={{ color: "var(--accent)" }}
            >
              Agent Studio
            </Link>
            .
          </p>
        )}
      </div>
    </main>
  );
}
