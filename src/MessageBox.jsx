import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, CalendarClock, X } from "lucide-react";

// ---------------------------------------------------------------------------------------------
// The two things this box needs from outside the site. Both are safe to have in public code.
//
// web3formsKey: the access key of a Web3Forms form (web3forms.com). The site has no server of its
//   own; Web3Forms forwards what is typed here to the inbox the key belongs to. The key only lets
//   someone send to that inbox, so it does not have to be secret. While this is empty, "Send"
//   opens the visitor's own mail program with the message filled in.
// bookingUrl: the public booking page of a calendar (a Google Calendar appointment schedule).
//   While this is empty, the "plan a call" part is not shown.
// ---------------------------------------------------------------------------------------------
const web3formsKey = "dabfb874-cef6-435d-919e-c9ac162dc22e";
const bookingUrl = "https://calendar.app.google/RseZ9JZVcjyokJfM6";

const messageEndpoint = web3formsKey ? "https://api.web3forms.com/submit" : "";
const messageExtra = { access_key: web3formsKey, subject: "Message from jasperblank.com", from_name: "jasperblank.com" };

const MIN_MS = 3000; // a person takes longer than this to write something; a script does not

export default function MessageBox({ mailTo }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState(""); // a field people never see; only scripts fill it in
  const [state, setState] = useState("idle"); // idle | sending | sent | failed
  const box = useRef(null);
  const first = useRef(null);
  const openedAt = useRef(0);

  useEffect(() => {
    if (!open) return;
    openedAt.current = Date.now();
    first.current?.focus({ preventScroll: true });
    const away = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const byMail = () => {
    const subject = `Message from ${name.trim() || "your website"}`;
    const body = `${text.trim()}\n\n${name.trim()}${email.trim() ? `\n${email.trim()}` : ""}`;
    window.location.href = `mailto:${mailTo}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const send = async (e) => {
    e.preventDefault();
    if (state === "sending") return;
    if (!messageEndpoint) return byMail();
    // Scripts that fill in every field, or that post the moment the page opens, get a friendly
    // "sent" and nothing is sent.
    if (trap || Date.now() - openedAt.current < MIN_MS) return setState("sent");
    setState("sending");
    try {
      const res = await fetch(messageEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...messageExtra, name: name.trim(), email: email.trim(), message: text.trim() }),
      });
      const answer = await res.json().catch(() => null);
      if (!res.ok || answer?.success === false) throw new Error(String(res.status));
      setState("sent");
      setText("");
      window.umami?.track("Message sent");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="msg" ref={box}>
      {open && (
        <div className="msg-panel" role="dialog" aria-label="Send me a message">
          <div className="msg-head">
            <h2>Send me a message</h2>
            <button type="button" className="msg-close" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {state === "sent" ? (
            <div className="msg-done">
              <p className="msg-bubble">Thanks, your message is on its way to my inbox.</p>
              <button type="button" className="msg-again" onClick={() => setState("idle")}>
                Write another
              </button>
            </div>
          ) : (
            <form className="msg-form" onSubmit={send}>
              <p className="msg-bubble">
                Hi! This goes straight to my inbox. I read everything, but a quick reply is not guaranteed.
              </p>
              <input
                ref={first}
                className="msg-field"
                type="text"
                placeholder="Your name"
                aria-label="Your name"
                autoComplete="name"
                maxLength={80}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                className="msg-field"
                type="email"
                placeholder="Your email, so I can reply"
                aria-label="Your email, so I can reply"
                autoComplete="email"
                maxLength={120}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <textarea
                className="msg-field"
                placeholder="Your message"
                aria-label="Your message"
                rows={4}
                maxLength={4000}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <input
                className="msg-trap"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
              {state === "failed" && (
                <p className="msg-error" role="alert">
                  That did not go through.{" "}
                  <button type="button" onClick={byMail}>
                    Send it from your own mail instead
                  </button>
                </p>
              )}
              <button type="submit" className="msg-send" disabled={state === "sending"}>
                <Send size={16} aria-hidden="true" /> {state === "sending" ? "Sending…" : "Send"}
              </button>
            </form>
          )}

          {bookingUrl && (
            <div className="msg-call">
              <p>
                <strong>Rather talk?</strong> Pick a free half hour in my calendar for a video call on Google Meet.
              </p>
              <a className="msg-book" data-umami-event="Book a call" href={bookingUrl} target="_blank" rel="noopener noreferrer">
                <CalendarClock size={16} aria-hidden="true" /> Pick a time
              </a>
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        className="msg-button"
        data-umami-event="Message box"
        aria-label="Send me a message"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
      </button>
    </div>
  );
}
