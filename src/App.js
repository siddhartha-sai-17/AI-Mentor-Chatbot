import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";

// ─── Topic suggestions shown on first load ───────────────────────────────────
const TOPICS = [
  { icon: "⚡", label: "Big O & complexity",  prompt: "Explain Big O notation with clear examples and a complexity table" },
  { icon: "⚛️", label: "useEffect patterns",  prompt: "How does useEffect work? Show me the common patterns with code" },
  { icon: "🏗️", label: "System design",       prompt: "Walk me through system design fundamentals — load balancing, caching, queues" },
  { icon: "🐛", label: "Debug JavaScript",    prompt: "What are the best debugging strategies for JavaScript?" },
  { icon: "🔀", label: "Async / await",       prompt: "Explain async/await vs Promises with real examples" },
  { icon: "🗄️", label: "SQL vs NoSQL",        prompt: "When should I use SQL vs NoSQL? Give me a practical guide" },
];

// ─── Welcome message ─────────────────────────────────────────────────────────
const WELCOME_TEXT =
  "# Hey, I'm Sid 👋\n\n" +
  "Your personal **tech mentor** — available 24/7.\n\n" +
  "I can help you with:\n" +
  "- 🧠 Algorithms & data structures\n" +
  "- ⚛️ React, Node, Python & more\n" +
  "- 🏗️ System design & architecture\n" +
  "- 🐛 Debugging & code reviews\n\n" +
  "What are you building today?";

// ─── Helpers ─────────────────────────────────────────────────────────────────
let _nextId = 1;
const uid = () => _nextId++;

function makeWelcome() {
  return { id: uid(), sender: "ai", text: WELCOME_TEXT, ts: new Date() };
}

function formatTime(d) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ─── SVG icons (keeps JSX self-contained) ────────────────────────────────────
const IconBot = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
    style={{ position: "relative", zIndex: 1 }}>
    <path d="M12 2a10 10 0 1 0 10 10H12V2z"/>
    <path d="M12 2a10 10 0 0 1 10 10"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconUser = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const IconCopy = ({ size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const IconMenu = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="6" x2="21" y2="6"/>
    <line x1="3" y1="12" x2="21" y2="12"/>
    <line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);

const IconSearch = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
);

const IconDownload = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const IconTrash = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);

const IconSend = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

const IconChat = ({ size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

// ─── Typing dots ──────────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="sid-msg">
      <div className="sid-av sid-av-ai" aria-hidden="true"><IconBot /></div>
      <div className="sid-bbl sid-bbl-ai">
        <div className="sid-typing" role="status" aria-label="Sid is typing">
          <span/><span/><span/>
        </div>
      </div>
    </div>
  );
}

