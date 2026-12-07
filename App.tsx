import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Animated,
  ActivityIndicator,
  Modal,
} from "react-native";

let supabaseClient: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("./supabase");
  supabaseClient = mod.supabase || mod.default || null;
} catch {
  supabaseClient = null;
}

type Mode = "login" | "signup" | "forgot_password" | "forgot_username";
type FeedTab = "for_you" | "following" | "explore";
type BottomTab = "home" | "friends" | "inbox" | "profile";

interface SuggestionItem {
  id: string;
  name: string;
  mutual: string;
  followed: boolean;
}

interface StoryItem {
  id: string;
  author_name: string;
  preview: string;
}

interface PostItem {
  id: string;
  author_name: string;
  author_email?: string;
  tag: string;
  body: string;
  likes_count: number;
  comments_count: number;
  liked: boolean;
  saved: boolean;
}

interface MessageItem {
  id: string;
  sender_name: string;
  content: string;
}

const INITIAL_SUGGESTIONS: SuggestionItem[] = [
  { id: "1", name: "سالم العتيبي", mutual: "3 أصدقاء مشتركين", followed: false },
  { id: "2", name: "نورة الشهري", mutual: "5 أصدقاء مشتركين", followed: false },
  { id: "3", name: "طارق الدوسري", mutual: "صديق مشترك واحد", followed: false },
];

const INITIAL_STORIES: StoryItem[] = [
  { id: "s1", author_name: "فهد الزهراني", preview: "يوميات وسوالف" },
  { id: "s2", author_name: "مها القحطاني", preview: "لقطات اليوم" },
];

const INITIAL_POSTS: PostItem[] = [
  {
    id: "p1",
    author_name: "فهد الزهراني",
    tag: "#KUSHA56 #مجتمع",
    body: "أهلاً بالجميع في النسخة الجديدة من KUSHA56، شاركونا يومياتكم وأفكاركم هنا.",
    likes_count: 128,
    comments_count: 19,
    liked: false,
    saved: false,
  },
  {
    id: "p2",
    author_name: "مها القحطاني",
    tag: "#قصص #تفاعل",
    body: "تجربة واجهة داكنة مريحة للعين مع وصول سريع للقصص والرسائل والاقتراحات.",
    likes_count: 84,
    comments_count: 11,
    liked: false,
    saved: false,
  },
];

const INITIAL_MESSAGES: MessageItem[] = [
  { id: "m1", sender_name: "فهد الزهراني", content: "أهلاً بك في KUSHA56!" },
  { id: "m2", sender_name: "مها القحطاني", content: "تفاعلت مع منشورك الأخير." },
];

