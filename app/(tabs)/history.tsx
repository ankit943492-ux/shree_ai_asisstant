import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AudioLines,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { Screen, Card, GradientButton, IconButton, Chip } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useTheme, useUI } from '@/context/UIProvider';
import { Conversation } from '@/lib/types';
import { dayBucket, relativeTime, truncate } from '@/lib/utils';
import { radii, spacing } from '@/constants/theme';

type Filter = 'all' | 'chat' | 'voice';

export default function HistoryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { confirm, showToast } = useUI();
  const {
    conversations,
    setActiveId,
    createConversation,
    renameConversation,
    deleteConversation,
    clearConversations,
    togglePin,
  } = useApp();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [actionTarget, setActionTarget] = useState<Conversation | null>(null);
  const [renameTarget, setRenameTarget] = useState<Conversation | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations
      .filter((conv) => (filter === 'all' ? true : (conv.mode || 'chat') === filter))
      .filter((conv) => {
        if (!q) return true;
        if (conv.title.toLowerCase().includes(q)) return true;
        return conv.messages.some((m) => m.content.toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [conversations, query, filter]);

  const sections = useMemo(() => {
    const pinned = filtered.filter((c) => c.pinned);
    const rest = filtered.filter((c) => !c.pinned);
    const groups: { title: string; data: Conversation[] }[] = [];
    if (pinned.length) groups.push({ title: 'Pinned', data: pinned });
    const buckets = new Map<string, Conversation[]>();
    for (const conv of rest) {
      const bucket = dayBucket(conv.updatedAt);
      buckets.set(bucket, [...(buckets.get(bucket) || []), conv]);
    }
    for (const [title, data] of buckets) groups.push({ title, data });
    return groups;
  }, [filtered]);

  const openConversation = (conv: Conversation) => {
    setActiveId(conv.id);
    router.push('/chat' as never);
  };

  const newChat = () => {
    createConversation('chat');
    router.push('/chat' as never);
  };

  const startRename = (conv: Conversation) => {
    setActionTarget(null);
    setRenameTarget(conv);
    setRenameValue(conv.title);
  };

  const submitRename = () => {
    if (renameTarget) {
      renameConversation(renameTarget.id, renameValue);
      showToast('Conversation renamed', { tone: 'success' });
    }
    setRenameTarget(null);
  };

  const remove = async (conv: Conversation) => {
    setActionTarget(null);
    const ok = await confirm({
      title: 'Delete conversation?',
      message: `“${truncate(conv.title, 50)}” and its ${conv.messages.length} messages will be removed from this device.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (ok) {
      deleteConversation(conv.id);
      showToast('Conversation deleted');
    }
  };

  const clearAll = async () => {
    const ok = await confirm({
      title: 'Clear all history?',
      message: 'Every saved conversation on this device will be permanently deleted.',
      confirmLabel: 'Clear all',
      destructive: true,
    });
    if (ok) {
      clearConversations();
      showToast('History cleared');
    }
  };

  return (
    <Screen scroll={false} bottomInset={110}>
      <View style={styles.header}>
        <View>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 }}>
            History
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 3 }}>
            {conversations.length} saved {conversations.length === 1 ? 'conversation' : 'conversations'}
          </Text>
        </View>
        <IconButton
          icon={<Plus size={20} color={colors.onPrimary} />}
          variant="primary"
          onPress={newChat}
          accessibilityLabel="New chat"
        />
      </View>

      <View style={[styles.search, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
        <Search size={17} color={colors.textDim} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search chats and messages…"
          placeholderTextColor={colors.textDim}
          style={{ flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <X size={15} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {(['all', 'chat', 'voice'] as Filter[]).map((item) => (
          <Chip
            key={item}
            label={item === 'all' ? 'All' : item === 'chat' ? 'Chats' : 'Voice calls'}
            active={filter === item}
            onPress={() => setFilter(item)}
          />
        ))}
      </View>

      {sections.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
            <MessageCircle size={30} color={colors.primary} />
          </View>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 16 }}>
            {query ? 'No matches found' : 'No conversations yet'}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
            {query
              ? 'Try a different word or clear the search.'
              : 'Start a chat or a voice call with Shree and it will be saved here automatically.'}
          </Text>
          {!query ? (
            <GradientButton title="Start chatting" onPress={newChat} style={{ marginTop: 18 }} />
          ) : null}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          style={{ flex: 1, marginTop: 8 }}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={[styles.sectionTitle, { color: colors.textDim }]}>{section.title.toUpperCase()}</Text>
          )}
          renderItem={({ item }) => {
            const lastMessage = item.messages[item.messages.length - 1];
            return (
              <Pressable
                onPress={() => openConversation(item)}
                onLongPress={() => setActionTarget(item)}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.rowIcon,
                    { backgroundColor: item.mode === 'voice' ? colors.primarySoft : colors.surfaceAlt },
                  ]}
                >
                  {item.mode === 'voice' ? (
                    <AudioLines size={18} color={colors.primary} />
                  ) : (
                    <MessageCircle size={18} color={colors.primary} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text
                      style={{ color: colors.text, fontSize: 14, fontWeight: '700', flex: 1 }}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    {item.pinned ? <Pin size={12} color={colors.primary} /> : null}
                  </View>
                  <Text style={{ color: colors.textDim, fontSize: 11.5, marginTop: 3 }} numberOfLines={1}>
                    {lastMessage ? truncate(lastMessage.content, 60) : 'Empty conversation'}
                  </Text>
                  <Text style={{ color: colors.textDim, fontSize: 10, marginTop: 4, fontWeight: '600' }}>
                    {item.messages.length} msgs • {relativeTime(item.updatedAt)}
                    {item.mode === 'voice' ? ' • voice' : ''}
                  </Text>
                </View>
                <Pressable onPress={() => setActionTarget(item)} hitSlop={8} style={styles.more}>
                  <MoreHorizontal size={18} color={colors.textMuted} />
                </Pressable>
              </Pressable>
            );
          }}
          ListFooterComponent={
            conversations.length > 0 ? (
              <Pressable onPress={clearAll} style={styles.clearAll}>
                <Trash2 size={14} color={colors.danger} />
                <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '700' }}>
                  Clear all history
                </Text>
              </Pressable>
            ) : null
          }
        />
      )}

      <Modal visible={!!actionTarget} transparent animationType="fade" onRequestClose={() => setActionTarget(null)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setActionTarget(null)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}
            onPress={(event) => event.stopPropagation()}
          >
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '800' }} numberOfLines={1}>
              {actionTarget?.title}
            </Text>
            <View style={styles.sheetActions}>
              <SheetAction
                icon={<Pencil size={17} color={colors.text} />}
                label="Rename"
                onPress={() => actionTarget && startRename(actionTarget)}
              />
              <SheetAction
                icon={
                  actionTarget?.pinned ? (
                    <PinOff size={17} color={colors.text} />
                  ) : (
                    <Pin size={17} color={colors.text} />
                  )
                }
                label={actionTarget?.pinned ? 'Unpin' : 'Pin to top'}
                onPress={() => {
                  if (actionTarget) togglePin(actionTarget.id);
                  setActionTarget(null);
                }}
              />
              <SheetAction
                icon={<Trash2 size={17} color={colors.danger} />}
                label="Delete"
                destructive
                onPress={() => actionTarget && remove(actionTarget)}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={!!renameTarget} transparent animationType="fade" onRequestClose={() => setRenameTarget(null)}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay, justifyContent: 'center' }]}>
          <View style={[styles.renameCard, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>Rename conversation</Text>
            <TextInput
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              style={[
                styles.renameInput,
                { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
              placeholder="Conversation name"
              placeholderTextColor={colors.textDim}
              onSubmitEditing={submitRename}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Pressable
                onPress={() => setRenameTarget(null)}
                style={[styles.renameBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submitRename}
                style={[styles.renameBtn, { backgroundColor: colors.primary, borderColor: 'transparent' }]}
              >
                <Text style={{ color: colors.onPrimary, fontSize: 14, fontWeight: '800' }}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SheetAction({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.sheetAction, { opacity: pressed ? 0.6 : 1 }]}>
      {icon}
      <Text style={{ color: destructive ? colors.danger : colors.text, fontSize: 14, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 16,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 18,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    padding: 6,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
    paddingVertical: 12,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 34,
  },
  sheetActions: {
    marginTop: 12,
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  renameCard: {
    marginHorizontal: 24,
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
  },
  renameInput: {
    marginTop: 14,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 14.5,
  },
  renameBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
});