// ─── Single message ───────────────────────────────────────────────────────────
function Message({ msg, reaction, onCopy, onReact }) {
  const isUser = msg.sender === "user";
  const isErr  = msg.sender === "error";

  const bubbleCls = isUser ? "sid-bbl-user" : isErr ? "sid-bbl-err" : "sid-bbl-ai";

  return (
    <div className={`sid-msg${isUser ? " user" : ""}`}>
      {!isUser && (
        <div className="sid-av sid-av-ai" aria-hidden="true"><IconBot /></div>
      )}

      <div className={`sid-bbl ${bubbleCls}`}>
        {isUser ? (
          <p style={{ margin: 0, color: "#fff" }}>{msg.text}</p>
        ) : (
          <ReactMarkdown
            components={{
              code({ node, inline, className, children, ...props }) {
                const lang = (className || "").replace("language-", "") || "code";
                const code = String(children).replace(/\n$/, "");
                if (inline) return <code className="sid-ic" {...props}>{children}</code>;
                return (
                  <div className="sid-cb">
                    <div className="sid-cbh">
                      <span className="sid-lang">{lang}</span>
                      <button
                        className="sid-cpbtn"
                        onClick={() => {
                          navigator.clipboard.writeText(code).then(e => {
                            const btn = e?.target || document.activeElement;
                            if (btn) { btn.textContent = "Copied!"; setTimeout(() => { btn.textContent = "Copy"; }, 1600); }
                          });
                        }}
                      >Copy</button>
                    </div>
                    <pre className="sid-pre"><code>{code}</code></pre>
                  </div>
                );
              },
              table: ({ children }) => (
                <div className="sid-tbl-wrap"><table className="sid-tbl">{children}</table></div>
              ),
              th: ({ children }) => <th>{children}</th>,
              td: ({ children }) => <td>{children}</td>,
            }}
          >
            {msg.text}
          </ReactMarkdown>
        )}

        <div className="sid-bbl-foot">
          {!isUser && !isErr && (
            <div className="sid-acts">
              <button className="sid-act-btn" onClick={() => onCopy(msg.text)} title="Copy" aria-label="Copy">
                <IconCopy />
              </button>
              {["👍", "👎", "❤️"].map(e => (
                <button
                  key={e}
                  className={`sid-act-btn${reaction === e ? " reacted" : ""}`}
                  style={{ opacity: reaction === e ? 1 : undefined }}
                  onClick={() => onReact(msg.id, e)}
                  aria-label={`React ${e}`}
                >{e}</button>
              ))}
            </div>
          )}
          <span className="sid-ts">{formatTime(msg.ts)}</span>
        </div>

        {reaction && <div className="sid-reaction">{reaction}</div>}
      </div>

      {isUser && (
        <div className="sid-av sid-av-user" aria-hidden="true"><IconUser /></div>
      )}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [theme,      setTheme]      = useState("dark");
  const [sbOpen,     setSbOpen]     = useState(true);
  const [fontSize,   setFontSize]   = useState(14);
  const [convs,      setConvs]      = useState([{ id: "default", title: "Welcome", msgs: [makeWelcome()] }]);
  const [activeId,   setActiveId]   = useState("default");
  const [loading,    setLoading]    = useState(false);
  const [showTopics, setShowTopics] = useState(true);
  const [searchQ,    setSearchQ]    = useState("");
  const [input,      setInput]      = useState("");
  const [toast,      setToast]      = useState(null);
  const [reactions,  setReactions]  = useState({});

  const bottomRef   = useRef(null);
  const inputRef    = useRef(null);
  const textareaRef = useRef(null);
  const toastTimer  = useRef(null);

  // Derived active conversation
  const activeConv = convs.find(c => c.id === activeId) || convs[0];

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [convs, loading, showTopics]);

  // ── Toast helper ────────────────────────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  // ── Conversation helpers ────────────────────────────────────────────────────
  const updateConv = useCallback((id, updater) => {
    setConvs(prev => prev.map(c => c.id === id ? updater(c) : c));
  }, []);

  const newChat = () => {
    const id = `c${Date.now()}`;
    setConvs(prev => [{
      id, title: "New chat",
      msgs: [{ id: uid(), sender: "ai", text: "# Hey, I'm Sid 👋\n\nWhat are you working on today?", ts: new Date() }],
    }, ...prev]);
    setActiveId(id);
    setShowTopics(true);
    setSearchQ("");
  };

  const delConv = (id, e) => {
    e.stopPropagation();
    setConvs(prev => {
      const next = prev.filter(c => c.id !== id);
      const list = next.length ? next : [{ id: "default", title: "Welcome", msgs: [makeWelcome()] }];
      if (id === activeId) setActiveId(list[0].id);
      return list;
    });
  };

  const clearChat = () => {
    updateConv(activeId, c => ({
      ...c,
      msgs: [{ id: uid(), sender: "ai", text: "Chat cleared! What would you like to explore?", ts: new Date() }],
    }));
    setShowTopics(true);
    showToast("Chat cleared");
  };

  const exportChat = () => {
    const txt = activeConv.msgs
      .map(m => `[${m.sender.toUpperCase()} • ${m.ts.toLocaleTimeString()}]\n${m.text}`)
      .join("\n\n---\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
    a.download = activeConv.title.replace(/\s+/g, "_") + ".txt";
    a.click();
    showToast("Exported!");
  };

  const copyMsg = (text) => {
    navigator.clipboard.writeText(text).then(() => showToast("Copied!"));
  };

  const toggleReaction = (msgId, emoji) => {
    setReactions(prev => ({ ...prev, [msgId]: prev[msgId] === emoji ? null : emoji }));
  };

  // ── Send message ────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text) => {
    const content = (text || input).trim();
    if (!content || loading) return;

    setShowTopics(false);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const userMsg = { id: uid(), sender: "user", text: content, ts: new Date() };

    // Optimistic update + auto-title
    setConvs(prev => prev.map(c => {
      if (c.id !== activeId) return c;
      const title = (c.title === "Welcome" || c.title === "New chat")
        ? content.slice(0, 36) + (content.length > 36 ? "…" : "")
        : c.title;
      return { ...c, title, msgs: [...c.msgs, userMsg] };
    }));

    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: content }),
      });

      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();

      updateConv(activeId, c => ({
        ...c,
        msgs: [...c.msgs, { id: uid(), sender: "ai", text: data.response, ts: new Date() }],
      }));
    } catch (err) {
      updateConv(activeId, c => ({
        ...c,
        msgs: [...c.msgs, {
          id: uid(), sender: "error",
          text: `⚠️ Connection failed — make sure your backend is running at \`localhost:8000\`.\n\n_Error: ${err.message}_`,
          ts: new Date(),
        }],
      }));
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [input, loading, activeId, updateConv]);

  // ── Textarea auto-resize ────────────────────────────────────────────────────
  const handleInput = (e) => {
    setInput(e.target.value);
    const ta = textareaRef.current;
    if (ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  // ── Filtered messages (search) ──────────────────────────────────────────────
  const filteredMsgs = searchQ
    ? activeConv.msgs.filter(m => m.text?.toLowerCase().includes(searchQ.toLowerCase()))
    : activeConv.msgs;

  const msgCount = activeConv.msgs.length - 1;

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="sid-root" data-theme={theme} style={{ fontSize: `${fontSize}px` }}>

      {/* Ambient background orbs */}
      <div className="sid-orb sid-orb1" aria-hidden="true"/>
      <div className="sid-orb sid-orb2" aria-hidden="true"/>
      <div className="sid-orb sid-orb3" aria-hidden="true"/>

      <div className="sid-layout">

        {/* ── SIDEBAR ─────────────────────────────────────────────────────── */}
        <aside className={`sid-sb${sbOpen ? "" : " collapsed"}`} aria-label="Conversation history">

          {/* Header */}
          <div className="sid-sb-head">
            <div className="sid-brand">
              <div className="sid-logo">
                <div className="sid-logo-pulse"/>
                <IconBot size={15}/>
              </div>
              <div>
                <div className="sid-brand-text">Sid</div>
                <div className="sid-brand-sub">Tech Mentor</div>
              </div>
            </div>
            <button className="sid-new-btn" onClick={newChat} title="New chat" aria-label="New chat">+</button>
          </div>

          {/* Conversation list */}
          <div className="sid-conv-section">
            <p className="sid-conv-lbl">Conversations</p>
            {convs.map(c => (
              <div
                key={c.id}
                className={`sid-conv-item${c.id === activeId ? " active" : ""}`}
                onClick={() => { setActiveId(c.id); setShowTopics(false); setSearchQ(""); }}
              >
                <span className="sid-conv-ico"><IconChat/></span>
                <span className="sid-conv-title">{c.title}</span>
                <span
                  className="sid-conv-del"
                  onClick={(e) => delConv(c.id, e)}
                  role="button" aria-label="Delete conversation"
                >×</span>
              </div>
            ))}
          </div>

          {/* Footer controls */}
          <div className="sid-sb-foot">
            <div className="sid-sb-row">
              <span className="sid-sb-lbl">Font size</span>
              <div className="sid-font-ctrl">
                <button className="sid-font-btn" onClick={() => setFontSize(f => Math.max(12, f - 1))}>A−</button>
                <span className="sid-font-val">{fontSize}</span>
                <button className="sid-font-btn" onClick={() => setFontSize(f => Math.min(18, f + 1))}>A+</button>
              </div>
            </div>
            <div className="sid-sb-row">
              <span className="sid-sb-lbl">Theme</span>
              <button className="sid-theme-btn" onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}>
                {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
              </button>
            </div>
          </div>
        </aside>

        {/* ── MAIN AREA ───────────────────────────────────────────────────── */}
        <div className="sid-main">

          {/* Header */}
          <header className="sid-header">
            <div className="sid-header-left">
              <button className="sid-toggle-btn" onClick={() => setSbOpen(o => !o)} aria-label="Toggle sidebar">
                <IconMenu/>
              </button>
              <div>
                <div className="sid-chat-title">{activeConv.title}</div>
                <div className="sid-chat-sub">{msgCount} message{msgCount !== 1 ? "s" : ""}</div>
              </div>
            </div>

            <div className="sid-header-right">
              <div className="sid-status">
                <span className="sid-status-dot" aria-hidden="true"/>
                <span className="sid-status-text">Online</span>
              </div>
              <div className="sid-search-wrap">
                <IconSearch/>
                <input
                  className="sid-search-inp"
                  placeholder="Search…"
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  aria-label="Search messages"
                />
              </div>
              <button className="sid-hbtn" onClick={exportChat} title="Export chat" aria-label="Export chat">
                <IconDownload/>
              </button>
              <button className="sid-hbtn" onClick={clearChat} title="Clear chat" aria-label="Clear chat">
                <IconTrash/>
              </button>
            </div>
          </header>

          {/* Message list */}
          <main className="sid-msg-area" role="log" aria-live="polite" aria-label="Chat messages">
            <div className="sid-msg-inner">

              {searchQ && (
                <div className="sid-search-notice">
                  {filteredMsgs.length} result{filteredMsgs.length !== 1 ? "s" : ""} for "{searchQ}"
                </div>
              )}

              {filteredMsgs.map(msg => (
                <Message
                  key={msg.id}
                  msg={msg}
                  reaction={reactions[msg.id]}
                  onCopy={copyMsg}
                  onReact={toggleReaction}
                />
              ))}

              {loading && <TypingDots/>}

              {showTopics && !loading && !searchQ && (
                <div className="sid-topics" role="group" aria-label="Suggested topics">
                  {TOPICS.map(t => (
                    <button
                      key={t.label}
                      className="sid-topic-card"
                      onClick={() => { setShowTopics(false); sendMessage(t.prompt); }}
                    >
                      <span className="sid-topic-ico">{t.icon}</span>
                      <span className="sid-topic-lbl">{t.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div ref={bottomRef}/>
            </div>
          </main>

          {/* Composer */}
          <footer className="sid-composer-area">
            <div className="sid-composer">
              <textarea
                ref={el => { textareaRef.current = el; inputRef.current = el; }}
                className="sid-input"
                value={input}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about code…"
                disabled={loading}
                rows={1}
                aria-label="Your message"
              />
              <button
                className={`sid-send${input.trim() && !loading ? " active" : ""}`}
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                aria-label="Send message"
              >
                <IconSend/>
              </button>
            </div>
            <p className="sid-hint"><kbd>Enter</kbd> to send · <kbd>Shift+Enter</kbd> for new line</p>
          </footer>

        </div>{/* end .sid-main */}
      </div>{/* end .sid-layout */}

      {/* Toast */}
      {toast && <div className="sid-toast" role="status">{toast}</div>}

    </div>
  );
}