import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy } from 'lucide-react-native';
import { useTheme, useUI } from '@/context/UIProvider';

interface MarkdownTextProps {
  content: string;
  color?: string;
  selectable?: boolean;
  compact?: boolean;
}

type InlineToken = { text: string; bold?: boolean; italic?: boolean; code?: boolean };

function parseInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line))) {
    if (match.index > lastIndex) tokens.push({ text: line.slice(lastIndex, match.index) });
    const value = match[0];
    if (value.startsWith('**')) tokens.push({ text: value.slice(2, -2), bold: true });
    else if (value.startsWith('`')) tokens.push({ text: value.slice(1, -1), code: true });
    else tokens.push({ text: value.slice(1, -1), italic: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) tokens.push({ text: line.slice(lastIndex) });
  return tokens.length ? tokens : [{ text: line }];
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const { colors } = useTheme();
  const { showToast } = useUI();
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    showToast('Code copied', { tone: 'success' });
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <View style={[styles.codeWrap, { backgroundColor: colors.codeBg, borderColor: colors.border }]}>
      <View style={[styles.codeHeader, { borderBottomColor: colors.border }]}>
        <Text style={{ color: colors.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 }}>
          {language || 'code'}
        </Text>
        <Pressable onPress={copy} style={styles.copyBtn} hitSlop={8}>
          {copied ? <Check size={13} color={colors.success} /> : <Copy size={13} color={colors.textMuted} />}
          <Text style={{ color: copied ? colors.success : colors.textMuted, fontSize: 11, fontWeight: '600' }}>
            {copied ? 'Copied' : 'Copy'}
          </Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 12 }}>
        <Text style={[styles.code, { color: colors.codeText }]}>{code}</Text>
      </ScrollView>
    </View>
  );
}

export function MarkdownText({ content, color, selectable, compact }: MarkdownTextProps) {
  const { colors } = useTheme();
  const textColor = color || colors.text;

  const blocks = useMemo(() => {
    const parts: { type: 'text' | 'code'; content: string; language?: string }[] = [];
    const regex = /```([a-zA-Z0-9+#-]*)\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content))) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: content.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'code', language: match[1], content: match[2].replace(/\n$/, '') });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < content.length) parts.push({ type: 'text', content: content.slice(lastIndex) });
    return parts;
  }, [content]);

  return (
    <View style={{ gap: 8 }}>
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return <CodeBlock key={index} language={block.language || ''} code={block.content} />;
        }
        const lines = block.content.split('\n');
        return (
          <View key={index} style={{ gap: compact ? 3 : 5 }}>
            {lines.map((rawLine, lineIndex) => {
              const line = rawLine.trimEnd();
              if (!line.trim()) return <View key={lineIndex} style={{ height: compact ? 2 : 5 }} />;
              const heading = line.match(/^(#{1,4})\s+(.*)$/);
              if (heading) {
                const level = heading[1].length;
                return (
                  <Text
                    key={lineIndex}
                    selectable={selectable}
                    style={{
                      color: textColor,
                      fontSize: level <= 2 ? 18 : 16,
                      fontWeight: '800',
                      marginTop: 4,
                    }}
                  >
                    {heading[2]}
                  </Text>
                );
              }
              const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
              if (bullet) {
                return (
                  <View key={lineIndex} style={styles.bulletRow}>
                    <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
                    <Text
                      selectable={selectable}
                      style={[styles.body, { color: textColor, flex: 1 }]}
                    >
                      {parseInline(bullet[1]).map((token, i) => (
                        <Text
                          key={i}
                          style={{
                            fontWeight: token.bold ? '800' : '400',
                            fontStyle: token.italic ? 'italic' : 'normal',
                            fontFamily: token.code ? styles.mono.fontFamily : undefined,
                            color: token.code ? colors.primary : textColor,
                          }}
                        >
                          {token.text}
                        </Text>
                      ))}
                    </Text>
                  </View>
                );
              }
              const numbered = line.match(/^\s*(\d+)\.\s+(.*)$/);
              const body = numbered ? numbered[2] : line;
              return (
                <View key={lineIndex} style={numbered ? styles.bulletRow : undefined}>
                  {numbered ? (
                    <Text style={{ color: colors.primary, fontSize: 14.5, fontWeight: '800', width: 22 }}>
                      {numbered[1]}.
                    </Text>
                  ) : null}
                  <Text
                    selectable={selectable}
                    style={[styles.body, { color: textColor, flex: numbered ? 1 : undefined }]}
                  >
                    {parseInline(body).map((token, i) => (
                      <Text
                        key={i}
                        style={{
                          fontWeight: token.bold ? '800' : '400',
                          fontStyle: token.italic ? 'italic' : 'normal',
                          fontFamily: token.code ? styles.mono.fontFamily : undefined,
                          color: token.code ? colors.primary : textColor,
                        }}
                      >
                        {token.text}
                      </Text>
                    ))}
                  </Text>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 8,
  },
  codeWrap: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginVertical: 4,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  code: {
    fontSize: 12.5,
    lineHeight: 19,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
});
