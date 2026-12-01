
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MessageCircle, Send, Search, Plus, ArrowLeft, UserCircle,
  Building2, Home, Clock, CheckCheck, Check, MoreVertical,
  RefreshCw, X, ShieldCheck
} from "lucide-react";

import { api } from "../../services/api.js";
import { getSocket } from "../../services/socket.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { LoadingSpinner } from "../../components/ui/LoadingState.jsx";

const GREEN = "#159447";
const BLUE = "#1769AA";

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value.id || value);
};

const getName = (person) => {
  if (!person) return "AMANAH Management";
  const name = [person.firstName, person.lastName].filter(Boolean).join(" ");
  return name || (person.role === "admin" || person.role === "superadmin"
    ? "AMANAH Management"
    : "Account user");
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString([], { day: "numeric", month: "short" });
};

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

function getConversationTitle(conversation, user) {
  if (user?.role === "admin" || user?.role === "superadmin") {
    return getName(conversation.customer);
  }

  if (conversation.assignedTo) {
    return getName(conversation.assignedTo);
  }

  return "AMANAH Management";
}

function getConversationSubtitle(conversation) {
  if (conversation.entityType === "property") {
    return conversation.property?.title || "Property enquiry";
  }
  if (conversation.entityType === "estate") {
    return conversation.estate?.name || "Estate enquiry";
  }
  return "General enquiry";
}

function getUnreadCount(conversation, user) {
  const participant = conversation.participants?.find(
    (item) => getId(item.user) === getId(user)
  );
  return Number(participant?.unreadCount || 0);
}

