import { Library, BookOpen, Network, NotebookPen, Settings, Compass, CalendarCheck } from 'lucide-react';

export const NAV = [
  { to: '/library', label: 'Library', icon: Library },
  { to: '/', label: 'Study Preceptor', icon: BookOpen },
  { to: '/read', label: 'Read Today', icon: CalendarCheck },
  { to: '/worldview', label: 'Big Questions', icon: Compass },
  { to: '/cross-references', label: 'Cross-Ref Index', icon: Network },
  { to: '/notes', label: 'Notes', icon: NotebookPen },
  { to: '/settings', label: 'Settings', icon: Settings },
];