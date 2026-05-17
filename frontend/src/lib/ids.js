export const toId = (id) => String(id ?? "");

export const isSameId = (a, b) => toId(a) === toId(b);

export const isOnline = (onlineUsers, userId) => onlineUsers.includes(toId(userId));