function StatusPill({ status }) {
  const styles = {
    open: "bg-green-50 text-green-700",
    pending: "bg-amber-50 text-amber-700",
    resolved: "bg-blue-50 text-blue-700",
    closed: "bg-gray-100 text-gray-600",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || styles.open}`}>
      {(status || "open").replace("_", " ")}
    </span>
  );
}

export default function ConversationPage() {
  const { user, token } = useAuth();

  console.log("CHAT PAGE AUTH CHECK:", {
  user,
  role: user?.role,
  canStartConversation: user?.role === "user",
});
  const { success, error, info } = useToast();

  const isManagement = ["admin", "superadmin"].includes(user?.role);
  const canStartConversation = user?.role === "user";

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [mobileConversationOpen, setMobileConversationOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    entityType: "general",
    propertyId: "",
    estateId: "",
    subject: "",
    message: "",
  });

  const messageEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selectedIdRef = useRef("");

  const selectedConversation = useMemo(
    () => conversations.find((item) => getId(item) === selectedId) || null,
    [conversations, selectedId]
  );

  const filteredConversations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return conversations;

    return conversations.filter((item) => {
      const text = [
        item.subject,
        getConversationTitle(item, user),
        getConversationSubtitle(item),
        item.lastMessage?.body,
      ].join(" ").toLowerCase();

      return text.includes(term);
    });
  }, [conversations, search, user]);

  const loadConversations = useCallback(async (keepSelection = true) => {
    if (!token) return;

    try {
      const result = await api.getMyConversations(token);
      const list = result.conversations || [];

      setConversations(list);

      if (!keepSelection || !selectedIdRef.current) {
        if (list.length) {
          setSelectedId(getId(list[0]));
        } else {
          setSelectedId("");
        }
      } else if (!list.some((item) => getId(item) === selectedIdRef.current)) {
        setSelectedId(list.length ? getId(list[0]) : "");
      }
    } catch (err) {
      error(err.message || "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }, [token, error]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId || !token) return;

    setMessagesLoading(true);

    try {
      const result = await api.getConversationMessages(conversationId, token);
      setMessages(result.messages || []);

      await api.markConversationRead(conversationId, token);

      setConversations((current) =>
        current.map((conversation) => {
          if (getId(conversation) !== conversationId) return conversation;

          return {
            ...conversation,
            participants: (conversation.participants || []).map((participant) =>
              getId(participant.user) === getId(user)
                ? { ...participant, unreadCount: 0 }
                : participant
            ),
          };
        })
      );
    } catch (err) {
      error(err.message || "Unable to load messages.");
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, [token, user, error]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    const socket = getSocket();

    if (socket) {
      socket.emit("conversation:join", selectedId, (result) => {
        if (result?.success === false) {
          error(result.message || "Unable to join this conversation.");
        }
      });
    }

    loadMessages(selectedId);

    return () => {
      if (socket) socket.emit("conversation:leave", selectedId);
      setTypingUser("");
    };
  }, [selectedId, loadMessages, error]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onNewMessage = (message) => {
      const conversationId = getId(message.conversation);

      if (conversationId && conversationId === selectedIdRef.current) {
        setMessages((current) => {
          if (current.some((item) => getId(item) === getId(message))) return current;
          return [...current, message];
        });

        if (getId(message.sender) !== getId(user)) {
          api.markConversationRead(conversationId, token).catch(() => {});
        }
      }

      loadConversations(true);
    };

    const onNewConversation = (payload) => {
      loadConversations(true);

      if (payload?.conversation) {
        info("A new conversation has arrived.");
      }
    };

    const onNotification = () => {
      loadConversations(true);
    };

    const onTyping = (payload) => {
      if (payload?.conversationId !== selectedIdRef.current) return;
      if (getId(payload.userId) === getId(user)) return;

      setTypingUser(payload.isTyping ? "Someone is typing..." : "");

      if (payload.isTyping) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = window.setTimeout(() => {
          setTypingUser("");
        }, 3000);
      }
    };

    const onStatus = (payload) => {
      if (payload?.conversation) {
        setConversations((current) =>
          current.map((item) =>
            getId(item) === getId(payload.conversation)
              ? payload.conversation
              : item
          )
        );
      }
    };

    socket.on("message:new", onNewMessage);
    socket.on("conversation:new", onNewConversation);
    socket.on("conversation:notification", onNotification);
    socket.on("typing:update", onTyping);
    socket.on("conversation:status", onStatus);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("conversation:new", onNewConversation);
      socket.off("conversation:notification", onNotification);
      socket.off("typing:update", onTyping);
      socket.off("conversation:status", onStatus);
      window.clearTimeout(typingTimeoutRef.current);
    };
  }, [token, user, loadConversations, info]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const handleDraftChange = (value) => {
    setDraft(value);

    const socket = getSocket();
    if (socket && selectedId) {
      socket.emit("typing:start", selectedId);

      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => {
        socket.emit("typing:stop", selectedId);
      }, 1200);
    }
  };

  const handleSend = async (event) => {
    event?.preventDefault();

    const message = draft.trim();
    if (!message || !selectedId || sending) return;

    setSending(true);

    try {
      const result = await api.sendConversationMessage(selectedId, message, token);
      const sentMessage = result.data;

      setMessages((current) => {
        if (current.some((item) => getId(item) === getId(sentMessage))) return current;
        return [...current, sentMessage];
      });

      setDraft("");

      const socket = getSocket();
      if (socket) socket.emit("typing:stop", selectedId);

      loadConversations(true);
    } catch (err) {
      error(err.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  };

  const handleCreateConversation = async (event) => {
    event.preventDefault();

    const payload = {
      entityType: newForm.entityType,
      subject: newForm.subject.trim(),
      message: newForm.message.trim(),
    };

    if (newForm.entityType === "property") {
      payload.propertyId = newForm.propertyId.trim();
    }

    if (newForm.entityType === "estate") {
      payload.estateId = newForm.estateId.trim();
    }

    try {
      const result = await api.createConversation(payload, token);
      const created = result.conversation;

      setConversations((current) => [
        created,
        ...current.filter((item) => getId(item) !== getId(created)),
      ]);

      setSelectedId(getId(created));
      setMobileConversationOpen(true);
      setShowNewConversation(false);
      setNewForm({
        entityType: "general",
        propertyId: "",
        estateId: "",
        subject: "",
        message: "",
      });

      success("Your conversation has been created.");
    } catch (err) {
      error(err.message || "Unable to create your conversation.");
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedId || !isManagement) return;

    try {
      const result = await api.updateConversationStatus(selectedId, status, token);

      setConversations((current) =>
        current.map((item) =>
          getId(item) === selectedId ? result.conversation : item
        )
      );

      success(`Conversation marked ${status}.`);
    } catch (err) {
      error(err.message || "Unable to update conversation status.");
    }
  };

  const handleSelectConversation = (id) => {
    setSelectedId(id);
    setMobileConversationOpen(true);
  };

  const isOwnMessage = (message) => getId(message.sender) === getId(user);

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[600px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6" style={{ color: GREEN }} />
            <h1 className="text-xl font-bold text-gray-900">
              {isManagement ? "Communication Centre" : "Messages"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {isManagement
              ? "Manage and respond to customer conversations."
              : "Your private conversations with AMANAH ESTATES."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadConversations(true)}
            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
            title="Refresh inbox"
          >
            <RefreshCw size={17} />
          </button>

          {canStartConversation && (
            <button
              type="button"
              onClick={() => setShowNewConversation(true)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: GREEN }}
            >
              <Plus size={17} />
              <span className="hidden sm:inline">New conversation</span>
              <span className="sm:hidden">New</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)]">
        <aside className={`${mobileConversationOpen ? "hidden md:flex" : "flex"} min-h-0 flex-col border-r border-gray-100`}>
          <div className="border-b border-gray-100 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-green-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner label="Loading conversations..." />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <MessageCircle className="mx-auto h-9 w-9 text-gray-300" />
                <p className="mt-3 text-sm font-semibold text-gray-700">
                  No conversations yet
                </p>
                <p className="mt-1 text-xs leading-5 text-gray-500">
                  {canStartConversation
                    ? "Start a conversation with our team for assistance."
                    : "New conversations will appear here."}
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const id = getId(conversation);
                const unread = getUnreadCount(conversation, user);
                const active = id === selectedId;

                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => handleSelectConversation(id)}
                    className={`flex w-full gap-3 border-b border-gray-50 px-4 py-4 text-left transition ${
                      active ? "bg-green-50/70" : "hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: active ? "#dcfce7" : "#eff6ff", color: active ? GREEN : BLUE }}
                    >
                      {isManagement ? <UserCircle size={22} /> : <ShieldCheck size={21} />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {getConversationTitle(conversation, user)}
                        </p>
                        <span className="shrink-0 text-[10px] text-gray-400">
                          {formatDate(conversation.lastMessageAt)}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-xs font-medium text-gray-500">
                        {conversation.subject}
                      </p>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-gray-400">
                          {conversation.lastMessage?.body || getConversationSubtitle(conversation)}
                        </p>
                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white" style={{ backgroundColor: GREEN }}>
                            {unread > 99 ? "99+" : unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className={`${mobileConversationOpen ? "flex" : "hidden md:flex"} min-h-0 flex-col bg-[#fbfdfb]`}>
          {!selectedConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="rounded-2xl bg-green-50 p-5">
                <MessageCircle className="h-10 w-10" style={{ color: GREEN }} />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-gray-800">
                Your conversations
              </h2>
              <p className="mt-1 max-w-sm text-sm text-gray-500">
                Select a conversation to view messages and communicate securely.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileConversationOpen(false)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={19} />
                  </button>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
                    {isManagement ? <UserCircle size={21} /> : <ShieldCheck size={21} />}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-gray-900">
                      {getConversationTitle(selectedConversation, user)}
                    </h2>
                    <p className="truncate text-xs text-gray-500">
                      {selectedConversation.subject} · {getConversationSubtitle(selectedConversation)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <StatusPill status={selectedConversation.status} />
                  {isManagement && (
                    <div className="relative">
                      <select
                        value={selectedConversation.status}
                        onChange={(event) => handleStatusChange(event.target.value)}
                        className="max-w-28 rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs font-medium text-gray-700 outline-none"
                        aria-label="Change conversation status"
                      >
                        <option value="open">Open</option>
                        <option value="pending">Pending</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
                <div className="mx-auto max-w-md rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-center text-xs leading-5 text-blue-800">
                  This is a private conversation within AMANAH ESTATES.
                  Messages are associated with your account.
                </div>

                {messagesLoading ? (
                  <div className="flex justify-center py-10">
                    <LoadingSpinner label="Loading messages..." />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-400">
                    No messages in this conversation yet.
                  </p>
                ) : (
                  messages.map((message) => {
                    const own = isOwnMessage(message);

                    return (
                      <div
                        key={getId(message)}
                        className={`flex ${own ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] ${
                          own
                            ? "rounded-br-md text-white"
                            : "rounded-bl-md border border-gray-100 bg-white text-gray-800"
                        }`}
                          style={own ? { backgroundColor: GREEN } : undefined}
                        >
                          {!own && (
                            <p className="mb-1 text-[11px] font-bold text-gray-500">
                              {getName(message.sender)}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">
                            {message.body}
                          </p>
                          <div className={`mt-1.5 flex items-center justify-end gap-1 text-[10px] ${
                            own ? "text-green-100" : "text-gray-400"
                          }`}>
                            {formatTime(message.createdAt)}
                            {own && <CheckCheck size={13} />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {typingUser && (
                  <p className="text-xs italic text-gray-400">{typingUser}</p>
                )}
                <div ref={messageEndRef} />
              </div>

              {selectedConversation.status === "closed" ? (
                <div className="border-t border-gray-100 bg-white px-5 py-4 text-center text-sm text-gray-500">
                  This conversation is closed. {isManagement ? "Change its status to reopen it." : "Contact management if you need further assistance."}
                </div>
              ) : (
                <form onSubmit={handleSend} className="border-t border-gray-100 bg-white p-3 sm:p-4">
                  <div className="flex items-end gap-2">
                    <textarea
                      value={draft}
                      onChange={(event) => handleDraftChange(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          handleSend(event);
                        }
                      }}
                      rows={2}
                      maxLength={5000}
                      placeholder="Write your message..."
                      className="max-h-32 min-h-[48px] flex-1 resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-green-500 focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || sending}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white transition disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ backgroundColor: GREEN }}
                      aria-label="Send message"
                    >
                      {sending ? <LoadingSpinner size="sm" /> : <Send size={19} />}
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400">
                    Press Enter to send · Shift + Enter for a new line
                  </p>
                </form>
              )}
            </>
          )}
        </section>
      </div>

      {showNewConversation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Start a conversation</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Our team will direct your enquiry appropriately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewConversation(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateConversation} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Enquiry type
                </label>
                <select
                  value={newForm.entityType}
                  onChange={(event) => setNewForm((current) => ({
                    ...current,
                    entityType: event.target.value,
                  }))}
                  className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-500"
                >
                  <option value="general">General enquiry / Support</option>
                  <option value="property">Specific property</option>
                  <option value="estate">Specific estate / Development</option>
                </select>
              </div>

              {newForm.entityType === "property" && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Property ID
                  </label>
                  <input
                    required
                    value={newForm.propertyId}
                    onChange={(event) => setNewForm((current) => ({
                      ...current,
                      propertyId: event.target.value,
                    }))}
                    placeholder="Enter the property ID"
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-500"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Open the property page to obtain its ID.
                  </p>
                </div>
              )}

              {newForm.entityType === "estate" && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Estate ID
                  </label>
                  <input
                    required
                    value={newForm.estateId}
                    onChange={(event) => setNewForm((current) => ({
                      ...current,
                      estateId: event.target.value,
                    }))}
                    placeholder="Enter the estate ID"
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-500"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Open the estate page to obtain its ID.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Subject
                </label>
                <input
                  required
                  maxLength={180}
                  value={newForm.subject}
                  onChange={(event) => setNewForm((current) => ({
                    ...current,
                    subject: event.target.value,
                  }))}
                  placeholder="What would you like to discuss?"
                  className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Your message
                </label>
                <textarea
                  required
                  maxLength={5000}
                  rows={4}
                  value={newForm.message}
                  onChange={(event) => setNewForm((current) => ({
                    ...current,
                    message: event.target.value,
                  }))}
                  placeholder="Explain how we can assist you..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-500"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white"
                style={{ backgroundColor: GREEN }}
              >
                <Send size={17} />
                Start conversation
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
