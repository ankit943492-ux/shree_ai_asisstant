export interface ToolDef {
  id: string;
  title: string;
  subtitle: string;
  category: 'Create' | 'Build' | 'Learn' | 'Discover';
  icon: string;
  accent?: string;
  placeholder: string;
}

export const TOOL_DEFS: ToolDef[] = [
  {
    id: 'image',
    title: 'Image Studio',
    subtitle: 'Text to image, styles, editing & save',
    category: 'Create',
    icon: 'image',
    placeholder: 'A glowing orange AI orb floating above a futuristic Indian city at night',
  },
  {
    id: 'writer',
    title: 'Writer',
    subtitle: 'Stories, poems, essays, emails & captions',
    category: 'Create',
    icon: 'pen',
    placeholder: 'Write a short story about a robot who learns Hindi',
  },
  {
    id: 'code',
    title: 'Code Studio',
    subtitle: 'Generate, explain, fix & preview code',
    category: 'Build',
    icon: 'code',
    placeholder: 'Build a responsive landing page for a coffee shop with orange accents',
  },
  {
    id: 'appbuilder',
    title: 'App Builder',
    subtitle: 'Describe an app, get a live preview',
    category: 'Build',
    icon: 'zap',
    placeholder: 'A habit tracker app with streaks, daily check-ins and a dark orange theme',
  },
  {
    id: 'translate',
    title: 'Translate',
    subtitle: 'Hindi, English and 20+ languages',
    category: 'Learn',
    icon: 'languages',
    placeholder: 'Paste text to translate…',
  },
  {
    id: 'summarize',
    title: 'Summarize',
    subtitle: 'Turn long text into clear key points',
    category: 'Learn',
    icon: 'list',
    placeholder: 'Paste an article, notes or document to summarize…',
  },
  {
    id: 'study',
    title: 'Study Helper',
    subtitle: 'Explain any topic, step by step',
    category: 'Learn',
    icon: 'book',
    placeholder: 'Explain photosynthesis for a class 10 student with an example',
  },
  {
    id: 'email',
    title: 'Email & Captions',
    subtitle: 'Professional emails and social posts',
    category: 'Create',
    icon: 'mail',
    placeholder: 'Write a polite email asking my manager for two days leave',
  },
  {
    id: 'search',
    title: 'Web Search',
    subtitle: 'Live answers with real sources',
    category: 'Discover',
    icon: 'globe',
    placeholder: 'Latest ISRO mission news',
  },
];

export function getTool(id: string): ToolDef | undefined {
  return TOOL_DEFS.find((tool) => tool.id === id);
}
