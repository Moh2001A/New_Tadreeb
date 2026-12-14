import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  currentParticipant,
  getMyConversations,
  MESSAGES_PATH,
  messagePreview,
  subscribeChat,
  typeOf,
} from "../../services/chatStore";
import { isList, readJson, writeJson } from "../../services/storage";
import { toast } from "../../services/toast";

// Message ids already announced in this browser tab, so a message pops up once, not on every page.
const ANNOUNCED_KEY = "tadreeb-chat-announced-v1";
const MAX_TOASTS = 3;
const PORTAL_PAGE = /^\/(student|admin|training-provider)\/(?!login|register|forgot-password|reset-password)/;

const shorten = (text) => (text.length > 80 ? `${text.slice(0, 80)}…` : text);

/**
 * Pops up a toast for each conversation with new messages for the signed-in user: when they open
 * the portal (messages that arrived while they were away) and when one arrives while they are in it.
 * No toast for the conversation already open on screen.
 */
export default function ChatToasts() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (!PORTAL_PAGE.test(pathname)) return undefined;

    const check = () => {
      const me = currentParticipant();
      if (!me) return;
      // The conversation open on screen: ?c=<id>, or ?to=<participant> (opened from a "مراسلة" link).
      const params = new URLSearchParams(search);
      const to = params.get("to");
      const viewing = pathname.endsWith("/messages")
        ? params.get("c") || (to ? [me, to].sort().join("|") : null)
        : null;
      const announced = new Set(readJson(ANNOUNCED_KEY, [], { session: true, accept: isList }));
      const fresh = [];
      for (const conversation of getMyConversations(me)) {
        const incoming = conversation.messages.filter(
          (m) => m.from !== me && !m.deleted && !(m.readBy || []).includes(me) && !announced.has(m.id),
        );
        if (!incoming.length) continue;
        incoming.forEach((m) => announced.add(m.id));
        if (conversation.id !== viewing) fresh.push({ conversation, incoming });
      }
      writeJson(ANNOUNCED_KEY, [...announced].slice(-500), { session: true });

      const path = MESSAGES_PATH[typeOf(me)];
      fresh.slice(0, MAX_TOASTS).forEach(({ conversation, incoming }) => {
        const name = conversation.otherInfo.name;
        toast({
          tone: "message",
          title: incoming.length > 1 ? `${incoming.length} رسائل جديدة من ${name}` : `رسالة جديدة من ${name}`,
          message: shorten(messagePreview(incoming[incoming.length - 1])),
          to: `${path}?c=${encodeURIComponent(conversation.id)}`,
          duration: 7000,
        });
      });
      if (fresh.length > MAX_TOASTS)
        toast({
          tone: "message",
          title: `ومحادثات أخرى فيها رسائل جديدة (${fresh.length - MAX_TOASTS})`,
          to: path,
          duration: 7000,
        });
    };

    check();
    return subscribeChat(check);
  }, [pathname, search]);

  return null;
}
