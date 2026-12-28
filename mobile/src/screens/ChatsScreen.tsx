import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Send } from 'lucide-react-native';
import { ThemeColors } from '../theme';
import { ChatThread } from '../types';

interface ChatsScreenProps {
  theme: ThemeColors;
  chats: ChatThread[];
  onSendMessage: (chatId: string, text: string) => void;
}

export function ChatsScreen({ theme, chats, onSendMessage }: ChatsScreenProps) {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const activeChat = chats.find((c) => c.id === selectedChatId) ?? null;

  if (activeChat) {
    const handleSend = () => {
      if (!draft.trim()) return;
      onSendMessage(activeChat.id, draft.trim());
      setDraft('');
    };

    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        <View
          style={[
            styles.chatHeader,
            { backgroundColor: theme.surface, borderBottomColor: theme.border },
          ]}
        >
          <TouchableOpacity onPress={() => setSelectedChatId(null)} style={styles.backBtn}>
            <ArrowLeft size={20} color={theme.text} />
          </TouchableOpacity>
          <View style={styles.flex}>
            <Text style={[styles.chatTitle, { color: theme.text }]}>
              {activeChat.businessName}
            </Text>
            <Text style={[styles.chatSub, { color: theme.textMuted }]}>
              {activeChat.businessRubro}
            </Text>
          </View>
        </View>

        <FlatList
          data={activeChat.messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.msgList}
          renderItem={({ item }) => {
            const isUser = item.sender === 'user';
            return (
              <View
                style={[
                  styles.bubble,
                  isUser
                    ? { alignSelf: 'flex-end', backgroundColor: theme.primary }
                    : {
                        alignSelf: 'flex-start',
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        borderWidth: 1,
                      },
                ]}
              >
                {!isUser && (
                  <Text style={[styles.senderName, { color: theme.primary }]}>
                    {item.senderName}
                  </Text>
                )}
                <Text style={{ color: isUser ? '#FFFFFF' : theme.text, fontSize: 14, lineHeight: 20 }}>
                  {item.text}
                </Text>
                <Text
                  style={{
                    color: isUser ? '#DDD6FE' : theme.textMuted,
                    fontSize: 10,
                    marginTop: 4,
                    alignSelf: 'flex-end',
                  }}
                >
                  {item.timestamp}
                </Text>
              </View>
            );
          }}
        />

        <View
          style={[
            styles.composer,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Escribí un mensaje..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.composerInput,
              { backgroundColor: theme.surfaceAlt, color: theme.text },
            ]}
          />
          <TouchableOpacity
            onPress={handleSend}
            style={[styles.sendBtn, { backgroundColor: theme.cta }]}
          >
            <Send size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Chats</Text>
      <FlatList
        data={chats}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            Todavía no tenés conversaciones activas.
          </Text>
        }
        renderItem={({ item }) => {
          const last = item.messages[item.messages.length - 1];
          return (
            <TouchableOpacity
              onPress={() => setSelectedChatId(item.id)}
              style={[
                styles.threadCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
                <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 15 }}>
                  {item.businessName.slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={styles.flex}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.threadName, { color: theme.text }]} numberOfLines={1}>
                    {item.businessName}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    {item.lastTimestamp}
                  </Text>
                </View>
                <Text
                  style={{ fontSize: 13, color: theme.textMuted, marginTop: 2 }}
                  numberOfLines={1}
                >
                  {last?.text || 'Sin mensajes todavía'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  headerTitle: { fontSize: 24, fontWeight: '800', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  list: { padding: 16, gap: 10 },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  threadName: { fontSize: 15, fontWeight: '700', flex: 1 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 14 },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 6 },
  chatTitle: { fontSize: 16, fontWeight: '700' },
  chatSub: { fontSize: 12 },
  msgList: { padding: 16, gap: 10 },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  senderName: { fontSize: 11, fontWeight: '700', marginBottom: 2 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
  },
  composerInput: { flex: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  sendBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
