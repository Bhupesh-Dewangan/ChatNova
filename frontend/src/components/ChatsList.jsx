import { useEffect, useMemo } from "react";
import { useChatStore } from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import NoChatsFound from "./NoChatsFound";
import { useAuthStore } from "../store/useAuthStore";
import { isOnline, toId } from "../lib/ids";
import UnreadBadge from "./UnreadBadge";

function ChatsList() {
  const { getMyChatPartners, chats, isUsersLoading, setSelectedUser, unreadCounts } =
    useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getMyChatPartners();
  }, [getMyChatPartners]);

  const sortedChats = useMemo(
    () =>
      [...chats].sort(
        (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0),
      ),
    [chats],
  );

  if (isUsersLoading) return <UsersLoadingSkeleton />;
  if (!Array.isArray(chats) || chats.length === 0) return <NoChatsFound />;

  return (
    <>
      {sortedChats.map((chat) => (
        <div
          key={chat._id}
          className="bg-cyan-500/10 py-2 px-4 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors"
          onClick={() => setSelectedUser(chat)}
        >
          <div className="flex items-center gap-3">
            <div className={`avatar ${isOnline(onlineUsers, chat._id) ? "online" : "offline"}`}>
              <div className="size-10 rounded-full">
                <img src={chat.profilePic || "/avatar.png"} alt={chat.fullName} />
              </div>
            </div>
            <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
              <h4 className="text-slate-200 font-medium truncate">{chat.fullName}</h4>
              <UnreadBadge count={unreadCounts[toId(chat._id)]} />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
export default ChatsList;
