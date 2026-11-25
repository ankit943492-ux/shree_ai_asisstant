import { Platform, Linking } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Brightness from 'expo-brightness';
import * as Contacts from 'expo-contacts';
import * as Notifications from 'expo-notifications';
import { detectLanguage, hasDevanagari } from './utils';

export interface AppTarget {
  key: string;
  label: string;
  pkg: string;
  web: string;
}

export const APPS: AppTarget[] = [
  { key: 'youtube', label: 'YouTube', pkg: 'com.google.android.youtube', web: 'https://m.youtube.com' },
  { key: 'whatsapp', label: 'WhatsApp', pkg: 'com.whatsapp', web: 'https://web.whatsapp.com' },
  { key: 'instagram', label: 'Instagram', pkg: 'com.instagram.android', web: 'https://instagram.com' },
  { key: 'facebook', label: 'Facebook', pkg: 'com.facebook.katana', web: 'https://facebook.com' },
  { key: 'chrome', label: 'Chrome', pkg: 'com.android.chrome', web: 'https://google.com' },
  { key: 'camera', label: 'Camera', pkg: 'com.android.camera', web: '' },
  { key: 'gallery', label: 'Gallery', pkg: 'com.google.android.apps.photos', web: '' },
  { key: 'settings', label: 'Settings', pkg: 'com.android.settings', web: '' },
  { key: 'calculator', label: 'Calculator', pkg: 'com.google.android.calculator', web: '' },
  { key: 'contacts', label: 'Contacts', pkg: 'com.android.contacts', web: '' },
  { key: 'calendar', label: 'Calendar', pkg: 'com.google.android.calendar', web: 'https://calendar.google.com' },
  { key: 'clock', label: 'Clock', pkg: 'com.google.android.deskclock', web: '' },
  { key: 'files', label: 'Files', pkg: 'com.google.android.documentsui', web: '' },
  { key: 'maps', label: 'Google Maps', pkg: 'com.google.android.apps.maps', web: 'https://maps.google.com' },
  { key: 'gmail', label: 'Gmail', pkg: 'com.google.android.gm', web: 'https://mail.google.com' },
  { key: 'playstore', label: 'Play Store', pkg: 'com.android.vending', web: 'https://play.google.com' },
  { key: 'dialer', label: 'Phone', pkg: 'com.android.dialer', web: '' },
  { key: 'messages', label: 'Messages', pkg: 'com.google.android.apps.messaging', web: '' },
  { key: 'spotify', label: 'Spotify', pkg: 'com.spotify.music', web: 'https://open.spotify.com' },
  { key: 'telegram', label: 'Telegram', pkg: 'org.telegram.messenger', web: 'https://web.telegram.org' },
  { key: 'x', label: 'X', pkg: 'com.twitter.android', web: 'https://x.com' },
  { key: 'netflix', label: 'Netflix', pkg: 'com.netflix.mediaclient', web: 'https://netflix.com' },
  { key: 'snapchat', label: 'Snapchat', pkg: 'com.snapchat.android', web: 'https://snapchat.com' },
  { key: 'linkedin', label: 'LinkedIn', pkg: 'com.linkedin.android', web: 'https://linkedin.com' },
  { key: 'zoom', label: 'Zoom', pkg: 'us.zoom.videomeetings', web: 'https://zoom.us' },
  { key: 'meet', label: 'Google Meet', pkg: 'com.google.android.apps.meetings', web: 'https://meet.google.com' },
  { key: 'paytm', label: 'Paytm', pkg: 'net.one97.paytm', web: 'https://paytm.com' },
  { key: 'phonepe', label: 'PhonePe', pkg: 'com.phonepe.app', web: 'https://phonepe.com' },
  { key: 'gpay', label: 'Google Pay', pkg: 'com.google.android.apps.nbu.paisa.user', web: 'https://pay.google.com' },
  { key: 'amazon', label: 'Amazon', pkg: 'in.amazon.mShop.android.shopping', web: 'https://amazon.in' },
  { key: 'flipkart', label: 'Flipkart', pkg: 'com.flipkart.android', web: 'https://flipkart.com' },
  { key: 'swiggy', label: 'Swiggy', pkg: 'in.swiggy.android', web: 'https://swiggy.com' },
  { key: 'zomato', label: 'Zomato', pkg: 'com.application.zomato', web: 'https://zomato.com' },
  { key: 'hotstar', label: 'Hotstar', pkg: 'in.startv.hotstar', web: 'https://hotstar.com' },
  { key: 'primevideo', label: 'Prime Video', pkg: 'com.amazon.avod.thirdpartyclient', web: 'https://primevideo.com' },
  { key: 'truecaller', label: 'Truecaller', pkg: 'com.truecaller', web: 'https://truecaller.com' },
  { key: 'uber', label: 'Uber', pkg: 'com.ubercab', web: 'https://m.uber.com' },
  { key: 'ola', label: 'Ola', pkg: 'com.olacabs.customer', web: 'https://olacabs.com' },
];