export default function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const [feedTab, setFeedTab] = useState<FeedTab>("for_you");
  const [bottomTab, setBottomTab] = useState<BottomTab>("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [quickPost, setQuickPost] = useState("");

  const [suggestions, setSuggestions] = useState<SuggestionItem[]>(INITIAL_SUGGESTIONS);
  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [messages, setMessages] = useState<MessageItem[]>(INITIAL_MESSAGES);
  const [newMessageText, setNewMessageText] = useState("");

  const [storyModalVisible, setStoryModalVisible] = useState(false);
  const [storyText, setStoryText] = useState("");

  const [commentModalPost, setCommentModalPost] = useState<PostItem | null>(null);
  const [commentText, setCommentText] = useState("");
  const [postComments, setPostComments] = useState<Record<string, string[]>>({});

  const [notice, setNotice] = useState("مرحباً بك في KUSHA56");
  const [visible, setVisible] = useState(true);
  const slideAnim = useState(new Animated.Value(-80))[0];

  useEffect(() => {
    if (!visible) return;
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 220,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 4500);

    return () => clearTimeout(timer);
  }, [visible, slideAnim]);

  const showMessage = (msg: string) => {
    setNotice(msg);
    setVisible(true);
    slideAnim.setValue(-80);
  };

  const loadSupabaseData = async (activeEmail: string) => {
    if (!supabaseClient?.from) return;

    try {
      const { data: prof } = await supabaseClient
        .from("profiles")
        .select("username")
        .eq("email", activeEmail)
        .maybeSingle();
      if (prof?.username) setUsername(prof.username);
    } catch {}

    try {
      const { data: dbPosts } = await supabaseClient
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30);
      if (Array.isArray(dbPosts) && dbPosts.length > 0) {
        setPosts(
          dbPosts.map((row: any) => ({
            id: String(row.id),
            author_name: row.author_name || "مستخدم KUSHA56",
            author_email: row.author_email,
            tag: row.tag || "#KUSHA56",
            body: row.body || "",
            likes_count: Number(row.likes_count || 0),
            comments_count: Number(row.comments_count || 0),
            liked: false,
            saved: false,
          }))
        );
      }
    } catch {}

    try {
      const { data: dbStories } = await supabaseClient
        .from("stories")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15);
      if (Array.isArray(dbStories) && dbStories.length > 0) {
        setStories(
          dbStories.map((s: any) => ({
            id: String(s.id),
            author_name: s.author_name || "مستخدم",
            preview: s.preview || "",
          }))
        );
      }
    } catch {}

    try {
      const { data: dbMessages } = await supabaseClient
        .from("messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (Array.isArray(dbMessages) && dbMessages.length > 0) {
        setMessages(
          dbMessages.map((m: any) => ({
            id: String(m.id),
            sender_name: m.sender_name || "KUSHA56",
            content: m.content || "",
          }))
        );
      }
    } catch {}
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      showMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }

    setLoading(true);
    try {
      if (supabaseClient?.auth?.signInWithPassword) {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          showMessage(error.message || "بيانات الدخول غير صحيحة");
          return;
        }
        const activeEmail = data?.user?.email || cleanEmail;
        setUserEmail(activeEmail);
        setBottomTab("home");
        await loadSupabaseData(activeEmail);
        showMessage(`مرحباً بك في KUSHA56 (${activeEmail})`);
      } else {
        setUserEmail(cleanEmail);
        setBottomTab("home");
        showMessage(`مرحباً بك في KUSHA56 (${cleanEmail})`);
      }
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    const cleanEmail = email.trim();
    const cleanUser = newUsername.trim() || cleanEmail.split("@")[0];
    if (!cleanEmail || !password || password.length < 6) {
      showMessage("أدخل بريداً صحيحاً وكلمة مرور (6 أحرف فأكثر)");
      return;
    }

    setLoading(true);
    try {
      if (supabaseClient?.auth?.signUp) {
        const { data, error } = await supabaseClient.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: cleanUser } },
        });
        if (error) {
          showMessage(error.message || "تعذر إنشاء الحساب");
          return;
        }
        try {
          if (supabaseClient?.from && data?.user?.id) {
            await supabaseClient.from("profiles").upsert({
              id: data.user.id,
              email: cleanEmail,
              username: cleanUser,
              full_name: cleanUser,
            });
          }
        } catch {}
        setUsername(cleanUser);
        setUserEmail(cleanEmail);
        setBottomTab("home");
        showMessage("تم إنشاء حسابك وتفعيل KUSHA56 بنجاح");
      } else {
        setUsername(cleanUser);
        setUserEmail(cleanEmail);
        setBottomTab("home");
        showMessage("تم إنشاء الحساب بنجاح");
      }
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء إنشاء الحساب");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (supabaseClient?.auth?.signOut) {
        await supabaseClient.auth.signOut();
      }
    } catch {}
    setUserEmail(null);
    setPassword("");
    showMessage("تم تسجيل الخروج");
  };

  const handleRecoverySubmit = async () => {
    const targetEmail = recoveryEmail.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      showMessage("يرجى إدخال بريد إلكتروني صحيح للتأكيد");
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot_password") {
        if (supabaseClient?.auth?.resetPasswordForEmail) {
          const { error } = await supabaseClient.auth.resetPasswordForEmail(
            targetEmail
          );
          if (error) {
            showMessage(error.message || "تعذر إرسال رابط إعادة التعيين");
            return;
          }
        }
        showMessage(`تم إرسال تأكيد استعادة كلمة السر إلى ${targetEmail}`);
      } else {
        let foundUsername = "";
        try {
          if (supabaseClient?.from) {
            const { data } = await supabaseClient
              .from("profiles")
              .select("username")
              .eq("email", targetEmail)
              .maybeSingle();
            if (data?.username) foundUsername = data.username;
          }
        } catch {}
        showMessage(
          foundUsername
            ? `تم تأكيد البريد ${targetEmail} — اسم المستخدم: ${foundUsername}`
            : `تم إرسال تأكيد اسم المستخدم إلى البريد ${targetEmail}`
        );
      }
      setRecoveryEmail("");
      setMode("login");
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء إرسال التأكيد");
    } finally {
      setLoading(false);
    }
  };

  const toggleFollow = async (id: string) => {
    const target = suggestions.find((s) => s.id === id);
    if (!target) return;
    const nextState = !target.followed;

    setSuggestions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, followed: nextState } : item))
    );
    showMessage(
      nextState ? `تمت متابعة ${target.name}` : `تم إلغاء متابعة ${target.name}`
    );

    try {
      if (supabaseClient?.from && userEmail && nextState) {
        await supabaseClient.from("follows").upsert({
          follower_email: userEmail,
          target_name: target.name,
        });
      }
    } catch {}
  };

  const toggleLike = async (id: string) => {
    const post = posts.find((p) => p.id === id);
    if (!post) return;
    const nextLiked = !post.liked;
    const nextLikes = nextLiked ? post.likes_count + 1 : Math.max(0, post.likes_count - 1);

    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, liked: nextLiked, likes_count: nextLikes } : p
      )
    );

    try {
      if (supabaseClient?.from && !id.startsWith("p")) {
        await supabaseClient
          .from("posts")
          .update({ likes_count: nextLikes })
          .eq("id", id);
      }
    } catch {}
  };

  const toggleSave = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextSaved = !p.saved;
        showMessage(nextSaved ? "تم حفظ المنشور" : "تمت إزالة الحفظ");
        return { ...p, saved: nextSaved };
      })
    );
  };

  const handleAddQuickPost = async () => {
    const text = quickPost.trim();
    if (!text) {
      showMessage("اكتب منشوراً أو فكرة أولاً");
      return;
    }

    const authorDisplay = username || userEmail?.split("@")[0] || "مستخدم KUSHA56";
    let createdId = `p_${Date.now()}`;

    try {
      if (supabaseClient?.from) {
        const { data } = await supabaseClient
          .from("posts")
          .insert({
            author_email: userEmail || "guest@kusha56.app",
            author_name: authorDisplay,
            tag: "#KUSHA56",
            body: text,
            likes_count: 1,
            comments_count: 0,
          })
          .select()
          .maybeSingle();
        if (data?.id) createdId = String(data.id);
      }
    } catch {}

    const newPost: PostItem = {
      id: createdId,
      author_name: authorDisplay,
      author_email: userEmail || undefined,
      tag: "#KUSHA56",
      body: text,
      likes_count: 1,
      comments_count: 0,
      liked: true,
      saved: false,
    };

    setPosts((prev) => [newPost, ...prev]);
    setQuickPost("");
    showMessage("تم نشر المنشور وحفظه في KUSHA56");
  };

  const handleAddStory = async () => {
    const cleanStory = storyText.trim();
    if (!cleanStory) {
      showMessage("اكتب نص القصة أولاً");
      return;
    }
    const authorDisplay = username || userEmail?.split("@")[0] || "قصتك";
    let storyId = `s_${Date.now()}`;

    try {
      if (supabaseClient?.from) {
        const { data } = await supabaseClient
          .from("stories")
          .insert({ author_name: authorDisplay, preview: cleanStory })
          .select()
          .maybeSingle();
        if (data?.id) storyId = String(data.id);
      }
    } catch {}

    setStories((prev) => [
      { id: storyId, author_name: authorDisplay, preview: cleanStory },
      ...prev,
    ]);
    setStoryText("");
    setStoryModalVisible(false);
    showMessage("تمت إضافة قصتك بنجاح");
  };

  const handleAddComment = async () => {
    if (!commentModalPost) return;
    const cleanComment = commentText.trim();
    if (!cleanComment) {
      showMessage("اكتب تعليقاً أولاً");
      return;
    }

    const pid = commentModalPost.id;
    const nextCount = commentModalPost.comments_count + 1;

    setPostComments((prev) => ({
      ...prev,
      [pid]: [...(prev[pid] || []), cleanComment],
    }));

    setPosts((prev) =>
      prev.map((p) => (p.id === pid ? { ...p, comments_count: nextCount } : p))
    );
    setCommentModalPost({ ...commentModalPost, comments_count: nextCount });
    setCommentText("");

    try {
      if (supabaseClient?.from && !pid.startsWith("p")) {
        await supabaseClient
          .from("posts")
          .update({ comments_count: nextCount })
          .eq("id", pid);
      }
    } catch {}

    showMessage("تمت إضافة تعليقك");
  };

  const handleSendMessage = async () => {
    const cleanMsg = newMessageText.trim();
    if (!cleanMsg) {
      showMessage("اكتب رسالة قبل الإرسال");
      return;
    }
    const sender = username || userEmail?.split("@")[0] || "أنت";

    try {
      if (supabaseClient?.from) {
        await supabaseClient.from("messages").insert({
          sender_name: sender,
          recipient_email: userEmail,
          content: cleanMsg,
        });
      }
    } catch {}

    setMessages((prev) => [
      { id: `m_${Date.now()}`, sender_name: sender, content: cleanMsg },
      ...prev,
    ]);
    setNewMessageText("");
    showMessage("تم إرسال الرسالة");
  };

  const followedNames = new Set(
    suggestions.filter((s) => s.followed).map((s) => s.name)
  );

  const filteredPosts = posts.filter((p) => {
    if (feedTab === "following" && followedNames.size > 0) {
      if (!followedNames.has(p.author_name) && p.author_email !== userEmail) {
        return false;
      }
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      p.author_name.toLowerCase().includes(q) ||
      p.body.toLowerCase().includes(q) ||
      p.tag.toLowerCase().includes(q)
    );
  });

  return (
    <SafeAreaView style={styles.container}>
      {visible && (
        <Animated.View
          style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}
        >
          <Text style={styles.toastText}>{notice}</Text>
          <TouchableOpacity onPress={() => setVisible(false)}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {userEmail ? (
        <View style={styles.mainShell}>
          <View style={styles.topBar}>
            <Text style={styles.brandTitle}>KUSHA56</Text>
            <View style={styles.topActions}>
              <TouchableOpacity
                style={styles.iconBadge}
                onPress={() => setStoryModalVisible(true)}
              >
                <Text style={styles.iconBadgeText}>＋ قصة</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBadge}
                onPress={() => setBottomTab("inbox")}
              >
                <Text style={styles.iconBadgeText}>💬 {messages.length}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.feedTabsRow}>
            <TouchableOpacity
              style={[styles.feedTabBtn, feedTab === "for_you" && styles.feedTabActive]}
              onPress={() => setFeedTab("for_you")}
            >
              <Text
                style={[
                  styles.feedTabText,
                  feedTab === "for_you" && styles.feedTabTextActive,
                ]}
              >
                لك
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.feedTabBtn,
                feedTab === "following" && styles.feedTabActive,
              ]}
              onPress={() => setFeedTab("following")}
            >
              <Text
                style={[
                  styles.feedTabText,
                  feedTab === "following" && styles.feedTabTextActive,
                ]}
              >
                أتابعه
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.feedTabBtn, feedTab === "explore" && styles.feedTabActive]}
              onPress={() => {
                setFeedTab("explore");
                loadSupabaseData(userEmail);
              }}
            >
              <Text
                style={[
                  styles.feedTabText,
                  feedTab === "explore" && styles.feedTabTextActive,
                ]}
              >
                استكشف
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollPadding}
            showsVerticalScrollIndicator={false}
          >
            {bottomTab === "home" && (
              <>
                <TextInput
                  style={styles.searchInput}
                  placeholder="🔍 ابحث في KUSHA56..."
                  placeholderTextColor="#71717a"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />

                <View style={styles.composerBox}>
                  <TextInput
                    style={styles.composerInput}
                    placeholder="بم تفكر اليوم؟ شارك منشوراً..."
                    placeholderTextColor="#71717a"
                    value={quickPost}
                    onChangeText={setQuickPost}
                  />
                  <TouchableOpacity
                    style={styles.composerBtn}
                    onPress={handleAddQuickPost}
                  >
                    <Text style={styles.composerBtnText}>نشر</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>القصص</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.storiesRow}
                >
                  <TouchableOpacity
                    style={styles.myStoryCard}
                    onPress={() => setStoryModalVisible(true)}
                  >
                    <View style={styles.storyPlusCircle}>
                      <Text style={styles.storyPlusText}>+</Text>
                    </View>
                    <Text style={styles.storyLabel}>قصتك</Text>
                  </TouchableOpacity>

                  {stories.map((st) => (
                    <TouchableOpacity
                      key={st.id}
                      style={styles.storyCard}
                      onPress={() => showMessage(`${st.author_name}: ${st.preview}`)}
                    >
                      <Text style={styles.storyAuthor}>{st.author_name}</Text>
                      <Text style={styles.storyPreview}>{st.preview}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.sectionTitle}>اقتراحات قد تعجبك</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.suggestionsRow}
                >
                  {suggestions.map((item) => (
                    <View key={item.id} style={styles.suggestionCard}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>
                          {item.name.slice(0, 1)}
                        </Text>
                      </View>
                      <Text style={styles.suggestionName}>{item.name}</Text>
                      <Text style={styles.suggestionMutual}>{item.mutual}</Text>
                      <TouchableOpacity
                        style={[
                          styles.followBtn,
                          item.followed && styles.followedBtn,
                        ]}
                        onPress={() => toggleFollow(item.id)}
                      >
                        <Text style={styles.followBtnText}>
                          {item.followed ? "متابَع" : "متابعة"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>

                <Text style={styles.sectionTitle}>الخلاصة</Text>
                {filteredPosts.map((post) => (
                  <View key={post.id} style={styles.postCard}>
                    <View style={styles.postHeader}>
                      <View style={styles.smallAvatar}>
                        <Text style={styles.smallAvatarText}>
                          {post.author_name.slice(0, 1)}
                        </Text>
                      </View>
                      <View style={styles.postMeta}>
                        <Text style={styles.postAuthor}>{post.author_name}</Text>
                        <Text style={styles.postTag}>{post.tag}</Text>
                      </View>
                    </View>

                    <Text style={styles.postBody}>{post.body}</Text>

                    <View style={styles.postActionsRow}>
                      <TouchableOpacity
                        style={styles.postActionBtn}
                        onPress={() => toggleLike(post.id)}
                      >
                        <Text style={styles.postActionText}>
                          {post.liked ? "💜" : "🤍"} {post.likes_count}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.postActionBtn}
                        onPress={() => setCommentModalPost(post)}
                      >
                        <Text style={styles.postActionText}>
                          💬 {post.comments_count}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.postActionBtn}
                        onPress={() => toggleSave(post.id)}
                      >
                        <Text style={styles.postActionText}>
                          {post.saved ? "🔖 محفوظ" : "📑 حفظ"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            )}

            {bottomTab === "friends" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>الأصدقاء والمتابعة</Text>
                {suggestions.map((item) => (
                  <View key={item.id} style={styles.friendRow}>
                    <View>
                      <Text style={styles.suggestionName}>{item.name}</Text>
                      <Text style={styles.suggestionMutual}>{item.mutual}</Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.followBtn,
                        item.followed && styles.followedBtn,
                      ]}
                      onPress={() => toggleFollow(item.id)}
                    >
                      <Text style={styles.followBtnText}>
                        {item.followed ? "متابَع" : "متابعة"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {bottomTab === "inbox" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>صندوق الوارد والرسائل</Text>
                <View style={styles.composerBox}>
                  <TextInput
                    style={styles.composerInput}
                    placeholder="اكتب رسالة جديدة..."
                    placeholderTextColor="#71717a"
                    value={newMessageText}
                    onChangeText={setNewMessageText}
                  />
                  <TouchableOpacity
                    style={styles.composerBtn}
                    onPress={handleSendMessage}
                  >
                    <Text style={styles.composerBtnText}>إرسال</Text>
                  </TouchableOpacity>
                </View>

                {messages.map((msg) => (
                  <View key={msg.id} style={styles.msgItem}>
                    <Text style={styles.postAuthor}>{msg.sender_name}</Text>
                    <Text style={styles.postBody}>{msg.content}</Text>
                  </View>
                ))}
              </View>
            )}

            {bottomTab === "profile" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>الملف الشخصي</Text>
                <Text style={styles.panelSub}>
                  {username ? `@${username} • ` : ""}
                  {userEmail}
                </Text>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{posts.length}</Text>
                    <Text style={styles.statLabel}>منشورات</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>
                      {suggestions.filter((s) => s.followed).length}
                    </Text>
                    <Text style={styles.statLabel}>متابَعة</Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.button} onPress={handleLogout}>
                  <Text style={styles.buttonText}>تسجيل خروج</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.bottomItem}
              onPress={() => setBottomTab("home")}
            >
              <Text
                style={[
                  styles.bottomText,
                  bottomTab === "home" && styles.bottomTextActive,
                ]}
              >
                🏠 الرئيسية
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bottomItem}
              onPress={() => setBottomTab("friends")}
            >
              <Text
                style={[
                  styles.bottomText,
                  bottomTab === "friends" && styles.bottomTextActive,
                ]}
              >
                👥 الأصدقاء
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bottomItem}
              onPress={() => setBottomTab("inbox")}
            >
              <Text
                style={[
                  styles.bottomText,
                  bottomTab === "inbox" && styles.bottomTextActive,
                ]}
              >
                📥 الوارد
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bottomItem}
              onPress={() => setBottomTab("profile")}
            >
              <Text
                style={[
                  styles.bottomText,
                  bottomTab === "profile" && styles.bottomTextActive,
                ]}
              >
                👤 حسابي
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.title}>KUSHA56</Text>

          {mode === "login" && (
            <>
              <TextInput
                style={styles.input}
                placeholder="البريد الإلكتروني"
                placeholderTextColor="#71717a"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.passwordBox}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="كلمة المرور"
                  placeholderTextColor="#71717a"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityLabel="إظهار أو إخفاء كلمة المرور"
                >
                  <Text style={styles.eyeText}>{showPassword ? "🙈" : "👁"}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#e9d5ff" />
                ) : (
                  <Text style={styles.buttonText}>دخول</Text>
                )}
              </TouchableOpacity>

              <View style={styles.recoveryRow}>
                <TouchableOpacity
                  onPress={() => {
                    setRecoveryEmail(email);
                    setMode("forgot_password");
                  }}
                >
                  <Text style={styles.recoveryLink}>نسيت كلمة السر</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setRecoveryEmail(email);
                    setMode("forgot_username");
                  }}
                >
                  <Text style={styles.recoveryLink}>نسيت اسم المستخدم</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={() => setMode("signup")}>
                <Text style={styles.link}>حساب جديد</Text>
              </TouchableOpacity>
            </>
          )}

          {mode === "signup" && (
            <>
              <Text style={styles.subTitle}>إنشاء حساب جديد في KUSHA56</Text>

              <TextInput
                style={styles.input}
                placeholder="اسم المستخدم"
                placeholderTextColor="#71717a"
                value={newUsername}
                onChangeText={setNewUsername}
                autoCapitalize="none"
              />

              <TextInput
                style={styles.input}
                placeholder="البريد الإلكتروني"
                placeholderTextColor="#71717a"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.passwordBox}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="كلمة المرور (6 أحرف فأكثر)"
                  placeholderTextColor="#71717a"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                >
                  <Text style={styles.eyeText}>{showPassword ? "🙈" : "👁"}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleSignUp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#e9d5ff" />
                ) : (
                  <Text style={styles.buttonText}>إنشاء الحساب</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setMode("login")}>
                <Text style={styles.link}>لدي حساب بالفعل — تسجيل الدخول</Text>
              </TouchableOpacity>
            </>
          )}

          {(mode === "forgot_password" || mode === "forgot_username") && (
            <>
              <Text style={styles.subTitle}>
                {mode === "forgot_password"
                  ? "استعادة كلمة السر عبر البريد الإلكتروني"
                  : "استعادة اسم المستخدم عبر البريد الإلكتروني"}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="أدخل البريد الإلكتروني للتأكيد"
                placeholderTextColor="#71717a"
                value={recoveryEmail}
                onChangeText={setRecoveryEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleRecoverySubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#e9d5ff" />
                ) : (
                  <Text style={styles.buttonText}>تأكيد بالبريد الإلكتروني</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setMode("login")}>
                <Text style={styles.link}>العودة إلى تسجيل الدخول</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      <Modal visible={storyModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.panelTitle}>إضافة قصة جديدة</Text>
            <TextInput
              style={styles.input}
              placeholder="اكتب محتوى قصتك..."
              placeholderTextColor="#71717a"
              value={storyText}
              onChangeText={setStoryText}
            />
            <TouchableOpacity style={styles.button} onPress={handleAddStory}>
              <Text style={styles.buttonText}>نشر القصة</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setStoryModalVisible(false)}>
              <Text style={styles.link}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={!!commentModalPost} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.panelTitle}>
              التعليقات ({commentModalPost?.comments_count || 0})
            </Text>
            <ScrollView style={styles.commentsList}>
              {(postComments[commentModalPost?.id || ""] || []).map((c, idx) => (
                <View key={idx} style={styles.msgItem}>
                  <Text style={styles.postBody}>{c}</Text>
                </View>
              ))}
            </ScrollView>
            <TextInput
              style={styles.input}
              placeholder="أضف تعليقاً..."
              placeholderTextColor="#71717a"
              value={commentText}
              onChangeText={setCommentText}
            />
            <TouchableOpacity style={styles.button} onPress={handleAddComment}>
              <Text style={styles.buttonText}>إرسال التعليق</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setCommentModalPost(null)}>
              <Text style={styles.link}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090612" },
  mainShell: { flex: 1, backgroundColor: "#090612" },
  topBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1b162b",
  },
  brandTitle: { color: "#ffffff", fontSize: 20, fontWeight: "bold" },
  topActions: { flexDirection: "row-reverse", gap: 8 },
  iconBadge: {
    backgroundColor: "#14111f",
    borderWidth: 1,
    borderColor: "#262138",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  iconBadgeText: { color: "#e9d5ff", fontSize: 13, fontWeight: "600" },
  feedTabsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: "#1b162b",
    paddingVertical: 8,
  },
  feedTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  feedTabActive: { borderBottomColor: "#7c3aed" },
  feedTabText: { color: "#71717a", fontSize: 14, fontWeight: "600" },
  feedTabTextActive: { color: "#ffffff" },
  scrollContent: { flex: 1 },
  scrollPadding: { padding: 14, paddingBottom: 24 },
  searchInput: {
    backgroundColor: "#14111f",
    color: "#ffffff",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#262138",
    textAlign: "right",
    marginBottom: 12,
  },
  composerBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: "#14111f",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#262138",
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 14,
  },
  composerInput: {
    flex: 1,
    color: "#ffffff",
    textAlign: "right",
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 13,
  },
  composerBtn: {
    backgroundColor: "#7c3aed",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  composerBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  sectionTitle: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 10,
    marginTop: 4,
  },
  storiesRow: { marginBottom: 14 },
  myStoryCard: {
    width: 96,
    height: 128,
    backgroundColor: "#14111f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#262138",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
    padding: 8,
  },
  storyPlusCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#7c3aed",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  storyPlusText: { color: "#ffffff", fontSize: 20, fontWeight: "bold" },
  storyLabel: { color: "#ffffff", fontSize: 12, fontWeight: "600" },
  storyCard: {
    width: 104,
    height: 128,
    backgroundColor: "#1c1330",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3b1d6e",
    justifyContent: "space-between",
    marginLeft: 10,
    padding: 10,
  },
  storyAuthor: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  storyPreview: { color: "#d8b4fe", fontSize: 11, textAlign: "right" },
  suggestionsRow: { marginBottom: 14 },
  suggestionCard: {
    width: 148,
    backgroundColor: "#14111f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#262138",
    padding: 12,
    alignItems: "center",
    marginLeft: 10,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#3b1d6e",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  avatarText: { color: "#ffffff", fontSize: 18, fontWeight: "bold" },
  suggestionName: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  suggestionMutual: {
    color: "#a1a1aa",
    fontSize: 11,
    textAlign: "center",
    marginTop: 3,
    marginBottom: 10,
  },
  followBtn: {
    width: "100%",
    backgroundColor: "#3b1d6e",
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: "center",
  },
  followedBtn: { backgroundColor: "#1e293b" },
  followBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  postCard: {
    backgroundColor: "#14111f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#262138",
    padding: 14,
    marginBottom: 12,
  },
  postHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 10,
  },
  smallAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#7c3aed",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  smallAvatarText: { color: "#ffffff", fontSize: 14, fontWeight: "bold" },
  postMeta: { flex: 1 },
  postAuthor: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  postTag: { color: "#a78bfa", fontSize: 12, textAlign: "right" },
  postBody: {
    color: "#e4e4e7",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "right",
    marginBottom: 12,
  },
  postActionsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#262138",
    paddingTop: 10,
  },
  postActionBtn: { paddingHorizontal: 8 },
  postActionText: { color: "#d4d4d8", fontSize: 13 },
  panelCard: {
    backgroundColor: "#14111f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#262138",
    padding: 16,
  },
  panelTitle: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 8,
  },
  panelSub: {
    color: "#a1a1aa",
    fontSize: 13,
    textAlign: "right",
    marginBottom: 14,
  },
  friendRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#262138",
  },
  msgItem: {
    backgroundColor: "#090612",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#262138",
    marginBottom: 10,
  },
  statsRow: { flexDirection: "row-reverse", gap: 10, marginBottom: 14 },
  statBox: {
    flex: 1,
    backgroundColor: "#090612",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#262138",
  },
  statNum: { color: "#e9d5ff", fontSize: 18, fontWeight: "bold" },
  statLabel: { color: "#a1a1aa", fontSize: 12, marginTop: 2 },
  bottomBar: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#14111f",
    borderTopWidth: 1,
    borderTopColor: "#262138",
    paddingVertical: 10,
  },
  bottomItem: { paddingHorizontal: 6 },
  bottomText: { color: "#a1a1aa", fontSize: 12, fontWeight: "600" },
  bottomTextActive: { color: "#e9d5ff", fontWeight: "700" },
  toast: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    zIndex: 99,
    backgroundColor: "#1f1235",
    borderColor: "#7c3aed",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toastText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
  },
  closeBtn: { color: "#c4b5fd", fontSize: 16, paddingLeft: 8 },
  form: { flex: 1, justifyContent: "center", paddingHorizontal: 20, width: "100%" },
  title: { color: "#ffffff", fontSize: 22, fontWeight: "bold", marginBottom: 16, textAlign: "left" },
  subTitle: { color: "#d8b4fe", fontSize: 14, marginBottom: 12, textAlign: "right" },
  input: {
    backgroundColor: "#14111f",
    color: "#ffffff",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#262138",
    textAlign: "right",
  },
  passwordBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#14111f",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#262138",
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    color: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlign: "right",
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  eyeText: { fontSize: 16 },
  button: {
    backgroundColor: "#3b1d6e",
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: "#e9d5ff", fontSize: 15, fontWeight: "600" },
  recoveryRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 14,
  },
  recoveryLink: { color: "#a78bfa", fontSize: 13 },
  link: { color: "#6b7280", fontSize: 13, textAlign: "center", marginTop: 16 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#14111f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#7c3aed",
    padding: 16,
    maxHeight: "80%",
  },
  commentsList: { maxHeight: 180, marginBottom: 10 },
});
