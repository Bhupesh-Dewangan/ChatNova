import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import { getApiErrorMessage } from "../lib/apiError";
import { isSameId, toId } from "../lib/ids";
import toast from "react-hot-toast";
import { useAuthStore } from "./useAuthStore";

const notificationSound = new Audio("/sounds/notification.mp3");

const loadUnreadCounts = () => {
  try {
    return JSON.parse(localStorage.getItem("unreadCounts") || "{}");
  } catch {
    return {};
  }
};

const saveUnreadCounts = (counts) => {
  localStorage.setItem("unreadCounts", JSON.stringify(counts));
};

function isConversationMessage(message, myId, partnerId) {
  const senderId = toId(message.senderId);
  const receiverId = toId(message.receiverId);

  return (
    (senderId === partnerId && receiverId === myId) ||
    (senderId === myId && receiverId === partnerId)
  );
}

function messageExists(messages, msgId) {
  return messages.some((m) => toId(m._id) === msgId);
}

function sortChatsByRecent(chats) {
  return [...chats].sort(
    (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0),
  );
}

export const useChatStore = create((set, get) => ({
  allContacts: [],
  chats: [],
  messages: [],
  unreadCounts: loadUnreadCounts(),
  activeTab: "chats",
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isSoundEnabled: JSON.parse(localStorage.getItem("isSoundEnabled")) === true,

  toggleSound: () => {
    localStorage.setItem("isSoundEnabled", !get().isSoundEnabled);
    set({ isSoundEnabled: !get().isSoundEnabled });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  clearUnread: (userId) => {
    const id = toId(userId);
    set((state) => {
      if (!state.unreadCounts[id]) return state;
      const unreadCounts = { ...state.unreadCounts };
      delete unreadCounts[id];
      saveUnreadCounts(unreadCounts);
      return { unreadCounts };
    });
  },

  incrementUnread: (userId) => {
    const id = toId(userId);
    set((state) => {
      const unreadCounts = {
        ...state.unreadCounts,
        [id]: (state.unreadCounts[id] || 0) + 1,
      };
      saveUnreadCounts(unreadCounts);
      return { unreadCounts };
    });
  },

  setSelectedUser: (selectedUser) => {
    if (selectedUser?._id) {
      get().clearUnread(selectedUser._id);
    }
    set({ selectedUser });
  },

  bumpChatToTop: (partnerId, createdAt = new Date().toISOString()) => {
    const id = toId(partnerId);

    set((state) => {
      const chat = state.chats.find((c) => toId(c._id) === id);
      if (!chat) return state;

      const updatedChat = { ...chat, lastMessageAt: createdAt };
      const otherChats = state.chats.filter((c) => toId(c._id) !== id);

      return { chats: sortChatsByRecent([updatedChat, ...otherChats]) };
    });
  },

  reset: () => {
    saveUnreadCounts({});
    set({
      allContacts: [],
      chats: [],
      messages: [],
      unreadCounts: {},
      activeTab: "chats",
      selectedUser: null,
      isUsersLoading: false,
      isMessagesLoading: false,
    });
  },

  getAllContacts: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/contacts");
      set({ allContacts: Array.isArray(res.data) ? res.data : [] });
    } catch (error) {
      set({ allContacts: [] });
      toast.error(getApiErrorMessage(error, "Failed to load contacts"));
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMyChatPartners: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/chats");
      set({
        chats: Array.isArray(res.data) ? sortChatsByRecent(res.data) : [],
      });
    } catch (error) {
      set({ chats: [] });
      toast.error(getApiErrorMessage(error, "Failed to load chats"));
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessagesByUserId: async (userId) => {
    set({ isMessagesLoading: true });
    get().clearUnread(userId);

    try {
      const res = await axiosInstance.get(`/messages/user/${userId}`);
      set({ messages: Array.isArray(res.data) ? res.data : [] });
    } catch (error) {
      set({ messages: [] });
      toast.error(getApiErrorMessage(error, "Something went wrong"));
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  handleIncomingMessage: (newMessage) => {
    const { selectedUser, messages, isSoundEnabled } = get();
    const { authUser } = useAuthStore.getState();
    if (!authUser) return;

    const myId = toId(authUser._id);
    const senderId = toId(newMessage.senderId);

    // Sender already sees the message via optimistic update + API response
    if (isSameId(senderId, myId)) return;

    const msgId = toId(newMessage._id);
    const partnerId = senderId;

    const isViewingThisChat =
      selectedUser &&
      isConversationMessage(newMessage, myId, toId(selectedUser._id));

    if (isViewingThisChat) {
      if (!messageExists(messages, msgId)) {
        set({ messages: [...messages, newMessage] });
      }

      if (isSoundEnabled) {
        notificationSound.currentTime = 0;
        notificationSound.play().catch((e) => console.log("Audio play failed:", e));
      }
    } else {
      get().incrementUnread(partnerId);

      if (isSoundEnabled) {
        notificationSound.currentTime = 0;
        notificationSound.play().catch((e) => console.log("Audio play failed:", e));
      }
    }

    const inChats = get().chats.some((c) => toId(c._id) === partnerId);
    if (inChats) {
      get().bumpChatToTop(partnerId, newMessage.createdAt);
    } else {
      get().getMyChatPartners();
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser } = get();
    const { authUser } = useAuthStore.getState();
    if (!selectedUser || !authUser) return;

    const tempId = `temp-${Date.now()}`;

    const optimisticMessage = {
      _id: tempId,
      senderId: toId(authUser._id),
      receiverId: toId(selectedUser._id),
      text: messageData.text,
      image: messageData.image,
      createdAt: new Date().toISOString(),
      isOptimistic: true,
    };

    set((state) => ({ messages: [...state.messages, optimisticMessage] }));
    get().bumpChatToTop(selectedUser._id, optimisticMessage.createdAt);

    try {
      const res = await axiosInstance.post(
        `/messages/send/${selectedUser._id}`,
        messageData,
      );

      set((state) => {
        const withoutTemp = state.messages.filter((msg) => toId(msg._id) !== tempId);
        const savedId = toId(res.data._id);

        if (messageExists(withoutTemp, savedId)) {
          return { messages: withoutTemp };
        }

        return { messages: [...withoutTemp, res.data] };
      });

      const partnerId = toId(selectedUser._id);
      const inChats = get().chats.some((c) => toId(c._id) === partnerId);
      if (inChats) {
        get().bumpChatToTop(partnerId, res.data.createdAt);
      } else {
        get().getMyChatPartners();
      }
    } catch (error) {
      set((state) => ({
        messages: state.messages.filter((msg) => toId(msg._id) !== tempId),
      }));
      toast.error(getApiErrorMessage(error, "Something went wrong"));
    }
  },
}));
