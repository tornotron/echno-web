import { Handshake, HardHat, ClipboardList, Package } from 'lucide-react';
import type { MetadataRegistry, RouteMetadata } from '../types';
import {
  LABOUR_CREATE_ACCESS,
  LABOUR_EDIT_ACCESS,
  LABOUR_READ_ACCESS,
  SUB_CONTRACT_CREATE_ACCESS,
  SUB_CONTRACT_EDIT_ACCESS,
  VENDOR_CREATE_ACCESS,
  VENDOR_EDIT_ACCESS,
  VENDOR_READ_ACCESS,
  type AccessConfig,
} from '../access/roles';

/**
 * The third-party registers carry the access-matrix permission their pages
 * call: `labour`, `vendors` and `construction` (sub-contracts), `read` on the
 * list and detail, `create` or `edit` on the forms. Sub-contracts are read by
 * every member, so their list and detail stay open. Hidden when locked:
 * nothing to upsell.
 */
const gate = (access: AccessConfig) =>
  ({ access, hideWhenLocked: true }) satisfies RouteMetadata;

export const thirdPartyMetadata = {
  'third-party': {
    label: 'Third Party',
    icon: Handshake,
    nonInteractive: true,
    section: 'operations',
    order: 9,
  },

  'third-party-labour': {
    ...gate(LABOUR_READ_ACCESS),
    label: 'Labour',
    icon: HardHat,
    order: 1,
  },
  'third-party-labour-new': {
    ...gate(LABOUR_CREATE_ACCESS),
    label: 'New Labour',
    sidebarHidden: true,
  },
  'third-party-labour-[id]': {
    ...gate(LABOUR_READ_ACCESS),
    label: 'Labour',
    sidebarHidden: true,
  },
  'third-party-labour-[id]-edit': {
    ...gate(LABOUR_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },

  'third-party-sub-contracts': {
    label: 'Sub-Contracts',
    icon: ClipboardList,
    order: 2,
  },
  'third-party-sub-contracts-new': {
    ...gate(SUB_CONTRACT_CREATE_ACCESS),
    label: 'New Sub-Contract',
    sidebarHidden: true,
  },
  'third-party-sub-contracts-[id]': {
    label: 'Sub-Contract',
    sidebarHidden: true,
  },
  'third-party-sub-contracts-[id]-edit': {
    ...gate(SUB_CONTRACT_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },

  'third-party-vendors': {
    ...gate(VENDOR_READ_ACCESS),
    label: 'Vendors',
    icon: Package,
    order: 3,
  },
  'third-party-vendors-new': {
    ...gate(VENDOR_CREATE_ACCESS),
    label: 'New Vendor',
    sidebarHidden: true,
  },
  'third-party-vendors-[id]': {
    ...gate(VENDOR_READ_ACCESS),
    label: 'Vendor',
    sidebarHidden: true,
  },
  'third-party-vendors-[id]-edit': {
    ...gate(VENDOR_EDIT_ACCESS),
    label: 'Edit',
    sidebarHidden: true,
  },
} satisfies MetadataRegistry;
