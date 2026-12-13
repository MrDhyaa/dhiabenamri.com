import {
  Gem,
  Code2,
  Megaphone,
  Figma,
  Palette,
  type LucideIcon,
} from 'lucide-react';

export interface Service {
  icon: LucideIcon;
  key: 'graphic' | 'brand' | 'web' | 'uiux' | 'marketing';
}

export const services: Service[] = [
  { icon: Palette, key: 'graphic' },
  { icon: Gem, key: 'brand' },
  { icon: Code2, key: 'web' },
  { icon: Figma, key: 'uiux' },
  { icon: Megaphone, key: 'marketing' },
];
