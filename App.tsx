import React, { useState } from "react";
import { SafeAreaView, View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, StatusBar } from "react-native";

type Post = { id: string; user: string; handle: string; text: string; likes: number; liked: boolean };

const INITIAL_POSTS: Post[] = [
  { id: "1", user: "فريق KUSHA56", handle: "@kusha56", text: "أهلاً بكم في النسخة الأولية من KUSHA56.", likes: 12, liked: false },
  { id: "2", user: "طارق العتيبي", handle: "@tariq_dev", text: "اختبار الخلاصة والتفاعل السريع.", likes: 7, liked: false }
];

export default function App() {
  const [tab, setTab] = useState<"feed" | "dm" | "profile">("feed");
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [newPost, setNewPost] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<string[]>(["مرحباً بك في الرسائل المباشرة داخل KUSHA56."]);

  const addPost = () => {
    const trimmed = newPost.trim();
    if (!trimmed) return;
    setPosts([{ id: Date.now().toString(), user: "مستخدم KUSHA56", handle: "@member", text: trimmed, likes: 0, liked: false }, ...posts]);
    setNewPost("");
  };

  const toggleLike = (id: string) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p)));
  };

  const sendMessage = () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, trimmed]);
    setMessage("");
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d1117" />
      <View style={styles.header}>
        <Text style={styles.brand}>KUSHA56</Text>
        <Text style={styles.badge}>MVP</Text>
      </View>
      {tab === "feed" && (
        <View style={styles.content}>
          <View style={styles.composer}>
            <TextInput style={styles.input} placeholder="ماذا يدور في بالك؟" placeholderTextColor="#7d8590" value={newPost} onChangeText={setNewPost} />
            <TouchableOpacity style={styles.primaryBtn} onPress={addPost}><Text style={styles.btnText}>نشر</Text></TouchableOpacity>
          </View>
          <FlatList data={posts} keyExtractor={(item) => item.id} contentContainerStyle={{ gap: 10, paddingBottom: 16 }} renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}><Text style={styles.userName}>{item.user}</Text><Text style={styles.handle}>{item.handle}</Text></View>
              <Text style={styles.postText}>{item.text}</Text>
              <TouchableOpacity style={styles.likeBtn} onPress={() => toggleLike(item.id)}><Text style={styles.likeText}>{item.liked ? "♥" : "♡"} إعجاب ({item.likes})</Text></TouchableOpacity>
            </View>
          )} />
        </View>
      )}
      {tab === "dm" && (
        <View style={styles.content}>
          <FlatList data={messages} keyExtractor={(_, idx) => String(idx)} contentContainerStyle={{ gap: 8, paddingBottom: 12 }} renderItem={({ item }) => (
            <View style={styles.msgBubble}><Text style={styles.postText}>{item}</Text></View>
          )} />
          <View style={styles.composer}>
            <TextInput style={styles.input} placeholder="اكتب رسالة..." placeholderTextColor="#7d8590" value={message} onChangeText={setMessage} />
            <TouchableOpacity style={styles.primaryBtn} onPress={sendMessage}><Text style={styles.btnText}>إرسال</Text></TouchableOpacity>
          </View>
        </View>
      )}
      {tab === "profile" && (
        <View style={styles.profileBox}>
          <Text style={styles.profileTitle}>حساب KUSHA56</Text>
          <Text style={styles.handle}>@member</Text>
          <Text style={styles.postText}>النسخة الأولية قيد التطوير المستمر عبر Expo وGitHub.</Text>
        </View>
      )}
      <View style={styles.tabBar}>
        <TouchableOpacity onPress={() => setTab("feed")}><Text style={[styles.tabText, tab === "feed" && styles.activeTab]}>الخلاصة</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setTab("dm")}><Text style={[styles.tabText, tab === "dm" && styles.activeTab]}>الرسائل</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setTab("profile")}><Text style={[styles.tabText, tab === "profile" && styles.activeTab]}>الملف</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d1117" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#21262d" },
  brand: { color: "#ffffff", fontSize: 20, fontWeight: "800" },
  badge: { color: "#58a6ff", fontSize: 12, fontWeight: "700", backgroundColor: "#161b22", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  content: { flex: 1, padding: 14 },
  composer: { flexDirection: "row", gap: 8, marginBottom: 12 },
  input: { flex: 1, backgroundColor: "#161b22", color: "#ffffff", borderWidth: 1, borderColor: "#30363d", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  primaryBtn: { backgroundColor: "#238636", borderRadius: 10, justifyContent: "center", paddingHorizontal: 16 },
  btnText: { color: "#ffffff", fontWeight: "700" },
  card: { backgroundColor: "#161b22", borderWidth: 1, borderColor: "#21262d", borderRadius: 12, padding: 14, gap: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  userName: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  handle: { color: "#8b949e", fontSize: 12 },
  postText: { color: "#e6edf3", lineHeight: 20 },
  likeBtn: { alignSelf: "flex-start", paddingTop: 4 },
  likeText: { color: "#58a6ff", fontWeight: "600" },
  msgBubble: { backgroundColor: "#161b22", borderWidth: 1, borderColor: "#30363d", borderRadius: 12, padding: 12 },
  profileBox: { flex: 1, padding: 20, gap: 10 },
  profileTitle: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  tabBar: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 12, borderTopWidth: 1, borderTopColor: "#21262d", backgroundColor: "#161b22" },
  tabText: { color: "#8b949e", fontWeight: "600" },
  activeTab: { color: "#58a6ff", fontWeight: "800" }
});
