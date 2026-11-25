import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '@/context/UIProvider';

interface WaveBarsProps {
  active?: boolean;
  bars?: number;
  height?: number;
  color?: string;
  width?: number;
}

export function WaveBars({ active = true, bars = 7, height = 26, color, width = 3.5 }: WaveBarsProps) {
  const { colors } = useTheme();
  const animations = useRef(
    Array.from({ length: bars }, () => new Animated.Value(0.25)),
  ).current;

  useEffect(() => {
    const loops = animations.map((value, index) => {
      if (!active) {
        Animated.timing(value, { toValue: 0.2, duration: 200, useNativeDriver: false }).start();
        return null;
      }
      const duration = 420 + (index % 3) * 130;
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(value, {
            toValue: 0.25,
            duration,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
        ]),
      );
      const timer = setTimeout(() => loop.start(), index * 70);
      return { loop, timer };
    });
    return () => {
      loops.forEach((entry) => {
        if (entry) {
          clearTimeout(entry.timer);
          entry.loop.stop();
        }
      });
    };
  }, [active, animations]);

  return (
    <View style={[styles.row, { height }]}>
      {animations.map((value, index) => (
        <Animated.View
          key={index}
          style={{
            width,
            borderRadius: width,
            backgroundColor: color || colors.primary,
            height: value.interpolate({
              inputRange: [0, 1],
              outputRange: [height * 0.18, height],
            }),
            opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
