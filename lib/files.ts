import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

function safeName(name: string, extension: string): string {
  const clean = name.replace(/[^a-z0-9-_]+/gi, '-').replace(/-+/g, '-').slice(0, 48) || 'shree';
  return `${clean}-${Date.now()}.${extension}`;
}

export async function saveImageToDevice(
  url: string,
  title: string,
): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    const doc = (globalThis as any).document;
    if (doc) {
      const anchor = doc.createElement('a');
      anchor.href = url;
      anchor.download = safeName(title, 'jpg');
      anchor.target = '_blank';
      doc.body.appendChild(anchor);
      anchor.click();
      doc.body.removeChild(anchor);
      return { ok: true, message: 'Image download started.' };
    }
    return { ok: false, message: 'Download is not available in this browser.' };
  }
  try {
    const directory = new Directory(Paths.cache, 'shree-images');
    if (!directory.exists) directory.create();
    const file = await File.downloadFileAsync(url, new Directory(Paths.cache, 'shree-images'), {
      idempotent: true,
    });
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (permission.granted) {
        await MediaLibrary.saveToLibraryAsync(file.uri);
        return { ok: true, message: 'Saved to your gallery.' };
      }
    } catch {
      // fall back to share sheet
    }
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', dialogTitle: 'Save image' });
      return { ok: true, message: 'Image ready to save.' };
    }
    return { ok: true, message: 'Image saved to app storage.' };
  } catch {
    return { ok: false, message: 'Could not save the image. Try sharing it instead.' };
  }
}

export async function shareText(title: string, content: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const nav = (globalThis as any).navigator;
    if (nav?.share) {
      try {
        await nav.share({ title, text: content });
        return true;
      } catch {
        return false;
      }
    }
    if (nav?.clipboard) {
      await nav.clipboard.writeText(content);
      return true;
    }
    return false;
  }
  try {
    const file = new File(Paths.cache, safeName(title, 'txt'));
    file.create({ overwrite: true });
    file.write(content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: title });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function exportTextFile(filename: string, content: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const doc = (globalThis as any).document;
    if (!doc) return false;
    const blob = new (globalThis as any).Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = (globalThis as any).URL.createObjectURL(blob);
    const anchor = doc.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    doc.body.appendChild(anchor);
    anchor.click();
    doc.body.removeChild(anchor);
    (globalThis as any).URL.revokeObjectURL(url);
    return true;
  }
  try {
    const file = new File(Paths.cache, filename);
    file.create({ overwrite: true });
    file.write(content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: filename });
      return true;
    }
    return true;
  } catch {
    return false;
  }
}
