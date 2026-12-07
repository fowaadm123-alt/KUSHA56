import React, { useEffect, useRef, useState } from "react";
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
  Platform,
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
  liked_by_me?: boolean;
}

interface MessageRow {
  id: string;
  sender: string;
  body: string;
  created_at: string;
}

type CallMode = "voice" | "video" | null;
type ActiveTab = "feed" | "messages" | "profile";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [tab, setTab] = useState<ActiveTab>("messages");
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [postText, setPostText] = useState("");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [messageText, setMessageText] = useState("");
  const [likingIds, setLikingIds] = useState<string[]>([]);
  const [realtimeLive, setRealtimeLive] = useState(false);

  const [profileNameInput, setProfileNameInput] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingPostIds, setDeletingPostIds] = useState<string[]>([]);

  const [activeCall, setActiveCall] = useState<CallMode>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const activeName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "مبدع KUSHA56";

  const activeHandle = "@" + (session?.user?.email?.split("@")[0] || "member");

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
    if (!session) {
      setRealtimeLive(false);
      setProfileNameInput("");
      return;
    }

    const currentName =
      session.user.user_metadata?.display_name ||
      session.user.email?.split("@")[0] ||
      "";
    setProfileNameInput(currentName);

    loadPosts(session.user.id);
    loadMessages();

    const channel = supabase
      .channel("kusha56-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          const incoming = payload.new as PostRow;
          setPosts((prev) => {
            if (prev.some((p) => String(p.id) === String(incoming.id))) {
              return prev;
            }
            return [{ ...incoming, liked_by_me: false }, ...prev];
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "posts" },
        (payload) => {
          const updated = payload.new as PostRow;
          setPosts((prev) =>
            prev.map((p) =>
              String(p.id) === String(updated.id)
                ? { ...p, ...updated, liked_by_me: p.liked_by_me }
                : p
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "posts" },
        (payload) => {
          const deletedId = String((payload.old as { id?: string })?.id ?? "");
          if (!deletedId) return;
          setPosts((prev) => prev.filter((p) => String(p.id) !== deletedId));
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const incoming = payload.new as MessageRow;
          setMessages((prev) => {
            if (prev.some((m) => String(m.id) === String(incoming.id))) {
              return prev;
            }
            return [...prev, incoming];
          });
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      setRealtimeLive(false);
      supabase.removeChannel(channel);
    };
  }, [session]);

  useEffect(() => {
    if (!activeCall) {
      setCallSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCall]);

  useEffect(() => {
    if (Platform.OS !== "web" || !localVideoRef.current || !mediaStreamRef.current) {
      return;
    }
    localVideoRef.current.srcObject = mediaStreamRef.current;
  }, [activeCall, isCameraOff, facingMode]);

  const stopMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (Platform.OS === "web" && localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  };

  const startCall = async (mode: "voice" | "video") => {
    stopMediaStream();
    setIsMuted(false);
    setIsCameraOff(mode === "voice");

    if (
      Platform.OS === "web" &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === "video" ? { facingMode } : false,
        });
        mediaStreamRef.current = stream;
      } catch {
        Alert.alert(
          "تنبيه الجهاز",
          "تعذر الوصول للكاميرا أو الميكروفون، تم فتح شاشة المكالمة بوضع المعاينة."
        );
      }
    }

    setActiveCall(mode);

    const callLabel =
      mode === "video" ? "📹 بدأ مكالمة فيديو" : "📞 بدأ مكالمة هاتفية";
    await supabase
      .from("messages")
      .insert([{ sender: activeName, body: callLabel }])
      .select()
      .single()
      .then(({ data }) => {
        if (data) {
          setMessages((prev) =>
            prev.some((m) => String(m.id) === String(data.id))
              ? prev
              : [...prev, data]
          );
        }
      });
  };

  const endCall = async () => {
    const mode = activeCall;
    const duration = formatDuration(callSeconds);
    stopMediaStream();
    setActiveCall(null);

    if (mode) {
      const endLabel =
        mode === "video"
          ? `📹 انتهت مكالمة الفيديو (${duration})`
          : `📞 انتهت المكالمة الهاتفية (${duration})`;
      const { data } = await supabase
        .from("messages")
        .insert([{ sender: activeName, body: endLabel }])
        .select()
        .single();
      if (data) {
        setMessages((prev) =>
          prev.some((m) => String(m.id) === String(data.id))
            ? prev
            : [...prev, data]
        );
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
  };

  const toggleCamera = async () => {
    if (activeCall !== "video") return;
    const nextOff = !isCameraOff;
    setIsCameraOff(nextOff);

    if (mediaStreamRef.current) {
      const existingVideo = mediaStreamRef.current.getVideoTracks();
      if (existingVideo.length > 0) {
        existingVideo.forEach((t) => {
          t.enabled = !nextOff;
        });
      } else if (
        !nextOff &&
        Platform.OS === "web" &&
        navigator.mediaDevices?.getUserMedia
      ) {
        try {
          const camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode },
            audio: false,
          });
          camStream.getVideoTracks().forEach((track) => {
            mediaStreamRef.current?.addTrack(track);
          });
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = mediaStreamRef.current;
          }
        } catch {}
      }
    }
  };

  const switchCameraFacing = async () => {
    if (activeCall !== "video") return;
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);

    if (Platform.OS === "web" && navigator.mediaDevices?.getUserMedia) {
      try {
        stopMediaStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: !isMuted,
          video: isCameraOff ? false : { facingMode: nextFacing },
        });
        mediaStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {}
    }
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const rem = (sec % 60).toString().padStart(2, "0");
    return `${mins}:${rem}`;
  };

  const loadPosts = async (userId?: string) => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("LOAD POSTS ERROR:", error);
      return;
    }
    if (!data) return;

    let likedSet = new Set<string>();
    const activeUserId = userId ?? session?.user?.id;

    if (activeUserId) {
      const { data: likesRows, error: likesError } = await supabase
        .from("post_likes")
        .select("post_id")
        .eq("user_id", activeUserId);

      if (!likesError && likesRows) {
        likedSet = new Set(likesRows.map((r) => String(r.post_id)));
      }
    }

    const enriched: PostRow[] = data.map((row) => ({
      ...row,
      liked_by_me: likedSet.has(String(row.id)),
    }));

    setPosts(enriched);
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
    stopMediaStream();
    setActiveCall(null);
    await supabase.auth.signOut();
  };

  const handleUpdateProfileName = async () => {
    const nextName = profileNameInput.trim();
    if (!nextName) {
      Alert.alert("تنبيه", "أدخل الاسم الظاهر الجديد");
      return;
    }

    setSavingProfile(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { display_name: nextName },
      });

      if (error) {
        Alert.alert("خطأ التحديث", error.message);
        return;
      }

      if (data?.session) {
        setSession(data.session);
      }

      await supabase
        .from("posts")
        .update({ author_name: nextName })
        .eq("handle", activeHandle);

      setPosts((prev) =>
        prev.map((p) =>
          p.handle === activeHandle ? { ...p, author_name: nextName } : p
        )
      );

      Alert.alert("تم", "تم تحديث الاسم الظاهر بنجاح");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (deletingPostIds.includes(postId)) return;
    setDeletingPostIds((prev) => [...prev, postId]);

    try {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) {
        Alert.alert("خطأ الحذف", error.message);
        return;
      }
      setPosts((prev) => prev.filter((p) => String(p.id) !== String(postId)));
    } finally {
      setDeletingPostIds((prev) => prev.filter((id) => id !== postId));
    }
  };

  const addPost = async () => {
    const trimmed = postText.trim();
    if (!trimmed) return;
    setPostText("");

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
      setPosts((prev) =>
        prev.some((p) => String(p.id) === String(data.id))
          ? prev
          : [{ ...data, liked_by_me: false }, ...prev]
      );
    }
  };

  const toggleLike = async (item: PostRow) => {
    if (likingIds.includes(item.id)) return;
    setLikingIds((prev) => [...prev, item.id]);

    const currentlyLiked = Boolean(item.liked_by_me);
    const nextLiked = !currentlyLiked;
    const nextLikes = Math.max(0, (item.likes ?? 0) + (nextLiked ? 1 : -1));

    setPosts((prev) =>
      prev.map((p) =>
        p.id === item.id ? { ...p, likes: nextLikes, liked_by_me: nextLiked } : p
      )
    );

    try {
      const userId = session?.user?.id;
      if (userId) {
        if (nextLiked) {
          await supabase
            .from("post_likes")
            .insert([{ post_id: item.id, user_id: userId }]);
        } else {
          await supabase
            .from("post_likes")
            .delete()
            .eq("post_id", item.id)
            .eq("user_id", userId);
        }
      }

      const { error: updatePostError } = await supabase
        .from("posts")
        .update({ likes: nextLikes })
        .eq("id", item.id);

      if (updatePostError) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? { ...p, likes: item.likes, liked_by_me: currentlyLiked }
              : p
          )
        );
      }
    } finally {
      setLikingIds((prev) => prev.filter((id) => id !== item.id));
    }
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
      setMessages((prev) =>
        prev.some((m) => String(m.id) === String(data.id))
          ? prev
          : [...prev, data]
      );
    }
  };

  const myPosts = posts.filter((p) => p.handle === activeHandle);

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
          <View style={styles.brandRow}>
            <Text style={styles.brand}>KUSHA56</Text>
            <View
              style={[
                styles.livePill,
                realtimeLive ? styles.livePillOn : styles.livePillOff,
              ]}
            >
              <Text style={styles.liveText}>
                {realtimeLive ? "● مباشر" : "○ اتصال"}
              </Text>
            </View>
          </View>
          <Text style={styles.userBadge}>
            {activeName} • {activeHandle}
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
          <Text style={styles.logoutText}>خروج</Text>
        </TouchableOpacity>
      </View>

      {activeCall && (
        <View style={styles.callOverlay}>
          <Text style={styles.callBadge}>
            {activeCall === "video" ? "مكالمة فيديو نشطة" : "مكالمة هاتفية نشطة"}
          </Text>
          <Text style={styles.callTimer}>{formatDuration(callSeconds)}</Text>

          {Platform.OS === "web" && activeCall === "video" && !isCameraOff ? (
            <View style={styles.videoBox}>
              {React.createElement("video", {
                ref: localVideoRef,
                autoPlay: true,
                playsInline: true,
                muted: true,
                style: {
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: 14,
                },
              })}
            </View>
          ) : (
            <View style={styles.avatarCallCircle}>
              <Text style={styles.avatarCallText}>
                {activeName.slice(0, 2).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.callControls}>
            <TouchableOpacity style={styles.ctrlBtn} onPress={toggleMute}>
              <Text style={styles.ctrlText}>
                {isMuted ? "إلغاء الكتم" : "كتم الصوت"}
              </Text>
            </TouchableOpacity>

            {activeCall === "video" && (
              <>
                <TouchableOpacity style={styles.ctrlBtn} onPress={toggleCamera}>
                  <Text style={styles.ctrlText}>
                    {isCameraOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ctrlBtn}
                  onPress={switchCameraFacing}
                >
                  <Text style={styles.ctrlText}>قلب الكاميرا</Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity style={styles.endCallBtn} onPress={endCall}>
              <Text style={styles.endCallText}>إنهاء المكالمة</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {tab === "feed" && (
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
                  {item.author_name}{" "}
                  <Text style={styles.handle}>{item.handle}</Text>
                </Text>
                <Text style={styles.content}>{item.content}</Text>
                <TouchableOpacity
                  style={[
                    styles.likeBtn,
                    item.liked_by_me && styles.likeBtnActive,
                  ]}
                  onPress={() => toggleLike(item)}
                >
                  <Text
                    style={[
                      styles.like,
                      item.liked_by_me && styles.likeActive,
                    ]}
                  >
                    {item.liked_by_me ? "♥" : "♡"} {item.likes}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      )}

      {tab === "messages" && (
        <View style={styles.body}>
          <View style={styles.callBar}>
            <Text style={styles.callBarTitle}>غرفة الرسائل المباشرة</Text>
            <View style={styles.callBarActions}>
              <TouchableOpacity
                style={styles.voiceBtn}
                onPress={() => startCall("voice")}
              >
                <Text style={styles.callActionText}>📞 هاتفية</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.videoBtn}
                onPress={() => startCall("video")}
              >
                <Text style={styles.callActionText}>📹 فيديو</Text>
              </TouchableOpacity>
            </View>
          </View>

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

      {tab === "profile" && (
        <View style={styles.body}>
          <View style={styles.profileCard}>
            <Text style={styles.profileName}>{activeName}</Text>
            <Text style={styles.profileMeta}>
              {activeHandle} • {session.user.email}
            </Text>
            <Text style={styles.profileStat}>منشوراتي: {myPosts.length}</Text>

            <View style={styles.composer}>
              <TextInput
                style={styles.input}
                placeholder="الاسم الظاهر الجديد"
                placeholderTextColor="#7d8590"
                value={profileNameInput}
                onChangeText={setProfileNameInput}
              />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleUpdateProfileName}
                disabled={savingProfile}
              >
                <Text style={styles.btnText}>
                  {savingProfile ? "حفظ..." : "حفظ الاسم"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>منشوراتي</Text>
          <FlatList
            data={myPosts}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <Text style={styles.subText}>لا توجد منشورات خاصة بك بعد.</Text>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.postTopRow}>
                  <Text style={styles.author}>{item.author_name}</Text>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeletePost(item.id)}
                    disabled={deletingPostIds.includes(item.id)}
                  >
                    <Text style={styles.deleteText}>
                      {deletingPostIds.includes(item.id) ? "..." : "حذف"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.content}>{item.content}</Text>
                <Text style={styles.like}>♥ {item.likes}</Text>
              </View>
            )}
          />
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
        <TouchableOpacity
          style={styles.tabBtn}
          onPress={() => setTab("profile")}
        >
          <Text style={[styles.tabText, tab === "profile" && styles.activeTab]}>
            الملف الشخصي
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
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { color: "#e6edf3", fontSize: 18, fontWeight: "800" },
  livePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  livePillOn: { backgroundColor: "#12261e" },
  livePillOff: { backgroundColor: "#21262d" },
  liveText: { color: "#3fb950", fontSize: 11, fontWeight: "700" },
  userBadge: { color: "#8b949e", fontSize: 12, marginTop: 2 },
  logoutBtn: {
    backgroundColor: "#21262d",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutText: { color: "#f85149", fontSize: 12, fontWeight: "700" },
  body: { flex: 1, padding: 12 },
  callBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  callBarTitle: { color: "#e6edf3", fontWeight: "700", fontSize: 13 },
  callBarActions: { flexDirection: "row", gap: 8 },
  voiceBtn: {
    backgroundColor: "#1f6feb",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  videoBtn: {
    backgroundColor: "#238636",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  callActionText: { color: "#ffffff", fontWeight: "700", fontSize: 12 },
  callOverlay: {
    backgroundColor: "#161b22",
    borderBottomWidth: 1,
    borderBottomColor: "#30363d",
    padding: 14,
    alignItems: "center",
    gap: 10,
  },
  callBadge: { color: "#58a6ff", fontWeight: "700", fontSize: 14 },
  callTimer: { color: "#e6edf3", fontWeight: "800", fontSize: 20 },
  videoBox: {
    width: "100%",
    maxWidth: 420,
    height: 210,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#010409",
  },
  avatarCallCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#21262d",
    borderWidth: 2,
    borderColor: "#58a6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarCallText: { color: "#e6edf3", fontSize: 24, fontWeight: "800" },
  callControls: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  ctrlBtn: {
    backgroundColor: "#21262d",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  ctrlText: { color: "#e6edf3", fontSize: 12, fontWeight: "700" },
  endCallBtn: {
    backgroundColor: "#da3633",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  endCallText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  composer: { flexDirection: "row", gap: 8, marginBottom: 8, marginTop: 6 },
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
  likeBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#21262d",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 4,
  },
  likeBtnActive: {
    backgroundColor: "#3d161b",
    borderWidth: 1,
    borderColor: "#f85149",
  },
  like: { color: "#8b949e", fontWeight: "700" },
  likeActive: { color: "#ff7b72" },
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
  profileCard: {
    backgroundColor: "#161b22",
    borderWidth: 1,
    borderColor: "#30363d",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  profileName: { color: "#e6edf3", fontSize: 18, fontWeight: "800" },
  profileMeta: { color: "#8b949e", fontSize: 12 },
  profileStat: { color: "#58a6ff", fontSize: 13, fontWeight: "700" },
  sectionTitle: {
    color: "#e6edf3",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },
  postTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deleteBtn: {
    backgroundColor: "#3d161b",
    borderWidth: 1,
    borderColor: "#f85149",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
  },
  deleteText: { color: "#ff7b72", fontSize: 12, fontWeight: "700" },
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