const APP_ALIASES: Record<string, string[]> = {
  youtube: ['youtube', 'you tube', 'यूट्यूब', 'यू ट्यूब'],
  whatsapp: ['whatsapp', 'whats app', 'व्हाट्सएप', 'व्हाट्सऐप', 'वाट्सएप', 'वॉट्सऐप'],
  instagram: ['instagram', 'insta', 'इंस्टाग्राम', 'इंस्टा'],
  facebook: ['facebook', 'fb', 'फेसबुक'],
  chrome: ['chrome', 'google chrome', 'क्रोम', 'browser', 'ब्राउज़र', 'ब्राउजर'],
  camera: ['camera', 'कैमरा'],
  gallery: ['gallery', 'photos', 'गैलरी', 'फोटो', 'फोटोज'],
  settings: ['settings', 'setting', 'सेटिंग', 'सेटिंग्स'],
  calculator: ['calculator', 'calc', 'कैलकुलेटर'],
  contacts: ['contacts', 'contact', 'कॉन्टैक्ट', 'संपर्क'],
  calendar: ['calendar', 'कैलेंडर'],
  clock: ['clock', 'घड़ी', 'ghadi'],
  files: ['files', 'file manager', 'फाइल', 'फाइल्स', 'फाइल मैनेजर'],
  maps: ['maps', 'google maps', 'मैप', 'मैप्स', 'नक्शा'],
  gmail: ['gmail', 'जीमेल'],
  playstore: ['play store', 'playstore', 'प्ले स्टोर'],
  dialer: ['dialer', 'डायलर', 'phone app', 'फोन ऐप'],
  messages: ['messages', 'message app', 'मैसेज ऐप', 'sms app'],
  spotify: ['spotify', 'स्पॉटिफाई'],
  telegram: ['telegram', 'टेलीग्राम'],
  x: ['twitter', 'x app', 'ट्विटर'],
  netflix: ['netflix', 'नेटफ्लिक्स'],
  snapchat: ['snapchat', 'स्नैपचैट'],
  linkedin: ['linkedin', 'लिंक्डइन'],
  zoom: ['zoom', 'ज़ूम'],
  meet: ['google meet', 'meet'],
  paytm: ['paytm', 'पेटीएम'],
  phonepe: ['phonepe', 'फोनपे'],
  gpay: ['google pay', 'gpay', 'जीपे'],
  amazon: ['amazon', 'अमेज़न'],
  flipkart: ['flipkart', 'फ्लिपकार्ट'],
  swiggy: ['swiggy', 'स्विगी'],
  zomato: ['zomato', 'जोमैटो'],
  hotstar: ['hotstar', 'हॉटस्टार'],
  primevideo: ['prime video', 'prime', 'प्राइम वीडियो'],
  truecaller: ['truecaller', 'ट्रूकॉलर'],
  uber: ['uber', 'उबर'],
  ola: ['ola', 'ओला'],
};

const SETTINGS_TARGETS: { key: string; aliases: string[]; action: string; label: string }[] = [
  {
    key: 'wifi',
    aliases: ['wifi', 'wi-fi', 'वाईफाई', 'वाई फाई', 'वाई-फाई', 'internet'],
    action: 'android.settings.panel.action.WIFI',
    label: 'Wi-Fi',
  },
  {
    key: 'bluetooth',
    aliases: ['bluetooth', 'ब्लूटूथ'],
    action: 'android.settings.BLUETOOTH_SETTINGS',
    label: 'Bluetooth',
  },
  { key: 'display', aliases: ['display', 'डिस्प्ले'], action: 'android.settings.DISPLAY_SETTINGS', label: 'Display' },
  { key: 'sound', aliases: ['sound', 'साउंड'], action: 'android.settings.SOUND_SETTINGS', label: 'Sound' },
  {
    key: 'battery',
    aliases: ['battery', 'बैटरी'],
    action: 'android.settings.BATTERY_SAVER_SETTINGS',
    label: 'Battery',
  },
  {
    key: 'storage',
    aliases: ['storage', 'स्टोरेज'],
    action: 'android.settings.INTERNAL_STORAGE_SETTINGS',
    label: 'Storage',
  },
  {
    key: 'location',
    aliases: ['location', 'gps', 'लोकेशन', 'जीपीएस'],
    action: 'android.settings.LOCATION_SOURCE_SETTINGS',
    label: 'Location',
  },
  {
    key: 'accessibility',
    aliases: ['accessibility', 'एक्सेसिबिलिटी'],
    action: 'android.settings.ACCESSIBILITY_SETTINGS',
    label: 'Accessibility',
  },
  {
    key: 'apps',
    aliases: ['app settings', 'apps', 'application settings', 'ऐप सेटिंग', 'एप्स'],
    action: 'android.settings.APPLICATION_SETTINGS',
    label: 'Apps',
  },
  {
    key: 'notifications',
    aliases: ['notification', 'notifications', 'नोटिफिकेशन'],
    action: 'android.settings.NOTIFICATION_SETTINGS',
    label: 'Notifications',
  },
  {
    key: 'language',
    aliases: ['language', 'भाषा'],
    action: 'android.settings.LANGUAGE_SETTINGS',
    label: 'Language',
  },
  {
    key: 'wallpaper',
    aliases: ['wallpaper', 'वॉलपेपर'],
    action: 'android.settings.DISPLAY_SETTINGS',
    label: 'Wallpaper & display',
  },
  {
    key: 'security',
    aliases: ['security', 'सिक्योरिटी'],
    action: 'android.settings.SECURITY_SETTINGS',
    label: 'Security',
  },
  {
    key: 'privacy',
    aliases: ['privacy', 'प्राइवेसी'],
    action: 'android.settings.PRIVACY_SETTINGS',
    label: 'Privacy',
  },
  {
    key: 'datetime',
    aliases: ['date and time', 'date', 'time settings', 'तारीख'],
    action: 'android.settings.DATE_SETTINGS',
    label: 'Date & time',
  },
  {
    key: 'airplane',
    aliases: ['airplane mode', 'flight mode', 'एयरप्लेन मोड'],
    action: 'android.settings.AIRPLANE_MODE_SETTINGS',
    label: 'Airplane mode',
  },
  {
    key: 'nfc',
    aliases: ['nfc', 'एनएफसी'],
    action: 'android.settings.NFC_SETTINGS',
    label: 'NFC',
  },
  {
    key: 'hotspot',
    aliases: ['hotspot', 'tethering', 'हॉटस्पॉट'],
    action: 'android.settings.TETHER_SETTINGS',
    label: 'Hotspot',
  },
  {
    key: 'data',
    aliases: ['data usage', 'mobile data', 'डेटा'],
    action: 'android.settings.DATA_USAGE_SETTINGS',
    label: 'Mobile data',
  },
];

