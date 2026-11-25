import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flashlight, FlashlightOff, X } from 'lucide-react-native';
import { useTheme } from '@/context/UIProvider';

export default function TorchScreen() {
  const { on } = useLocalSearchParams<{ on?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(on !== '0');

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  return (
    <View style={styles.root}>
      {permission?.granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          animateShutter={false}
        />
      ) : null}
      <View style={styles.overlay} pointerEvents="none" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={{ color: '#FFF4E6', fontSize: 14, fontWeight: '800', letterSpacing: 1.2 }}>
            FLASHLIGHT
          </Text>
          <Pressable onPress={() => router.back()} style={styles.close}>
            <X size={20} color="#FFF4E6" />
          </Pressable>
        </View>

        <View style={styles.center}>
          {permission && !permission.granted ? (
            <View style={styles.permissionCard}>
              <Flashlight size={30} color={colors.primary} />
              <Text style={styles.permissionTitle}>Camera permission needed</Text>
              <Text style={styles.permissionText}>
                Android needs camera access to control the flashlight LED. Shree does not capture photos
                here.
              </Text>
              <Pressable onPress={requestPermission} style={styles.permissionBtn}>
                <Text style={{ color: '#1B0E00', fontSize: 14, fontWeight: '800' }}>Allow camera access</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => setTorch((value) => !value)}
              style={[styles.torchBtn, { borderColor: torch ? colors.primary : 'rgba(255,255,255,0.2)' }]}
            >
              {torch ? (
                <Flashlight size={56} color={colors.primary} />
              ) : (
                <FlashlightOff size={56} color="rgba(255,244,230,0.5)" />
              )}
              <Text style={styles.torchLabel}>{torch ? 'ON' : 'OFF'}</Text>
              <Text style={styles.torchHint}>Tap to {torch ? 'turn off' : 'turn on'}</Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.footer}>
          {Platform.OS === 'android'
            ? 'Torch uses the rear camera LED. Keep this screen open while the light is on.'
            : 'Torch control is fully available in the Android build.'}
        </Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050505',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5,5,5,0.72)',
  },
  safe: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  close: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  torchBtn: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    backgroundColor: 'rgba(255,140,0,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  torchLabel: {
    color: '#FFF4E6',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 8,
  },
  torchHint: {
    color: 'rgba(255,244,230,0.55)',
    fontSize: 12,
    fontWeight: '600',
  },
  permissionCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    maxWidth: 340,
  },
  permissionTitle: {
    color: '#FFF4E6',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 12,
  },
  permissionText: {
    color: 'rgba(255,244,230,0.65)',
    fontSize: 12.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  permissionBtn: {
    marginTop: 16,
    backgroundColor: '#FF8C00',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 99,
  },
  footer: {
    color: 'rgba(255,244,230,0.45)',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    paddingBottom: 20,
  },
});
