import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../lib/api";

const QUICK_CHIPS = [
  { label: "Kerala packages", query: "Show me Kerala packages" },
  { label: "How to book", query: "How do I book?" },
  { label: "Contact", query: "Contact details" },
  { label: "കേരളം", query: "കേരള പാക്കേജുകൾ കാണിക്കൂ" },
];

const FALLBACK_ACTIONS = [
  { label: "Ask our team", path: "/contact", primary: true },
  { label: "Browse packages", path: "/packages", primary: false },
  { label: "Check FAQ", path: "/faq", primary: false },
];

const INITIAL_MESSAGE = {
  id: "welcome",
  role: "bot",
  text: "Hi! Ask me about Kerala, India, or world packages in English or മലയാളം.",
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const logRef = useRef(null);

  useEffect(() => {
    if (open && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (rawText) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await apiFetch("/api/chat/", {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error((data && (data.error || data.detail)) || `Request failed (${response.status}).`);
      }

      const answer = data && data.answer;
      const isUnknown = !answer || data.matched === false;

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: "bot",
          text:
            answer ||
            "I don't have the exact answer to that yet, so I won't guess. Here's how I can help:",
          navigateTo: data && data.navigate_to ? data.navigate_to : null,
          showFallback: isUnknown,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "bot",
          text: `${(err && err.message) || "Unable to reach the assistant."} Please try again.`,
          showFallback: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="mv-chat">
      <style>{`
        .mv-chat{position:fixed;right:20px;bottom:20px;z-index:15000;display:flex;flex-direction:column;align-items:flex-end;gap:10px;font-family:'Inter','Noto Sans Malayalam',Arial,sans-serif}
        .mv-chat-panel{display:flex;flex-direction:column;width:min(370px,calc(100vw - 24px));height:min(490px,calc(100vh - 110px));background:#fdf8f0;border:1px solid rgba(212,162,76,.5);border-radius:22px;overflow:hidden;box-shadow:0 24px 60px rgba(4,24,7,.34)}
        .mv-chat-head{background:linear-gradient(135deg,#073b12,#0b5313);color:#fff;padding:13px 15px;border-bottom:2px solid #d4a24c;display:flex;align-items:center;justify-content:space-between;gap:8px}
        .mv-chat-title{font-family:'Fraunces',Georgia,serif;font-size:15.5px;font-weight:700;line-height:1.15}
        .mv-chat-sub{font-size:11px;color:rgba(253,248,240,.85);display:flex;align-items:center;gap:5px;margin-top:2px}
        .mv-chat-dot{width:7px;height:7px;border-radius:50%;background:#4ade80;display:inline-block}
        .mv-chat-close{width:30px;height:30px;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;font-size:19px;line-height:1;display:grid;place-items:center}
        .mv-chat-close:hover{background:rgba(255,255,255,.26)}
        .mv-chat-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px}
        .mv-chat-msg-group{display:flex;flex-direction:column;gap:6px;max-width:90%}
        .mv-chat-msg-group.bot{align-self:flex-start}
        .mv-chat-msg-group.user{align-self:flex-end;align-items:flex-end}
        .mv-chat-msg{padding:10px 13px;font-size:13.5px;line-height:1.48;white-space:pre-wrap;word-break:break-word}
        .mv-chat-bot{background:#fff;color:#18321b;border:1px solid #e5dfd2;border-radius:16px 16px 16px 4px}
        .mv-chat-user{background:linear-gradient(135deg,#0b5313,#155724);color:#fff;border-radius:16px 16px 4px 16px}
        .mv-chat-nav{width:100%;text-align:left;padding:9px 12px;border-radius:12px;border:1px solid #c9dcc9;background:#edf3e9;color:#073b12;font-weight:700;font-size:12px;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
        .mv-chat-nav:hover{background:#e1eee0}
        .mv-chat-fb{display:flex;flex-wrap:wrap;gap:6px}
        .mv-chat-fb button{border:1px solid #c9dcc9;background:#edf3e9;color:#073b12;border-radius:999px;padding:5px 10px;font-size:11.5px;font-weight:600;cursor:pointer}
        .mv-chat-fb button.primary{background:#f3e6c8;border-color:#d4a24c;color:#3d2807}
        .mv-chat-typing{display:inline-flex;gap:4px;padding:10px 14px;background:#fff;border:1px solid #e5dfd2;border-radius:16px 16px 16px 4px;align-self:flex-start}
        .mv-chat-typing span{width:6px;height:6px;border-radius:50%;background:#0b5313;animation:mvBounce 1.1s infinite ease-in-out}
        .mv-chat-typing span:nth-child(2){animation-delay:.15s}
        .mv-chat-typing span:nth-child(3){animation-delay:.3s}
        @keyframes mvBounce{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}
        .mv-chat-chips{display:flex;gap:6px;overflow-x:auto;padding:6px 12px 8px;border-top:1px solid #e5dfd2;scrollbar-width:none}
        .mv-chat-chips::-webkit-scrollbar{display:none}
        .mv-chat-chip{white-space:nowrap;border:1px solid #d5ccb7;background:#fff;color:#073b12;border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:600;cursor:pointer}
        .mv-chat-chip:hover{background:#f3e6c8;border-color:#d4a24c}
        .mv-chat-form{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid #e5dfd2}
        .mv-chat-form input{flex:1;border:1px solid #d9d1c0;background:#fdf8f0;color:#18321b;border-radius:999px;padding:9px 14px;font-size:13.5px;outline:none;min-width:0}
        .mv-chat-form input:focus{border-color:#0b5313}
        .mv-chat-form button{width:38px;height:38px;border:0;border-radius:50%;background:#0b5313;color:#e8b154;font-weight:700;font-size:16px;cursor:pointer;flex-shrink:0}
        .mv-chat-form button:disabled{opacity:.6;cursor:not-allowed}
        .mv-launcher-row{display:inline-flex;align-items:center;gap:8px}
        .mv-ask-pill{background:#fff;color:#073b12;border:1px solid #e5dfd2;border-radius:10px;padding:7px 12px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 8px 20px rgba(7,59,18,.16);cursor:pointer}
        .mv-fab-circle{width:56px;height:56px;border-radius:50%;border:2px solid #e8b154;background:linear-gradient(135deg,#073b12,#0b5313);color:#e8b154;display:grid;place-items:center;cursor:pointer;box-shadow:0 12px 30px rgba(7,59,18,.36)}
        .mv-fab-circle:hover{transform:scale(1.05)}
      `}</style>

      {open && (
        <section className="mv-chat-panel" aria-label="Travel assistant">
          <header className="mv-chat-head">
            <div>
              <div className="mv-chat-title">Malabar Voyages</div>
              <div className="mv-chat-sub">
                <span className="mv-chat-dot" /> Trip assistant · Online
              </div>
            </div>
            <button
              className="mv-chat-close"
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="mv-chat-log" aria-live="polite" ref={logRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`mv-chat-msg-group ${msg.role}`}>
                <div className={`mv-chat-msg mv-chat-${msg.role}`}>{msg.text}</div>
                {msg.navigateTo && (
                  <button
                    type="button"
                    className="mv-chat-nav"
                    onClick={() => window.location.assign(msg.navigateTo)}
                  >
                    <span>Open {msg.navigateTo}</span>
                    <span>→</span>
                  </button>
                )}
                {msg.showFallback && (
                  <div className="mv-chat-fb">
                    {FALLBACK_ACTIONS.map((action) => (
                      <button
                        key={action.path}
                        type="button"
                        className={action.primary ? "primary" : undefined}
                        onClick={() => window.location.assign(action.path)}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="mv-chat-typing" aria-label="Assistant is typing">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <div className="mv-chat-chips">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                className="mv-chat-chip"
                onClick={() => sendMessage(chip.query)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <form className="mv-chat-form" onSubmit={handleSubmit}>
            <input
              aria-label="Ask a question"
              placeholder="Ask about packages…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              required
            />
            <button type="submit" aria-label="Send" disabled={loading}>
              →
            </button>
          </form>
        </section>
      )}

      <div className="mv-launcher-row">
        <button
          className="mv-ask-pill"
          type="button"
          onClick={() => setOpen((prev) => !prev)}
        >
          ASK US
        </button>
        <button
          className="mv-fab-circle"
          type="button"
          aria-label="Open trip assistant"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
