import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/context/UIProvider';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface OrbProps {
  size?: number;
  state?: OrbState;
  label?: string;
}

export function Orb({ size = 180, state = 'idle', label }: OrbProps) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const spinReverse = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.55)).current;

  const speed = useMemo(() => {
    switch (state) {
      case 'listening':
        return 1500;
      case 'thinking':
        return 2200;
      case 'speaking':
        return 1000;
      default:
        return 3200;
    }
  }, [state]);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: speed / 2,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: speed / 2,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [pulse, speed]);

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const reverseLoop = Animated.loop(
      Animated.timing(spinReverse, {
        toValue: 1,
        duration: 20000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spinLoop.start();
    reverseLoop.start();
    return () => {
      spinLoop.stop();
      reverseLoop.stop();
    };
  }, [spin, spinReverse]);

  useEffect(() => {
    const target = state === 'idle' ? 0.55 : 0.9;
    Animated.timing(glow, { toValue: target, duration: 600, useNativeDriver: true }).start();
  }, [state, glow]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rotateReverse = spinReverse.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });

  const coreSize = size * 0.62;
  const ringSize = size * 0.86;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.glow,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primary,
            opacity: glow,
            transform: [{ scale: glowScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: colors.primarySoft,
            transform: [{ rotate }],
          },
        ]}
      >
        <View style={[styles.orbitDot, { backgroundColor: colors.primary }]} />
      </Animated.View>
      <Animated.View
        style={[
          styles.ring,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            borderColor: colors.primaryGlow,
            borderStyle: 'dashed',
            transform: [{ rotate: rotateReverse }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <LinearGradient
          colors={['#FFD08A', colors.primary, colors.primaryDeep, '#B33A0E']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={{
            width: coreSize,
            height: coreSize,
            borderRadius: coreSize / 2,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: colors.primary,
            shadowOpacity: 0.7,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 0 },
            elevation: 14,
          }}
        >
          <View
            style={{
              width: coreSize * 0.78,
              height: coreSize * 0.78,
              borderRadius: coreSize,
              backgroundColor: '#0A0503',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <Text
              style={{
                color: '#FFE7CC',
                fontSize: coreSize * 0.26,
                fontWeight: '800',
                letterSpacing: 1,
              }}
            >
              श्री
            </Text>
            {state !== 'idle' ? (
              <Text
                style={{
                  color: colors.primary,
                  fontSize: coreSize * 0.075,
                  fontWeight: '700',
                  marginTop: 2,
                  letterSpacing: 1.6,
                  textTransform: 'uppercase',
                }}
              >
                {state === 'listening' ? 'listening' : state === 'speaking' ? 'speaking' : 'thinking'}
              </Text>
            ) : null}
          </View>
        </LinearGradient>
      </Animated.View>
      {label ? <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    opacity: 0.5,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
  },
  orbitDot: {
    position: 'absolute',
    top: -4,
    left: '50%',
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: -4,
  },
  label: {
    position: 'absolute',
    bottom: -26,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
