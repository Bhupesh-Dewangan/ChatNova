export function serializeMessage(message) {
  return {
    _id: message._id.toString(),
    senderId: message.senderId.toString(),
    receiverId: message.receiverId.toString(),
    text: message.text ?? "",
    image: message.image ?? "",
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}
