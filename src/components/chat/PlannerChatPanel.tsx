"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {propose,sample,assetName,type Proposal,type ChatContext} from "../../lib/chat";

export interface PlannerChatPanelProps {
  brief?: ChatContext & {id:string;version:number};
  blocked:boolean;
  execute:(intent:Proposal)=>Promise<void>;
}

type ActionStatus = "pending_confirmation" | "running" | "confirmed" | "cancelled" | "error";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  intent?: Proposal;
  context?:string;
  status?: ActionStatus;
  error?: string;
}

function nextId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function PlannerChatPanel({ brief,blocked,execute }: PlannerChatPanelProps) {
  const context=brief ? brief.id+":"+brief.version : "new";
  const plan=brief?.plan;
  const prompts=!plan||plan.status==="LAUNCHED"?[sample]:plan.status==="PROPOSED"?
    ["Select all","Set Google to $500","Approve the channel plan",sample]:
    [...plan.assets.filter(a=>!a.approvedAt).map(a=>"Approve "+assetName(a)),"Regenerate form","Launch campaign"];
  const running=useRef(false);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Describe your campaign in plain language. Every brief creation, approval, and launch asks for your explicit confirmation before running.",
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const runIntent = async (messageId: string, intent: Proposal) => {
    if (blocked || running.current || !messages.some(m=>m.id===messageId && m.status==="pending_confirmation" && m.context===context)) return;
    running.current=true;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, status: "running", error: undefined } : m
      )
    );

    try {
      await execute(intent);
      const reply = intent.action==="create"?"Brief saved. Select channels to build your plan.":intent.action==="launch"?"Simulated launch complete. No funds spent.":"Saved. Review the updated campaign.";
      setMessages((prev) => {
        const updated = prev.map((m) =>
          m.id === messageId ? { ...m, status: "confirmed" as const } : m
        );
        if (reply && reply.trim()) {
          updated.push({
            id: nextId(),
            sender: "assistant",
            text: reply.trim(),
          });
        }
        return updated;
      });
    } catch (err) {
      const errorText =
        err instanceof Error && err.message.trim()
          ? err.message
          : "Action could not be completed. Check server rules and try again.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, status: "error", error: errorText }
            : m
        )
      );
    } finally { running.current=false; }
  };

  const handleCancel = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, status: "cancelled" } : m
      )
    );
  };

  const submitText = async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    if (blocked || running.current) return;
    let intent:Proposal|undefined;
    let summary:string;
    try {intent=propose(text,brief); summary=intent.summary;}
    catch(e){summary=e.message;}
    const answer: ChatMessage={id:nextId(),sender:"assistant",text:summary,intent,context,
      status:intent?"pending_confirmation":undefined};
    setMessages(prev=>[...prev.map(m=>m.status==="pending_confirmation"?{...m,status:"cancelled" as const}:m),
      {id:nextId(),sender:"user",text},answer]);
    setInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitText(input);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open campaign planner chat assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-950/20 transition-all duration-150 hover:bg-teal-800 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-4 w-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10 3.25c-3.87 0-7 2.6-7 5.8 0 1.4.6 2.68 1.6 3.68L3.75 16.5l3.55-1.35c.85.23 1.76.35 2.7.35 3.87 0 7-2.6 7-5.8s-3.13-6.45-7-6.45Z"
            />
          </svg>
          <span>Assistant</span>
        </button>
      )}

      {/* Dockable Chat Drawer */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="EDMO 360 Campaign Assistant"
          className="fixed right-0 bottom-0 z-50 flex h-[min(640px,100dvh)] sm:max-h-[calc(100dvh-2.5rem)] w-full flex-col border-t border-slate-200 bg-white shadow-2xl sm:right-5 sm:bottom-5 sm:w-[400px] sm:rounded-2xl sm:border"
        >
          {/* Header */}
          <header className="flex items-center justify-between border-b border-slate-200 bg-teal-950 px-5 py-3.5 text-white sm:rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-500/20 text-teal-200 ring-1 ring-teal-300/30"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 2.25v2.25M8 11.5v2.25M2.25 8H4.5M11.5 8h2.25" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Campaign Assistant</p>
                <p className="text-[11px] text-teal-200/80">
                  Confirmation required for approvals &amp; launch
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat assistant"
              className="rounded-lg p-1.5 text-teal-100/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    msg.sender === "user"
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <p>{msg.text}</p>

                  {/* Explicit Confirmation Gate */}
                  {msg.status==="pending_confirmation" && msg.context!==context && <p>Campaign changed. Request expired.</p>}
                  {msg.intent && msg.context===context && msg.status === "pending_confirmation" && (
                    <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        disabled={blocked} onClick={() => void runIntent(msg.id, msg.intent!)}
                        className="rounded-lg bg-teal-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-800"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(msg.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {msg.status === "running" && (
                    <p className="mt-2 text-[11px] font-medium text-teal-700">
                      Running action...
                    </p>
                  )}

                  {msg.status === "confirmed" && (
                    <p className="mt-2 text-[11px] font-semibold text-teal-700">
                      Confirmed &amp; executed
                    </p>
                  )}

                  {msg.status === "cancelled" && (
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      Cancelled — no changes made.
                    </p>
                  )}

                  {msg.status === "error" && msg.error && (
                    <p
                      role="alert"
                      className="mt-2 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700"
                    >
                      {msg.error}
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>

          {/* Starter Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {prompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={blocked} onClick={() => void submitText(prompt)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800"
              >
                {prompt}
              </button>
            ))}
          </div>

          {blocked && <p role="status" className="px-4 py-2 text-xs">Finish your current changes to continue.</p>}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:rounded-b-2xl"
          >
            <input
              ref={inputRef} maxLength={900}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g., Plan a webinar for Online MBA on Jan 14 with $4,000"
              aria-label="Message the campaign assistant"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <button
              type="submit"
              disabled={blocked||!input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                <path d="M1.724 1.053a.5.5 0 0 0-.714.545l1.403 4.85a.5.5 0 0 0 .397.354l5.69.953c.268.053.268.437 0 .49l-5.69.953a.5.5 0 0 0-.397.354l-1.403 4.85a.5.5 0 0 0 .714.545l13-6.5a.5.5 0 0 0 0-.894l-13-6.5Z" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default PlannerChatPanel;
