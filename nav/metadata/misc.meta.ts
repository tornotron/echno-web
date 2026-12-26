import { Settings, CreditCard, ScanEye } from 'lucide-react';
import type { MetadataRegistry } from '../types';
import { BILLING_ACCESS, VISION_SETTINGS_ACCESS } from '../access/roles';

export const miscMetadata = {
  settings: {
    label: 'Settings',
    icon: Settings,
    sidebarHidden: true,
  },
  'settings-billing': {
    label: 'Billing',
    icon: CreditCard,
    description: "Your organization's plan, payment method and invoices.",
    sidebarHidden: true,
    access: BILLING_ACCESS,
    hideWhenLocked: true,
  },
  // The organization's computer vision settings. Present only with the
  // vision module on, and for whoever holds vision:settings-manage.
  'settings-vision': {
    label: 'Computer vision',
    icon: ScanEye,
    description: 'Automatic inference and the model families that run.',
    sidebarHidden: true,
    moduleId: 'vision',
    access: VISION_SETTINGS_ACCESS,
    hideWhenLocked: true,
  },
} satisfies MetadataRegistry;
