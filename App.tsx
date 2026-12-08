import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  StyleSheet,
  Platform,
} from "react-native";

type TabKey = "home" | "search" | "create" | "chats" | "profile";
type FilterKey = "all" | "photos" | "videos" | "posts";
type CallMode = "audio" | "video";
type ReceiptStatus = "delivered" | "read";

type StoryItem = {
  id: string;
  name: string;
  ringColor: string;
  badge: string;
};

type PostItem = {
  id: string;
  author: string;
  timeAgo: string;
  kind: "photos" | "videos" | "posts";
  body: string;
  mediaLabel: string;
  likes: string;
  comments: string;
  reposts: string;
};

type ChatThread = {
  id: string;
  name: string;
  handle: string;
  lastMessage: string;
  time: string;
  unread: number;
};

type ChatMsg = {
  id: string;
  kind: "text" | "audio" | "deleted";
  text: string;
  audioUrl?: string;
  durationSec?: number;
  mine: boolean;
  time: string;
  status?: ReceiptStatus;
};

const STORIES: StoryItem[] = [
  { id: "s1", name: "أحمد", ringColor: "#7c3aed", badge: "غروب" },
  { id: "s2", name: "سارة", ringColor: "#3b82f6", badge: "أفق" },
  { id: "s3", name: "محمد", ringColor: "#ec4899", badge: "لقطة" },
  { id: "s4", name: "ليلى", ringColor: "#06b6d4", badge: "بحيرة" },
];

const INITIAL_POSTS: PostItem[] = [
  {
    id: "p1",
    author: "أحمد الشمري",
    timeAgo: "منذ 2 س",
    kind: "photos",
    body: "أحياناً .. كل ما نحتاجه هو لحظة هدوء وموسيقى جميلة",
    mediaLabel: "صورة غروب البحر",
    likes: "24.6K",
    comments: "842",
    reposts: "1.2K",
  },
  {
    id: "p2",
    author: "سارة العتيبي",
    timeAgo: "منذ 4 س",
    kind: "posts",
    body: "ابتسم .. فالحياة أجمل",
    mediaLabel: "منشور نصي",
    likes: "4.1K",
    comments: "129",
    reposts: "310",
  },
  {
    id: "p3",
    author: "فؤاد طه",
    timeAgo: "منذ 5 س",
    kind: "videos",
    body: "جولة سريعة على الواجهة الجديدة وتجربة الأداء",
    mediaLabel: "مقطع فيديو قصير",
    likes: "1.9K",
    comments: "74",
    reposts: "215",
  },
];

const INITIAL_THREADS: ChatThread[] = [
  {
    id: "c1",
    name: "fowadtaha2",
    handle: "@fowadtaha2",
    lastMessage: "هلا",
    time: "12:41",
    unread: 5,
  },
  {
    id: "c2",
    name: "سارة العتيبي",
    handle: "@sara_dev",
    lastMessage: "جاهزين للمكالمة الصوتية والفيديو",
    time: "12:20",
    unread: 0,
  },
];

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

