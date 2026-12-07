import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

interface PostRow {
  id: string;
  author_name: string;
  handle: string;
  content: string;
  likes: number;
  created_at: string;
}

interface MessageRow {
  id: string;
  sender: string;
  body: string;
  created_at: string;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [tab, setTab] = useState<"feed" | "messages">("feed");
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [postText, setPostText] = useState("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [messageText, setMessageText] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession ?? null);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    loadPosts();
    loadMessages();
  }, [session]);

  const loadPosts = async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("LOAD POSTS ERROR:", error);
      return;
    }
    if (data) setPosts(data);
  };

  const loadMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) {
      console.error("LOAD MESSAGES ERROR:", error);
      return;
    }
    if (data) setMessages(data);
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      Alert.alert("تنبيه", "أدخل البريد الإلكتروني وكلمة المرور");
      return;
    }

    setSubmittingAuth(true);
    try {
      if (isSignUp) {
        const cleanName = displayName.trim() || cleanEmail.split("@")[0];
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { display_name: cleanName },
          },
        });
        if (error) {
          Alert.alert("خطأ إنشاء الحساب", error.message);
          return;
        }
        Alert.alert("تم", "تم إنشاء الحساب بنجاح");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          Alert.alert("خطأ تسجيل الدخول", error.message);
          return;
        }
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const activeName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "مبدع KUSHA56";

  const activeHandle = "@" + (session?.user?.email?.split("@")[0] || "member");

  const addPost = async () => {
    const trimmed = postText.trim();
    if (!trimmed) return;

    const { data, error } = await supabase
      .from("posts")
      .insert([
        {
          author_name: activeName,
          handle: activeHandle,
          content: trimmed,
          likes: 0,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("POST ERROR:", error);
      Alert.alert("خطأ في النشر", error.message);
      return;
    }
    if (data) {
      setPosts((prev) => [data, ...prev]);
      setPostText("");
    }
  };

  const toggleLike = async (item: PostRow) => {
    const nextLikes = item.likes + 1;
    setPosts((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, likes: nextLikes } : p))
    );
    await supabase.from("posts").update({ likes: nextLikes }).eq("id", item.id);
  };

  const sendMessage = async () => {
    const trimmed = messageText.trim();
    if (!trimmed) return;
    setMessageText("");

    const { data, error } = await supabase
      .from("messages")
      .insert([{ sender: activeName, body: trimmed }])
      .select()
      .single();

    if (error) {
      console.error("MESSAGE ERROR:", error);
      Alert.alert("خطأ في الإرسال", error.message);
      return;
    }
    if (data) {
      setMessages((prev) => [...prev, data]);
    }
  };

  if (authLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0d1117" />
        <View style={styles.authBox}>
          <Text style={styles.brand}>KUSHA56</Text>
          <Text style={styles.subText}>جاري التحقق من الجلسة...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0d1117" />
        <View style={styles.authBox}>
          <Text style={styles.brand}>KUSHA56</Text>
          <Text style={styles.authTitle}>
            {isSignUp ? "إنشاء حساب جديد" : "تسجيل الدخول"}
          </Text>

          {isSignUp && (
            <TextInput
              style={styles.authInput}
              placeholder="الاسم الظاهر"
              placeholderTextColor="#7d8590"
              value={displayName}
              onChangeText={setDisplayName}
            />
          )}

          <TextInput
            style={styles.authInput}
            placeholder="البريد الإلكتروني"
            placeholderTextColor="#7d8590"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.authInput}
            placeholder="كلمة المرور"
            placeholderTextColor="#7d8590"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={styles.authBtn}
            onPress={handleAuth}
            disabled={submittingAuth}
          >
            <Text style={styles.authBtnText}>
              {submittingAuth
                ? "جاري التنفيذ..."
                : isSignUp
                ? "إنشاء الحساب"
                : "دخول"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIsSignUp((v) => !v)}>
            <Text style={styles.switchAuthText}>
              {isSignUp
                ? "لديك حساب بالفعل؟ سجل دخولك"
                : "ليس لديك حساب؟ أنشئ حساباً"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d1117" />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>KUSHA56</Text>
          <Text style={styles.userBadge}>{activeName} • {activeHandle}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
          <Text style={styles.logoutText}>خروج</Text>
        </TouchableOpacity>
      </View>

      {tab === "feed" ? (
        <View style={styles.body}>
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder="ماذا يدور في بالك؟"
              placeholderTextColor="#7d8590"
              value={postText}
              onChangeText={setPostText}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={addPost}>
              <Text style={styles.btnText}>نشر</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={posts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.author}>
                  {item.author_name} <Text style={styles.handle}>{item.handle}</Text>
                </Text>
                <Text style={styles.content}>{item.content}</Text>
                <TouchableOpacity onPress={() => toggleLike(item)}>
                  <Text style={styles.like}>♥ {item.likes}</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      ) : (
        <View style={styles.body}>
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.msgCard}>
                <Text style={styles.sender}>{item.sender}</Text>
                <Text style={styles.content}>{item.body}</Text>
              </View>
            )}
          />
          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder="اكتب رسالة..."
              placeholderTextColor="#7d8590"
              value={messageText}
              onChangeText={setMessageText}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={sendMessage}>
              <Text style={styles.btnText}>إرسال</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.tabs}>
        <TouchableOpacity style={styles.tabBtn} onPress={() => setTab("feed")}>
          <Text style={[styles.tabText, tab === "feed" && styles.activeTab]}>
            الخلاصة
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabBtn}
          onPress={() => setTab("messages")}
        >
          <Text style={[styles.tabText, tab === "messages" && styles.activeTab]}>
            الرسائل
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d1117" },
  authBox: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  authTitle: {
    color: "#e6edf3",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
  },
  subText: { color: "#8b949e", fontSize: 14 },
  authInput: {
    backgroundColor: "#161b22",
    color: "#e6edf3",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  authBtn: {
    backgroundColor: "#238636",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  authBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  switchAuthText: {
    color: "#58a6ff",
    textAlign: "center",
    marginTop: 8,
    fontSize: 13,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#21262d",
  },
  brand: { color: "#e6edf3", fontSize: 18, fontWeight: "800" },
  userBadge: { color: "#8b949e", fontSize: 12, marginTop: 2 },
  logoutBtn: {
    backgroundColor: "#21262d",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: { color: "#f85149", fontSize: 12, fontWeight: "700" },
  body: { flex: 1, padding: 12 },
  composer: { flexDirection: "row", gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    backgroundColor: "#161b22",
    color: "#e6edf3",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  primaryBtn: {
    backgroundColor: "#238636",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  btnText: { color: "#ffffff", fontWeight: "700" },
  card: {
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#21262d",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    gap: 6,
  },
  author: { color: "#e6edf3", fontWeight: "700" },
  handle: { color: "#8b949e", fontWeight: "400" },
  content: { color: "#e6edf3", fontSize: 14 },
  like: { color: "#ff7b72", fontWeight: "700", marginTop: 4 },
  msgCard: {
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#21262d",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    gap: 4,
  },
  sender: { color: "#58a6ff", fontSize: 12, fontWeight: "700" },
  tabs: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#21262d",
    backgroundColor: "#0d1117",
  },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabText: { color: "#8b949e", fontWeight: "600" },
  activeTab: { color: "#e6edf3" },
});