export type CommandIntent =
  | { type: 'openApp'; app: AppTarget; query?: string }
  | { type: 'openSetting'; action: string; label: string; toggle?: 'on' | 'off' }
  | { type: 'brightness'; value: number | 'up' | 'down' | 'max' | 'min' }
  | { type: 'volume'; direction: 'up' | 'down' | 'mute' | 'open' }
  | { type: 'torch'; on: boolean }
  | { type: 'alarm'; hour: number; minute: number; label?: string }
  | { type: 'timer'; seconds: number }
  | { type: 'reminder'; text: string; at: number }
  | { type: 'calendar'; title: string; at: number }
  | { type: 'call'; number?: string; contact?: string }
  | { type: 'sms'; number?: string; contact?: string; body?: string }
  | { type: 'navigate'; destination: string }
  | { type: 'openUrl'; url: string }
  | { type: 'webSearch'; query: string }
  | { type: 'openCamera' };

export interface CommandMatch {
  intent: CommandIntent;
  title: string;
  requiresConfirm: boolean;
  confirmText?: string;
  raw: string;
}

const OPEN_VERB =
  /(open|launch|start|run|kholo|khol|kholo|khol|kholiye|chalu|chaalu|chala|on karo|चालू|खोलो|खोल|खोलिए|शुरू|ओपन|khol do|khol de|chalu karo|चला दो)/i;
const CLOSE_VERB = /(close|band|बंद|बन्द|off karo|बंद करो)/i;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!,.;:"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findApp(text: string): AppTarget | undefined {
  for (const app of APPS) {
    const aliases = APP_ALIASES[app.key] || [app.key];
    for (const alias of aliases) {
      const re = new RegExp(`(^|\\s)${escapeRegExp(alias)}(\\s|$)`, 'i');
      if (re.test(text)) return app;
    }
  }
  return undefined;
}

