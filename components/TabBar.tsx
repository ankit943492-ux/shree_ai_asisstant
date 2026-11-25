import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { AudioLines, History, Home, MessageCircle, Wand2 } from 'lucide-react-native';
import { useTheme } from '@/context/UIProvider';

const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  index: Home,
  chat: MessageCircle,
  voice: AudioLines,
  tools: Wand2,
  history: History,
};

const LABELS: Record<string, string> = {
  index: 'Home',
  chat: 'Chat',
  voice: 'Voice',
  tools: 'AI Tools',
  history: 'History',
};

export function ShreeTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.tabBar,
            borderColor: colors.border,
            shadowColor: isDark ? '#000' : '#7A4A12',
            shadowOpacity: isDark ? 0.5 : 0.18,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const Icon = ICONS[route.name] || Home;
          const isVoice = route.name === 'voice';
          const color = isFocused ? colors.primary : colors.textDim;

          const onPress = () => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel || LABELS[route.name]}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.item}
            >
              {isVoice ? (
                <LinearGradient
                  colors={isFocused ? [colors.primary, colors.primaryDeep] : [colors.surfaceRaised, colors.surfaceAlt]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.voiceBtn,
                    {
                      shadowColor: colors.primary,
                      shadowOpacity: isFocused ? 0.55 : 0.18,
                      borderColor: isFocused ? 'transparent' : colors.border,
                    },
                  ]}
                >
                  <Icon size={21} color={isFocused ? colors.onPrimary : colors.textMuted} strokeWidth={2.3} />
                </LinearGradient>
              ) : (
                <View style={styles.iconWrap}>
                  <Icon size={21} color={color} strokeWidth={isFocused ? 2.4 : 2} />
                  {isFocused ? (
                    <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
                  ) : null}
                </View>
              )}
              <Text
                style={{
                  color: isFocused ? colors.primary : colors.textDim,
                  fontSize: 10,
                  fontWeight: isFocused ? '800' : '600',
                  marginTop: isVoice ? 3 : 3,
                }}
                numberOfLines={1}
              >
                {LABELS[route.name]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 66,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    gap: 1,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 24,
  },
  activeDot: {
    position: 'absolute',
    bottom: -5,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
  },
  voiceBtn: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
