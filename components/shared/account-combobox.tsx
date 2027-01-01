'use client';

import type { AccountTreeNode } from '@tornotron/echno-core/finance/types';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';

interface AccountComboboxProps {
  accounts: AccountTreeNode[];
  value?: string;
  onSelect: (accountId: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Searchable picker over a flat list of ledger accounts, showing each account's
 * code and name. Both the posting-account mapping in finance settings and the
 * expense-account field on a cost category need it, which is why it sits in
 * `components/shared` rather than inside either feature.
 *
 * @param props.accounts - Accounts to offer, already narrowed by the caller.
 * @param props.value - Id of the selected account.
 * @param props.onSelect - Receives the id of the account chosen.
 * @param props.disabled - Disables the trigger.
 * @param props.placeholder - Shown when nothing is selected.
 */
export function AccountCombobox({
  accounts,
  value,
  onSelect,
  disabled,
  placeholder = 'Select account',
}: AccountComboboxProps) {
  return (
    <Select
      disabled={disabled}
      onValueChange={onSelect}
      searchable
      value={value ?? ''}
    >
      <SelectTrigger className="w-full sm:w-[280px]">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {accounts.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            <span className="font-mono">{account.code}</span> {account.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
