import React, { useEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Post = {
  id: string;
  author_name: string;
  handle: string;
  content: string;
  likes: number;
  liked_by_me?: boolean;
};

type Msg = { id: string; sender: string; body: string };
type Tab = "home" | "search" | "friends" | "messages" | "profile";
type CallMode = "voice" | "video" | null;

const STORIES = [
  { id: "1", name: "فؤاد", note: "جديد على KUSHA56" },
  { id: "2", name: "ليلى", note: "تصميم داكن" },
  { id: "3", name: "سالم", note: "بث مباشر" },
  { id: "4", name: "سارة", note: "لقطات اليوم" },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const [tab, setTab] = useState<Tab>("home");
  const [filter, setFilter] = useState<"all" | "images" | "videos">("all");
  const [storyNote, setStoryNote] = useState("");
  const [search, setSearch] = useState("");
  const [attach, setAttach] = useState<"none" | "image" | "video" | "live">("none");

  const [posts, setPosts] = useState<Post[]>([]);
  const [postText, setPostText] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [msgText, setMsgText] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [live, setLive] = useState(false);

  const [callMode, setCallMode] = useState<CallMode>(null);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activeName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "KUSHA56";
  const activeHandle = "@" + (session?.user?.email?.split("@")[0] || "member");
  const avatarChar = activeName.trim().charAt(0).toUpperCase() || "K";

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s ?? null)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    setNameInput(session.user.user_metadata?.display_name || activeName);
    syncAll(session.user.id);

    const ch = supabase
      .channel("kusha56-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () =>
        syncAll(session.user.id)
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (p) => {
          const m = p.new as Msg;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        }
      )
      .subscribe((st) => setLive(st === "SUBSCRIBED"));

    return () => {
      setLive(false);
      supabase.removeChannel(ch);
    };
  }, [session]);

  useEffect(() => {
    if (Platform.OS === "web" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [callMode, camOff]);

  const syncAll = async (uid?: string) => {
    const [{ data: pData }, { data: mData }, { data: lData }] = await Promise.all([
      supabase.from("posts").select("*").order("created_at", { ascending: false }),
      supabase.from("messages").select("*").order("created_at", { ascending: true }),
      uid
        ? supabase.from("post_likes").select("post_id").eq("user_id", uid)
        : Promise.resolve({ data: [] }),
    ]);
    const liked = new Set((lData || []).map((r: any) => String(r.post_id)));
    if (pData)
      setPosts(pData.map((r: any) => ({ ...r, liked_by_me: liked.has(String(r.id)) })));
    if (mData) setMessages(mData);
  };

  const handleAuth = async () => {
    if (!email.trim() || !password) return Alert.alert("تنبيه", "أدخل البريد وكلمة المرور");
    const res = isSignUp
      ? await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() || email.split("@")[0] } },
        })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (res.error) Alert.alert("خطأ", res.error.message);
  };

  const addPost = async () => {
    const tag =
      attach === "image"
        ? "[صورة] "
        : attach === "video"
        ? "[فيديو] "
        : attach === "live"
        ? "[بث مباشر] "
        : "";
    const content = `${tag}${postText.trim()}`.trim();
    if (!content) return;
    setPostText("");
    setAttach("none");
    const { data } = await supabase
      .from("posts")
      .insert([{ author_name: activeName, handle: activeHandle, content, likes: 0 }])
      .select()
      .single();
    if (data) setPosts((prev) => [{ ...data, liked_by_me: false }, ...prev]);
  };

  const toggleLike = async (item: Post) => {
    const nextLiked = !item.liked_by_me;
    const nextLikes = Math.max(0, (item.likes || 0) + (nextLiked ? 1 : -1));
    setPosts((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, likes: nextLikes, liked_by_me: nextLiked } : p))
    );
    if (session?.user?.id) {
      if (nextLiked)
        await supabase.from("post_likes").insert([{ post_id: item.id, user_id: session.user.id }]);
      else
        await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", item.id)
          .eq("user_id", session.user.id);
    }
    await supabase.from("posts").update({ likes: nextLikes }).eq("id", item.id);
  };

  const deletePost = async (id: string) => {
    await supabase.from("posts").delete().eq("id", id);
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const sendMsg = async () => {
    if (!msgText.trim()) return;
    const body = msgText.trim();
    setMsgText("");
    const { data } = await supabase
      .from("messages")
      .insert([{ sender: activeName, body }])
      .select()
      .single();
    if (data) setMessages((prev) => [...prev, data]);
  };

  const stopCallMedia = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startCall = async (mode: "voice" | "video") => {
    stopCallMedia();
    setMuted(false);
    setCamOff(mode === "voice");
    if (Platform.OS === "web" && navigator.mediaDevices?.getUserMedia) {
      try {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === "video",
        });
      } catch {}
    }
    setCallMode(mode);
    const { data } = await supabase
      .from("messages")
      .insert([{ sender: activeName, body: mode === "video" ? "📹 بدأ مكالمة فيديو" : "📞 بدأ مكالمة هاتفية" }])
      .select()
      .single();
    if (data) setMessages((prev) => [...prev, data]);
  };

  const endCall = async () => {
    const mode = callMode;
    stopCallMedia();
    setCallMode(null);
    if (mode) {
      const { data } = await supabase
        .from("messages")
        .insert([{ sender: activeName, body: mode === "video" ? "📹 انتهت مكالمة الفيديو" : "📞 انتهت المكالمة الهاتفية" }])
        .select()
        .single();
      if (data) setMessages((prev) => [...prev, data]);
    }
  };

  const saveName = async () => {
    const next = nameInput.trim();
    if (!next) return;
    const { data } = await supabase.auth.updateUser({ data: { display_name: next } });
    if (data?.session) setSession(data.session);
    await supabase.from("posts").update({ author_name: next }).eq("handle", activeHandle);
    setPosts((prev) => prev.map((p) => (p.handle === activeHandle ? { ...p, author_name: next } : p)));
    Alert.alert("تم", "تم تحديث الاسم");
  };

  if (loading) return <View style={s.center}><Text style={s.txt}>KUSHA56...</Text></View>;

  if (!session) {
    return (
      <SafeAreaView style={s.box}>
        <View style={s.auth}>
          <Text style={s.brand}>KUSHA56</Text>
          {isSignUp && (
            <TextInput style={s.inp} placeholder="الاسم الظاهر" placeholderTextColor="#7c7596" value={displayName} onChangeText={setDisplayName} />
          )}
          <TextInput style={s.inp} placeholder="البريد الإلكتروني" placeholderTextColor="#7c7596" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <TextInput style={s.inp} placeholder="كلمة المرور" placeholderTextColor="#7c7596" secureTextEntry value={password} onChangeText={setPassword} />
          <TouchableOpacity style={s.btn} onPress={handleAuth}>
            <Text style={s.btnTxt}>{isSignUp ? "إنشاء حساب" : "دخول"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsSignUp((v) => !v)}>
            <Text style={s.link}>{isSignUp ? "لديك حساب؟ سجل دخولك" : "حساب جديد"}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const visiblePosts = posts.filter((p) => {
    if (filter === "images") return p.content.includes("صورة");
    if (filter === "videos") return p.content.includes("فيديو");
    return true;
  });

  const renderPost = (item: Post, canDelete = false) => (
    <View key={item.id} style={s.card}>
      <View style={s.rowBetween}>
        <Text style={s.author}>{item.author_name} <Text style={s.handle}>{item.handle}</Text></Text>
        {canDelete && (
          <TouchableOpacity style={s.delBtn} onPress={() => deletePost(item.id)}>
            <Text style={s.delTxt}>حذف</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={s.txt}>{item.content}</Text>
      {item.content.includes("صورة") && <View style={s.mediaBox}><Text style={s.mediaTxt}>🖼️ صورة</Text></View>}
      {item.content.includes("فيديو") && <View style={s.mediaBox}><Text style={s.mediaTxt}>▶ فيديو</Text></View>}
      <TouchableOpacity onPress={() => toggleLike(item)}>
        <Text style={[s.like, item.liked_by_me && s.liked]}>
          {item.liked_by_me ? "♥" : "♡"} {item.likes}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={s.box}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => setTab("search")}><Text style={s.txt}>🔍</Text></TouchableOpacity>
        <Text style={s.brand}>KUSHA56 <Text style={s.live}>{live ? "● مباشر" : "○"}</Text></Text>
        <TouchableOpacity style={s.avatar} onPress={() => setTab("profile")}><Text style={s.btnTxt}>{avatarChar}</Text></TouchableOpacity>
      </View>

      {callMode && (
        <View style={s.callBox}>
          <Text style={s.link}>{callMode === "video" ? "مكالمة فيديو نشطة" : "مكالمة هاتفية نشطة"}</Text>
          {Platform.OS === "web" && callMode === "video" && !camOff && (
            <View style={s.vidWrap}>
              {React.createElement("video", { ref: videoRef, autoPlay: true, playsInline: true, muted: true, style: { width: "100%", height: "100%", objectFit: "cover" } })}
            </View>
          )}
          <View style={s.row}>
            <TouchableOpacity style={s.chip} onPress={() => {
              const next = !muted;
              setMuted(next);
              streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
            }}><Text style={s.txt}>{muted ? "إلغاء الكتم" : "كتم"}</Text></TouchableOpacity>
            {callMode === "video" && (
              <TouchableOpacity style={s.chip} onPress={() => {
                const next = !camOff;
                setCamOff(next);
                streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = !next));
              }}><Text style={s.txt}>{camOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}</Text></TouchableOpacity>
            )}
            <TouchableOpacity style={s.delBtn} onPress={endCall}><Text style={s.delTxt}>إنهاء</Text></TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView style={s.scroll} contentContainerStyle={s.pad}>
        {tab === "home" && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.stories}>
              {STORIES.map((st) => (
                <TouchableOpacity key={st.id} style={s.story} onPress={() => setStoryNote(storyNote === st.note ? "" : `${st.name}: ${st.note}`)}>
                  <View style={s.ring}><Text style={s.storyTxt}>{st.name.charAt(0)}</Text></View>
                  <Text style={s.handle}>{st.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {!!storyNote && <View style={s.card}><Text style={s.link}>{storyNote}</Text></View>}

            <View style={s.card}>
              <TextInput style={s.inp} placeholder="بم تفكر الآن؟" placeholderTextColor="#7c7596" value={postText} onChangeText={setPostText} />
              <View style={s.rowBetween}>
                <View style={s.row}>
                  <TouchableOpacity style={[s.chip, attach === "image" && s.chipOn]} onPress={() => setAttach(attach === "image" ? "none" : "image")}><Text style={s.txt}>صورة</Text></TouchableOpacity>
                  <TouchableOpacity style={[s.chip, attach === "video" && s.chipOn]} onPress={() => setAttach(attach === "video" ? "none" : "video")}><Text style={s.txt}>فيديو</Text></TouchableOpacity>
                </View>
                <View style={s.row}>
                  <TouchableOpacity style={s.btn} onPress={addPost}><Text style={s.btnTxt}>نشر</Text></TouchableOpacity>
                  <TouchableOpacity style={s.delBtn} onPress={() => setAttach(attach === "live" ? "none" : "live")}><Text style={s.delTxt}>بث مباشر</Text></TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={s.row}>
              {(["all", "images", "videos"] as const).map((k) => (
                <TouchableOpacity key={k} style={[s.chip, filter === k && s.chipOn]} onPress={() => setFilter(k)}>
                  <Text style={s.txt}>{k === "all" ? "الكل" : k === "images" ? "الصور" : "الفيديوهات"}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {visiblePosts.map((p) => renderPost(p, false))}
          </>
        )}

        {tab === "search" && (
          <>
            <TextInput style={s.inp} placeholder="ابحث في المنشورات..." placeholderTextColor="#7c7596" value={search} onChangeText={setSearch} />
            {posts.filter((p) => p.content.toLowerCase().includes(search.toLowerCase()) || p.author_name.toLowerCase().includes(search.toLowerCase())).map((p) => renderPost(p, false))}
          </>
        )}

        {tab === "friends" &&
          STORIES.map((m) => (
            <View key={m.id} style={[s.card, s.rowBetween]}>
              <Text style={s.txt}>{m.name} • {m.note}</Text>
              <TouchableOpacity style={s.btn} onPress={() => setTab("messages")}><Text style={s.btnTxt}>مراسلة</Text></TouchableOpacity>
            </View>
          ))}

        {tab === "messages" && (
          <>
            <View style={[s.card, s.rowBetween]}>
              <Text style={s.txt}>الرسائل المباشرة</Text>
              <View style={s.row}>
                <TouchableOpacity style={s.chipOn} onPress={() => startCall("voice")}><Text style={s.btnTxt}>📞 هاتفية</Text></TouchableOpacity>
                <TouchableOpacity style={s.btn} onPress={() => startCall("video")}><Text style={s.btnTxt}>📹 فيديو</Text></TouchableOpacity>
              </View>
            </View>
            {messages.map((m) => (
              <View key={m.id} style={s.card}>
                <Text style={s.link}>{m.sender}</Text>
                <Text style={s.txt}>{m.body}</Text>
              </View>
            ))}
            <View style={s.row}>
              <TextInput style={[s.inp, s.flex1]} placeholder="اكتب رسالة..." placeholderTextColor="#7c7596" value={msgText} onChangeText={setMsgText} />
              <TouchableOpacity style={s.btn} onPress={sendMsg}><Text style={s.btnTxt}>إرسال</Text></TouchableOpacity>
            </View>
          </>
        )}

        {tab === "profile" && (
          <>
            <View style={s.card}>
              <View style={s.rowBetween}>
                <Text style={s.brand}>{activeName}</Text>
                <TouchableOpacity style={s.delBtn} onPress={() => supabase.auth.signOut()}><Text style={s.delTxt}>خروج</Text></TouchableOpacity>
              </View>
              <Text style={s.handle}>{activeHandle} • {session.user.email}</Text>
              <View style={s.row}>
                <TextInput style={[s.inp, s.flex1]} value={nameInput} onChangeText={setNameInput} />
                <TouchableOpacity style={s.btn} onPress={saveName}><Text style={s.btnTxt}>حفظ</Text></TouchableOpacity>
              </View>
            </View>
            {posts.filter((p) => p.handle === activeHandle).map((p) => renderPost(p, true))}
          </>
        )}
      </ScrollView>

      <View style={s.nav}>
        {(
          [
            ["home", "الرئيسية"],
            ["search", "بحث"],
            ["friends", "الأصدقاء"],
            ["messages", "الرسائل"],
            ["profile", "ملفي"],
          ] as [Tab, string][]
        ).map(([k, lbl]) => (
          <TouchableOpacity key={k} style={s.navBtn} onPress={() => setTab(k)}>
            <Text style={[s.navTxt, tab === k && s.navOn]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  box: { flex: 1, backgroundColor: "#0b0a10" },
  center: { flex: 1, backgroundColor: "#0b0a10", justifyContent: "center", alignItems: "center" },
  scroll: { flex: 1 },
  pad: { padding: 12, gap: 10, paddingBottom: 24 },
  auth: { flex: 1, justifyContent: "center", padding: 24, gap: 10 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, backgroundColor: "#14111d", borderBottomWidth: 1, borderBottomColor: "#261f3a" },
  brand: { color: "#f4f2ff", fontSize: 18, fontWeight: "800" },
  live: { color: "#c084fc", fontSize: 12 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#7c3aed", justifyContent: "center", alignItems: "center" },
  inp: { backgroundColor: "#14111d", color: "#f4f2ff", borderWidth: 1, borderColor: "#2c2342", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  flex1: { flex: 1 },
  btn: { backgroundColor: "#7c3aed", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, justifyContent: "center" },
  btnTxt: { color: "#fff", fontWeight: "700", fontSize: 12 },
  link: { color: "#a78bfa", textAlign: "center", fontWeight: "700", fontSize: 13 },
  stories: { maxHeight: 74, marginBottom: 4 },
  story: { alignItems: "center", marginRight: 12, gap: 4 },
  ring: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#7c3aed", backgroundColor: "#1c172b", justifyContent: "center", alignItems: "center" },
  storyTxt: { color: "#e9d5ff", fontWeight: "800" },
  card: { backgroundColor: "#14111d", borderWidth: 1, borderColor: "#241d36", borderRadius: 14, padding: 12, gap: 8 },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chip: { backgroundColor: "#1e182e", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  chipOn: { backgroundColor: "#7c3aed", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  author: { color: "#f4f2ff", fontWeight: "700" },
  handle: { color: "#8e86ab", fontSize: 12 },
  txt: { color: "#ede9fe", fontSize: 13 },
  mediaBox: { backgroundColor: "#29184d", borderRadius: 10, height: 90, justifyContent: "center", alignItems: "center" },
  mediaTxt: { color: "#e9d5ff", fontWeight: "700" },
  like: { color: "#a59ec2", fontWeight: "700" },
  liked: { color: "#f472b6" },
  delBtn: { backgroundColor: "#3b131d", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  delTxt: { color: "#fda4af", fontWeight: "700", fontSize: 12 },
  callBox: { backgroundColor: "#181329", padding: 12, alignItems: "center", gap: 8, borderBottomWidth: 1, borderBottomColor: "#352754" },
  vidWrap: { width: 280, height: 150, borderRadius: 12, overflow: "hidden", backgroundColor: "#000" },
  nav: { flexDirection: "row", backgroundColor: "#14111d", borderTopWidth: 1, borderTopColor: "#241d36", paddingVertical: 8 },
  navBtn: { flex: 1, alignItems: "center" },
  navTxt: { color: "#8e86ab", fontSize: 11, fontWeight: "600" },
  navOn: { color: "#c084fc", fontWeight: "800" },
});
