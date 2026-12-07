import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { supabase } from "./supabase";

type PostRow = {
  id: string;
  author_name: string;
  handle: string;
  content: string;
  likes: number;
};

type MessageRow = {
  id: string;
  sender: string;
  body: string;
};

export default function App() {
  const [tab, setTab] = useState<"feed" | "dm" | "profile">("feed");
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [newPost, setNewPost] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const { data: postsData } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: msgsData } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });

    if (postsData) setPosts(postsData);
    if (msgsData) setMessages(msgsData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const addPost = async () => {
    const trimmed = newPost.trim();
    if (!trimmed) return;
    setNewPost("");
    const { data, error } = await supabase
      .from("posts")
      .insert([{ author_name: "مبدع KUSHA56", handle: "@member", content: trimmed, likes: 0 }])
      .select()
      .single();
    if (error) {
      console.error("POST ERROR:", error);
      alert("خطأ في النشر: " + error.message);
      return;
    }
    if (data) {
      setPosts((prev) => [data, ...prev]);
      setPostText("");
    }
  };

  const toggleLike = async (item: PostRow) => {
    const nextLikes = item.likes + 1;
    setPosts((prev) => prev.map((p) => (p.id === item.id ? { ...p, likes: nextLikes } : p)));
    await supabase.from("posts").update({ likes: nextLikes }).eq("id", item.id);
  };

  const sendMessage = async () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    setMessage("");
    const { data } = await supabase
      .from("messages")
      .insert([{ sender: "مستخدم KUSHA56", body: trimmed }])
      .select()
      .single();

    if (data) setMessages((prev) => [...prev, data]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d1117" />

      <View style={styles.header}>
        <Text style={styles.brand}>KUSHA56</Text>
        <Text style={styles.badge}>SUPABASE</Text>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#58a6ff" />
        </View>
      ) : (
        <>
          {tab === "feed" && (
            <View style={styles.content}>
              <View style={styles.composer}>
                <TextInput
                  style={styles.input}
                  placeholder="ماذا يدور في بالك؟"
                  placeholderTextColor="#7d8590"
                  value={newPost}
                  onChangeText={setNewPost}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={addPost}>
                  <Text style={styles.btnText}>نشر</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
                renderItem={({ item }) => (
                  <View style={styles.card}>
                    <View style={styles.cardTop}>
                      <Text style={styles.userName}>{item.author_name}</Text>
                      <Text style={styles.handle}>{item.handle}</Text>
                    </View>
                    <Text style={styles.postText}>{item.content}</Text>
                    <TouchableOpacity style={styles.likeBtn} onPress={() => toggleLike(item)}>
                      <Text style={styles.likeText}>♥ إعجاب ({item.likes})</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            </View>
          )}

          {tab === "dm" && (
            <View style={styles.content}>
              <FlatList
                data={messages}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
                renderItem={({ item }) => (
                  <View style={styles.msgBubble}>
                    <Text style={styles.postText}>{item.body}</Text>
                  </View>
                )}
              />
              <View style={styles.composer}>
                <TextInput
                  style={styles.input}
                  placeholder="اكتب رسالة..."
                  placeholderTextColor="#7d8590"
                  value={message}
                  onChangeText={setMessage}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={sendMessage}>
                  <Text style={styles.btnText}>إرسال</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {tab === "profile" && (
            <View style={styles.profileBox}>
              <Text style={styles.profileTitle}>حساب KUSHA56</Text>
              <Text style={styles.handle}>@member</Text>
              <Text style={styles.postText}>
                البيانات متصلة مباشرة بقاعدة بيانات KUSHA56 عبر Supabase.
              </Text>
            </View>
          )}
        </>
      )}

      <View style={styles.tabBar}>
        <TouchableOpacity onPress={() => setTab("feed")}>
          <Text style={[styles.tabText, tab === "feed" && styles.activeTab]}>الخلاصة</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setTab("dm")}>
          <Text style={[styles.tabText, tab === "dm" && styles.activeTab]}>الرسائل</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setTab("profile")}>
          <Text style={[styles.tabText, tab === "profile" && styles.activeTab]}>الملف</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d1117" },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#21262d",
  },
  brand: { color: "#ffffff", fontSize: 20, fontWeight: "800" },
  badge: {
    color: "#58a6ff",
    fontSize: 12,
    fontWeight: "700",
    backgroundColor: "#161b22",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  content: { flex: 1, padding: 14 },
  composer: { flexDirection: "row", gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    backgroundColor: "#161b22",
    color: "#ffffff",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  primaryBtn: {
    backgroundColor: "#238636",
    borderRadius: 10,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  btnText: { color: "#ffffff", fontWeight: "700" },
  card: {
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#21262d",
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  userName: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  handle: { color: "#8b949e", fontSize: 12 },
  postText: { color: "#e6edf3", lineHeight: 20 },
  likeBtn: { alignSelf: "flex-start", paddingTop: 4 },
  likeText: { color: "#58a6ff", fontWeight: "600" },
  msgBubble: {
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 12,
    padding: 12,
  },
  profileBox: { flex: 1, padding: 20, gap: 10 },
  profileTitle: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  tabBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#21262d",
    backgroundColor: "#161b22",
  },
  tabText: { color: "#8b949e", fontWeight: "600" },
  activeTab: { color: "#58a6ff", fontWeight: "800" },
});