function CallPortal({ children }: { children: React.ReactNode }) {
  if (Platform.OS === "web" && typeof document !== "undefined" && document.body) {
    try {
      const req = (globalThis as any).require;
      const createPortal = req ? req("react-dom")?.createPortal : null;
      if (typeof createPortal === "function") {
        return createPortal(
          <View
            style={
              {
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100vw",
                height: "100vh",
                zIndex: 2147483647,
              } as any
            }
          >
            {children}
          </View>,
          document.body
        );
      }
    } catch {}
  }
  return <>{children}</>;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [draftPost, setDraftPost] = useState("");
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [ringEnabled, setRingEnabled] = useState(true);

  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [openThread, setOpenThread] = useState<ChatThread | null>(null);
  const [messagesByThread, setMessagesByThread] = useState<Record<string, ChatMsg[]>>({
    c1: [
      { id: "m1", kind: "text", text: "هلا", mine: false, time: "12:40" },
      {
        id: "m2",
        kind: "text",
        text: "هلا بك",
        mine: true,
        time: "12:41",
        status: "read",
      },
    ],
    c2: [
      {
        id: "m3",
        kind: "text",
        text: "جاهزين للمكالمة الصوتية والفيديو",
        mine: false,
        time: "12:20",
      },
      {
        id: "m4",
        kind: "text",
        text: "تم استلام رسالتك",
        mine: true,
        time: "12:22",
        status: "delivered",
      },
    ],
  });
  const [selectedMsgForDelete, setSelectedMsgForDelete] = useState<{
    threadId: string;
    msg: ChatMsg;
  } | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const timerRef = useRef<any>(null);
  const recorderRef = useRef<any>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const ringIntervalRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [callPeer, setCallPeer] = useState<string | null>(null);
  const [callMode, setCallMode] = useState<CallMode>("audio");
  const [callStatus, setCallStatus] = useState("جارٍ الاتصال...");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopCallRingtone();
      cleanupMediaAndCall();
    };
  }, []);

  const getAudioContext = (): AudioContext | null => {
    if (Platform.OS !== "web" || typeof window === "undefined") return null;
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playTone = (freq: number, durationMs: number, delaySec = 0) => {
    if (!ringEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const startAt = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationMs / 1000);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + durationMs / 1000 + 0.02);
    } catch {}
  };

  const playMessageChime = () => {
    playTone(740, 130, 0);
    playTone(988, 170, 0.14);
  };

  const playRingBurst = () => {
    playTone(587.33, 220, 0);
    playTone(783.99, 260, 0.24);
  };

  const startCallRingtone = () => {
    stopCallRingtone();
    if (!ringEnabled) return;
    playRingBurst();
    ringIntervalRef.current = setInterval(() => {
      playRingBurst();
    }, 1800);
  };

  const stopCallRingtone = () => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
  };

  const cleanupMediaAndCall = () => {
    stopCallRingtone();
    try {
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    } catch {}
  };

  const visiblePosts = useMemo(() => {
    return posts.filter((item) => {
      const matchFilter = filter === "all" ? true : item.kind === filter;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.author.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [posts, filter, query]);

  const addQuickPost = () => {
    const clean = draftPost.trim();
    if (!clean) return;
    setPosts((prev) => [
      {
        id: String(Date.now()),
        author: "أنت",
        timeAgo: "الآن",
        kind: "posts",
        body: clean,
        mediaLabel: "منشور جديد",
        likes: "1",
        comments: "0",
        reposts: "0",
      },
      ...prev,
    ]);
    setDraftPost("");
  };

  const startCall = async (name: string, mode: CallMode) => {
    cleanupMediaAndCall();
    setCallPeer(name);
    setCallMode(mode);
    setMuted(false);
    setCameraOff(mode === "audio");
    startCallRingtone();
    setCallStatus(
      mode === "video"
        ? "رنين مكالمة فيديو · تهيئة الكاميرا والصوت..."
        : "رنين مكالمة صوتية · تهيئة الميكروفون..."
    );

    if (
      Platform.OS === "web" &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === "video",
        });
        localStreamRef.current = stream;

        if (mode === "video" && localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          await localVideoRef.current.play().catch(() => {});
        }

        const pc = new RTCPeerConnection(ICE_SERVERS);
        pcRef.current = pc;

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        pc.ontrack = (event) => {
          const [remoteStream] = event.streams;
          if (remoteStream && remoteAudioRef.current) {
            stopCallRingtone();
            remoteAudioRef.current.srcObject = remoteStream;
            remoteAudioRef.current.play().catch(() => {});
          }
        };

        pc.oniceconnectionstatechange = () => {
          const st = pc.iceConnectionState;
          if (st === "connected" || st === "completed") {
            stopCallRingtone();
            setCallStatus("متصل عبر خادم الوسائط");
          } else if (st === "checking") {
            setCallStatus("رنين · جارٍ التحقق من المسار...");
          } else if (st === "failed" || st === "disconnected") {
            stopCallRingtone();
            setCallStatus("انقطع الاتصال أو تعذر الوصول للطرف الآخر");
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        setCallStatus(
          mode === "video"
            ? "رنين فيديو · بانتظار رد الطرف الآخر"
            : "رنين صوتي · بانتظار رد الطرف الآخر"
        );
      } catch {
        setCallStatus("رنين نشط · تعذر الوصول للميكروفون أو الكاميرا");
      }
    } else {
      setCallStatus(mode === "video" ? "رنين مكالمة فيديو" : "رنين مكالمة صوتية");
    }
  };

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = !next;
        });
      }
      return next;
    });
  };

  const toggleCamera = () => {
    setCameraOff((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.enabled = !next;
        });
      }
      return next;
    });
  };

  const endCall = () => {
    cleanupMediaAndCall();
    setCallPeer(null);
    setMuted(false);
    setCameraOff(false);
    setCallStatus("جارٍ الاتصال...");
  };

  const openChatThread = (thread: ChatThread) => {
    setOpenThread(thread);
    setSelectedMsgForDelete(null);
    setThreads((prev) =>
      prev.map((t) => (t.id === thread.id ? { ...t, unread: 0 } : t))
    );
    setMessagesByThread((prev) => ({
      ...prev,
      [thread.id]: (prev[thread.id] || []).map((m) =>
        m.mine ? { ...m, status: "read" } : m
      ),
    }));
  };

  const toggleMessageReceipt = (threadId: string, msgId: string) => {
    setMessagesByThread((prev) => ({
      ...prev,
      [threadId]: (prev[threadId] || []).map((m) => {
        if (m.id !== msgId || !m.mine) return m;
        return {
          ...m,
          status: m.status === "read" ? "delivered" : "read",
        };
      }),
    }));
  };

  const handleDeleteForMe = () => {
    if (!selectedMsgForDelete) return;
    const { threadId, msg } = selectedMsgForDelete;
    if (playingMsgId === msg.id) {
      audioPlayerRef.current?.pause();
      setPlayingMsgId(null);
    }
    setMessagesByThread((prev) => {
      const nextList = (prev[threadId] || []).filter((m) => m.id !== msg.id);
      const lastItem = nextList[nextList.length - 1];
      setThreads((tPrev) =>
        tPrev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                lastMessage: lastItem
                  ? lastItem.kind === "deleted"
                    ? "تم حذف رسالة"
                    : lastItem.kind === "audio"
                    ? `🎤 ${lastItem.text}`
                    : lastItem.text
                  : "لا توجد رسائل",
              }
            : t
        )
      );
      return {
        ...prev,
        [threadId]: nextList,
      };
    });
    setSelectedMsgForDelete(null);
  };

  const handleDeleteForEveryone = () => {
    if (!selectedMsgForDelete) return;
    const { threadId, msg } = selectedMsgForDelete;
    if (playingMsgId === msg.id) {
      audioPlayerRef.current?.pause();
      setPlayingMsgId(null);
    }
    setMessagesByThread((prev) => {
      const nextList = (prev[threadId] || []).map((m) =>
        m.id === msg.id
          ? {
              ...m,
              kind: "deleted" as const,
              text: "تم حذف هذه الرسالة",
              audioUrl: undefined,
            }
          : m
      );
      const lastItem = nextList[nextList.length - 1];
      if (lastItem && lastItem.id === msg.id) {
        setThreads((tPrev) =>
          tPrev.map((t) =>
            t.id === threadId
              ? { ...t, lastMessage: "🚫 تم حذف هذه الرسالة", time: "الآن" }
              : t
          )
        );
      }
      return {
        ...prev,
        [threadId]: nextList,
      };
    });
    setSelectedMsgForDelete(null);
  };

  const appendMessageToThread = (threadId: string, msg: ChatMsg, previewText: string) => {
    playMessageChime();
    setMessagesByThread((prev) => ({
      ...prev,
      [threadId]: [...(prev[threadId] || []), msg],
    }));
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, lastMessage: previewText, time: "الآن" } : t
      )
    );
  };

  const sendChatText = () => {
    if (!openThread) return;
    const clean = chatInput.trim();
    if (!clean) return;
    appendMessageToThread(
      openThread.id,
      {
        id: String(Date.now()),
        kind: "text",
        text: clean,
        mine: true,
        time: "الآن",
        status: "delivered",
      },
      clean
    );
    setChatInput("");
  };

  const finalizeRecording = async (threadId: string, dur: number, audioUrl?: string) => {
    const safeDur = Math.max(1, dur);
    appendMessageToThread(
      threadId,
      {
        id: String(Date.now()),
        kind: "audio",
        text: `تسجيل صوتي (${safeDur}ث)`,
        audioUrl,
        durationSec: safeDur,
        mine: true,
        time: "الآن",
        status: "delivered",
      },
      `🎤 تسجيل صوتي (${safeDur}ث)`
    );
  };

  const toggleVoiceRecord = async () => {
    if (!openThread) return;
    const currentThreadId = openThread.id;

    if (!isRecording) {
      setIsRecording(true);
      setRecordSeconds(1);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      if (
        Platform.OS === "web" &&
        typeof navigator !== "undefined" &&
        navigator.mediaDevices?.getUserMedia &&
        typeof MediaRecorder !== "undefined"
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioChunksRef.current = [];
          const mr = new MediaRecorder(stream);
          recorderRef.current = mr;

          mr.ondataavailable = (ev: BlobEvent) => {
            if (ev.data && ev.data.size > 0) {
              audioChunksRef.current.push(ev.data);
            }
          };

          mr.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            const blob = new Blob(audioChunksRef.current, {
              type: mr.mimeType || "audio/webm",
            });
            const url = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
            finalizeRecording(currentThreadId, recordSeconds, url);
          };

          mr.start();
        } catch {}
      }
    } else {
      const dur = Math.max(1, recordSeconds);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setRecordSeconds(0);

      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
          recorderRef.current = null;
          return;
        } catch {}
      }

      finalizeRecording(currentThreadId, dur);
    }
  };

  const togglePlayAudio = (msg: ChatMsg) => {
    if (msg.kind === "deleted") return;
    if (!msg.audioUrl || typeof Audio === "undefined") {
      setPlayingMsgId((prev) => (prev === msg.id ? null : msg.id));
      return;
    }

    if (playingMsgId === msg.id) {
      audioPlayerRef.current?.pause();
      setPlayingMsgId(null);
      return;
    }

    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio();
    }
    const player = audioPlayerRef.current;
    player.pause();
    player.src = msg.audioUrl;
    player.onended = () => setPlayingMsgId(null);
    player.play().catch(() => {});
    setPlayingMsgId(msg.id);
  };

  const activeMessages = openThread ? messagesByThread[openThread.id] || [] : [];

  return (
    <SafeAreaView style={styles.screen}>
      {!openThread && (
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => {
              playMessageChime();
              setActiveTab("chats");
            }}
          >
            <Text style={styles.bellIcon}>🔔</Text>
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>3</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.brandCenter}>
            <View style={styles.brandLogoBox}>
              <Text style={styles.brandLogoLetter}>A</Text>
            </View>
            <Text style={styles.brandTitle}>
              {activeTab === "chats" ? "المحادثات" : "الرئيسية"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.profileChip}
            onPress={() => setActiveTab("profile")}
          >
            <View style={styles.miniAvatar}>
              <Text style={styles.miniAvatarText}>G</Text>
            </View>
            <Text style={styles.chevronText}>⌄</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === "home" && (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesRow}
          >
            <TouchableOpacity
              style={styles.addStoryCard}
              onPress={() => setActiveTab("create")}
            >
              <View style={styles.addStoryPlusCircle}>
                <Text style={styles.addStoryPlus}>+</Text>
              </View>
              <Text style={styles.addStoryText}>إضافة{"\n"}قصة</Text>
            </TouchableOpacity>

            {STORIES.map((st) => (
              <TouchableOpacity
                key={st.id}
                style={styles.storyItem}
                onPress={() => startCall(st.name, "audio")}
              >
                <View
                  style={[styles.storyRing, { borderColor: st.ringColor }]}
                >
                  <View style={styles.storyInner}>
                    <Text style={styles.storyInnerText}>{st.badge}</Text>
                  </View>
                </View>
                <Text style={styles.storyName}>{st.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.composerCard}>
            <View style={styles.composerAvatar}>
              <Text style={styles.composerAvatarText}>G</Text>
            </View>
            <TextInput
              style={styles.composerInput}
              value={draftPost}
              onChangeText={setDraftPost}
              placeholder="ماذا يدور في بالك؟"
              placeholderTextColor="#9ca3af"
              textAlign="right"
              onSubmitEditing={addQuickPost}
            />
            <View style={styles.composerIcons}>
              <TouchableOpacity
                style={styles.iconPill}
                onPress={() => setFilter("photos")}
              >
                <Text style={styles.iconPillText}>🖼️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconPill}
                onPress={() => setFilter("videos")}
              >
                <Text style={styles.iconPillText}>🎬</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconPill} onPress={addQuickPost}>
                <Text style={styles.iconPillText}>✏️</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.filterBar}>
            {(
              [
                { key: "all", label: "الكل", icon: "" },
                { key: "photos", label: "الصور", icon: "🖼️ " },
                { key: "videos", label: "الفيديوهات", icon: "▶️ " },
                { key: "posts", label: "المنشورات", icon: "📄 " },
              ] as { key: FilterKey; label: string; icon: string }[]
            ).map((tab) => {
              const selected = filter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.filterTab,
                    selected && styles.filterTabActive,
                  ]}
                  onPress={() => setFilter(tab.key)}
                >
                  <Text
                    style={[
                      styles.filterTabText,
                      selected && styles.filterTabTextActive,
                    ]}
                  >
                    {tab.icon}
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {visiblePosts.map((post) => (
            <View key={post.id} style={styles.postCard}>
              <View style={styles.postHeader}>
                <TouchableOpacity onPress={() => startCall(post.author, "audio")}>
                  <Text style={styles.moreDots}>•••</Text>
                </TouchableOpacity>

                <View style={styles.postAuthorCol}>
                  <View style={styles.authorNameRow}>
                    <Text style={styles.verifiedBadge}>✓</Text>
                    <Text style={styles.postAuthor}>{post.author}</Text>
                  </View>
                  <Text style={styles.postMeta}>{post.timeAgo} · 🌐</Text>
                </View>

                <View style={styles.postAvatar}>
                  <Text style={styles.postAvatarText}>
                    {(post.author.trim()[0] || "U").toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.postBody}>{post.body}</Text>

              {post.kind !== "posts" && (
                <View style={styles.mediaBox}>
                  <Text style={styles.mediaBoxText}>{post.mediaLabel}</Text>
                </View>
              )}

              <View style={styles.postFooter}>
                <View style={styles.statGroup}>
                  <Text style={styles.statText}>🔖</Text>
                  <Text style={styles.statText}>➤</Text>
                </View>

                <View style={styles.statGroup}>
                  <Text style={styles.statText}>🔁 {post.reposts}</Text>
                  <Text style={styles.statText}>💬 {post.comments}</Text>
                  <Text style={styles.likeStat}>♥ {post.likes}</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {activeTab === "search" && (
        <View style={styles.panelBox}>
          <TextInput
            style={styles.searchBoxInput}
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث في المنشورات أو الأشخاص..."
            placeholderTextColor="#9ca3af"
            textAlign="right"
          />
          <Text style={styles.panelHint}>
            النتائج المطابقة: {visiblePosts.length}
          </Text>
        </View>
      )}

      {activeTab === "create" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>إنشاء منشور جديد</Text>
          <TextInput
            style={styles.searchBoxInput}
            value={draftPost}
            onChangeText={setDraftPost}
            placeholder="اكتب منشورك هنا..."
            placeholderTextColor="#9ca3af"
            textAlign="right"
          />
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => {
              addQuickPost();
              setActiveTab("home");
            }}
          >
            <Text style={styles.primaryActionText}>نشر الآن</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === "chats" && !openThread && (
        <View style={styles.panelBox}>
          <FlatList
            data={threads}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: 10, paddingBottom: 88 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.threadCard}
                onPress={() => openChatThread(item)}
              >
                <View style={styles.threadActions}>
                  <TouchableOpacity
                    style={styles.miniCallBtn}
                    onPress={() => startCall(item.name, "audio")}
                  >
                    <Text style={styles.miniCallText}>📞</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.miniVideoBtn}
                    onPress={() => startCall(item.name, "video")}
                  >
                    <Text style={styles.miniCallText}>📹</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.threadInfo}>
                  <View style={styles.threadTopRow}>
                    <Text style={styles.threadTime}>{item.time}</Text>
                    <Text style={styles.threadName}>{item.name}</Text>
                  </View>
                  <Text style={styles.threadLast} numberOfLines={1}>
                    {item.lastMessage}
                  </Text>
                </View>

                <View style={styles.threadAvatar}>
                  <Text style={styles.threadAvatarText}>
                    {(item.name.trim()[0] || "U").toUpperCase()}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {activeTab === "chats" && openThread && (
        <View style={styles.chatRoom}>
          <View style={styles.chatRoomHeader}>
            <TouchableOpacity
              style={styles.backChip}
              onPress={() => {
                if (timerRef.current) {
                  clearInterval(timerRef.current);
                  timerRef.current = null;
                }
                setIsRecording(false);
                setRecordSeconds(0);
                setSelectedMsgForDelete(null);
                setOpenThread(null);
              }}
            >
              <Text style={styles.backChipText}>رجوع</Text>
            </TouchableOpacity>

            <View style={styles.chatRoomPeer}>
              <Text style={styles.chatRoomName}>{openThread.name}</Text>
              <Text style={styles.chatRoomSub}>
                {openThread.handle} · اضغط مطولاً على الرسالة للحذف
              </Text>
            </View>

            <View style={styles.roomCallBtns}>
              <TouchableOpacity
                style={styles.roomAudioBtn}
                onPress={() => startCall(openThread.name, "audio")}
              >
                <Text style={styles.roomBtnText}>📞 صوت</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.roomVideoBtn}
                onPress={() => startCall(openThread.name, "video")}
              >
                <Text style={styles.roomBtnText}>📹 فيديو</Text>
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={activeMessages}
            keyExtractor={(m) => m.id}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
            renderItem={({ item }) => {
              const isPlaying = playingMsgId === item.id;
              const isRead = item.status === "read";
              const isDeleted = item.kind === "deleted";
              const isTargeted = selectedMsgForDelete?.msg.id === item.id;

              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  delayLongPress={320}
                  onLongPress={() =>
                    setSelectedMsgForDelete({ threadId: openThread.id, msg: item })
                  }
                  style={[
                    styles.msgBubble,
                    item.mine ? styles.msgMine : styles.msgTheirs,
                    isDeleted && styles.msgDeletedBubble,
                    isTargeted && styles.msgSelectedRing,
                  ]}
                >
                  {isDeleted ? (
                    <Text style={styles.msgDeletedText}>🚫 تم حذف هذه الرسالة</Text>
                  ) : item.kind === "audio" ? (
                    <TouchableOpacity
                      style={styles.audioRow}
                      onPress={() => togglePlayAudio(item)}
                      onLongPress={() =>
                        setSelectedMsgForDelete({ threadId: openThread.id, msg: item })
                      }
                    >
                      <Text style={styles.audioPlayBtn}>
                        {isPlaying ? "⏸ إيقاف" : "▶ تشغيل"}
                      </Text>
                      <Text style={styles.msgText}>🎤 {item.text}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.msgText}>{item.text}</Text>
                  )}

                  <View style={styles.msgMetaRow}>
                    <Text style={styles.msgTime}>{item.time}</Text>
                    {item.mine && !isDeleted && (
                      <TouchableOpacity
                        onPress={() => toggleMessageReceipt(openThread.id, item.id)}
                      >
                        <Text
                          style={[
                            styles.checkMark,
                            isRead ? styles.checkRead : styles.checkDelivered,
                          ]}
                        >
                          {isRead ? "✓✓" : "✓"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }}
          />

          {selectedMsgForDelete && (
            <View style={styles.deleteSheet}>
              <Text style={styles.deleteSheetTitle}>
                حذف الرسالة: «{selectedMsgForDelete.msg.text}»
              </Text>
              <View style={styles.deleteActionsRow}>
                <TouchableOpacity
                  style={styles.deleteForMeBtn}
                  onPress={handleDeleteForMe}
                >
                  <Text style={styles.deleteBtnText}>حذف لدي</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteForAllBtn}
                  onPress={handleDeleteForEveryone}
                >
                  <Text style={styles.deleteBtnText}>حذف لدى الجميع</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelDeleteBtn}
                  onPress={() => setSelectedMsgForDelete(null)}
                >
                  <Text style={styles.cancelDeleteText}>إلغاء</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.chatComposer}>
            <TouchableOpacity
              style={[
                styles.recordBtn,
                isRecording && styles.recordBtnActive,
              ]}
              onPress={toggleVoiceRecord}
            >
              <Text style={styles.recordBtnText}>
                {isRecording ? `⏹ إرسال (${recordSeconds}ث)` : "🎤 تسجيل"}
              </Text>
            </TouchableOpacity>

            <TextInput
              style={styles.chatInput}
              value={chatInput}
              onChangeText={setChatInput}
              placeholder="اكتب رسالة..."
              placeholderTextColor="#9ca3af"
              textAlign="right"
              onSubmitEditing={sendChatText}
            />

            <TouchableOpacity style={styles.sendChatBtn} onPress={sendChatText}>
              <Text style={styles.sendChatText}>إرسال</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTab === "profile" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>ملفي الشخصي</Text>
          <TouchableOpacity
            style={styles.primaryActionBtn}
            onPress={() => {
              const next = !ringEnabled;
              setRingEnabled(next);
              if (next) playMessageChime();
              else stopCallRingtone();
            }}
          >
            <Text style={styles.primaryActionText}>
              {ringEnabled
                ? "🔔 رنين الرسائل والمكالمات: مفعّل"
                : "🔕 رنين الرسائل والمكالمات: مكتوم"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {!openThread && (
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab("home")}
          >
            <Text
              style={[
                styles.navIcon,
                activeTab === "home" && styles.navIconActive,
              ]}
            >
              🏠
            </Text>
            <Text
              style={[
                styles.navLabel,
                activeTab === "home" && styles.navLabelActive,
              ]}
            >
              الرئيسية
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab("search")}
          >
            <Text
              style={[
                styles.navIcon,
                activeTab === "search" && styles.navIconActive,
              ]}
            >
              🔍
            </Text>
            <Text
              style={[
                styles.navLabel,
                activeTab === "search" && styles.navLabelActive,
              ]}
            >
              بحث
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.centerPlusBtn}
            onPress={() => setActiveTab("create")}
          >
            <Text style={styles.centerPlusText}>+</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab("chats")}
          >
            <View>
              <Text
                style={[
                  styles.navIcon,
                  activeTab === "chats" && styles.navIconActive,
                ]}
              >
                💬
              </Text>
              <View style={styles.chatBadge}>
                <Text style={styles.chatBadgeText}>5</Text>
              </View>
            </View>
            <Text
              style={[
                styles.navLabel,
                activeTab === "chats" && styles.navLabelActive,
              ]}
            >
              المحادثات
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab("profile")}
          >
            <Text
              style={[
                styles.navIcon,
                activeTab === "profile" && styles.navIconActive,
              ]}
            >
              👤
            </Text>
            <Text
              style={[
                styles.navLabel,
                activeTab === "profile" && styles.navLabelActive,
              ]}
            >
              ملفي
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {callPeer && (
        <CallPortal>
          <View style={styles.callScreen}>
            <View style={styles.callTop}>
              <Text style={styles.callName}>{callPeer}</Text>
              <Text style={styles.callStatus}>{callStatus}</Text>
            </View>

            {callMode === "video" ? (
              <View style={styles.videoStage}>
                {Platform.OS === "web" ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: 20,
                      objectFit: "cover",
                      display: cameraOff ? "none" : "block",
                    }}
                  />
                ) : null}
                {cameraOff && (
                  <Text style={styles.videoStageText}>الكاميرا متوقفة</Text>
                )}
              </View>
            ) : (
              <View style={styles.callAvatar}>
                <Text style={styles.callAvatarLetter}>
                  {(callPeer.trim()[0] || "U").toUpperCase()}
                </Text>
              </View>
            )}

            {Platform.OS === "web" ? (
              <audio ref={remoteAudioRef} autoPlay />
            ) : null}

            <View style={styles.callBar}>
              <TouchableOpacity
                style={[styles.callBtn, muted && styles.callBtnActive]}
                onPress={toggleMute}
              >
                <Text
                  style={[
                    styles.callBtnText,
                    muted && styles.callBtnTextActive,
                  ]}
                >
                  {muted ? "إلغاء الكتم" : "كتم"}
                </Text>
              </TouchableOpacity>

              {callMode === "video" && (
                <TouchableOpacity
                  style={[styles.callBtn, cameraOff && styles.callBtnActive]}
                  onPress={toggleCamera}
                >
                  <Text
                    style={[
                      styles.callBtnText,
                      cameraOff && styles.callBtnTextActive,
                    ]}
                  >
                    {cameraOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.callEndBtn} onPress={endCall}>
                <Text style={styles.callEndText}>إنهاء</Text>
              </TouchableOpacity>
            </View>
          </View>
        </CallPortal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: "100dvh" as any,
    maxHeight: "100dvh" as any,
    backgroundColor: "#080614",
    overflow: "hidden" as any,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#080614",
    borderBottomWidth: 1,
    borderBottomColor: "#1a1530",
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#141026",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  bellIcon: {
    fontSize: 18,
  },
  notifBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  notifBadgeText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
  },
  brandCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandLogoBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  brandLogoLetter: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
  },
  brandTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
  },
  profileChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  miniAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#312e81",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#818cf8",
  },
  miniAvatarText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 14,
  },
  chevronText: {
    color: "#cbd5e1",
    fontSize: 14,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 96,
    gap: 12,
  },
  storiesRow: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 12,
  },
  addStoryCard: {
    width: 82,
    height: 122,
    borderRadius: 18,
    backgroundColor: "#251c5c",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    gap: 8,
  },
  addStoryPlusCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  addStoryPlus: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 22,
  },
  addStoryText: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  storyItem: {
    alignItems: "center",
    width: 74,
    gap: 6,
  },
  storyRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2.5,
    padding: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  storyInner: {
    flex: 1,
    width: "100%",
    borderRadius: 32,
    backgroundColor: "#1d1838",
    alignItems: "center",
    justifyContent: "center",
  },
  storyInnerText: {
    color: "#e2e8f0",
    fontSize: 11,
    fontWeight: "700",
  },
  storyName: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
  composerCard: {
    marginHorizontal: 14,
    backgroundColor: "#120e24",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#241d42",
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  composerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#3730a3",
    alignItems: "center",
    justifyContent: "center",
  },
  composerAvatarText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 14,
  },
  composerInput: {
    flex: 1,
    color: "#f8fafc",
    fontSize: 14,
    paddingVertical: 6,
  },
  composerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconPill: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  iconPillText: {
    fontSize: 15,
  },
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    gap: 6,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#120e24",
  },
  filterTabActive: {
    backgroundColor: "#7c3aed",
  },
  filterTabText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  filterTabTextActive: {
    color: "#ffffff",
  },
  postCard: {
    marginHorizontal: 14,
    backgroundColor: "#110d22",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#211a3d",
    padding: 14,
    gap: 10,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  moreDots: {
    color: "#94a3b8",
    fontSize: 16,
    fontWeight: "700",
  },
  postAuthorCol: {
    flex: 1,
    alignItems: "flex-end",
  },
  authorNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  verifiedBadge: {
    color: "#38bdf8",
    fontSize: 12,
    fontWeight: "900",
  },
  postAuthor: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  postMeta: {
    color: "#94a3b8",
    fontSize: 11,
    marginTop: 2,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#2e2559",
    alignItems: "center",
    justifyContent: "center",
  },
  postAvatarText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 15,
  },
  postBody: {
    color: "#f1f5f9",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "right",
  },
  mediaBox: {
    height: 150,
    borderRadius: 16,
    backgroundColor: "#1c1538",
    borderWidth: 1,
    borderColor: "#2d2357",
    alignItems: "center",
    justifyContent: "center",
  },
  mediaBoxText: {
    color: "#c4b5fd",
    fontSize: 14,
    fontWeight: "700",
  },
  postFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  statGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  likeStat: {
    color: "#f43f5e",
    fontSize: 12,
    fontWeight: "700",
  },
  panelBox: {
    flex: 1,
    padding: 16,
    gap: 14,
  },
  panelHeading: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
  },
  panelHint: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "right",
  },
  searchBoxInput: {
    backgroundColor: "#141026",
    color: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#28204a",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  primaryActionBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryActionText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 14,
  },
  threadCard: {
    backgroundColor: "#120e24",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#221a42",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  threadActions: {
    flexDirection: "row",
    gap: 6,
  },
  miniCallBtn: {
    backgroundColor: "#1e1640",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  miniVideoBtn: {
    backgroundColor: "#4c1d95",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  miniCallText: {
    fontSize: 14,
  },
  threadInfo: {
    flex: 1,
  },
  threadTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  threadName: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  threadTime: {
    color: "#94a3b8",
    fontSize: 11,
  },
  threadLast: {
    color: "#a78bfa",
    fontSize: 13,
    textAlign: "right",
  },
  threadAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#2e2559",
    alignItems: "center",
    justifyContent: "center",
  },
  threadAvatarText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 16,
  },
  chatRoom: {
    flex: 1,
    backgroundColor: "#080614",
  },
  chatRoomHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#110d22",
    borderBottomWidth: 1,
    borderBottomColor: "#211a3d",
    gap: 8,
  },
  backChip: {
    backgroundColor: "#211a3d",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  backChipText: {
    color: "#f8fafc",
    fontWeight: "700",
    fontSize: 12,
  },
  chatRoomPeer: {
    flex: 1,
    alignItems: "flex-end",
  },
  chatRoomName: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  chatRoomSub: {
    color: "#94a3b8",
    fontSize: 11,
  },
  roomCallBtns: {
    flexDirection: "row",
    gap: 6,
  },
  roomAudioBtn: {
    backgroundColor: "#1e1640",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
  },
  roomVideoBtn: {
    backgroundColor: "#7c3aed",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
  },
  roomBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 14,
    gap: 10,
  },
  msgBubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 6,
  },
  msgMine: {
    alignSelf: "flex-end",
    backgroundColor: "#5b21b6",
  },
  msgTheirs: {
    alignSelf: "flex-start",
    backgroundColor: "#16112c",
    borderWidth: 1,
    borderColor: "#261e47",
  },
  msgDeletedBubble: {
    backgroundColor: "#141026",
    borderWidth: 1,
    borderStyle: "dashed" as any,
    borderColor: "#3b2f6b",
  },
  msgSelectedRing: {
    borderWidth: 2,
    borderColor: "#f43f5e",
  },
  msgDeletedText: {
    color: "#94a3b8",
    fontSize: 13,
    fontStyle: "italic",
    textAlign: "right",
  },
  audioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  audioPlayBtn: {
    backgroundColor: "rgba(255,255,255,0.16)",
    color: "#ffffff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 11,
    fontWeight: "800",
  },
  msgText: {
    color: "#ffffff",
    fontSize: 14,
    textAlign: "right",
  },
  msgMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 6,
  },
  msgTime: {
    color: "#cbd5e1",
    fontSize: 10,
  },
  checkMark: {
    fontSize: 12,
    fontWeight: "900",
  },
  checkDelivered: {
    color: "#cbd5e1",
  },
  checkRead: {
    color: "#38bdf8",
  },
  deleteSheet: {
    backgroundColor: "#141026",
    borderTopWidth: 1,
    borderTopColor: "#2c2254",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  deleteSheetTitle: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  deleteActionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 8,
  },
  deleteForMeBtn: {
    backgroundColor: "#334155",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  deleteForAllBtn: {
    backgroundColor: "#dc2626",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  deleteBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  cancelDeleteBtn: {
    backgroundColor: "#1e173b",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  cancelDeleteText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  chatComposer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 8,
    backgroundColor: "#110d22",
    borderTopWidth: 1,
    borderTopColor: "#211a3d",
  },
  recordBtn: {
    backgroundColor: "#251c5c",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
  },
  recordBtnActive: {
    backgroundColor: "#dc2626",
  },
  recordBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#191333",
    color: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendChatBtn: {
    backgroundColor: "#7c3aed",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  sendChatText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  bottomNav: {
    position: (Platform.OS === "web" ? "fixed" : "relative") as any,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#0b081a",
    borderTopWidth: 1,
    borderTopColor: "#1d1638",
    paddingVertical: 8,
    paddingHorizontal: 8,
    zIndex: 50,
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minWidth: 52,
  },
  navIcon: {
    fontSize: 18,
    opacity: 0.65,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  navLabelActive: {
    color: "#a78bfa",
    fontWeight: "800",
  },
  centerPlusBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#6d28d9",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -12,
  },
  centerPlusText: {
    color: "#ffffff",
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 28,
  },
  chatBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  chatBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
  },
  callScreen: {
    flex: 1,
    backgroundColor: "#0c091a",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 54,
    paddingHorizontal: 20,
  },
  callTop: {
    alignItems: "center",
    gap: 6,
  },
  callName: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
  },
  callStatus: {
    color: "#a78bfa",
    fontSize: 14,
  },
  videoStage: {
    width: "100%",
    height: 240,
    borderRadius: 24,
    backgroundColor: "#181230",
    borderWidth: 1,
    borderColor: "#312463",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    overflow: "hidden",
  },
  videoStageText: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  callAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#251c5c",
    alignItems: "center",
    justifyContent: "center",
  },
  callAvatarLetter: {
    color: "#ffffff",
    fontSize: 44,
    fontWeight: "800",
  },
  callBar: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    width: "100%",
    backgroundColor: "#17122e",
    borderRadius: 28,
    paddingVertical: 14,
    gap: 8,
  },
  callBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: "#28204a",
  },
  callBtnActive: {
    backgroundColor: "#ffffff",
  },
  callBtnText: {
    color: "#f8fafc",
    fontWeight: "700",
    fontSize: 13,
  },
  callBtnTextActive: {
    color: "#0c091a",
  },
  callEndBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: "#ef4444",
  },
  callEndText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 13,
  },
});
