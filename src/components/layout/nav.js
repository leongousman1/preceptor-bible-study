import { Library, BookOpen, Network, NotebookPen, Settings } from 'lucide-react';

export const NAV = [
  { to: '/library', label: 'Library', icon: Library },
  { to: '/', label: 'Study Preceptor', icon: BookOpen },
  { to: '/cross-references', label: 'Cross-Ref Index', icon: Network },
  { to: '/notes', label: 'Notes', icon: NotebookPen },
  { to: '/settings', label: 'Settings', icon: Settings },
];