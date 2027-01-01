'use client';

import { Input } from '@/components/shadcn/input';
import { DatePicker } from '@/components/shadcn/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Search, Filter } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  type?: 'select' | 'date';
  placeholder?: string;
  icon?: boolean;
  options?: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  width?: string;
}

interface SearchAndFilterProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  variant?: 'inline' | 'card';
  title?: string;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
}

export function SearchAndFilter({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  variant = 'inline',
  title = 'Search & Filters',
  onClearFilters,
  hasActiveFilters = false,
}: SearchAndFilterProps) {
  if (variant === 'card') {
    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Filter className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
              <CardTitle>{title}</CardTitle>
            </div>
            {hasActiveFilters && onClearFilters && (
              <Button variant="ghost" size="sm" onClick={onClearFilters}>
                Clear Filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 md:flex-row">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-zinc-400" />
                <Input
                  aria-label={searchPlaceholder}
                  type="text"
                  placeholder={searchPlaceholder}
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Filters - grouped together */}
            <div className="flex flex-wrap gap-2">
              {filters.map((filter, index) =>
                filter.type === 'date' ? (
                  <DatePicker
                    aria-label={filter.placeholder ?? 'Date'}
                    key={index}
                    value={filter.value}
                    onChange={(next) => filter.onChange(next)}
                    className={filter.width || 'w-full sm:w-[160px]'}
                  />
                ) : (
                  <Select
                    key={index}
                    value={filter.value}
                    onValueChange={filter.onChange}
                  >
                    <SelectTrigger
                      className={`truncate ${filter.width || 'w-full sm:w-[180px]'}`}
                    >
                      <SelectValue
                        placeholder={filter.placeholder || 'Filter'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {filter.options?.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-2 sm:flex-row">
      {/* Search */}
      <div className="relative flex-1">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-zinc-400" />
        <Input
          aria-label={searchPlaceholder}
          type="text"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filters */}
      {filters.map((filter, index) =>
        filter.type === 'date' ? (
          <DatePicker
            aria-label={filter.placeholder ?? 'Date'}
            key={index}
            value={filter.value}
            onChange={(next) => filter.onChange(next)}
            className={filter.width || 'w-full sm:w-[160px]'}
          />
        ) : (
          <Select
            key={index}
            value={filter.value}
            onValueChange={filter.onChange}
          >
            <SelectTrigger className={filter.width || 'w-full sm:w-[180px]'}>
              {filter.icon !== false && <Filter className="mr-2 h-4 w-4" />}
              <SelectValue placeholder={filter.placeholder || 'Filter'} />
            </SelectTrigger>
            <SelectContent>
              {filter.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      )}
    </div>
  );
}
