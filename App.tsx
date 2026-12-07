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
} from "react-native";

let supabaseClient: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("./supabase");
  supabaseClient = mod.supabase || mod.default || null;
} catch {
  supabaseClient = null;
}

type Mode = "login" | "forgot_password" | "forgot_username";
type FeedTab = "for_you" | "following" | "explore";
type BottomTab = "home" | "friends" | "inbox" | "profile";

interface SuggestionItem {
  id: string;
  name: string;
  mutual: string;
  followed: boolean;
}

interface PostItem {
  id: string;
  author: string;
  tag: string;
  body: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
}

const INITIAL_SUGGESTIONS: SuggestionItem[] = [
  { id: "1", name: "سالم العتيبي", mutual: "3 أصدقاء مشتركين", followed: false },
  { id: "2", name: "نورة الشهري", mutual: "5 أصدقاء مشتركين", followed: false },
  { id: "3", name: "طارق الدوسري", mutual: "صديق مشترك واحد", followed: false },
];

const INITIAL_POSTS: PostItem[] = [
  {
    id: "p1",
    author: "فهد الزهراني",
    tag: "#KUSHA56 #مجتمع",
    body: "أهلاً بالجميع في النسخة الجديدة من KUSHA56، شاركونا يومياتكم وأفكاركم هنا.",
    likes: 128,
    comments: 19,
    liked: false,
    saved: false,
  },
  {
    id: "p2",
    author: "مها القحطاني",
    tag: "#قصص #تفاعل",
    body: "تجربة واجهة داكنة مريحة للعين مع وصول سريع للقصص والرسائل والاقتراحات.",
    likes: 84,
    comments: 11,
    liked: false,
    saved: false,
  },
];

