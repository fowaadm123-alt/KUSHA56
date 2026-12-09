import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { CallMode, FriendProfile } from "./types";

type Props = {
  friend: FriendProfile;
  isAdded: boolean;
  onToggleAddFriend: (friendId: string) => void;
  onBack: () => void;
  onSelectFriendByName: (name: string) => void;
  onOpenChat: (name: string) => void;
  onStartCall: (name: string, mode: CallMode) => void;
};

export function FriendProfileView({
  friend,
  isAdded,
  onToggleAddFriend,
  onBack,
  onSelectFriendByName,
  onOpenChat,
  onStartCall,
}: Props) {
  const [following, setFollowing] = useState(isAdded);

  const displayedFriendsCount =
    friend.friendsCount + (isAdded ? 1 : 0) + (following && !isAdded ? 1 : 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backText}>← رجوع</Text>
      </TouchableOpacity>

      <View style={styles.heroCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarLetter}>
            {(friend.name.trim()[0] || "U").toUpperCase()}
          </Text>
        </View>

        <Text style={styles.nameText}>{friend.name}</Text>
        <Text style={styles.statusText}>{friend.statusText}</Text>

        <View style={styles.bioBox}>
          <Text style={styles.bioHeading}>السيرة الذاتية</Text>
          <Text style={styles.bioBody}>{friend.bio}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{displayedFriendsCount}</Text>
            <Text style={styles.statLabel}>الأصدقاء</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{friend.postsCount}</Text>
            <Text style={styles.statLabel}>المنشورات</Text>
          </View>
        </View>

        <View style={styles.primaryRow}>
          <TouchableOpacity
            style={[styles.addBtn, isAdded && styles.addedBtn]}
            onPress={() => onToggleAddFriend(friend.id)}
          >
            <Text style={styles.btnText}>
              {isAdded ? "✓ تمت الإضافة" : "+ إضافة صديق"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.followBtn, following && styles.followingBtn]}
            onPress={() => setFollowing((f) => !f)}
          >
            <Text style={styles.btnText}>
              {following ? "متابَع" : "متابعة"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.commRow}>
          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() => onOpenChat(friend.name)}
          >
            <Text style={styles.btnText}>💬 مراسلة</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => onStartCall(friend.name, "audio")}
          >
            <Text style={styles.btnText}>📞 صوت</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.videoBtn}
            onPress={() => onStartCall(friend.name, "video")}
          >
            <Text style={styles.btnText}>📹 فيديو</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.friendsSection}>
        <Text style={styles.sectionTitle}>أصدقاء {friend.name}</Text>
        {friend.friendsList.map((peerName) => (
          <TouchableOpacity
            key={peerName}
            style={styles.peerRow}
            onPress={() => onSelectFriendByName(peerName)}
          >
            <Text style={styles.peerLink}>عرض الملف ›</Text>
            <View style={styles.peerRight}>
              <Text style={styles.peerName}>{peerName}</Text>
              <View style={styles.peerMiniAvatar}>
                <Text style={styles.peerMiniLetter}>
                  {(peerName.trim()[0] || "U").toUpperCase()}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 96, gap: 14 },
  backBtn: { alignSelf: "flex-start", backgroundColor: "#191333", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: "#2d2357" },
  backText: { color: "#f8fafc", fontSize: 13, fontWeight: "700" },
  heroCard: { backgroundColor: "#120e24", borderRadius: 24, borderWidth: 1, borderColor: "#261e47", padding: 18, alignItems: "center", gap: 10 },
  avatarCircle: { width: 84, height: 84, borderRadius: 42, backgroundColor: "#4c1d95", borderWidth: 2, borderColor: "#a78bfa", alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#ffffff", fontSize: 32, fontWeight: "800" },
  nameText: { color: "#ffffff", fontSize: 22, fontWeight: "800" },
  statusText: { color: "#a78bfa", fontSize: 12, fontWeight: "700" },
  bioBox: { width: "100%", backgroundColor: "#181230", borderRadius: 16, borderWidth: 1, borderColor: "#29204f", padding: 12, gap: 4, marginTop: 4 },
  bioHeading: { color: "#c4b5fd", fontSize: 12, fontWeight: "800", textAlign: "right" },
  bioBody: { color: "#e2e8f0", fontSize: 13, lineHeight: 20, textAlign: "right" },
  statsRow: { flexDirection: "row", gap: 28, marginTop: 6 },
  statItem: { alignItems: "center" },
  statNum: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  statLabel: { color: "#94a3b8", fontSize: 12 },
  primaryRow: { flexDirection: "row", gap: 10, width: "100%", marginTop: 8 },
  addBtn: { flex: 1, backgroundColor: "#7c3aed", paddingVertical: 11, borderRadius: 16, alignItems: "center" },
  addedBtn: { backgroundColor: "#15803d" },
  followBtn: { flex: 1, backgroundColor: "#251c5c", borderWidth: 1, borderColor: "#6d28d9", paddingVertical: 11, borderRadius: 16, alignItems: "center" },
  followingBtn: { backgroundColor: "#4c1d95" },
  commRow: { flexDirection: "row", gap: 8, width: "100%", justifyContent: "center" },
  chatBtn: { flex: 1, backgroundColor: "#1e1640", paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  callBtn: { flex: 1, backgroundColor: "#1e1640", paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  videoBtn: { flex: 1, backgroundColor: "#3b0764", paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  btnText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
  friendsSection: { backgroundColor: "#120e24", borderRadius: 22, borderWidth: 1, borderColor: "#221a42", padding: 14, gap: 10 },
  sectionTitle: { color: "#ffffff", fontSize: 16, fontWeight: "800", textAlign: "right" },
  peerRow: { backgroundColor: "#17122e", borderRadius: 16, padding: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  peerLink: { color: "#a78bfa", fontSize: 12, fontWeight: "700" },
  peerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  peerName: { color: "#f8fafc", fontSize: 14, fontWeight: "700" },
  peerMiniAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#2e2559", alignItems: "center", justifyContent: "center" },
  peerMiniLetter: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
});
