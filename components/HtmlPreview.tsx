import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

export function HtmlPreview({ html, height = 380 }: { html: string; height?: number }) {
  if (Platform.OS === 'web') {
    return React.createElement('iframe' as any, {
      srcDoc: html,
      style: {
        width: '100%',
        height,
        border: '0',
        borderRadius: 14,
        backgroundColor: '#fff',
      },
      sandbox: 'allow-scripts allow-forms allow-modals allow-popups allow-same-origin',
      title: 'App preview',
    });
  }

  const WebView = require('react-native-webview').WebView;
  return (
    <View style={[styles.wrap, { height }]}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={{ flex: 1, backgroundColor: '#fff' }}
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
});
