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
import { CallMode, ChatMsg, ChatThread, FilterKey, FriendProfile, PostItem, TabKey } from "./types";
import { INITIAL_FRIENDS, INITIAL_POSTS, INITIAL_THREADS, STORIES, sanitizeNameOnly } from "./socialData";
import { FriendProfileView } from "./FriendProfileView";
import { ChatRoomView } from "./ChatRoomView";
import { CallOverlayView } from "./CallOverlayView";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [friendQuery, setFriendQuery] = useState("");
  const [friends, setFriends] = useState<FriendProfile[]>(INITIAL_FRIENDS);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [draftPost, setDraftPost] = useState("");
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [ringEnabled, setRingEnabled] = useState(true);

  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [openThread, setOpenThread] = useState<ChatThread | null>(null);
  const [messagesByThread, setMessagesByThread] = useState<Record<string, ChatMsg[]>>({
    c1: [
      { id: "m1", kind: "text", text: "هلا", mine: false, time: "12:40" },
      { id: "m2", kind: "text", text: "هلا بك", mine: true, time: "12:41", status: "read" },
    ],
    c2: [
      { id: "m3", kind: "text", text: "جاهزين للمكالمة الصوتية والفيديو", mine: false, time: "12:20" },
      { id: "m4", kind: "text", text: "تم استلام رسالتك", mine: true, time: "12:22", status: "delivered" },
    ],
  });

  const [callPeer, setCallPeer] = useState<string | null>(null);
  const [callMode, setCallMode] = useState<CallMode>("audio");
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const playTone = (freq: number, durationMs: number, delaySec = 0) => {
    if (!ringEnabled || Platform.OS !== "web" || typeof window === "undefined") return;
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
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

  const playChime = () => {
    playTone(740, 130, 0);
    playTone(988, 170, 0.14);
  };

  const selectedFriend = useMemo(
    () => (selectedFriendId ? friends.find((f) => f.id === selectedFriendId) || null : null),
    [friends, selectedFriendId]
  );

  const openFriendByName = (rawName: string) => {
    const clean = sanitizeNameOnly(rawName);
    const found = friends.find((f) => sanitizeNameOnly(f.name) === clean);
    if (found) {
      setSelectedFriendId(found.id);
      return;
    }
    const created: FriendProfile = {
      id: `custom-${clean}`,
      name: clean,
      bio: "عضو في التطبيق · مشاركات وتفاعلات مستمرة",
      statusText: "متصل الآن",
      postsCount: 12,
      friendsCount: 85,
      friendsList: ["أحمد الشمري", "سارة العتيبي"],
    };
    setFriends((prev) => [...prev, created]);
    setSelectedFriendId(created.id);
  };

  const filteredFriends = useMemo(() => {
    const q = friendQuery.trim().toLowerCase();
    const list = friends.map((f) => ({ ...f, name: sanitizeNameOnly(f.name) }));
    return q ? list.filter((f) => f.name.toLowerCase().includes(q)) : list;
  }, [friends, friendQuery]);

  const visiblePosts = useMemo(
    () => posts.filter((item) => (filter === "all" ? true : item.kind === filter)),
    [posts, filter]
  );

  const addQuickPost = () => {
    const clean = draftPost.trim();
    if (!clean) return;
    setPosts((prev) => [
      { id: String(Date.now()), author: "أنت", timeAgo: "الآن", kind: "posts", body: clean, mediaLabel: "منشور جديد", likes: "1", comments: "0", reposts: "0" },
      ...prev,
    ]);
    setDraftPost("");
  };

  const openChatThread = (t: ChatThread) => {
    setSelectedFriendId(null);
    setOpenThread(t);
    setActiveTab("chats");
    setThreads((prev) => prev.map((x) => (x.id === t.id ? { ...x, unread: 0 } : x)));
    setMessagesByThread((prev) => ({
      ...prev,
      [t.id]: (prev[t.id] || []).map((m) => (m.mine ? { ...m, status: "read" } : m)),
    }));
  };

  const openChatWithFriend = (name: string) => {
    const clean = sanitizeNameOnly(name);
    const existing = threads.find((t) => t.name === clean);
    if (existing) return openChatThread(existing);
    const created: ChatThread = { id: `c-${Date.now()}`, name: clean, lastMessage: "بدء محادثة جديدة", time: "الآن", unread: 0 };
    setThreads((prev) => [created, ...prev]);
    setMessagesByThread((prev) => ({ ...prev, [created.id]: [] }));
    openChatThread(created);
  };

  const appendMessage = (threadId: string, msg: ChatMsg, previewText: string) => {
    playChime();
    setMessagesByThread((prev) => ({ ...prev, [threadId]: [...(prev[threadId] || []), msg] }));
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, lastMessage: previewText, time: "الآن" } : t)));
  };

  const deleteForMe = (threadId: string, msg: ChatMsg) => {
    setMessagesByThread((prev) => {
      const nextList = (prev[threadId] || []).filter((m) => m.id !== msg.id);
      const last = nextList[nextList.length - 1];
      setThreads((tp) =>
        tp.map((t) =>
          t.id === threadId
            ? { ...t, lastMessage: last ? (last.kind === "deleted" ? "تم حذف رسالة" : last.kind === "audio" ? `🎤 ${last.text}` : last.text) : "لا توجد رسائل" }
            : t
        )
      );
      return { ...prev, [threadId]: nextList };
    });
  };

  const deleteForEveryone = (threadId: string, msg: ChatMsg) => {
    setMessagesByThread((prev) => {
      const nextList = (prev[threadId] || []).map((m) =>
        m.id === msg.id ? { ...m, kind: "deleted" as const, text: "تم حذف هذه الرسالة", audioUrl: undefined } : m
      );
      const last = nextList[nextList.length - 1];
      if (last?.id === msg.id) {
        setThreads((tp) => tp.map((t) => (t.id === threadId ? { ...t, lastMessage: "🚫 تم حذف هذه الرسالة", time: "الآن" } : t)));
      }
      return { ...prev, [threadId]: nextList };
    });
  };

  const toggleReceipt = (threadId: string, msgId: string) => {
    setMessagesByThread((prev) => ({
      ...prev,
      [threadId]: (prev[threadId] || []).map((m) =>
        m.id === msgId && m.mine ? { ...m, status: m.status === "read" ? "delivered" : "read" } : m
      ),
    }));
  };

  const beginCall = (name: string, mode: CallMode) => {
    setCallPeer(sanitizeNameOnly(name));
    setCallMode(mode);
  };

  return (
    <SafeAreaView style={styles.screen}>
      {!openThread && (
        <View style={styles.topHeader}>
          <TouchableOpacity style={styles.bellBtn} onPress={() => { playChime(); setSelectedFriendId(null); setActiveTab("chats"); }}>
            <Text style={styles.bellIcon}>🔔</Text>
            <View style={styles.notifBadge}><Text style={styles.notifBadgeText}>3</Text></View>
          </TouchableOpacity>

          <View style={styles.brandCenter}>
            <View style={styles.brandLogoBox}><Text style={styles.brandLogoLetter}>A</Text></View>
            <Text style={styles.brandTitle}>
              {selectedFriend ? selectedFriend.name : activeTab === "chats" ? "المحادثات" : activeTab === "search" ? "البحث عن الأصدقاء" : "الرئيسية"}
            </Text>
          </View>

          <TouchableOpacity style={styles.profileChip} onPress={() => { setSelectedFriendId(null); setActiveTab("profile"); }}>
            <View style={styles.miniAvatar}><Text style={styles.miniAvatarText}>G</Text></View>
            <Text style={styles.chevronText}>⌄</Text>
          </TouchableOpacity>
        </View>
      )}

      {!openThread && selectedFriend && (
        <FriendProfileView
          friend={selectedFriend}
          isAdded={!!addedIds[selectedFriend.id]}
          onToggleAddFriend={(id) => setAddedIds((p) => ({ ...p, [id]: !p[id] }))}
          onBack={() => setSelectedFriendId(null)}
          onSelectFriendByName={openFriendByName}
          onOpenChat={openChatWithFriend}
          onStartCall={beginCall}
        />
      )}

      {!selectedFriend && activeTab === "home" && (
        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storiesRow}>
            <TouchableOpacity style={styles.addStoryCard} onPress={() => setActiveTab("create")}>
              <View style={styles.addStoryPlusCircle}><Text style={styles.addStoryPlus}>+</Text></View>
              <Text style={styles.addStoryText}>إضافة{"\n"}قصة</Text>
            </TouchableOpacity>
            {STORIES.map((st) => (
              <TouchableOpacity key={st.id} style={styles.storyItem} onPress={() => openFriendByName(st.name)}>
                <View style={[styles.storyRing, { borderColor: st.ringColor }]}>
                  <View style={styles.storyInner}><Text style={styles.storyInnerText}>{st.badge}</Text></View>
                </View>
                <Text style={styles.storyName}>{st.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.composerCard}>
            <View style={styles.composerAvatar}><Text style={styles.composerAvatarText}>G</Text></View>
            <TextInput style={styles.composerInput} value={draftPost} onChangeText={setDraftPost} placeholder="ماذا يدور في بالك؟" placeholderTextColor="#9ca3af" textAlign="right" onSubmitEditing={addQuickPost} />
            <View style={styles.composerIcons}>
              <TouchableOpacity style={styles.iconPill} onPress={() => setFilter("photos")}><Text style={styles.iconPillText}>🖼️</Text></TouchableOpacity>
              <TouchableOpacity style={styles.iconPill} onPress={() => setFilter("videos")}><Text style={styles.iconPillText}>🎬</Text></TouchableOpacity>
              <TouchableOpacity style={styles.iconPill} onPress={addQuickPost}><Text style={styles.iconPillText}>✏️</Text></TouchableOpacity>
            </View>
          </View>

          <View style={styles.filterBar}>
            {([
              { key: "all", label: "الكل", icon: "" },
              { key: "photos", label: "الصور", icon: "🖼️ " },
              { key: "videos", label: "الفيديوهات", icon: "▶️ " },
              { key: "posts", label: "المنشورات", icon: "📄 " },
            ] as { key: FilterKey; label: string; icon: string }[]).map((tab) => (
              <TouchableOpacity key={tab.key} style={[styles.filterTab, filter === tab.key && styles.filterTabActive]} onPress={() => setFilter(tab.key)}>
                <Text style={[styles.filterTabText, filter === tab.key && styles.filterTabTextActive]}>{tab.icon}{tab.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {visiblePosts.map((post) => {
            const cleanAuthor = sanitizeNameOnly(post.author);
            return (
              <View key={post.id} style={styles.postCard}>
                <View style={styles.postHeader}>
                  <TouchableOpacity onPress={() => beginCall(cleanAuthor, "audio")}><Text style={styles.moreDots}>•••</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.postAuthorCol} onPress={() => openFriendByName(cleanAuthor)}>
                    <View style={styles.authorNameRow}><Text style={styles.verifiedBadge}>✓</Text><Text style={styles.postAuthor}>{cleanAuthor}</Text></View>
                    <Text style={styles.postMeta}>{post.timeAgo} · 🌐</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.postAvatar} onPress={() => openFriendByName(cleanAuthor)}>
                    <Text style={styles.postAvatarText}>{(cleanAuthor.trim()[0] || "U").toUpperCase()}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.postBody}>{post.body}</Text>
                {post.kind !== "posts" && <View style={styles.mediaBox}><Text style={styles.mediaBoxText}>{post.mediaLabel}</Text></View>}
                <View style={styles.postFooter}>
                  <View style={styles.statGroup}><Text style={styles.statText}>🔖</Text><Text style={styles.statText}>➤</Text></View>
                  <View style={styles.statGroup}><Text style={styles.statText}>🔁 {post.reposts}</Text><Text style={styles.statText}>💬 {post.comments}</Text><Text style={styles.likeStat}>♥ {post.likes}</Text></View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {!selectedFriend && activeTab === "search" && (
        <View style={styles.panelBox}>
          <TextInput style={styles.searchBoxInput} value={friendQuery} onChangeText={setFriendQuery} placeholder="ابحث عن صديق بالاسم..." placeholderTextColor="#9ca3af" textAlign="right" />
          <FlatList
            data={filteredFriends}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: 10, paddingBottom: 92 }}
            renderItem={({ item }) => {
              const isAdded = !!addedIds[item.id];
              return (
                <View style={styles.friendRowCard}>
                  <TouchableOpacity style={[styles.quickAddBtn, isAdded && styles.quickAddedBtn]} onPress={() => setAddedIds((p) => ({ ...p, [item.id]: !p[item.id] }))}>
                    <Text style={styles.quickAddText}>{isAdded ? "✓ مضاف" : "+ إضافة صديق"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.friendRowNameCol} onPress={() => setSelectedFriendId(item.id)}>
                    <Text style={styles.friendRowName}>{item.name}</Text>
                    <Text style={styles.friendRowBio} numberOfLines={1}>{item.bio}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.friendRowAvatar} onPress={() => setSelectedFriendId(item.id)}>
                    <Text style={styles.friendRowAvatarText}>{(item.name.trim()[0] || "U").toUpperCase()}</Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </View>
      )}

      {!selectedFriend && activeTab === "create" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>إنشاء منشور جديد</Text>
          <TextInput style={styles.searchBoxInput} value={draftPost} onChangeText={setDraftPost} placeholder="اكتب منشورك هنا..." placeholderTextColor="#9ca3af" textAlign="right" />
          <TouchableOpacity style={styles.primaryActionBtn} onPress={() => { addQuickPost(); setActiveTab("home"); }}>
            <Text style={styles.primaryActionText}>نشر الآن</Text>
          </TouchableOpacity>
        </View>
      )}

      {!selectedFriend && activeTab === "chats" && !openThread && (
        <View style={styles.panelBox}>
          <FlatList
            data={threads}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: 10, paddingBottom: 88 }}
            renderItem={({ item }) => {
              const cleanName = sanitizeNameOnly(item.name);
              return (
                <TouchableOpacity style={styles.threadCard} onPress={() => openChatThread({ ...item, name: cleanName })}>
                  <View style={styles.threadActions}>
                    <TouchableOpacity style={styles.miniCallBtn} onPress={() => beginCall(cleanName, "audio")}><Text style={styles.miniCallText}>📞</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.miniVideoBtn} onPress={() => beginCall(cleanName, "video")}><Text style={styles.miniCallText}>📹</Text></TouchableOpacity>
                  </View>
                  <View style={styles.threadInfo}>
                    <View style={styles.threadTopRow}><Text style={styles.threadTime}>{item.time}</Text><Text style={styles.threadName}>{cleanName}</Text></View>
                    <Text style={styles.threadLast} numberOfLines={1}>{item.lastMessage}</Text>
                  </View>
                  <TouchableOpacity style={styles.threadAvatar} onPress={() => openFriendByName(cleanName)}>
                    <Text style={styles.threadAvatarText}>{(cleanName.trim()[0] || "U").toUpperCase()}</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {activeTab === "chats" && openThread && (
        <ChatRoomView
          thread={openThread}
          messages={messagesByThread[openThread.id] || []}
          onBack={() => setOpenThread(null)}
          onOpenFriend={openFriendByName}
          onStartCall={beginCall}
          onAppendMessage={(msg, prev) => appendMessage(openThread.id, msg, prev)}
          onDeleteForMe={(msg) => deleteForMe(openThread.id, msg)}
          onDeleteForEveryone={(msg) => deleteForEveryone(openThread.id, msg)}
          onToggleReceipt={(msgId) => toggleReceipt(openThread.id, msgId)}
        />
      )}

      {!selectedFriend && activeTab === "profile" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>ملفي الشخصي</Text>
          <TouchableOpacity style={styles.primaryActionBtn} onPress={() => { const next = !ringEnabled; setRingEnabled(next); if (next) playChime(); }}>
            <Text style={styles.primaryActionText}>{ringEnabled ? "🔔 رنين الرسائل والمكالمات: مفعّل" : "🔕 رنين الرسائل والمكالمات: مكتوم"}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!openThread && (
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem} onPress={() => { setSelectedFriendId(null); setActiveTab("home"); }}>
            <Text style={[styles.navIcon, activeTab === "home" && !selectedFriend && styles.navIconActive]}>🏠</Text>
            <Text style={[styles.navLabel, activeTab === "home" && !selectedFriend && styles.navLabelActive]}>الرئيسية</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => { setSelectedFriendId(null); setActiveTab("search"); }}>
            <Text style={[styles.navIcon, activeTab === "search" && !selectedFriend && styles.navIconActive]}>🔍</Text>
            <Text style={[styles.navLabel, activeTab === "search" && !selectedFriend && styles.navLabelActive]}>بحث</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.centerPlusBtn} onPress={() => { setSelectedFriendId(null); setActiveTab("create"); }}>
            <Text style={styles.centerPlusText}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => { setSelectedFriendId(null); setActiveTab("chats"); }}>
            <View>
              <Text style={[styles.navIcon, activeTab === "chats" && !selectedFriend && styles.navIconActive]}>💬</Text>
              <View style={styles.chatBadge}><Text style={styles.chatBadgeText}>5</Text></View>
            </View>
            <Text style={[styles.navLabel, activeTab === "chats" && !selectedFriend && styles.navLabelActive]}>المحادثات</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => { setSelectedFriendId(null); setActiveTab("profile"); }}>
            <Text style={[styles.navIcon, activeTab === "profile" && !selectedFriend && styles.navIconActive]}>👤</Text>
            <Text style={[styles.navLabel, activeTab === "profile" && !selectedFriend && styles.navLabelActive]}>ملفي</Text>
          </TouchableOpacity>
        </View>
      )}

      {callPeer && (
        <CallOverlayView
          peer={callPeer}
          mode={callMode}
          ringEnabled={ringEnabled}
          onPlayTone={playTone}
          onEnd={() => setCallPeer(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: "100dvh" as any, maxHeight: "100dvh" as any, backgroundColor: "#080614", overflow: "hidden" as any },
  topHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#080614", borderBottomWidth: 1, borderBottomColor: "#1a1530" },
  bellBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#141026", alignItems: "center", justifyContent: "center", position: "relative" },
  bellIcon: { fontSize: 18 },
  notifBadge: { position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#ef4444", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  notifBadgeText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
  brandCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandLogoBox: { width: 30, height: 30, borderRadius: 9, backgroundColor: "#4f46e5", alignItems: "center", justifyContent: "center" },
  brandLogoLetter: { color: "#ffffff", fontSize: 16, fontWeight: "900" },
  brandTitle: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  profileChip: { flexDirection: "row", alignItems: "center", gap: 4 },
  miniAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#312e81", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#818cf8" },
  miniAvatarText: { color: "#ffffff", fontWeight: "800", fontSize: 14 },
  chevronText: { color: "#cbd5e1", fontSize: 14 },
  scrollArea: { flex: 1 },
  scrollContent: { paddingBottom: 96, gap: 12 },
  storiesRow: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4, gap: 12 },
  addStoryCard: { width: 82, height: 122, borderRadius: 18, backgroundColor: "#251c5c", alignItems: "center", justifyContent: "center", padding: 8, gap: 8 },
  addStoryPlusCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#4f46e5", alignItems: "center", justifyContent: "center" },
  addStoryPlus: { color: "#ffffff", fontSize: 20, fontWeight: "800", lineHeight: 22 },
  addStoryText: { color: "#f8fafc", fontSize: 12, fontWeight: "700", textAlign: "center" },
  storyItem: { alignItems: "center", width: 74, gap: 6 },
  storyRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 2.5, padding: 3, alignItems: "center", justifyContent: "center" },
  storyInner: { flex: 1, width: "100%", borderRadius: 32, backgroundColor: "#1d1838", alignItems: "center", justifyContent: "center" },
  storyInnerText: { color: "#e2e8f0", fontSize: 11, fontWeight: "700" },
  storyName: { color: "#e2e8f0", fontSize: 12, fontWeight: "600" },
  composerCard: { marginHorizontal: 14, backgroundColor: "#120e24", borderRadius: 24, borderWidth: 1, borderColor: "#241d42", paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  composerAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#3730a3", alignItems: "center", justifyContent: "center" },
  composerAvatarText: { color: "#ffffff", fontWeight: "800", fontSize: 14 },
  composerInput: { flex: 1, color: "#f8fafc", fontSize: 14, paddingVertical: 6 },
  composerIcons: { flexDirection: "row", alignItems: "center", gap: 4 },
  iconPill: { paddingHorizontal: 6, paddingVertical: 4 },
  iconPillText: { fontSize: 15 },
  filterBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, gap: 6 },
  filterTab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: "#120e24" },
  filterTabActive: { backgroundColor: "#7c3aed" },
  filterTabText: { color: "#cbd5e1", fontSize: 12, fontWeight: "700" },
  filterTabTextActive: { color: "#ffffff" },
  postCard: { marginHorizontal: 14, backgroundColor: "#110d22", borderRadius: 20, borderWidth: 1, borderColor: "#211a3d", padding: 14, gap: 10 },
  postHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  moreDots: { color: "#94a3b8", fontSize: 16, fontWeight: "700" },
  postAuthorCol: { flex: 1, alignItems: "flex-end" },
  authorNameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedBadge: { color: "#38bdf8", fontSize: 12, fontWeight: "900" },
  postAuthor: { color: "#f8fafc", fontSize: 15, fontWeight: "700" },
  postMeta: { color: "#94a3b8", fontSize: 11, marginTop: 2 },
  postAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#2e2559", alignItems: "center", justifyContent: "center" },
  postAvatarText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
  postBody: { color: "#f1f5f9", fontSize: 15, lineHeight: 22, textAlign: "right" },
  mediaBox: { height: 150, borderRadius: 16, backgroundColor: "#1c1538", borderWidth: 1, borderColor: "#2d2357", alignItems: "center", justifyContent: "center" },
  mediaBoxText: { color: "#c4b5fd", fontSize: 14, fontWeight: "700" },
  postFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 4 },
  statGroup: { flexDirection: "row", alignItems: "center", gap: 12 },
  statText: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  likeStat: { color: "#f43f5e", fontSize: 12, fontWeight: "700" },
  panelBox: { flex: 1, padding: 16, gap: 14 },
  panelHeading: { color: "#ffffff", fontSize: 18, fontWeight: "800", textAlign: "right" },
  searchBoxInput: { backgroundColor: "#141026", color: "#ffffff", borderRadius: 16, borderWidth: 1, borderColor: "#28204a", paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  friendRowCard: { backgroundColor: "#120e24", borderRadius: 18, borderWidth: 1, borderColor: "#221a42", padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  quickAddBtn: { backgroundColor: "#7c3aed", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12 },
  quickAddedBtn: { backgroundColor: "#15803d" },
  quickAddText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
  friendRowNameCol: { flex: 1, alignItems: "flex-end", gap: 2 },
  friendRowName: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  friendRowBio: { color: "#94a3b8", fontSize: 12, textAlign: "right" },
  friendRowAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#2e2559", alignItems: "center", justifyContent: "center" },
  friendRowAvatarText: { color: "#ffffff", fontWeight: "800", fontSize: 16 },
  primaryActionBtn: { backgroundColor: "#7c3aed", borderRadius: 16, paddingVertical: 12, alignItems: "center" },
  primaryActionText: { color: "#ffffff", fontWeight: "800", fontSize: 14 },
  threadCard: { backgroundColor: "#120e24", borderRadius: 18, borderWidth: 1, borderColor: "#221a42", padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  threadActions: { flexDirection: "row", gap: 6 },
  miniCallBtn: { backgroundColor: "#1e1640", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12 },
  miniVideoBtn: { backgroundColor: "#4c1d95", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12 },
  miniCallText: { fontSize: 14 },
  threadInfo: { flex: 1 },
  threadTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 3 },
  threadName: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  threadTime: { color: "#94a3b8", fontSize: 11 },
  threadLast: { color: "#a78bfa", fontSize: 13, textAlign: "right" },
  threadAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#2e2559", alignItems: "center", justifyContent: "center" },
  threadAvatarText: { color: "#ffffff", fontWeight: "800", fontSize: 16 },
  bottomNav: { position: (Platform.OS === "web" ? "fixed" : "relative") as any, bottom: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-around", backgroundColor: "#0b081a", borderTopWidth: 1, borderTopColor: "#1d1638", paddingVertical: 8, paddingHorizontal: 8, zIndex: 50 },
  navItem: { alignItems: "center", justifyContent: "center", gap: 2, minWidth: 52 },
  navIcon: { fontSize: 18, opacity: 0.65 },
  navIconActive: { opacity: 1 },
  navLabel: { color: "#94a3b8", fontSize: 11, fontWeight: "600" },
  navLabelActive: { color: "#a78bfa", fontWeight: "800" },
  centerPlusBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#6d28d9", alignItems: "center", justifyContent: "center", marginTop: -12 },
  centerPlusText: { color: "#ffffff", fontSize: 26, fontWeight: "800", lineHeight: 28 },
  chatBadge: { position: "absolute", top: -4, right: -8, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: "#ef4444", alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  chatBadgeText: { color: "#ffffff", fontSize: 10, fontWeight: "800" },
});
