import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { PostComment, PostItem } from "./types";

type Props = {
  post: PostItem;
  currentUserName: string;
  onClose: () => void;
  onAddComment: (postId: string, commentText: string) => void;
};

export function CommentsModal({
  post,
  currentUserName,
  onClose,
  onAddComment,
}: Props) {
  const [text, setText] = useState("");
  const list: PostComment[] = post.commentsList || [];

  const submit = () => {
    const clean = text.trim();
    if (!clean) return;
    onAddComment(post.id, clean);
    setText("");
  };

  return (
    <View style={styles.backdrop}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>تعليقات منشور {post.author}</Text>
        </View>

        <Text style={styles.postPreview} numberOfLines={2}>
          {post.body}
        </Text>

        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
          {list.length === 0 ? (
            <Text style={styles.empty}>لا توجد تعليقات بعد. كن أول من يعلق!</Text>
          ) : (
            list.map((c) => (
              <View key={c.id} style={styles.commentCard}>
                <View style={styles.commentTop}>
                  <Text style={styles.commentTime}>{c.timeAgo}</Text>
                  <Text style={styles.commentAuthor}>{c.author}</Text>
                </View>
                <Text style={styles.commentBody}>{c.text}</Text>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={`اكتب تعليقاً باسم ${currentUserName}...`}
            placeholderTextColor="#9ca3af"
            textAlign="right"
            onSubmitEditing={submit}
          />
          <TouchableOpacity style={styles.postBtn} onPress={submit}>
            <Text style={styles.postBtnText}>تعليق</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute" as any,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(5, 3, 14, 0.85)",
    zIndex: 990,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "78%",
    backgroundColor: "#110d22",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: "#2b2154",
    padding: 16,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1e1640",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: "#ffffff", fontSize: 14, fontWeight: "800" },
  title: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  postPreview: {
    color: "#c4b5fd",
    fontSize: 13,
    textAlign: "right",
    backgroundColor: "#17122e",
    padding: 10,
    borderRadius: 12,
  },
  list: { maxHeight: 260 },
  listContent: { gap: 8, paddingVertical: 4 },
  commentCard: {
    backgroundColor: "#181230",
    borderRadius: 14,
    padding: 10,
    gap: 4,
  },
  commentTop: { flexDirection: "row", justifyContent: "space-between" },
  commentAuthor: { color: "#f8fafc", fontSize: 13, fontWeight: "800" },
  commentTime: { color: "#94a3b8", fontSize: 11 },
  commentBody: { color: "#e2e8f0", fontSize: 13, textAlign: "right" },
  empty: { color: "#94a3b8", fontSize: 13, textAlign: "center", paddingVertical: 16 },
  inputRow: { flexDirection: "row", gap: 8, paddingTop: 4 },
  input: {
    flex: 1,
    backgroundColor: "#191333",
    color: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  postBtn: {
    backgroundColor: "#7c3aed",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    justifyContent: "center",
  },
  postBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
});
