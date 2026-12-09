import { FriendProfile, PostItem, StoryItem, ChatThread } from "./types";

export function sanitizeNameOnly(raw: string): string {
  const withoutEmail = raw
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "")
    .trim();
  return withoutEmail || "صديق";
}

export const STORIES: StoryItem[] = [
  {
    id: "s1",
    name: "أحمد",
    ringColor: "#7c3aed",
    badge: "غروب",
    caption: "غروب هادئ على البحر اليوم، أجواء تفتح النفس",
  },
  {
    id: "s2",
    name: "سارة",
    ringColor: "#3b82f6",
    badge: "أفق",
    caption: "تصميم واجهات جديدة وتجربة ألوان هادئة",
  },
  {
    id: "s3",
    name: "محمد",
    ringColor: "#ec4899",
    badge: "لقطة",
    caption: "لقطة سريعة من جولة المساء",
  },
  {
    id: "s4",
    name: "ليلى",
    ringColor: "#06b6d4",
    badge: "بحيرة",
    caption: "قراءة وهدوء في عطلة نهاية الأسبوع",
  },
];

export const INITIAL_FRIENDS: FriendProfile[] = [
  {
    id: "f1",
    name: "أحمد الشمري",
    bio: "مصور ومحب للهدوء والغروب · أشارك لقطات يومية من الساحل والجبال",
    statusText: "متصل الآن",
    postsCount: 48,
    friendsCount: 215,
    friendsList: ["سارة العتيبي", "فؤاد طه", "ليلى"],
  },
  {
    id: "f2",
    name: "سارة العتيبي",
    bio: "مهتمة بالتصميم والواجهات الداكنة وتجارب المستخدم السريعة",
    statusText: "نشطة منذ قليل",
    postsCount: 63,
    friendsCount: 340,
    friendsList: ["أحمد الشمري", "فؤاد طه", "محمد"],
  },
  {
    id: "f3",
    name: "فؤاد طه",
    bio: "مهتم بتطوير الواجهات والاتصالات المباشرة واختبار الأداء",
    statusText: "متصل الآن",
    postsCount: 31,
    friendsCount: 128,
    friendsList: ["أحمد الشمري", "سارة العتيبي"],
  },
  {
    id: "f4",
    name: "محمد",
    bio: "لقطات سريعة وتفاصيل يومية بسيطة",
    statusText: "متصل الآن",
    postsCount: 19,
    friendsCount: 94,
    friendsList: ["سارة العتيبي", "ليلى"],
  },
  {
    id: "f5",
    name: "ليلى",
    bio: "رحلات وطبيعة وقراءات مسائية هادئة",
    statusText: "متصلة الآن",
    postsCount: 52,
    friendsCount: 180,
    friendsList: ["أحمد الشمري", "محمد"],
  },
  {
    id: "f6",
    name: "خالد الدوسري",
    bio: "مستخدم جديد للتطبيق · مهتم بالتقنية والمنشورات السريعة",
    statusText: "متصل الآن",
    postsCount: 14,
    friendsCount: 67,
    friendsList: ["أحمد الشمري", "فؤاد طه"],
  },
  {
    id: "f7",
    name: "نورة القحطاني",
    bio: "أشارك يومياتي وصوري المفضلة عبر التطبيق",
    statusText: "نشطة منذ قليل",
    postsCount: 27,
    friendsCount: 142,
    friendsList: ["سارة العتيبي", "ليلى"],
  },
  {
    id: "f8",
    name: "يوسف الحربي",
    bio: "متابع للمحادثات الصوتية والمرئية والتفاعل اليومي",
    statusText: "متصل الآن",
    postsCount: 9,
    friendsCount: 53,
    friendsList: ["محمد", "خالد الدوسري"],
  },
  {
    id: "f9",
    name: "ريم السبيعي",
    bio: "تصاميم بسيطة وخواطر يومية",
    statusText: "نشطة منذ قليل",
    postsCount: 36,
    friendsCount: 204,
    friendsList: ["سارة العتيبي", "نورة القحطاني"],
  },
  {
    id: "f10",
    name: "عبدالله الزهراني",
    bio: "عضو نشط في التطبيق · أهلاً بالجميع",
    statusText: "متصل الآن",
    postsCount: 22,
    friendsCount: 111,
    friendsList: ["أحمد الشمري", "يوسف الحربي"],
  },
];

export const INITIAL_POSTS: PostItem[] = [
  {
    id: "p1",
    author: "أحمد الشمري",
    timeAgo: "منذ 2 س",
    kind: "photos",
    body: "أحياناً .. كل ما نحتاجه هو لحظة هدوء وموسيقى جميلة",
    mediaLabel: "صورة غروب البحر",
    likes: "24.6K",
    comments: "2",
    reposts: "1.2K",
    commentsList: [
      { id: "c-p1-1", author: "سارة العتيبي", text: "لقطة رائعة جداً وأجواء مريحة", timeAgo: "منذ س" },
      { id: "c-p1-2", author: "فؤاد طه", text: "فعلاً لحظة هدوء جميلة", timeAgo: "منذ 40 د" },
    ],
  },
  {
    id: "p2",
    author: "سارة العتيبي",
    timeAgo: "منذ 4 س",
    kind: "posts",
    body: "ابتسم .. فالحياة أجمل",
    mediaLabel: "منشور نصي",
    likes: "4.1K",
    comments: "1",
    reposts: "310",
    commentsList: [
      { id: "c-p2-1", author: "ليلى", text: "كلام جميل جداً", timeAgo: "منذ 2 س" },
    ],
  },
  {
    id: "p3",
    author: "فؤاد طه",
    timeAgo: "منذ 5 س",
    kind: "videos",
    body: "جولة سريعة على الواجهة الجديدة وتجربة الأداء",
    mediaLabel: "مقطع فيديو قصير",
    likes: "1.9K",
    comments: "0",
    reposts: "215",
    commentsList: [],
  },
];

export const INITIAL_THREADS: ChatThread[] = [
  {
    id: "c1",
    name: "فؤاد طه",
    lastMessage: "هلا",
    time: "12:41",
    unread: 5,
  },
  {
    id: "c2",
    name: "سارة العتيبي",
    lastMessage: "جاهزين للمكالمة الصوتية والفيديو",
    time: "12:20",
    unread: 0,
  },
];
