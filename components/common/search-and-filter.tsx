'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { FilterBar, FilterField } from './filter-bar';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  type?: 'select' | 'date';
  placeholder?: string;
  options?: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}

interface SearchAndFilterProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

/** A {@link FilterBar} with a search box followed by simple filters. */
export function SearchAndFilter({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  onClearFilters,
  hasActiveFilters = false,
}: SearchAndFilterProps) {
  return (
    <FilterBar onClear={hasActiveFilters ? onClearFilters : undefined}>
      <FilterField label="Search" className="sm:w-auto sm:min-w-64 sm:flex-1">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2" />
          <Input
            aria-label={searchPlaceholder}
            type="text"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
      </FilterField>
      {filters.map((filter, index) => {
        const label = filter.placeholder ?? 'Filter';
        return (
          <FilterField key={index} label={label}>
            {filter.type === 'date' ? (
              <DatePicker
                aria-label={label}
                value={filter.value}
                onChange={(next) => filter.onChange(next)}
                className="w-full"
              />
            ) : (
              <Select value={filter.value} onValueChange={filter.onChange}>
                <SelectTrigger aria-label={label} className="w-full truncate">
                  <SelectValue placeholder={label} />
                </SelectTrigger>
                <SelectContent>
                  {filter.options?.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FilterField>
        );
      })}
    </FilterBar>
  );
}
