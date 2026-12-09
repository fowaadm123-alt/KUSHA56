export type TabKey = "home" | "search" | "create" | "chats" | "profile";
export type FilterKey = "all" | "photos" | "videos" | "posts";
export type CallMode = "audio" | "video";
export type ReceiptStatus = "delivered" | "read";

export type StoryItem = {
  id: string;
  name: string;
  ringColor: string;
  badge: string;
  caption?: string;
};

export type FriendProfile = {
  id: string;
  name: string;
  bio: string;
  statusText: string;
  postsCount: number;
  friendsCount: number;
  friendsList: string[];
};

export type PostComment = {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
};

export type PostItem = {
  id: string;
  author: string;
  timeAgo: string;
  kind: "photos" | "videos" | "posts";
  body: string;
  mediaLabel: string;
  likes: string;
  comments: string;
  reposts: string;
  commentsList?: PostComment[];
};

export type ChatThread = {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
};

export type ChatMsg = {
  id: string;
  kind: "text" | "audio" | "deleted";
  text: string;
  audioUrl?: string;
  durationSec?: number;
  mine: boolean;
  time: string;
  status?: ReceiptStatus;
};
