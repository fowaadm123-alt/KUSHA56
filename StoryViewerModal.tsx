import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { StoryItem } from "./types";

type Props = {
  stories: StoryItem[];
  startIndex: number;
  onClose: () => void;
  onReplyInChat: (friendName: string, replyText: string) => void;
};

export function StoryViewerModal({
  stories,
  startIndex,
  onClose,
  onReplyInChat,
}: Props) {
  const [idx, setIdx] = useState(startIndex);
  const [reply, setReply] = useState("");

  useEffect(() => {
    setIdx(startIndex);
  }, [startIndex]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (idx < stories.length - 1) {
        setIdx((i) => i + 1);
      } else {
        onClose();
      }
    }, 5500);
    return () => clearTimeout(t);
  }, [idx, stories.length, onClose]);

  const current = stories[idx];
  if (!current) return null;

  const sendReply = () => {
    const clean = reply.trim();
    if (!clean) return;
    onReplyInChat(current.name, `رد على قصة (${current.badge}): ${clean}`);
    setReply("");
    onClose();
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.progressRow}>
        {stories.map((s, i) => (
          <View key={s.id} style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: i < idx ? "100%" : i === idx ? "70%" : "0%",
                  backgroundColor: current.ringColor,
                },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>✕ إغلاق</Text>
        </TouchableOpacity>
        <View style={styles.authorBox}>
          <Text style={styles.authorName}>{current.name}</Text>
          <Text style={styles.badgeTag}>{current.badge}</Text>
        </View>
      </View>

      <View style={[styles.storyStage, { borderColor: current.ringColor }]}>
        <Text style={styles.stageBadge}>{current.badge}</Text>
        <Text style={styles.stageCaption}>
          {current.caption || `مشاركة جديدة من ${current.name} في الحالة اليومية`}
        </Text>
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity
          style={styles.navBtn}
          disabled={idx >= stories.length - 1}
          onPress={() => setIdx((i) => Math.min(stories.length - 1, i + 1))}
        >
          <Text style={styles.navBtnText}>← التالية</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navBtn}
          disabled={idx <= 0}
          onPress={() => setIdx((i) => Math.max(0, i - 1))}
        >
          <Text style={styles.navBtnText}>السابقة →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.replyBar}>
        <TextInput
          style={styles.replyInput}
          value={reply}
          onChangeText={setReply}
          placeholder={`اكتب رداً لـ ${current.name}...`}
          placeholderTextColor="#9ca3af"
          textAlign="right"
          onSubmitEditing={sendReply}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendReply}>
          <Text style={styles.sendText}>إرسال</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute" as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#070512",
    zIndex: 999,
    padding: 16,
    justifyContent: "space-between",
  },
  progressRow: { flexDirection: "row", gap: 6 },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#241d42",
    overflow: "hidden",
  },
  progressFill: { height: "100%" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  closeBtn: {
    backgroundColor: "#1a1433",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  closeText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  authorBox: { flexDirection: "row", alignItems: "center", gap: 8 },
  authorName: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  badgeTag: {
    backgroundColor: "#251c5c",
    color: "#e9d5ff",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  storyStage: {
    flex: 1,
    marginVertical: 16,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: "#120e24",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },
  stageBadge: { color: "#c4b5fd", fontSize: 22, fontWeight: "900" },
  stageCaption: {
    color: "#f8fafc",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  navRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  navBtn: {
    flex: 1,
    backgroundColor: "#17122e",
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: "center",
  },
  navBtnText: { color: "#e2e8f0", fontSize: 13, fontWeight: "700" },
  replyBar: { flexDirection: "row", gap: 8, marginTop: 10 },
  replyInput: {
    flex: 1,
    backgroundColor: "#17122e",
    color: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: "#7c3aed",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    justifyContent: "center",
  },
  sendText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
});
