import React, { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView, Animated, ActivityIndicator, Modal, Switch } from "react-native";


export default function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "forgot_password" | "forgot_username">("login");
  const [loading, setLoading] = useState(false);

  const [displayName, setDisplayName] = useState("مستخدم KUSHA56");
  const [username, setUsername] = useState("kusha_user");
  const [bio, setBio] = useState("عضو في مجتمع KUSHA56");
      <View style={{ marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Text numberOfLines={1} style={{ color: "#C4B5FD", fontSize: 12, flex: 1 }}>
          {(typeof window !== "undefined" && window.location && window.location.origin ? window.location.origin : "https://kusha56.vercel.app") + "/?profile=" + encodeURIComponent((((typeof username !== "undefined" ? username : "") || "user") + "").replace(/^@/, "").trim() || "user")}
        </Text>
      
      <View style={{ marginTop: 10, marginBottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(124, 58, 237, 0.18)", borderWidth: 1, borderColor: "rgba(167, 139, 250, 0.4)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Text numberOfLines={1} style={{ color: "#E9D5FF", fontSize: 12, flex: 1 }}>
          {(typeof window !== "undefined" && window.location && window.location.origin ? window.location.origin : "https://kusha56.vercel.app") + "/?profile=" + encodeURIComponent((((typeof username !== "undefined" ? username : "") || "user") + "").replace(/^@/, "").trim() || "user")}
        </Text>
        <TouchableOpacity
          onPress={() => handleShareProfile((typeof username !== "undefined" ? username : ""), (typeof displayName !== "undefined" ? displayName : ""))}
          style={{ marginStart: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: "#7C3AED" }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>↗ مشاركة</Text>
        </TouchableOpacity>
      </View>

        <TouchableOpacity
          onPress={() => handleShareProfile((typeof username !== "undefined" ? username : ""), (typeof displayName !== "undefined" ? displayName : ""))}
          style={{ marginStart: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: "#7C3AED" }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>↗ مشاركة</Text>
        </TouchableOpacity>
      </View>
  const [profileStyle, setProfileStyle] = useState<"violet" | "midnight" | "pro">("violet");
  const [starsBalance, setStarsBalance] = useState(120);
  const [shippingAddress, setShippingAddress] = useState("الرياض، السعودية");

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [dataSaverMedia, setDataSaverMedia] = useState(false);
  const [privateAccount, setPrivateAccount] = useState(false);
  const [restrictInteractions, setRestrictInteractions] = useState(false);
  const [isProAccount, setIsProAccount] = useState(false);
  const [supervisedAccounts, setSupervisedAccounts] = useState<Record<string, boolean>>({});

  const [feedTab, setFeedTab] = useState<"for_you" | "following" | "explore">("for_you");
  const [bottomTab, setBottomTab] = useState<"home" | "friends" | "inbox" | "profile">("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [friendSearchQuery, setFriendSearchQuery] = useState("");
  // KUSHA_WHATSAPP_HYBRID_SEARCH
  const [liveProfiles, setLiveProfiles] = useState<any[]>([]);
  const [searchFilterTab, setSearchFilterTab] = useState<"all" | "friends" | "unread">("all");
  const [searchStatusMsg, setSearchStatusMsg] = useState<string>("");

  useEffect(() => {
    let active = true;
    const rawQ = String(friendSearchQuery || "").trim().replace(/^@/, "");
    (async () => {
      try {
        if (!supabase || typeof supabase.from !== "function") return;
        let req = supabase.from("profiles").select("email, username, full_name").limit(50);
        if (rawQ) {
          req = supabase
            .from("profiles")
            .select("email, username, full_name")
            .or(`email.ilike.%${rawQ}%,username.ilike.%${rawQ}%,full_name.ilike.%${rawQ}%`)
            .limit(50);
        }
        const { data, error } = await req;
        if (!active) return;
        if (error) {
          setSearchStatusMsg("تعذر جلب الحسابات: " + (error.message || ""));
          return;
        }
        const rows = Array.isArray(data) ? data : [];
        const mapped = rows.map((p: any, idx: number) => {
          const uname = String(p?.username || "").replace(/^@/, "").trim();
          const mail = String(p?.email || "").trim();
          const base = uname || (mail.includes("@") ? mail.split("@")[0] : ("user_" + idx));
          const title = String(p?.full_name || base || mail || "مستخدم").trim();
          return {
            id: mail || ("prof_" + idx),
            name: title,
            full_name: p?.full_name || "",
            username: base,
            handle: "@" + base,
            email: mail,
            mutual: mail || ("@" + base),
            followers: 0,
            following: false,
            unread: 0
          };
        });
        setLiveProfiles(mapped);
        if (typeof setRemoteUsers === "function") setRemoteUsers(mapped);
        setSearchStatusMsg(rawQ ? ("النتائج المطابقة: " + mapped.length) : ("الحسابات المتاحة: " + mapped.length));
      } catch (_) {}
    })();
    return () => { active = false; };
  }, [bottomTab, friendSearchQuery]);
  // KUSHA_ONSCREEN_DIAG
  const [searchDiagText, setSearchDiagText] = useState<string>("جاري فحص قاعدة البيانات...");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof supabase === "undefined" || !supabase || typeof supabase.from !== "function") {
          if (alive) setSearchDiagText("خطأ: كائن supabase غير متاح");
          return;
        }
        const { data, error } = await supabase.from("profiles").select("email, username, full_name").limit(50);
        if (!alive) return;
        if (error) {
          setSearchDiagText("خطأ Supabase: " + (error.message || JSON.stringify(error)));
        } else {
          const rows = Array.isArray(data) ? data : [];
          setSearchDiagText("متصل | عدد الحسابات في profiles: " + rows.length + (rows[0]?.email ? (" | مثال: " + rows[0].email) : ""));
        }
      } catch (e: any) {
        if (alive) setSearchDiagText("استثناء: " + (e?.message || String(e)));
      }
    })();
    return () => { alive = false; };
  }, [bottomTab, friendSearchQuery]);
  // KUSHA_DEBUG_PROFILES_SEARCH
  useEffect(() => {
    const q = String(friendSearchQuery || "").trim().replace(/^@/, "");
    let active = true;
    (async () => {
      try {
        if (typeof supabase === "undefined" || !supabase || typeof supabase.from !== "function") return;
        const query = supabase.from("profiles").select("email, username, full_name").limit(50);
        const { data, error } = q
          ? await query.or(`email.ilike.%${q}%,username.ilike.%${q}%,full_name.ilike.%${q}%`)
          : await query;
        if (!active) return;
        if (!error && Array.isArray(data) && typeof setRemoteUsers === "function") {
          setRemoteUsers((prev: any[]) => {
            const mapped = data.map((p: any, i: number) => {
              const base = String(p?.username || "").replace(/^@/, "").trim() || (p?.email ? String(p.email).split("@")[0] : ("user_" + i));
              return {
                id: p?.email || ("p_" + i),
                name: p?.full_name || p?.username || p?.email || "مستخدم",
                full_name: p?.full_name || "",
                username: base,
                handle: "@" + base,
                email: p?.email || "",
                followers: 0,
                following: false
              };
            });
            const mapByKey = new Map<string, any>();
            for (const item of [...(Array.isArray(prev) ? prev : []), ...mapped]) {
              const k = String(item?.email || item?.handle || item?.name || "").toLowerCase();
              if (k) mapByKey.set(k, item);
            }
            return Array.from(mapByKey.values());
          });
        }
      } catch (_) {}
    })();
    return () => { active = false; };
  }, [bottomTab, friendSearchQuery]);
  const [remoteUsers, setRemoteUsers] = useState<any[]>([]);
  // KUSHA_FORCE_PROFILES_SYNC_V3
  useEffect(() => {
    let cancelled = false;
    const loadProfiles = async () => {
      try {
        if (typeof supabase === "undefined" || !supabase || typeof supabase.from !== "function") return;
        const { data, error } = await supabase.from("profiles").select("email, username, full_name").limit(100);
        if (cancelled || error || !Array.isArray(data)) return;
        setRemoteUsers(data.map((p: any, idx: number) => {
          const uname = String(p?.username || "").replace(/^@/, "").trim();
          const mail = String(p?.email || "").trim();
          const title = String(p?.full_name || uname || mail || ("مستخدم " + (idx + 1))).trim();
          const base = uname || (mail.includes("@") ? mail.split("@")[0] : ("user" + (idx + 1)));
          return {
            id: mail || ("p_" + idx),
            name: title,
            full_name: p?.full_name || "",
            username: base,
            handle: "@" + base,
            email: mail,
            followers: 0,
            following: false
          };
        }));
      } catch (_) {}
    };
    loadProfiles();
    return () => { cancelled = true; };
  }, [bottomTab, friendSearchQuery]);
  // KUSHA_FETCH_PROFILES_V2
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof supabase === "undefined" || !supabase || typeof supabase.from !== "function") return;
        const { data, error } = await supabase.from("profiles").select("email, username, full_name").limit(100);
        if (!alive || error || !Array.isArray(data)) return;
        setRemoteUsers(data.map((p: any, idx: number) => {
          const uname = String(p?.username || "").replace(/^@/, "").trim();
          const mail = String(p?.email || "").trim();
          const title = String(p?.full_name || uname || mail || ("مستخدم " + (idx + 1))).trim();
          const handleBase = uname || (mail.includes("@") ? mail.split("@")[0] : ("user" + (idx + 1)));
          return {
            id: mail || ("remote_" + idx),
            name: title,
            full_name: p?.full_name || "",
            username: handleBase,
            handle: "@" + handleBase,
            email: mail,
            followers: 0,
            following: false
          };
        }));
      } catch (_) {}
    })();
    return () => { alive = false; };
  }, [bottomTab, friendSearchQuery]);

  
  const handleShareProfile = async (targetHandle?: string, targetName?: string) => {
    try {
      const cleanUser = String(targetHandle || (typeof username !== "undefined" ? username : "") || "fowadtaha").replace(/^@/, "").trim() || "fowadtaha";
      const displayTitle = String(targetName || (typeof displayName !== "undefined" ? displayName : "") || cleanUser);
      const origin = typeof window !== "undefined" && window.location && window.location.origin ? window.location.origin : "https://kusha56.vercel.app";
      const profileUrl = origin + "/?profile=" + encodeURIComponent(cleanUser) + "&dm=" + encodeURIComponent(cleanUser);
      if (typeof navigator !== "undefined" && typeof (navigator as any).share === "function") {
        await (navigator as any).share({
          title: displayTitle + " — تواصل معي على KUSHA56",
          text: "تواصل مع " + displayTitle + " (@" + cleanUser + ") مباشرة عبر هذا الرابط:",
          url: profileUrl
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(profileUrl);
        if (typeof showToast === "function") showToast("تم نسخ رابط التواصل المباشر: " + profileUrl);
      }
    } catch (_) {}
  };


  
  useEffect(() => {
    try { kushaSyncProfilesToRemoteUsers(); } catch (_) {}
    try {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search || "");
      const targetDm = (params.get("dm") || params.get("profile") || "").replace(/^@/, "").trim();
      if (targetDm) {
        if (typeof setFriendSearchQuery === "function") setFriendSearchQuery(targetDm);
        if (typeof openChatWithPeer === "function") openChatWithPeer(targetDm);
        if (typeof setChatPeerName === "function") setChatPeerName(targetDm);
        if (typeof setBottomTab === "function") setBottomTab("friends");
      }
    } catch (_) {}
  }, []);


  useEffect(() => {
    const autoSaveProfileToSupabase = async () => {
      try {
        const rawEmail = ((typeof userEmail !== "undefined" ? userEmail : "") || "").trim().toLowerCase();
        const rawName = (((typeof displayName !== "undefined" ? displayName : "") || (typeof username !== "undefined" ? username : "")) || "").trim();
        const rawUser = ((typeof username !== "undefined" ? username : "") || rawName).replace(/^@/, "").trim();
        if (!rawName && !rawEmail && !rawUser) return;
        const cleanHandle = "@" + (rawUser || rawName.replace(/\s+/g, "_") || "user");
        await supabase.from("profiles").upsert({
          id: rawEmail || cleanHandle,
          name: rawName || rawUser || "مستخدم",
          username: rawUser || rawName,
          handle: cleanHandle,
          email: rawEmail || null,
          bio: (typeof bio !== "undefined" ? bio : "") || ""
        }, { onConflict: "id" });
      } catch (_) {}
    };
    autoSaveProfileToSupabase();
  }, [
    typeof displayName !== "undefined" ? displayName : "",
    typeof username !== "undefined" ? username : "",
    typeof userEmail !== "undefined" ? userEmail : "",
    typeof bio !== "undefined" ? bio : ""
  ]);

  useEffect(() => {
    let active = true;
    const pullProfiles = async () => {
      try {
        const { data } = await supabase.from("profiles").select("*").limit(100);
        if (active && Array.isArray(data)) {
          setRemoteUsers(data.map((u: any, i: number) => {
            const rawName = (u.name || u.display_name || u.username || u.email || "مستخدم").toString();
            const rawHandle = (u.handle || (u.username ? "@" + u.username : "") || ("@user" + (i + 1))).toString();
            return {
              id: u.id || ("p-" + i),
              name: rawName,
              handle: rawHandle.startsWith("@") ? rawHandle : "@" + rawHandle,
              followed: false
            };
          }));
        }
      } catch (_) {}
    };
    pullProfiles();
    const t = setInterval(pullProfiles, 4000);
    return () => { active = false; clearInterval(t); };
  }, []);

  useEffect(() => {
    let active = true;
    const loadRemoteUsers = async () => {
      try {
        const { data } = await supabase.from("profiles").select("*").limit(50);
        if (active && Array.isArray(data)) {
          setRemoteUsers(data.map((u: any, idx: number) => ({
            id: u.id || ("remote-" + idx),
            name: u.name || u.display_name || u.username || "مستخدم",
            handle: u.handle || (u.username ? "@" + u.username : "@user"),
            followed: false
          })));
        }
      } catch (_) {}
    };
    loadRemoteUsers();
    const timer = setInterval(loadRemoteUsers, 5000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  
  const [quickPost, setQuickPost] = useState("");

  const [friends, setFriends] = useState([
    { id: "f1", name: "سالم العتيبي", handle: "@salem_k56", mutual: "12 صديقاً مشتركاً", bio: "مهتم بالتقنية والتطوير.", postsCount: 24, followersCount: "1.4K", followingCount: 180, followed: true },
    { id: "f2", name: "نورة الدوسري", handle: "@noura_k56", mutual: "8 أصدقاء مشتركين", bio: "تصميم واجهات ومحتوى رقمي.", postsCount: 41, followersCount: "2.8K", followingCount: 215, followed: false },
  ]);
  const [posts, setPosts] = useState<any[]>([
    { id: "p1", author_name: "سالم العتيبي", tag: "#KUSHA56", body: "أهلاً بالجميع في KUSHA56.", likes_count: 18, comments_count: 2, liked: false, saved: false },
  ]);
  const [stories, setStories] = useState<any[]>([
    { id: "s1", author_name: "سالم العتيبي", preview: "بداية أسبوع موفقة" },
  ]);
  const [messages, setMessages] = useState<any[]>([
    { id: "m1", sender_name: "سالم العتيبي", peer_name: "سالم العتيبي", content: "حياك الله في KUSHA56." },
  ]);

  const [profileModal, setProfileModal] = useState<any>(null);
  const [selectedFriend, setSelectedFriend] = useState<any>(null);
  const [chatPeerName, setChatPeerName] = useState<string | null>(null);
  const [newMessageText, setNewMessageText] = useState("");
  const [storyModalVisible, setStoryModalVisible] = useState(false);
  const [storyText, setStoryText] = useState("");
  const [commentModalPost, setCommentModalPost] = useState<any>(null);
  const [commentText, setCommentText] = useState("");
  const [postComments, setPostComments] = useState<Record<string, string[]>>({ p1: ["أهلاً بك!"] });
  const [callType, setCallType] = useState<"audio" | "video" | null>(null);
  const [callRoomUrl, setCallRoomUrl] = useState<string | null>(null);
  const [callPeerName, setCallPeerName] = useState<string | null>(null);
  const [liveRoomUrl, setLiveRoomUrl] = useState<string | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [visible, setVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-80)).current;

  const showMessage = (msg: string) => {
    setNotice(msg);
    setVisible(true);
    slideAnim.setValue(-80);
    Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  useEffect(() => {
    try {
      if (supabase?.auth?.getSession) {
        supabase.auth.getSession().then(({ data }: any) => {
          const em = data?.session?.user?.email;
          if (em) {
            setUserEmail(em);
            setDisplayName(em.split("@")[0]);
            setUsername(em.split("@")[0]);
            loadSupabaseData(em);
          }
        }).catch(() => {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (typeof document !== "undefined" && document.head) {
        if (!document.querySelector('link[rel="manifest"]')) {
          const link = document.createElement("link");
          link.rel = "manifest";
          link.href = "/manifest.json";
          document.head.appendChild(link);
        }
        if (!document.querySelector('link[rel="apple-touch-icon"]')) {
          const appleLink = document.createElement("link");
          appleLink.rel = "apple-touch-icon";
          appleLink.href = "/icon.svg";
          document.head.appendChild(appleLink);
        }
      }
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").then((reg) => {
          reg.update().catch(() => {});
        }).catch(() => {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallApp = async () => {
    if (installPromptEvent?.prompt) {
      installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") setInstallPromptEvent(null);
      return;
    }
    showMessage("للتثبيت: في Chrome اضغط ⋮ ثم (تثبيت التطبيق) — وفي iPhone اضغط مشاركة ثم (إضافة إلى الشاشة الرئيسية)");
  };

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(t);
  }, [visible, notice]);

  const startRealCall = async (kind: "audio" | "video", peerName?: string) => {
    const target = String(peerName || (typeof chatPeerName !== "undefined" ? chatPeerName : "") || "").trim();
    const slug = ("KUSHA56_CALL_" + (target || "room") + "_" + Date.now().toString().slice(-5)).replace(/[^a-zA-Z0-9_-]/g, "_");
    const roomUrl = "https://meet.jit.si/" + encodeURIComponent(slug);
    if (typeof setCallType === "function") setCallType(kind);
    if (typeof setCallPeerName === "function") setCallPeerName(target || "مستخدم KUSHA56");
    if (typeof setCallRoomUrl === "function") setCallRoomUrl(roomUrl);
    if (target && typeof sendMessage === "function") {
      try { await sendMessage(target, (kind === "video" ? "📹 دعوة مكالمة فيديو: " : "📞 دعوة مكالمة صوتية: ") + roomUrl); } catch (_) {}
    }
    if (typeof showMessage === "function") {
      showMessage((kind === "video" ? "بدء مكالمة فيديو مع " : "بدء مكالمة صوتية مع ") + (target || "المستخدم"));
    }
  };

  const openChatWithPeer = (peerName: string) => { setSelectedFriend(null); setChatPeerName(peerName); };
  const startLiveStream = () => {
    const host = (displayName || username || "KUSHA56").replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, "_").slice(0, 20) || "KUSHA56";
    setLiveRoomUrl("https://meet.jit.si/KUSHA56_LIVE_" + encodeURIComponent(host));
    showMessage("تم بدء البث المباشر");
  };
  const openFriendPageByName = (name: string) => {
    const found = friends.find((f) => f.name === name);
    setSelectedFriend(found || { id: "u_" + name, name, handle: "@kusha_user", mutual: "عضو في KUSHA56", bio: "حساب في شبكة KUSHA56.", postsCount: 8, followersCount: "250", followingCount: 90, followed: false });
  };

  const loadSupabaseData = async (activeEmail: string) => {
    if (!supabase?.from) return;
    try { const { data: prof } = await supabase.from("profiles").select("username, full_name").eq("email", activeEmail).maybeSingle(); if (prof?.username) setUsername(prof.username); if (prof?.full_name) setDisplayName(prof.full_name); } catch {}
    try { const { data: dbPosts } = await supabase.from("posts").select("*").order("created_at", { ascending: false }).limit(30); if (Array.isArray(dbPosts) && dbPosts.length > 0) setPosts(dbPosts.map((r: any) => ({ id: String(r.id), author_name: r.author_name || "مستخدم KUSHA56", author_email: r.author_email, tag: r.tag || "#KUSHA56", body: r.body || "", likes_count: Number(r.likes_count || 0), comments_count: Number(r.comments_count || 0), liked: false, saved: false }))); } catch {}
    try { const { data: dbStories } = await supabase.from("stories").select("*").order("created_at", { ascending: false }).limit(15); if (Array.isArray(dbStories) && dbStories.length > 0) setStories(dbStories.map((s: any) => ({ id: String(s.id), author_name: s.author_name || "مستخدم", preview: s.preview || "" }))); } catch {}
    try { const { data: dbMessages } = await supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(30); if (Array.isArray(dbMessages) && dbMessages.length > 0) setMessages(dbMessages.map((m: any) => ({ id: String(m.id), sender_name: m.sender_name || "KUSHA56", peer_name: m.recipient_email || m.sender_name || "سالم العتيبي", content: m.content || "" }))); } catch {}
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) { showMessage("يرجى إدخال البريد الإلكتروني وكلمة المرور"); return; }
    setLoading(true);
    try {
      if (supabase?.auth?.signInWithPassword) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    try {
      const cleanEmail = String((typeof email !== "undefined" && email) || (typeof data !== "undefined" && data?.user?.email) || (typeof authEmail !== "undefined" && authEmail) || (typeof targetEmail !== "undefined" && targetEmail) || "").trim().toLowerCase();
      if (cleanEmail && typeof loadSupabaseData === "function") await loadSupabaseData(cleanEmail);
    } catch (_) {}
        if (error) { showMessage(error.message || "بيانات الدخول غير صحيحة"); return; }
        const activeEmail = data?.user?.email || cleanEmail;
        setUserEmail(activeEmail); setDisplayName(activeEmail.split("@")[0]); setUsername(activeEmail.split("@")[0]); setBottomTab("home");
        await loadSupabaseData(activeEmail);
        showMessage(`مرحباً بك في KUSHA56 (${activeEmail})`);
      } else {
        setUserEmail(cleanEmail); setDisplayName(cleanEmail.split("@")[0]); setUsername(cleanEmail.split("@")[0]); setBottomTab("home");
        showMessage(`مرحباً بك في KUSHA56 (${cleanEmail})`);
      }
    } catch (e: any) { showMessage(e?.message || "حدث خطأ أثناء تسجيل الدخول"); } finally { setLoading(false); }
  };

  const handleSignUp = async () => {
    const cleanEmail = email.trim();
    const cleanUser = newUsername.trim() || cleanEmail.split("@")[0];
    if (!cleanEmail || !password || password.length < 6) { showMessage("أدخل بريداً صحيحاً وكلمة مرور (6 أحرف فأكثر)"); return; }
    setLoading(true);
    try {
      if (supabase?.auth?.signUp) {
        const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password, options: { data: { username: cleanUser } } });
    try {
      const cleanEmail = String(authEmail || targetEmail || "").trim().toLowerCase();
      const cleanUser = String((typeof username !== "undefined" && username) || (cleanEmail.split("@")[0] || "user")).replace(/^@/, "").replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 24) || "user";
      const cleanName = String((typeof displayName !== "undefined" && displayName) || cleanUser).trim();
      if (cleanEmail) {
        const { error: profErr } = await supabase.from("profiles").upsert([{ email: cleanEmail, username: cleanUser, full_name: cleanName }], { onConflict: "email" });
      if (profErr && typeof showMessage === "function") showMessage("تنبيه الملف الشخصي: " + profErr.message);
      }
      if (typeof loadSupabaseData === "function") await loadSupabaseData(cleanEmail);
    } catch (_) {}
        if (error) { showMessage(error.message || "تعذر إنشاء الحساب"); return; }
        try { if (supabase?.from && data?.user?.id) await supabase.from("profiles").upsert({ id: data.user.id, email: cleanEmail, username: cleanUser, full_name: cleanUser }); } catch {}
      }
      setUsername(cleanUser); setDisplayName(cleanUser); setUserEmail(cleanEmail); setBottomTab("home");
      showMessage("تم إنشاء الحساب بنجاح");
    } catch (e: any) { showMessage(e?.message || "حدث خطأ أثناء إنشاء الحساب"); } finally { setLoading(false); }
  };

  const handleSaveProfile = () => {
    setDisplayName((v) => v.trim() || "مستخدم KUSHA56");
    setUsername((v) => v.trim() || "kusha_user");
    setProfileModal(null);
    showMessage("تم حفظ الملف الشخصي وشكل البطاقة");
  };

  const handleLogout = async () => {
    try { if (supabase?.auth?.signOut) await supabase.auth.signOut(); } catch {}
    setUserEmail(null); setPassword(""); setProfileModal(null); showMessage("تم تسجيل الخروج");
  };

  const handleRecoverySubmit = async () => {
    const targetEmail = recoveryEmail.trim();
    if (!targetEmail || !targetEmail.includes("@")) { showMessage("يرجى إدخال بريد إلكتروني صحيح"); return; }
    setLoading(true);
    try {
      if (mode === "forgot_password" && supabase?.auth?.resetPasswordForEmail) {
        const { error } = await supabase.auth.resetPasswordForEmail(targetEmail);
        if (error) { showMessage(error.message || "تعذر إرسال الرابط"); return; }
      }
      showMessage(mode === "forgot_password" ? `تم إرسال تأكيد استعادة كلمة السر إلى ${targetEmail}` : `تم إرسال تأكيد اسم المستخدم إلى ${targetEmail}`);
      setRecoveryEmail(""); setMode("login");
    } catch (e: any) { showMessage(e?.message || "حدث خطأ أثناء التأكيد"); } finally { setLoading(false); }
  };

  const toggleFollow = async (targetName: string) => {
    let nextState = false;
    setFriends((prev) => prev.map((item) => item.name !== targetName ? item : (nextState = !item.followed, { ...item, followed: nextState })));
    if (selectedFriend?.name === targetName) setSelectedFriend((prev: any) => prev ? { ...prev, followed: !prev.followed } : null);
    showMessage(nextState ? `تمت متابعة ${targetName}` : `تم إلغاء متابعة ${targetName}`);
    try {
      if (supabase?.from && userEmail && nextState) {
        await supabase.from("follows").upsert({ follower_email: userEmail, target_name: targetName });
      }
    } catch {}
  };

  const toggleLike = (id: string) => setPosts((prev) => prev.map((p) => p.id !== id ? p : { ...p, liked: !p.liked, likes_count: !p.liked ? p.likes_count + 1 : Math.max(0, p.likes_count - 1) }));
  const toggleSave = (id: string) => setPosts((prev) => prev.map((p) => p.id !== id ? p : (showMessage(!p.saved ? "تم حفظ المنشور" : "تمت إزالة الحفظ"), { ...p, saved: !p.saved })));

  const handleAddQuickPost = async () => {
    const text = quickPost.trim();
    if (!text) { showMessage("اكتب منشوراً أولاً"); return; }
    const authorDisplay = displayName || username || "مستخدم KUSHA56";
    setPosts((prev) => [{ id: `p_${Date.now()}`, author_name: authorDisplay, author_email: userEmail || undefined, tag: "#KUSHA56", body: text, likes_count: 1, comments_count: 0, liked: true, saved: false }, ...prev]);
    setQuickPost(""); showMessage("تم نشر المنشور");
    try {
      if (typeof supabase !== "undefined" && supabase && typeof supabase.from === "function") {
        await supabase.from("posts").insert([{
          author_name: (typeof authorDisplay !== "undefined" && authorDisplay) || (typeof displayName !== "undefined" && displayName) || (typeof username !== "undefined" && username) || "مستخدم KUSHA56",
          author_email: (typeof userEmail !== "undefined" && userEmail) || null,
          tag: (typeof selectedTag !== "undefined" && selectedTag) || "#KUSHA56",
          body: (typeof postText !== "undefined" ? postText : "") || "",
          likes_count: 0,
          comments_count: 0
        }]);
        if (typeof loadSupabaseData === "function" && typeof userEmail !== "undefined" && userEmail) {
          await loadSupabaseData(userEmail);
        }
      }
    } catch (_) {}
  };

  const handleAddStory = () => {
    const cleanStory = storyText.trim();
    if (!cleanStory) { showMessage("اكتب نص القصة أولاً"); return; }
    setStories((prev) => [{ id: `s_${Date.now()}`, author_name: displayName || username || "قصتك", preview: cleanStory }, ...prev]);
    setStoryText(""); setStoryModalVisible(false); showMessage("تمت إضافة قصتك");
  };

  const handleAddComment = () => {
    if (!commentModalPost || !commentText.trim()) return;
    const pid = commentModalPost.id;
    const nextCount = commentModalPost.comments_count + 1;
    setPostComments((prev) => ({ ...prev, [pid]: [...(prev[pid] || []), commentText.trim()] }));
    setPosts((prev) => prev.map((p) => p.id === pid ? { ...p, comments_count: nextCount } : p));
    setCommentModalPost({ ...commentModalPost, comments_count: nextCount });
    setCommentText(""); showMessage("تمت إضافة تعليقك");
  };

  const handleSendMessage = (peerName?: string) => {
    if (!newMessageText.trim()) return;
    setMessages((prev) => [{ id: `m_${Date.now()}`, sender_name: displayName || username || "أنت", peer_name: peerName || chatPeerName || "سالم العتيبي", content: newMessageText.trim() }, ...prev]);
    setNewMessageText(""); showMessage("تم إرسال الرسالة");
  };

  const filteredPosts = posts.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return p.author_name.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q);
  });

  const peerMessages = chatPeerName ? messages.filter((m) => m.sender_name === chatPeerName || m.peer_name === chatPeerName || m.sender_name === (displayName || username || "أنت")) : messages;

  return (
    <SafeAreaView style={styles.container}>
      {visible && (
        <Animated.View style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.toastText}>{notice}</Text>
          <TouchableOpacity onPress={() => setVisible(false)}><Text style={styles.closeBtn}>✕</Text></TouchableOpacity>
        </Animated.View>
      )}
      {userEmail ? (
        <View style={styles.mainShell}>
          <View style={styles.topBar}>
            <Text style={styles.brandTitle}>KUSHA56</Text>
            <View style={styles.topActions}>
              <TouchableOpacity style={styles.iconBadge} onPress={handleInstallApp}><Text style={styles.iconBadgeText}>📲 تثبيت</Text></TouchableOpacity>
              <TouchableOpacity style={styles.iconBadge} onPress={startLiveStream}><Text style={styles.iconBadgeText}>🔴 بث مباشر</Text></TouchableOpacity>
              <TouchableOpacity style={styles.iconBadge} onPress={() => setStoryModalVisible(true)}><Text style={styles.iconBadgeText}>＋ قصة</Text></TouchableOpacity>
              <TouchableOpacity style={styles.iconBadge} onPress={() => setChatPeerName("سالم العتيبي")}><Text style={styles.iconBadgeText}>💬 {messages.length}</Text></TouchableOpacity>
            </View>
          </View>
          <View style={styles.feedTabsRow}>
            <TouchableOpacity style={[styles.feedTabBtn, feedTab === "for_you" && styles.feedTabActive]} onPress={() => setFeedTab("for_you")}><Text style={[styles.feedTabText, feedTab === "for_you" && styles.feedTabTextActive]}>لك</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.feedTabBtn, feedTab === "following" && styles.feedTabActive]} onPress={() => setFeedTab("following")}><Text style={[styles.feedTabText, feedTab === "following" && styles.feedTabTextActive]}>أتابعه</Text></TouchableOpacity>
            <TouchableOpacity style={[styles.feedTabBtn, feedTab === "explore" && styles.feedTabActive]} onPress={() => setFeedTab("explore")}><Text style={[styles.feedTabText, feedTab === "explore" && styles.feedTabTextActive]}>استكشف</Text></TouchableOpacity>
          </View>
          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollPadding}>
            {bottomTab === "home" && (
              <>
                {liveRoomUrl && (
                  <View style={styles.fullChatPage}>
                    <View style={styles.chatHeader}>
                      <Text style={styles.chatTitle}>KUSHA56 • 🔴 بث مباشر</Text>
                      <TouchableOpacity style={styles.endCallBtn} onPress={() => setLiveRoomUrl(null)}>
                        <Text style={styles.endCallText}>إنهاء</Text>
                      </TouchableOpacity>
                    </View>
                    {typeof document !== "undefined" ? React.createElement("iframe", {
                      src: liveRoomUrl,
                      allow: "camera; microphone; fullscreen; autoplay",
                      style: { width: "100%", height: 240, border: 0, borderRadius: 8, marginTop: 6 }
                    }) : null}
                  </View>
                )}
                <TextInput style={styles.searchInput} placeholder="🔍 ابحث في KUSHA56..." placeholderTextColor="#71717a" value={searchQuery} onChangeText={setSearchQuery} />
                <View style={styles.composerBox}>
                  <TextInput style={styles.composerInput} placeholder="بم تفكر اليوم؟" placeholderTextColor="#71717a" value={quickPost} onChangeText={setQuickPost} />
                  <TouchableOpacity style={styles.composerBtn} onPress={handleAddQuickPost}><Text style={styles.composerBtnText}>نشر</Text></TouchableOpacity>
                </View>
                <Text style={styles.sectionTitle}>القصص</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storiesRow}>
                  <TouchableOpacity style={styles.myStoryCard} onPress={() => setStoryModalVisible(true)}>
                    <View style={styles.storyPlusCircle}><Text style={styles.storyPlusText}>+</Text></View>
                    <Text style={styles.storyLabel}>قصتك</Text>
                  </TouchableOpacity>
                  {stories.map((st) => (
                    <View key={st.id} style={styles.storyCard}>
                      <Text style={styles.storyAuthor}>{st.author_name}</Text>
                      <Text style={styles.storyPreview}>{st.preview}</Text>
                    </View>
                  ))}
                </ScrollView>
                <Text style={styles.sectionTitle}>الخلاصة</Text>
                {filteredPosts.map((post) => (
                  <View key={post.id} style={styles.postCard}>
                    <TouchableOpacity onPress={() => openFriendPageByName(post.author_name)}><Text style={styles.postAuthor}>{post.author_name}</Text></TouchableOpacity>
                    <Text style={styles.postTag}>{post.tag}</Text>
                    <Text style={styles.postBody}>{post.body}</Text>
                    <View style={styles.postActionsRow}>
                      <TouchableOpacity onPress={() => toggleLike(post.id)}><Text style={styles.postActionText}>{post.liked ? "💜" : "🤍"} {post.likes_count}</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => setCommentModalPost(post)}><Text style={styles.postActionText}>💬 {post.comments_count}</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => toggleSave(post.id)}><Text style={styles.postActionText}>{post.saved ? "🔖 محفوظ" : "📑 حفظ"}</Text></TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            )}
            {bottomTab === "friends" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>الأصدقاء والناشرون</Text>
                <TextInput style={styles.searchInput} placeholder="🔍 ابحث عن صديق أو ناشر..." placeholderTextColor="#71717a" value={friendSearchQuery} onChangeText={(txt: string) => { if (typeof setFriendSearchQuery === "function") setFriendSearchQuery(txt); try { kushaSyncProfilesToRemoteUsers(); } catch (_) {} }} />
                {[...friends, ...remoteUsers, ...liveProfiles].filter((f, i, arr) => arr.findIndex(x => (x.handle || x.name) === (f.handle || f.name)) === i).filter((f) => {
      const q = String(friendSearchQuery || "").trim().toLowerCase().replace(/^@/, "");
      const meName = String((typeof displayName !== "undefined" ? displayName : "") || (typeof username !== "undefined" ? username : "")).trim().toLowerCase();
      const meUser = String((typeof username !== "undefined" ? username : "")).replace(/^@/, "").trim().toLowerCase();
      const fName = String((f as any)?.name || (f as any)?.full_name || "").trim().toLowerCase();
      const fUser = String((f as any)?.username || "").replace(/^@/, "").trim().toLowerCase();
      const fHandle = String((f as any)?.handle || fUser || "").replace(/^@/, "").trim().toLowerCase();
      const fEmail = String((f as any)?.email || "").trim().toLowerCase();
      if ((meName && fName === meName) || (meUser && (fUser === meUser || fHandle === meUser))) return false;
      if (searchFilterTab === "unread" && !(Number((f as any)?.unread || 0) > 0)) return false;
      if (!q) return true;
      return fName.includes(q) || fUser.includes(q) || fHandle.includes(q) || fEmail.includes(q);
    }).map((item) => (
                  <View key={item.id} style={styles.friendRow}>
                    <TouchableOpacity onPress={() => setSelectedFriend(item)}>
                      <Text style={styles.suggestionName}>{item.name}</Text>
                      <Text style={styles.postTag}>{item.handle}</Text>
                    </TouchableOpacity>
                    <View style={styles.topActions}>
                      <TouchableOpacity style={styles.smallChatBtn} onPress={() => toggleFollow(item.name)}><Text style={styles.smallChatBtnText}>{item.followed ? "متابَع" : "متابعة"}</Text></TouchableOpacity>
                      <TouchableOpacity style={styles.smallChatBtn} onPress={() => openChatWithPeer(item.name)}><Text style={styles.smallChatBtnText}>مراسلة</Text></TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
            {bottomTab === "inbox" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>المحادثات</Text>
                {friends.map((f) => (
                  <TouchableOpacity key={f.id} style={styles.friendRow} onPress={() => openChatWithPeer(f.name)}>
                    <Text style={styles.suggestionName}>{f.name}</Text>
                    <Text style={styles.chatArrow}>💬 📞 📹</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {bottomTab === "profile" && (
              <View style={styles.panelCard}>
                <Text style={styles.panelTitle}>{displayName}</Text>
                <Text style={styles.postTag}>@{username} • {userEmail}</Text>
                <Text style={styles.panelSub}>{bio}</Text>
                <TouchableOpacity onPress={() => handleShareProfile((typeof username !== "undefined" ? username : ""), (typeof displayName !== "undefined" ? displayName : ""))} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: "#7C3AED", alignItems: "center", marginBottom: 8 }}><Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700" }}>↗ مشاركة رابط الملف الشخصي</Text></TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => setProfileModal("settings")}><Text style={styles.buttonText}>الإعدادات</Text></TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleLogout}><Text style={styles.buttonText}>تسجيل خروج</Text></TouchableOpacity>
              </View>
            )}
          </ScrollView>
          <View style={styles.bottomBar}>
            <TouchableOpacity onPress={() => setBottomTab("home")}><Text style={[styles.bottomText, bottomTab === "home" && styles.bottomTextActive]}>🏠 الرئيسية</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setBottomTab("friends")}><Text style={[styles.bottomText, bottomTab === "friends" && styles.bottomTextActive]}>👥 الأصدقاء</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setBottomTab("inbox")}><Text style={[styles.bottomText, bottomTab === "inbox" && styles.bottomTextActive]}>📥 الوارد</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setBottomTab("profile")}><Text style={[styles.bottomText, bottomTab === "profile" && styles.bottomTextActive]}>👤 حسابي</Text></TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.title}>KUSHA56</Text>
          <TouchableOpacity style={styles.iconBadge} onPress={handleInstallApp}><Text style={styles.iconBadgeText}>📲 تثبيت التطبيق على جهازك</Text></TouchableOpacity>
          {mode === "login" && (
            <>
              <TextInput style={styles.input} placeholder="البريد الإلكتروني" placeholderTextColor="#71717a" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <View style={styles.passwordBox}>
                <TextInput style={styles.passwordInput} placeholder="كلمة المرور" placeholderTextColor="#71717a" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((p) => !p)}><Text style={styles.eyeText}>{showPassword ? "🙈" : "👁️"}</Text></TouchableOpacity>
              </View>
              <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleLogin} disabled={loading}>{loading ? <ActivityIndicator color="#e9d5ff" /> : <Text style={styles.buttonText}>دخول</Text>}</TouchableOpacity>
              <View style={styles.recoveryRow}>
                <TouchableOpacity onPress={() => { setRecoveryEmail(email); setMode("forgot_password"); }}><Text style={styles.recoveryLink}>نسيت كلمة السر</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => { setRecoveryEmail(email); setMode("forgot_username"); }}><Text style={styles.recoveryLink}>نسيت اسم المستخدم</Text></TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => setMode("signup")}><Text style={styles.link}>حساب جديد</Text></TouchableOpacity>
            </>
          )}
          {mode === "signup" && (
            <>
              <TextInput style={styles.input} placeholder="اسم المستخدم" placeholderTextColor="#71717a" value={newUsername} onChangeText={setNewUsername} autoCapitalize="none" />
              <TextInput style={styles.input} placeholder="البريد الإلكتروني" placeholderTextColor="#71717a" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <TextInput style={styles.input} placeholder="كلمة المرور (6 أحرف فأكثر)" placeholderTextColor="#71717a" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
              <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleSignUp} disabled={loading}><Text style={styles.buttonText}>إنشاء الحساب</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setMode("login")}><Text style={styles.link}>تسجيل الدخول</Text></TouchableOpacity>
            </>
          )}
          {(mode === "forgot_password" || mode === "forgot_username") && (
            <>
              <TextInput style={styles.input} placeholder="البريد الإلكتروني للتأكيد" placeholderTextColor="#71717a" value={recoveryEmail} onChangeText={setRecoveryEmail} keyboardType="email-address" autoCapitalize="none" />
              <TouchableOpacity style={styles.button} onPress={handleRecoverySubmit}><Text style={styles.buttonText}>تأكيد بالبريد الإلكتروني</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setMode("login")}><Text style={styles.link}>العودة</Text></TouchableOpacity>
            </>
          )}
        </View>
      )}
      <Modal visible={!!callType && !!callRoomUrl} animationType="slide" presentationStyle="fullScreen">
        <View style={styles.fullChatPage}>
          <View style={styles.fullChatCard}>
            <View style={styles.chatHeader}>
              <Text style={styles.chatTitle}>KUSHA56 • {callPeerName || chatPeerName || "مكالمة"}</Text>
              <TouchableOpacity style={styles.endCallBtn} onPress={() => { setCallType(null); setCallRoomUrl(null); setCallPeerName(null); }}>
                <Text style={styles.endCallText}>إنهاء المكالمة</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.postTag}>KUSHA56 • {callPeerName || chatPeerName || "مكالمة"} ({callType === "video" ? "فيديو" : "صوتي"})</Text>
            {typeof document !== "undefined" && callRoomUrl ? React.createElement("iframe", {
              src: callRoomUrl,
              allow: "camera; microphone; fullscreen; autoplay",
              style: { width: "100%", flex: 1, minHeight: 360, border: 0, borderRadius: 12, marginTop: 12 }
            }) : null}
          </View>
        </View>
      </Modal>
      <Modal visible={!!chatPeerName} animationType="slide">
        <View style={styles.fullChatPage}>
          <View style={styles.fullChatCard}>
            <View style={styles.chatHeader}>
              <Text style={styles.chatTitle}>{chatPeerName}</Text>
              <View style={styles.chatCallGroup}>
                <TouchableOpacity style={styles.callIconBtn} onPress={() => startRealCall("audio", chatPeerName)}><Text style={styles.callIconText}>📞</Text></TouchableOpacity>
                <TouchableOpacity style={styles.callIconBtn} onPress={() => startRealCall("video", chatPeerName)}><Text style={styles.callIconText}>📹</Text></TouchableOpacity>
              </View>
            </View>
            {callType && callRoomUrl && (
                  <View style={styles.activeCallBanner}>
                    <Text style={styles.activeCallText}>{callType === "video" ? "KUSHA56 • 📹 " + (callPeerName || chatPeerName || "مكالمة") : "KUSHA56 • 📞 " + (callPeerName || chatPeerName || "مكالمة")}</Text>
                    <TouchableOpacity style={styles.endCallBtn} onPress={() => { setCallType(null); setCallRoomUrl(null); setCallPeerName(null); }}>
                      <Text style={styles.endCallText}>إنهاء</Text>
                    </TouchableOpacity>
                  </View>
                )}
            <ScrollView style={styles.chatHistoryList}>{peerMessages.map((m) => (<View key={m.id} style={styles.msgItem}><Text style={styles.postTag}>{m.sender_name}</Text><Text style={styles.postBody}>{m.content}</Text></View>))}</ScrollView>
            <View style={styles.composerBox}>
              <TextInput style={styles.composerInput} placeholder="اكتب رسالة..." placeholderTextColor="#71717a" value={newMessageText} onChangeText={setNewMessageText} />
              <TouchableOpacity style={styles.composerBtn} onPress={() => handleSendMessage(chatPeerName || undefined)}><Text style={styles.composerBtnText}>إرسال</Text></TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => { setCallType(null); setCallRoomUrl(null); setChatPeerName(null); }}><Text style={styles.link}>إغلاق</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={storyModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TextInput style={styles.input} placeholder="اكتب قصة..." placeholderTextColor="#71717a" value={storyText} onChangeText={setStoryText} />
            <TouchableOpacity style={styles.button} onPress={handleAddStory}><Text style={styles.buttonText}>نشر القصة</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setStoryModalVisible(false)}><Text style={styles.link}>إلغاء</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={!!commentModalPost} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.panelTitle}>التعليقات ({(postComments[commentModalPost?.id || ""] || []).length})</Text>
            <ScrollView style={styles.commentsList}>{(postComments[commentModalPost?.id || ""] || []).map((c, i) => (<View key={i} style={styles.msgItem}><Text style={styles.postBody}>{c}</Text></View>))}</ScrollView>
            <TextInput style={styles.input} placeholder="أضف تعليقاً..." placeholderTextColor="#71717a" value={commentText} onChangeText={setCommentText} />
            <TouchableOpacity style={styles.button} onPress={handleAddComment}><Text style={styles.buttonText}>إرسال</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setCommentModalPost(null)}><Text style={styles.link}>إغلاق</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={!!profileModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {profileModal === "edit" && (
              <>
                <Text style={styles.panelTitle}>تعديل الملف وتغيير شكله</Text>
                <TextInput style={styles.input} placeholder="الاسم" placeholderTextColor="#71717a" value={displayName} onChangeText={setDisplayName} />
                <TextInput style={styles.input} placeholder="اسم المستخدم" placeholderTextColor="#71717a" value={username} onChangeText={setUsername} autoCapitalize="none" />
                <TextInput style={styles.input} placeholder="النبذة" placeholderTextColor="#71717a" value={bio} onChangeText={setBio} />
                <View style={styles.feedTabsRow}>
                  <TouchableOpacity style={[styles.feedTabBtn, profileStyle === "violet" && styles.feedTabActive]} onPress={() => setProfileStyle("violet")}><Text style={styles.feedTabTextActive}>بنفسجي</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.feedTabBtn, profileStyle === "midnight" && styles.feedTabActive]} onPress={() => setProfileStyle("midnight")}><Text style={styles.feedTabTextActive}>ليلي أزرق</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.feedTabBtn, profileStyle === "pro" && styles.feedTabActive]} onPress={() => setProfileStyle("pro")}><Text style={styles.feedTabTextActive}>احترافي</Text></TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.button} onPress={handleSaveProfile}><Text style={styles.buttonText}>حفظ</Text></TouchableOpacity>
              </>
            )}
            {profileModal !== "edit" && (
              <>
                <Text style={styles.panelTitle}>الإعدادات والخصوصية</Text>
                <View style={styles.toggleRow}><Text style={styles.toggleLabel}>الإشعارات</Text><Switch value={notificationsEnabled} onValueChange={setNotificationsEnabled} /></View>
                <View style={styles.toggleRow}><Text style={styles.toggleLabel}>البث المباشر (LIVE)</Text><Switch value={liveEnabled} onValueChange={setLiveEnabled} /></View>
                <View style={styles.toggleRow}><Text style={styles.toggleLabel}>توفير بيانات الوسائط</Text><Switch value={dataSaverMedia} onValueChange={setDataSaverMedia} /></View>
                <View style={styles.toggleRow}><Text style={styles.toggleLabel}>حساب خاص</Text><Switch value={privateAccount} onValueChange={setPrivateAccount} /></View>
                <View style={styles.toggleRow}><Text style={styles.toggleLabel}>تقييد التفاعلات</Text><Switch value={restrictInteractions} onValueChange={setRestrictInteractions} /></View>
              </>
            )}
            <TouchableOpacity onPress={() => setProfileModal(null)}><Text style={styles.link}>إغلاق</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={!!selectedFriend} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={styles.panelTitle}>صفحة {selectedFriend?.name}</Text>
              <Text style={styles.postTag}>{selectedFriend?.handle} • {selectedFriend?.mutual}</Text>
              <Text style={styles.panelSub}>{selectedFriend?.bio}</Text>
              <Text style={styles.postTag}>منشورات: {selectedFriend?.postsCount || 0} • متابعون: {selectedFriend?.followersCount || "0"} • متابَعة: {selectedFriend?.followingCount || 0}</Text>
              <TouchableOpacity style={styles.button} onPress={() => selectedFriend && toggleFollow(selectedFriend.name)}><Text style={styles.buttonText}>{selectedFriend?.followed ? "متابَع" : "متابعة"}</Text></TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => selectedFriend && openChatWithPeer(selectedFriend.name)}><Text style={styles.buttonText}>💬 مراسلة</Text></TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => { if (!selectedFriend) return; const peer = selectedFriend.name; setSelectedFriend(null); setChatPeerName(peer); startRealCall("audio", peer); }}><Text style={styles.buttonText}>📞 اتصال صوتي</Text></TouchableOpacity>
              <Text style={styles.sectionTitle}>منشورات الناشر</Text>
              {posts.filter((pt) => pt.author_name === selectedFriend?.name).map((pt) => (
                <View key={pt.id} style={styles.msgItem}><Text style={styles.postBody}>{pt.body}</Text></View>
              ))}
              <TouchableOpacity onPress={() => setSelectedFriend(null)}><Text style={styles.link}>إغلاق</Text></TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#090612" },
  mainShell: { flex: 1, backgroundColor: "#090612" },
  topBar: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: 14, borderBottomWidth: 1, borderBottomColor: "#1b162b" },
  brandTitle: { color: "#ffffff", fontSize: 20, fontWeight: "bold" },
  topActions: { flexDirection: "row-reverse", gap: 8 },
  iconBadge: { backgroundColor: "#14111f", borderWidth: 1, borderColor: "#262138", borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 },
  iconBadgeText: { color: "#e9d5ff", fontSize: 13 },
  feedTabsRow: { flexDirection: "row-reverse", justifyContent: "space-around", borderBottomWidth: 1, borderBottomColor: "#1b162b", paddingVertical: 8 },
  feedTabBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  feedTabActive: { borderBottomWidth: 2, borderBottomColor: "#7c3aed" },
  feedTabText: { color: "#71717a", fontSize: 14 },
  feedTabTextActive: { color: "#ffffff", fontWeight: "700" },
  scrollContent: { flex: 1 },
  scrollPadding: { padding: 14, paddingBottom: 24 },
  searchInput: { backgroundColor: "#14111f", color: "#ffffff", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "#262138", textAlign: "right", marginBottom: 12 },
  composerBox: { flexDirection: "row-reverse", alignItems: "center", backgroundColor: "#14111f", borderRadius: 10, borderWidth: 1, borderColor: "#262138", padding: 6, marginBottom: 12 },
  composerInput: { flex: 1, color: "#ffffff", textAlign: "right", paddingHorizontal: 8, fontSize: 13 },
  composerBtn: { backgroundColor: "#7c3aed", borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  composerBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  sectionTitle: { color: "#e9d5ff", fontSize: 15, fontWeight: "700", textAlign: "right", marginBottom: 10 },
  storiesRow: { marginBottom: 14 },
  myStoryCard: { width: 92, height: 120, backgroundColor: "#14111f", borderRadius: 12, borderWidth: 1, borderColor: "#262138", justifyContent: "center", alignItems: "center", marginLeft: 10 },
  storyPlusCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#7c3aed", justifyContent: "center", alignItems: "center", marginBottom: 6 },
  storyPlusText: { color: "#ffffff", fontSize: 18, fontWeight: "bold" },
  storyLabel: { color: "#ffffff", fontSize: 12 },
  storyCard: { width: 100, height: 120, backgroundColor: "#1c1330", borderRadius: 12, borderWidth: 1, borderColor: "#3b1d6e", justifyContent: "space-between", marginLeft: 10, padding: 10 },
  storyAuthor: { color: "#ffffff", fontSize: 12, fontWeight: "700", textAlign: "right" },
  storyPreview: { color: "#d8b4fe", fontSize: 11, textAlign: "right" },
  postCard: { backgroundColor: "#14111f", borderRadius: 12, borderWidth: 1, borderColor: "#262138", padding: 14, marginBottom: 12 },
  postAuthor: { color: "#ffffff", fontSize: 14, fontWeight: "700", textAlign: "right" },
  postTag: { color: "#a78bfa", fontSize: 12, textAlign: "right", marginBottom: 6 },
  postBody: { color: "#e4e4e7", fontSize: 14, textAlign: "right", marginBottom: 12 },
  postActionsRow: { flexDirection: "row-reverse", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#262138", paddingTop: 10 },
  postActionText: { color: "#d4d4d8", fontSize: 13 },
  panelCard: { backgroundColor: "#14111f", borderRadius: 12, borderWidth: 1, borderColor: "#262138", padding: 16 },
  panelTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700", textAlign: "right", marginBottom: 6 },
  panelSub: { color: "#a1a1aa", fontSize: 13, textAlign: "right", marginBottom: 12 },
  suggestionName: { color: "#ffffff", fontSize: 14, fontWeight: "700", textAlign: "right" },
  friendRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#262138" },
  smallChatBtn: { backgroundColor: "#262138", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  smallChatBtnText: { color: "#e9d5ff", fontSize: 12 },
  chatArrow: { color: "#a78bfa", fontSize: 14 },
  msgItem: { backgroundColor: "#090612", borderRadius: 8, padding: 10, borderWidth: 1, borderColor: "#262138", marginBottom: 8 },
  toggleRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  toggleLabel: { color: "#ffffff", fontSize: 14 },
  bottomBar: { flexDirection: "row-reverse", justifyContent: "space-around", backgroundColor: "#14111f", borderTopWidth: 1, borderTopColor: "#262138", paddingVertical: 10 },
  bottomText: { color: "#a1a1aa", fontSize: 12 },
  bottomTextActive: { color: "#e9d5ff", fontWeight: "700" },
  toast: { position: "absolute", top: 16, left: 16, right: 16, zIndex: 99, backgroundColor: "#1f1235", borderColor: "#7c3aed", borderWidth: 1, borderRadius: 12, padding: 12, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" },
  toastText: { color: "#ffffff", fontSize: 14, textAlign: "right", flex: 1 },
  closeBtn: { color: "#c4b5fd", fontSize: 16, paddingLeft: 8 },
  form: { flex: 1, justifyContent: "center", paddingHorizontal: 20 },
  title: { color: "#ffffff", fontSize: 22, fontWeight: "bold", marginBottom: 16, textAlign: "left" },
  input: { backgroundColor: "#14111f", color: "#ffffff", borderRadius: 8, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: "#262138", textAlign: "right" },
  passwordBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#14111f", borderRadius: 8, borderWidth: 1, borderColor: "#262138", marginBottom: 12 },
  passwordInput: { flex: 1, color: "#ffffff", padding: 12, textAlign: "right" },
  eyeBtn: { paddingHorizontal: 12 },
  eyeText: { fontSize: 16 },
  button: { backgroundColor: "#3b1d6e", borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 6 },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: "#e9d5ff", fontSize: 15, fontWeight: "600" },
  recoveryRow: { flexDirection: "row-reverse", justifyContent: "space-between", marginTop: 14 },
  recoveryLink: { color: "#a78bfa", fontSize: 13 },
  link: { color: "#6b7280", fontSize: 13, textAlign: "center", marginTop: 14 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", padding: 16 },
  modalCard: { backgroundColor: "#14111f", borderRadius: 14, borderWidth: 1, borderColor: "#7c3aed", padding: 16, maxHeight: "85%" },
  chatHeader: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#262138", paddingBottom: 10, marginBottom: 10 },
  chatTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  chatCallGroup: { flexDirection: "row-reverse", gap: 8 },
  callIconBtn: { backgroundColor: "#3b1d6e", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  callIconText: { fontSize: 15 },
  activeCallBanner: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", backgroundColor: "#1f1235", borderColor: "#7c3aed", borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 10 },
  activeCallText: { color: "#e9d5ff", fontSize: 12 },
  endCallBtn: { backgroundColor: "#991b1b", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  endCallText: { color: "#ffffff", fontSize: 12 },
  chatHistoryList: { maxHeight: 220, marginBottom: 10 },
  commentsList: { maxHeight: 180, marginBottom: 10 },
});