export default function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const [feedTab, setFeedTab] = useState<FeedTab>("for_you");
  const [bottomTab, setBottomTab] = useState<BottomTab>("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [quickPost, setQuickPost] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>(INITIAL_SUGGESTIONS);
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);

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

  const handleLogout = async () => {
    try {
      if (supabaseClient?.auth?.signOut) {
        await supabaseClient.auth.signOut();
      }
    } catch {
      // تجاهل أخطاء الخروج غير الحرجة
    }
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
        showMessage(`تم إرسال تأكيد اسم المستخدم إلى البريد ${targetEmail}`);
      }
      setRecoveryEmail("");
      setMode("login");
    } catch (e: any) {
      showMessage(e?.message || "حدث خطأ أثناء إرسال التأكيد");
    } finally {
      setLoading(false);
    }
  };

  const toggleFollow = (id: string) => {
    setSuggestions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextState = !item.followed;
        showMessage(
          nextState ? `تمت متابعة ${item.name}` : `تم إلغاء متابعة ${item.name}`
        );
        return { ...item, followed: nextState };
      })
    );
  };

  const toggleLike = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextLiked = !p.liked;
        return {
          ...p,
          liked: nextLiked,
          likes: nextLiked ? p.likes + 1 : Math.max(0, p.likes - 1),
        };
      })
    );
  };

  const toggleSave = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p))
    );
  };

  const handleAddQuickPost = () => {
    const text = quickPost.trim();
    if (!text) {
      showMessage("اكتب منشوراً أو فكرة أولاً");
      return;
    }
    const newPost: PostItem = {
      id: `p_${Date.now()}`,
      author: userEmail?.split("@")[0] || "مستخدم KUSHA56",
      tag: "#جديد",
      body: text,
      likes: 1,
      comments: 0,
      liked: true,
      saved: false,
    };
    setPosts((prev) => [newPost, ...prev]);
    setQuickPost("");
    showMessage("تم نشر المنشور في KUSHA56");
  };

  const filteredPosts = posts.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      p.author.toLowerCase().includes(q) ||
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
          {/* شريط علوي */}
          <View style={styles.topBar}>
            <Text style={styles.brandTitle}>KUSHA56</Text>
            <View style={styles.topActions}>
              <TouchableOpacity
                style={styles.iconBadge}
                onPress={() => showMessage("إنشاء قصة أو منشور جديد")}
              >
                <Text style={styles.iconBadgeText}>＋</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBadge}
                onPress={() => setBottomTab("inbox")}
              >
                <Text style={styles.iconBadgeText}>💬 7</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* تبويبات الخلاصة العلوية */}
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
              onPress={() => setFeedTab("explore")}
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
                {/* بحث سريع */}
                <TextInput
                  style={styles.searchInput}
                  placeholder="🔍 ابحث في KUSHA56..."
                  placeholderTextColor="#71717a"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />

                {/* صندوق منشور سريع */}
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

                {/* شريط القصص */}
                <Text style={styles.sectionTitle}>القصص</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.storiesRow}
                >
                  <TouchableOpacity
                    style={styles.myStoryCard}
                    onPress={() => showMessage("إضافة قصة جديدة إلى KUSHA56")}
                  >
                    <View style={styles.storyPlusCircle}>
                      <Text style={styles.storyPlusText}>+</Text>
                    </View>
                    <Text style={styles.storyLabel}>قصتك</Text>
                  </TouchableOpacity>

                  <View style={styles.storyCard}>
                    <Text style={styles.storyAuthor}>فهد الزهراني</Text>
                    <Text style={styles.storyPreview}>يوميات وسوالف</Text>
                  </View>

                  <View style={styles.storyCard}>
                    <Text style={styles.storyAuthor}>مها القحطاني</Text>
                    <Text style={styles.storyPreview}>لقطات اليوم</Text>
                  </View>
                </ScrollView>

                {/* اقتراحات قد تعجبك */}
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

                {/* المنشورات */}
                <Text style={styles.sectionTitle}>الخلاصة</Text>
                {filteredPosts.map((post) => (
                  <View key={post.id} style={styles.postCard}>
                    <View style={styles.postHeader}>
                      <View style={styles.smallAvatar}>
                        <Text style={styles.smallAvatarText}>
                          {post.author.slice(0, 1)}
                        </Text>
                      </View>
                      <View style={styles.postMeta}>
                        <Text style={styles.postAuthor}>{post.author}</Text>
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
                          {post.liked ? "💜" : "🤍"} {post.likes}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.postActionBtn}
                        onPress={() =>
                          showMessage(`التعليقات على منشور ${post.author}`)
                        }
                      >
                        <Text style={styles.postActionText}>
                          💬 {post.comments}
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
                <Text style={styles.panelSub}>
                  لديك رسائل وتنبيهات جديدة داخل KUSHA56.
                </Text>
                <View style={styles.msgItem}>
                  <Text style={styles.postAuthor}>فهد الزهراني</Text>
                  <Text style={styles.postBody}>أهلاً بك في KUSHA56!</Text>
                </View>
                <View style={styles.msgItem}>
                  <Text style={styles.postAuthor}>مها القحطاني</Text>
                  <Text style={styles.postBody}>تفاعلت مع منشورك الأخير.</Text>
                </View>
              </View>
            )}

            {bottomTab === "profile" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>الملف الشخصي</Text>
                <Text style={styles.panelSub}>{userEmail}</Text>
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

          {/* شريط تنقل سفلي */}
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

              <TouchableOpacity
                onPress={() => showMessage("إنشاء حساب جديد في KUSHA56")}
              >
                <Text style={styles.link}>حساب جديد</Text>
              </TouchableOpacity>
            </>
          )}

          {mode !== "login" && (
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#090612",
  },
  mainShell: {
    flex: 1,
    backgroundColor: "#090612",
  },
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
  brandTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },
  topActions: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  iconBadge: {
    backgroundColor: "#14111f",
    borderWidth: 1,
    borderColor: "#262138",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  iconBadgeText: {
    color: "#e9d5ff",
    fontSize: 13,
    fontWeight: "600",
  },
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
  feedTabActive: {
    borderBottomColor: "#7c3aed",
  },
  feedTabText: {
    color: "#71717a",
    fontSize: 14,
    fontWeight: "600",
  },
  feedTabTextActive: {
    color: "#ffffff",
  },
  scrollContent: {
    flex: 1,
  },
  scrollPadding: {
    padding: 14,
    paddingBottom: 24,
  },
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
  composerBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  sectionTitle: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 10,
    marginTop: 4,
  },
  storiesRow: {
    marginBottom: 14,
  },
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
  storyPlusText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },
  storyLabel: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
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
  storyPreview: {
    color: "#d8b4fe",
    fontSize: 11,
    textAlign: "right",
  },
  suggestionsRow: {
    marginBottom: 14,
  },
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
  avatarText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
  },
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
  followedBtn: {
    backgroundColor: "#1e293b",
  },
  followBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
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
  smallAvatarText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "bold",
  },
  postMeta: {
    flex: 1,
  },
  postAuthor: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  postTag: {
    color: "#a78bfa",
    fontSize: 12,
    textAlign: "right",
  },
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
  postActionBtn: {
    paddingHorizontal: 8,
  },
  postActionText: {
    color: "#d4d4d8",
    fontSize: 13,
  },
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
    marginBottom: 6,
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
  statsRow: {
    flexDirection: "row-reverse",
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#090612",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#262138",
  },
  statNum: {
    color: "#e9d5ff",
    fontSize: 18,
    fontWeight: "bold",
  },
  statLabel: {
    color: "#a1a1aa",
    fontSize: 12,
    marginTop: 2,
  },
  bottomBar: {
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#14111f",
    borderTopWidth: 1,
    borderTopColor: "#262138",
    paddingVertical: 10,
  },
  bottomItem: {
    paddingHorizontal: 6,
  },
  bottomText: {
    color: "#a1a1aa",
    fontSize: 12,
    fontWeight: "600",
  },
  bottomTextActive: {
    color: "#e9d5ff",
    fontWeight: "700",
  },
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
  closeBtn: {
    color: "#c4b5fd",
    fontSize: 16,
    paddingLeft: 8,
  },
  form: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    width: "100%",
  },
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "left",
  },
  subTitle: {
    color: "#d8b4fe",
    fontSize: 14,
    marginBottom: 12,
    textAlign: "right",
  },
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
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eyeText: {
    fontSize: 16,
  },
  button: {
    backgroundColor: "#3b1d6e",
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#e9d5ff",
    fontSize: 15,
    fontWeight: "600",
  },
  recoveryRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginTop: 14,
  },
  recoveryLink: {
    color: "#a78bfa",
    fontSize: 13,
  },
  link: {
    color: "#6b7280",
    fontSize: 13,
    textAlign: "center",
    marginTop: 16,
  },
});