function findSetting(text: string): (typeof SETTINGS_TARGETS)[number] | undefined {
  for (const target of SETTINGS_TARGETS) {
    for (const alias of target.aliases) {
      if (text.includes(alias)) return target;
    }
  }
  return undefined;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseClock(text: string): { hour: number; minute: number } | null {
  const colon = text.match(/(\d{1,2})[:.](\d{2})\s*(am|pm|a m|p m)?/i);
  if (colon) {
    let hour = parseInt(colon[1], 10);
    const minute = parseInt(colon[2], 10);
    const meridiem = colon[3]?.replace(/\s/g, '').toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour <= 23 && minute <= 59) return { hour, minute };
  }
  const baje = text.match(/(\d{1,2})\s*(baje|बजे|o clock|oclock|o'clock)/i);
  if (baje) {
    let hour = parseInt(baje[1], 10);
    const evening = /(shaam|sham|evening|pm|शाम|रात|night)/i.test(text);
    const morning = /(subah|morning|am|सुबह)/i.test(text);
    if (evening && hour < 12) hour += 12;
    else if (!morning && hour >= 1 && hour <= 7) hour += 12;
    if (hour <= 23) return { hour, minute: 0 };
  }
  const ampm = text.match(/(\d{1,2})\s*(am|pm)/i);
  if (ampm) {
    let hour = parseInt(ampm[1], 10);
    if (ampm[2].toLowerCase() === 'pm' && hour < 12) hour += 12;
    if (ampm[2].toLowerCase() === 'am' && hour === 12) hour = 0;
    return { hour, minute: 0 };
  }
  return null;
}

function parseNumber(text: string): string | undefined {
  const match = text.match(/(\+?\d[\d\s-]{5,}\d)/);
  if (!match) return undefined;
  const digits = match[1].replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length < 6) return undefined;
  return digits;
}

export function parseCommand(input: string): CommandMatch | null {
  const raw = input.trim();
  if (!raw || raw.length > 220) return null;
  let text = normalize(raw);
  text = text.replace(/^(hey |ok |oye |अरे |ओके )?(shree|shri|siri|श्री|shree ai|श्री ए आई)\s*/i, '').trim();
  if (!text) return null;

  const lower = text;

  // Alarm
  if (/(alarm|अलार्म)/i.test(lower)) {
    const time = parseClock(lower);
    if (time) {
      const labelMatch = raw.match(/(?:for|ke liye|के लिए)\s+(.+)$/i);
      return {
        intent: { type: 'alarm', hour: time.hour, minute: time.minute, label: labelMatch?.[1]?.trim() },
        title: `Set alarm ${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`,
        requiresConfirm: true,
        confirmText: 'Create this alarm in the Clock app?',
        raw,
      };
    }
  }

  // Timer
  if (/(timer|टाइमर)/i.test(lower)) {
    let seconds = 0;
    const hourMatch = lower.match(/(\d+)\s*(hour|hours|hr|घंटा|घंटे|ghanta)/);
    const minMatch = lower.match(/(\d+)\s*(minute|minutes|min|mins|मिनट)/);
    const secMatch = lower.match(/(\d+)\s*(second|seconds|sec|secs|सेकंड)/);
    if (hourMatch) seconds += parseInt(hourMatch[1], 10) * 3600;
    if (minMatch) seconds += parseInt(minMatch[1], 10) * 60;
    if (secMatch) seconds += parseInt(secMatch[1], 10);
    if (seconds > 0) {
      return {
        intent: { type: 'timer', seconds },
        title: `Start ${seconds}s timer`,
        requiresConfirm: true,
        confirmText: 'Start this timer in the Clock app?',
        raw,
      };
    }
  }

  // Reminder
  if (/(remind|reminder|yaad dila|याद दिला)/i.test(lower)) {
    let at = 0;
    const relMin = lower.match(/in\s+(\d+)\s*(minute|minutes|min|मिनट)/);
    const relHour = lower.match(/in\s+(\d+)\s*(hour|hours|घंटा|घंटे)/);
    const time = parseClock(lower);
    if (relMin) at = Date.now() + parseInt(relMin[1], 10) * 60_000;
    else if (relHour) at = Date.now() + parseInt(relHour[1], 10) * 3_600_000;
    else if (time) {
      const date = new Date();
      date.setHours(time.hour, time.minute, 0, 0);
      if (date.getTime() <= Date.now()) date.setDate(date.getDate() + 1);
      at = date.getTime();
    } else {
      at = Date.now() + 3_600_000;
    }
    const body = raw
      .replace(/.*?(remind me to|remind me|reminder|yaad dilao|याद दिलाओ|याद दिला)\s*/i, '')
      .replace(/\s+(at|par|पर)\s+.*$/i, '')
      .trim();
    return {
      intent: { type: 'reminder', text: body || 'Reminder from Shree', at },
      title: `Reminder: ${body || 'Reminder from Shree'}`,
      requiresConfirm: false,
      raw,
    };
  }

  // Calendar event
  if (
    /(calendar|meeting|appointment|event|मीटिंग|इवेंट|कार्यक्रम)/i.test(lower) &&
    /(create|add|schedule|set|banao|बनाओ|lagao|लगाओ)/i.test(lower)
  ) {
    const time = parseClock(lower);
    if (time) {
      const date = new Date();
      date.setHours(time.hour, time.minute, 0, 0);
      if (date.getTime() <= Date.now()) date.setDate(date.getDate() + 1);
      const title =
        raw
          .replace(/.*?(calendar|meeting|appointment|event|मीटिंग|इवेंट|कार्यक्रम)\s*/i, '')
          .replace(/\b(create|add|schedule|set|banao|बनाओ|lagao|लगाओ)\b/gi, '')
          .replace(/\b(at|par|पर)\b.*$/i, '')
          .trim() || 'Shree AI event';
      return {
        intent: { type: 'calendar', title, at: date.getTime() },
        title: `Add calendar event: ${title}`,
        requiresConfirm: true,
        confirmText: 'Open the calendar app with this event pre-filled?',
        raw,
      };
    }
  }

  // Brightness
  if (/(brightness|चमक|screen bright)/i.test(lower)) {
    const percent = lower.match(/(\d{1,3})\s*(%|percent|प्रतिशत)/);
    let value: number | 'up' | 'down' | 'max' | 'min' = 'up';
    if (percent) value = Math.max(1, Math.min(100, parseInt(percent[1], 10)));
    else if (/(max|full|pura|पूरा|तेज)/i.test(lower)) value = 'max';
    else if (/(min|low|dim|kam|कम|धीमा)/i.test(lower)) value = 'min';
    else if (/(down|decrease|kam karo|कम करो)/i.test(lower)) value = 'down';
    return { intent: { type: 'brightness', value }, title: 'Adjust brightness', requiresConfirm: false, raw };
  }

  // Volume
  if (/(volume|आवाज|वॉल्यूम|sound level)/i.test(lower)) {
    let direction: 'up' | 'down' | 'mute' | 'open' = 'open';
    if (/(mute|silent|बंद|band)/i.test(lower)) direction = 'mute';
    else if (/(up|increase|badhao|बढ़ा|तेज)/i.test(lower)) direction = 'up';
    else if (/(down|decrease|kam|कम|धीमा)/i.test(lower)) direction = 'down';
    return {
      intent: { type: 'volume', direction },
      title: 'Open volume controls',
      requiresConfirm: false,
      raw,
    };
  }

  // Torch
  if (/(flashlight|torch|टॉर्च|फ्लैशलाइट)/i.test(lower)) {
    const off = /(off|band|बंद|बन्द|close)/i.test(lower);
    return {
      intent: { type: 'torch', on: !off },
      title: off ? 'Turn flashlight off' : 'Turn flashlight on',
      requiresConfirm: false,
      raw,
    };
  }

  // Call
  if (/(call|dial|कॉल|फोन करो|फ़ोन करो|phone karo)/i.test(lower) && !/(whatsapp|video call)/i.test(lower)) {
    const number = parseNumber(lower);
    const nameMatch = lower.match(/(?:call|dial|कॉल|फोन करो)\s+(?:to\s+|ko\s+|को\s+)?([a-z\u0900-\u097F ]{2,40})$/i);
    const contact = number ? undefined : nameMatch?.[1]?.trim();
    if (number || contact) {
      return {
        intent: { type: 'call', number, contact },
        title: number ? `Call ${number}` : `Call ${contact}`,
        requiresConfirm: true,
        confirmText: number ? `Start a call to ${number}?` : `Find "${contact}" in contacts and start a call?`,
        raw,
      };
    }
  }

  // SMS
  if (/(send message|send sms|message bhejo|मैसेज भेजो|sms bhejo|text karo)/i.test(lower)) {
    const number = parseNumber(lower);
    const bodyMatch = raw.match(/(?:saying|message|likho|likh do|bolo|बोलो|कहो)\s*[:\-]?\s*["“]?(.+?)["”]?$/i);
    return {
      intent: {
        type: 'sms',
        number,
        contact: number ? undefined : lower.match(/(?:to|ko|को)\s+([a-z\u0900-\u097F ]{2,30})/i)?.[1]?.trim(),
        body: bodyMatch?.[1]?.trim(),
      },
      title: 'Compose a message',
      requiresConfirm: true,
      confirmText: 'Open the messaging app with this message pre-filled?',
      raw,
    };
  }

  // Navigation
  if (/(navigate|directions|रास्ता|le chalo|ले चलो|map par|नेविगेट)/i.test(lower)) {
    const dest = raw
      .replace(/.*?(navigate to|navigate|directions to|directions|रास्ता|le chalo|ले चलो|map par|नेविगेट)\s*/i, '')
      .replace(/(kholo|खोलो|khol|खोल|do|दो)$/i, '')
      .trim();
    if (dest) {
      return {
        intent: { type: 'navigate', destination: dest },
        title: `Navigate to ${dest}`,
        requiresConfirm: true,
        confirmText: `Open navigation to "${dest}"?`,
        raw,
      };
    }
  }

  // Open camera explicitly
  if (/(take photo|photo kheencho|फोटो खींचो|selfie|कैमरा खोलो|open camera)/i.test(lower)) {
    return { intent: { type: 'openCamera' }, title: 'Open camera', requiresConfirm: false, raw };
  }

  // Web search commands
  const searchMatch = raw.match(/(?:search|google|dhundo|ढूंढो|सर्च|खोजो)\s+(?:for\s+|karo\s+|के लिए\s+)?(.+)$/i);
  if (searchMatch && searchMatch[1].trim().length > 1) {
    return {
      intent: { type: 'webSearch', query: searchMatch[1].trim() },
      title: `Search: ${searchMatch[1].trim()}`,
      requiresConfirm: false,
      raw,
    };
  }

  // Open URL
  const urlMatch = lower.match(/(?:open|kholo|khol)\s+((?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:\/\S*)?)/i);
  if (urlMatch && /\.(com|in|org|net|io|dev|ai|co|app|me|xyz|site|online)\b/i.test(urlMatch[1])) {
    const url = urlMatch[1].startsWith('http') ? urlMatch[1] : `https://${urlMatch[1]}`;
    return { intent: { type: 'openUrl', url }, title: `Open ${urlMatch[1]}`, requiresConfirm: false, raw };
  }

  // Settings
  const setting = findSetting(lower);
  if (setting) {
    const hasOpenish =
      OPEN_VERB.test(lower) || /(settings|setting|सेटिंग|सेटिंग्स)/i.test(lower) || lower === setting.key;
    const toggle = /(on|chalu|चालू|enable)/i.test(lower)
      ? ('on' as const)
      : /(off|band|बंद|बन्द|disable)/i.test(lower)
        ? ('off' as const)
        : undefined;
    if (hasOpenish || toggle) {
      return {
        intent: { type: 'openSetting', action: setting.action, label: setting.label, toggle },
        title: `${toggle ? (toggle === 'on' ? 'Turn on' : 'Turn off') : 'Open'} ${setting.label}`,
        requiresConfirm: false,
        raw,
      };
    }
  }

  // App with optional YouTube search
  const app = findApp(lower);
  if (app) {
    const hasOpen = OPEN_VERB.test(lower) || CLOSE_VERB.test(lower);
    const isJustApp = lower === app.key || (APP_ALIASES[app.key] || []).some((a) => normalize(a) === lower);
    const playMatch = lower.match(/(?:play|bajao|बजाओ|search|dhundo|ढूंढो)\s+(.+)/i);
    if (hasOpen || isJustApp) {
      if (app.key === 'youtube' && playMatch && playMatch[1]) {
        return {
          intent: { type: 'openApp', app, query: playMatch[1].replace(/on youtube.*/, '').trim() },
          title: `Search YouTube for "${playMatch[1]}"`,
          requiresConfirm: false,
          raw,
        };
      }
      return {
        intent: { type: 'openApp', app },
        title: `Open ${app.label}`,
        requiresConfirm: false,
        raw,
      };
    }
  }

  // Generic "open <app name>"
  const genericOpen = raw.match(/(?:open|launch|start|kholo|khol|खोलो|खोल)\s+(.+)$/i);
  if (genericOpen && genericOpen[1].trim()) {
    const name = genericOpen[1].trim().replace(/(app|ऐप)$/i, '').trim();
    if (name.length > 1 && !/(settings|setting|सेटिंग)/i.test(name)) {
      return {
        intent: {
          type: 'openApp',
          app: {
            key: 'custom',
            label: name,
            pkg: guessPackage(name),
            web: '',
          },
        },
        title: `Open ${name}`,
        requiresConfirm: false,
        raw,
      };
    }
  }

  return null;
}

function guessPackage(name: string): string {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return '';
  return `com.${clean}`;
}

export interface CommandResult {
  ok: boolean;
  message: string;
  speak?: string;
  navigate?: string;
  image?: string;
}

function bilingual(text: string, hi: string, en: string): string {
  return detectLanguage(text) === 'hi' || hasDevanagari(text) ? hi : en;
}

async function resolveContactNumber(name: string): Promise<string | undefined> {
  try {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') return undefined;
    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
      name,
      pageSize: 25,
    });
    const lowerName = name.toLowerCase();
    const match =
      data.find((c) => (c.name || '').toLowerCase() === lowerName) ||
      data.find((c) => (c.name || '').toLowerCase().includes(lowerName));
    return match?.phoneNumbers?.find((p) => p.number)?.number?.replace(/[^\d+]/g, '');
  } catch {
    return undefined;
  }
}

