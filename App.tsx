import React, { useMemo, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from "react-native";

type TabKey = "home" | "search" | "create" | "chats" | "profile";
type FilterKey = "all" | "photos" | "videos" | "posts";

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
  const [callPeer, setCallPeer] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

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

  return (
    <SafeAreaView style={styles.screen}>
      {/* الشريط العلوي */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => setActiveTab("chats")}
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
          <Text style={styles.brandTitle}>الرئيسية</Text>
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

      {activeTab === "home" && (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* شريط القصص */}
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
                onPress={() => setCallPeer(st.name)}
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

          {/* صندوق إنشاء منشور سريع */}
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
              <TouchableOpacity
                style={styles.iconPill}
                onPress={addQuickPost}
              >
                <Text style={styles.iconPillText}>✏️</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* تبويبات التصفية */}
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

          {/* خلاصة المنشورات */}
          {visiblePosts.map((post) => (
            <View key={post.id} style={styles.postCard}>
              <View style={styles.postHeader}>
                <TouchableOpacity
                  onPress={() => setCallPeer(post.author)}
                >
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

      {activeTab === "chats" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>المحادثات</Text>
          <TouchableOpacity
            style={styles.chatQuickCard}
            onPress={() => setCallPeer("fowadtaha2")}
          >
            <Text style={styles.chatQuickName}>fowadtaha2</Text>
            <Text style={styles.chatQuickAction}>اتصال صوتي</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === "profile" && (
        <View style={styles.panelBox}>
          <Text style={styles.panelHeading}>ملفي الشخصي</Text>
          <Text style={styles.panelHint}>الواجهة الرئيسية الداكنة جاهزة</Text>
        </View>
      )}

      {/* شريط التنقل السفلي */}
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

      {/* بوابة المكالمات المعزولة */}
      {callPeer && (
        <CallPortal>
          <View style={styles.callScreen}>
            <View style={styles.callTop}>
              <Text style={styles.callName}>{callPeer}</Text>
              <Text style={styles.callStatus}>جارٍ الاتصال...</Text>
            </View>

            <View style={styles.callAvatar}>
              <Text style={styles.callAvatarLetter}>
                {(callPeer.trim()[0] || "U").toUpperCase()}
              </Text>
            </View>

            <View style={styles.callBar}>
              <TouchableOpacity
                style={[styles.callBtn, muted && styles.callBtnActive]}
                onPress={() => setMuted((m) => !m)}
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

              <TouchableOpacity
                style={styles.callEndBtn}
                onPress={() => {
                  setCallPeer(null);
                  setMuted(false);
                }}
              >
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
    letterSpacing: 0.4,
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
    padding: 18,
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
  chatQuickCard: {
    backgroundColor: "#141026",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chatQuickName: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  chatQuickAction: {
    color: "#a78bfa",
    fontWeight: "700",
    fontSize: 13,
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
  },
  callBtn: {
    paddingHorizontal: 18,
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
    paddingHorizontal: 20,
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