export async function runCommand(match: CommandMatch, originalText = ''): Promise<CommandResult> {
  const { intent } = match;
  const android = Platform.OS === 'android';

  try {
    switch (intent.type) {
      case 'openApp': {
        const { app, query } = intent;
        if (app.key === 'youtube' && query) {
          const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
          await Linking.openURL(url);
          return {
            ok: true,
            message: bilingual(originalText, `YouTube पर "${query}" खोज रहा हूँ।`, `Searching YouTube for "${query}".`),
          };
        }
        if (app.key === 'camera') {
          if (android) {
            try {
              await IntentLauncher.startActivityAsync('android.media.action.STILL_IMAGE_CAMERA');
            } catch {
              await Linking.openURL('content://media/external/images/media');
            }
          } else {
            return {
              ok: false,
              message: bilingual(originalText, 'कैमरा केवल Android ऐप में खुल सकता है।', 'Camera launching works on the Android build.'),
            };
          }
          return { ok: true, message: bilingual(originalText, 'कैमरा खोल रहा हूँ।', 'Opening the camera.') };
        }
        if (android && app.pkg) {
          try {
            IntentLauncher.openApplication(app.pkg);
            return { ok: true, message: bilingual(originalText, `${app.label} खोल रहा हूँ।`, `Opening ${app.label}.`) };
          } catch {
            try {
              await Linking.openURL(`market://details?id=${app.pkg}`);
              return {
                ok: false,
                message: bilingual(
                  originalText,
                  `${app.label} इंस्टॉल नहीं है। Play Store खोल रहा हूँ।`,
                  `${app.label} is not installed. Opening the Play Store.`,
                ),
              };
            } catch {
              return {
                ok: false,
                message: bilingual(
                  originalText,
                  `${app.label} इस डिवाइस पर नहीं मिला।`,
                  `${app.label} was not found on this device.`,
                ),
              };
            }
          }
        }
        if (app.web) {
          await Linking.openURL(app.web);
          return {
            ok: true,
            message: bilingual(originalText, `${app.label} वेब पर खोल रहा हूँ।`, `Opening ${app.label} on the web.`),
          };
        }
        return {
          ok: false,
          message: bilingual(
            originalText,
            `${app.label} खोलने के लिए Android ऐप बिल्ड चाहिए।`,
            `Opening ${app.label} requires the Android app build.`,
          ),
        };
      }

      case 'openSetting': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(
              originalText,
              `${intent.label} सेटिंग्स केवल Android डिवाइस पर खुलती हैं।`,
              `${intent.label} settings can only be opened on an Android device.`,
            ),
          };
        }
        try {
          await IntentLauncher.startActivityAsync(intent.action);
        } catch {
          await IntentLauncher.startActivityAsync('android.settings.SETTINGS');
        }
        const toggleNote =
          intent.toggle && (intent.label === 'Wi-Fi' || intent.label === 'Bluetooth')
            ? bilingual(
                originalText,
                ' Android सुरक्षा नियमों के कारण मैं इसे सीधे चालू/बंद नहीं कर सकता, इसलिए सेटिंग्स खोल दी हैं।',
                ' Android restricts direct toggling, so I opened the settings panel for you.',
              )
            : '';
        return {
          ok: true,
          message: `${bilingual(originalText, `${intent.label} सेटिंग्स खोल रहा हूँ।`, `Opening ${intent.label} settings.`)}${toggleNote}`,
        };
      }

      case 'brightness': {
        if (Platform.OS === 'web') {
          return {
            ok: false,
            message: bilingual(originalText, 'ब्राइटनेस केवल Android पर नियंत्रित हो सकती है।', 'Brightness control works on Android only.'),
          };
        }
        try {
          const current = await Brightness.getBrightnessAsync();
          let next = current;
          if (intent.value === 'up') next = Math.min(1, current + 0.15);
          else if (intent.value === 'down') next = Math.max(0.05, current - 0.15);
          else if (intent.value === 'max') next = 1;
          else if (intent.value === 'min') next = 0.1;
          else next = intent.value / 100;
          await Brightness.setBrightnessAsync(next);
          try {
            await Brightness.setSystemBrightnessAsync(next);
          } catch {
            // app-level brightness still applied
          }
          return {
            ok: true,
            message: bilingual(
              originalText,
              `ब्राइटनेस ${Math.round(next * 100)}% कर दी।`,
              `Brightness set to ${Math.round(next * 100)}%.`,
            ),
          };
        } catch {
          return {
            ok: false,
            message: bilingual(
              originalText,
              'ब्राइटनेस बदलने की अनुमति नहीं मिली। सेटिंग्स से अनुमति दें।',
              'Brightness permission is unavailable. Allow it from system settings.',
            ),
          };
        }
      }

      case 'volume': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(originalText, 'वॉल्यूम पैनल Android पर खुलता है।', 'The volume panel opens on Android.'),
          };
        }
        await IntentLauncher.startActivityAsync('android.settings.panel.action.VOLUME');
        return {
          ok: true,
          message: bilingual(
            originalText,
            'वॉल्यूम पैनल खोल दिया — Android सीधे वॉल्यूम बदलने की अनुमति नहीं देता।',
            'Volume panel opened — Android does not allow apps to set volume directly.',
          ),
        };
      }

      case 'torch': {
        return {
          ok: true,
          message: bilingual(
            originalText,
            intent.on ? 'टॉर्च चालू कर रहा हूँ।' : 'टॉर्च बंद कर रहा हूँ।',
            intent.on ? 'Turning the flashlight on.' : 'Turning the flashlight off.',
          ),
          navigate: `/torch?on=${intent.on ? '1' : '0'}`,
        };
      }

      case 'alarm': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(originalText, 'अलार्म सेट करना Android पर उपलब्ध है।', 'Setting alarms works on Android.'),
          };
        }
        await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
          extra: {
            'android.intent.extra.alarm.HOUR': intent.hour,
            'android.intent.extra.alarm.MINUTES': intent.minute,
            'android.intent.extra.alarm.SKIP_UI': false,
            'android.intent.extra.alarm.MESSAGE': intent.label || 'Shree AI alarm',
          },
        });
        const time = `${String(intent.hour).padStart(2, '0')}:${String(intent.minute).padStart(2, '0')}`;
        return {
          ok: true,
          message: bilingual(originalText, `${time} का अलार्म सेट कर दिया।`, `Alarm set for ${time}.`),
        };
      }

      case 'timer': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(originalText, 'टाइमर Android पर सेट होता है।', 'Timers can be set on Android.'),
          };
        }
        await IntentLauncher.startActivityAsync('android.intent.action.SET_TIMER', {
          extra: {
            'android.intent.extra.alarm.LENGTH': intent.seconds,
            'android.intent.extra.alarm.SKIP_UI': false,
          },
        });
        return {
          ok: true,
          message: bilingual(originalText, `${intent.seconds} सेकंड का टाइमर सेट कर दिया।`, `Timer started for ${intent.seconds} seconds.`),
        };
      }

      case 'reminder': {
        if (Platform.OS === 'web') {
          return {
            ok: false,
            message: bilingual(originalText, 'रिमाइंडर Android ऐप में सेट होते हैं।', 'Reminders are scheduled in the Android app.'),
          };
        }
        try {
          const permission = await Notifications.requestPermissionsAsync();
          if (!permission.granted) {
            return {
              ok: false,
              message: bilingual(
                originalText,
                'रिमाइंडर के लिए notification अनुमति चाहिए। Settings में अनुमति दें।',
                'Notification permission is needed for reminders. Allow it in Settings.',
              ),
            };
          }
          if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('shree-reminders', {
              name: 'Shree reminders',
              importance: Notifications.AndroidImportance.HIGH,
              vibrationPattern: [0, 250, 250, 250],
              lightColor: '#FF8C00',
            });
          }
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Shree AI reminder',
              body: intent.text,
              sound: true,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: new Date(intent.at),
              channelId: 'shree-reminders',
            },
          });
          const when = new Date(intent.at).toLocaleString();
          return {
            ok: true,
            message: bilingual(originalText, `${when} पर याद दिलाऊँगा।`, `I'll remind you on ${when}.`),
          };
        } catch {
          return {
            ok: false,
            message: bilingual(originalText, 'रिमाइंडर सेट नहीं हो सका।', 'Could not schedule the reminder.'),
          };
        }
      }

      case 'calendar': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(originalText, 'कैलेंडर इवेंट Android पर बनते हैं।', 'Calendar events can be added on Android.'),
          };
        }
        try {
          await IntentLauncher.startActivityAsync('android.intent.action.INSERT', {
            data: 'content://com.android.calendar/events',
            type: 'vnd.android.cursor.dir/event',
            extra: {
              title: intent.title,
              beginTime: intent.at,
              endTime: intent.at + 3_600_000,
            },
          });
          const when = new Date(intent.at).toLocaleString();
          return {
            ok: true,
            message: bilingual(originalText, `कैलेंडर में "${intent.title}" इवेंट खोल रहा हूँ (${when})।`, `Opening a calendar event for "${intent.title}" at ${when}.`),
          };
        } catch {
          return {
            ok: false,
            message: bilingual(originalText, 'कैलेंडर ऐप नहीं खुल सका।', 'Could not open the calendar app.'),
          };
        }
      }

      case 'call': {
        let number = intent.number;
        if (!number && intent.contact) number = await resolveContactNumber(intent.contact);
        if (!number) {
          return {
            ok: false,
            message: bilingual(
              originalText,
              `"${intent.contact}" संपर्क नहीं मिला या अनुमति नहीं है। डायलर खोलें?`,
              `Could not find "${intent.contact}" in contacts or permission was denied.`,
            ),
          };
        }
        await Linking.openURL(`tel:${number}`);
        return { ok: true, message: bilingual(originalText, `${number} पर कॉल शुरू कर रहा हूँ।`, `Starting a call to ${number}.`) };
      }

      case 'sms': {
        let number = intent.number;
        if (!number && intent.contact) number = await resolveContactNumber(intent.contact);
        const body = intent.body || '';
        const url = number ? `sms:${number}${body ? `?body=${encodeURIComponent(body)}` : ''}` : 'sms:';
        await Linking.openURL(url);
        return {
          ok: true,
          message: bilingual(originalText, 'मैसेज ऐप खोल रहा हूँ।', 'Opening your messaging app.'),
        };
      }

      case 'navigate': {
        const url = `geo:0,0?q=${encodeURIComponent(intent.destination)}`;
        try {
          await Linking.openURL(url);
        } catch {
          await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(intent.destination)}`);
        }
        return {
          ok: true,
          message: bilingual(originalText, `${intent.destination} के लिए नेविगेशन खोल रहा हूँ।`, `Opening navigation to ${intent.destination}.`),
        };
      }

      case 'openUrl': {
        await Linking.openURL(intent.url);
        return { ok: true, message: bilingual(originalText, 'वेबसाइट खोल रहा हूँ।', 'Opening the website.') };
      }

      case 'webSearch': {
        return {
          ok: true,
          message: bilingual(originalText, `"${intent.query}" खोज रहा हूँ…`, `Searching for "${intent.query}"…`),
          navigate: `/tool/search?q=${encodeURIComponent(intent.query)}`,
        };
      }

      case 'openCamera': {
        if (!android) {
          return {
            ok: false,
            message: bilingual(originalText, 'कैमरा Android पर खुलता है।', 'Camera launching works on Android.'),
          };
        }
        try {
          await IntentLauncher.startActivityAsync('android.media.action.STILL_IMAGE_CAMERA');
          return { ok: true, message: bilingual(originalText, 'कैमरा खोल रहा हूँ।', 'Opening the camera.') };
        } catch {
          return {
            ok: false,
            message: bilingual(originalText, 'कैमरा ऐप नहीं मिला।', 'No camera app was found.'),
          };
        }
      }

      default:
        return { ok: false, message: 'Unsupported command.' };
    }
  } catch (err: any) {
    return {
      ok: false,
      message: bilingual(
        originalText,
        `कमांड पूरा नहीं हो सका: ${err?.message || 'अनजान त्रुटि'}`,
        `Could not complete the command: ${err?.message || 'unknown error'}`,
      ),
    };
  }
}

export function commandExamples(): { icon: string; label: string; command: string }[] {
  return [
    { icon: 'play', label: 'YouTube', command: 'YouTube kholo' },
    { icon: 'camera', label: 'Camera', command: 'Camera kholo' },
    { icon: 'wifi', label: 'Wi-Fi', command: 'Wi-Fi settings kholo' },
    { icon: 'flashlight', label: 'Flashlight', command: 'Flashlight on karo' },
    { icon: 'alarm', label: 'Alarm', command: 'Set alarm 7:30 am' },
    { icon: 'volume', label: 'Volume', command: 'Volume kam karo' },
  ];
}
