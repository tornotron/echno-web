'use client';

import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover } from 'radix-ui';
import * as React from 'react';
import { createPortal } from 'react-dom';

import { Input, inputVariants } from '@/components/shadcn/input';
import { cn } from '@/lib/utils/index';

type Option = {
  value: string;
  label: string;
  disabled: boolean;
  searchText?: string;
};
type RootProps = {
  children: React.ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  searchable?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  autoComplete?: string;
  dir?: 'ltr' | 'rtl';
};

const SelectContext = React.createContext<ReturnType<
  typeof useSelectState
> | null>(null);
const ListContext = React.createContext<{
  active?: string;
  matches?: Set<string>;
}>({});

function useSelect() {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error('Select components must be inside Select');
  return context;
}

const normalize = (text: string) => text.trim().toLocaleLowerCase();

function collectInitialOptions(children: React.ReactNode) {
  const options: Option[] = [];
  function readText(nodes: React.ReactNode): string {
    let label = '';
    React.Children.forEach(nodes, (node) => {
      if (typeof node === 'string' || typeof node === 'number') label += node;
      else if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
        label += readText(node.props.children);
      }
    });
    return label;
  }

  function visit(nodes: React.ReactNode) {
    React.Children.forEach(nodes, (node) => {
      if (!React.isValidElement<React.ComponentProps<typeof SelectItem>>(node))
        return;
      if (node.type === SelectItem) {
        options.push({
          disabled: Boolean(node.props.disabled),
          label: readText(node.props.children).trim(),
          searchText: node.props.textValue,
          value: node.props.value,
        });
      } else {
        visit(node.props.children);
      }
    });
  }

  visit(children);
  return options;
}

function useSelectState(props: RootProps) {
  const [localValue, setValue] = React.useState(props.defaultValue ?? '');
  const [localOpen, setOpen] = React.useState(props.defaultOpen ?? false);
  const [options, setOptions] = React.useState(() =>
    collectInitialOptions(props.children)
  );
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [openingEdge, setOpeningEdge] = React.useState<'first' | 'last'>(
    'first'
  );
  const setTrigger = React.useCallback((node: HTMLButtonElement | null) => {
    trigger.current = node;
  }, []);
  const typeahead = React.useRef({ text: '', time: 0 });
  const listId = React.useId();
  const value = props.value ?? localValue;
  const open = !props.disabled && (props.open ?? localOpen);
  // An empty value can have a row of its own, such as "All trades".
  const selected = options.find((option) => option.value === value);

  function changeOpen(next: boolean) {
    if (next === open || (next && props.disabled)) return;
    if (props.open === undefined) setOpen(next);
    props.onOpenChange?.(next);
  }

  function choose(next: string) {
    if (next !== value) {
      if (props.value === undefined) setValue(next);
      props.onValueChange?.(next);
    }
    changeOpen(false);
  }

  function findByKey(key: string, list: Option[], current?: string) {
    const now = Date.now();
    const previous =
      now - typeahead.current.time < 700 ? typeahead.current.text : '';
    const text = previous + normalize(key);
    typeahead.current = { text, time: now };
    const repeated = [...text].every((character) => character === text[0]);
    const index = list.findIndex((option) => option.value === current);
    const ordered = repeated
      ? [...list.slice(index + 1), ...list.slice(0, index + 1)]
      : list;
    return ordered.find(
      (option) =>
        !option.disabled &&
        normalize(option.label).startsWith(repeated ? text[0] : text)
    );
  }

  return {
    changeOpen,
    choose,
    dir: props.dir,
    disabled: props.disabled,
    findByKey,
    listId,
    open,
    openingEdge,
    options,
    required: props.required,
    searchable: props.searchable ?? options.length > 7,
    selected,
    setOpeningEdge,
    setOptions,
    setTrigger,
    setValue,
    trigger,
    value,
  };
}

function Select(props: RootProps) {
  const state = useSelectState(props);
  const { setValue } = state;
  const native = React.useRef<HTMLSelectElement>(null);

  React.useEffect(() => {
    const form = native.current?.form;
    if (!form || props.value !== undefined) return;
    const reset = () => setValue(props.defaultValue ?? '');
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [props.defaultValue, props.value, setValue]);

  return (
    <SelectContext.Provider value={state}>
      <Popover.Root open={state.open} onOpenChange={state.changeOpen}>
        {props.children}
        {(props.name || props.required) && (
          <select
            aria-hidden="true"
            autoComplete={props.autoComplete}
            className="sr-only"
            disabled={props.disabled}
            form={props.form}
            name={props.name}
            onChange={(event) => state.choose(event.target.value)}
            onInvalid={() => state.trigger.current?.focus()}
            ref={native}
            required={props.required}
            tabIndex={-1}
            value={state.selected?.value ?? ''}
          >
            <option value="" />
            {state.options
              .filter((option) => option.value !== '')
              .map((option) => (
                <option
                  disabled={option.disabled}
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
          </select>
        )}
      </Popover.Root>
    </SelectContext.Provider>
  );
}

function selectTriggerClassName(
  size: 'default' | 'sm' = 'default',
  className?: string
) {
  return cn(
    inputVariants(),
    'inline-flex w-fit max-w-full items-center justify-between gap-2 px-3 text-start font-normal',
    size === 'sm' && 'h-8 text-sm',
    className
  );
}

function SelectTrigger({
  children,
  className,
  disabled,
  onKeyDown,
  ref,
  size = 'default',
  ...props
}: React.ComponentProps<'button'> & { size?: 'default' | 'sm' }) {
  const state = useSelect();
  const { setTrigger } = state;
  const buttonRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      setTrigger(node);
      if (typeof ref === 'function') return ref(node);
      if (ref) ref.current = node;
    },
    [ref, setTrigger]
  );
  return (
    <Popover.Trigger asChild>
      <button
        {...props}
        aria-controls={state.listId}
        aria-expanded={state.open}
        aria-haspopup="listbox"
        aria-required={state.required || undefined}
        className={selectTriggerClassName(size, className)}
        data-size={size}
        data-slot="select-trigger"
        dir={state.dir}
        disabled={disabled || state.disabled}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || state.open) return;
          if (
            ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(
              event.key
            )
          ) {
            event.preventDefault();
            state.setOpeningEdge(
              ['ArrowUp', 'End'].includes(event.key) ? 'last' : 'first'
            );
            state.changeOpen(true);
          } else if (
            !state.searchable &&
            event.key.length === 1 &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey
          ) {
            const match = state.findByKey(
              event.key,
              state.options,
              state.value
            );
            if (match) state.choose(match.value);
          }
        }}
        ref={buttonRef}
        role="combobox"
        type="button"
        value={state.selected?.value ?? ''}
      >
        {children}
        <ChevronDown
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
      </button>
    </Popover.Trigger>
  );
}

function SelectValue({
  children,
  className,
  placeholder,
  ...props
}: React.ComponentProps<'span'> & { placeholder?: React.ReactNode }) {
  const { selected } = useSelect();
  return (
    <span
      {...props}
      data-slot="select-value"
      className={cn(
        'min-w-0 truncate',
        !selected && 'text-muted-foreground',
        className
      )}
    >
      {selected ? (children ?? selected.label) : placeholder}
    </span>
  );
}

const optionId = (listId: string, value: string) =>
  `${listId}-${encodeURIComponent(value)}`;

function SelectContent({
  children,
  className,
  position: _position,
  ...props
}: React.ComponentProps<typeof Popover.Content> & {
  position?: 'item-aligned' | 'popper';
}) {
  const { open, setOptions } = useSelect();
  // Made after hydration: the server renders no portal, so neither may the
  // first client render.
  const [detached, setDetached] = React.useState<DocumentFragment>();
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetached(document.createDocumentFragment());
  }, []);
  const listRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      // Read the rendered labels so option groups, fragments and wrappers all
      // work, including options whose labels update independently of the root.
      const collect = () => {
        const next = [
          ...node.querySelectorAll<HTMLElement>('[data-select-option]'),
        ].map((item) => ({
          disabled: item.getAttribute('aria-disabled') === 'true',
          label:
            item.querySelector('[data-select-label]')?.textContent?.trim() ??
            '',
          searchText: item.dataset.selectSearch,
          value: item.dataset.selectOption ?? '',
        }));
        setOptions((previous) =>
          previous.length === next.length &&
          previous.every(
            (option, index) =>
              option.value === next[index].value &&
              option.label === next[index].label &&
              option.searchText === next[index].searchText &&
              option.disabled === next[index].disabled
          )
            ? previous
            : next
        );
      };
      collect();
      const observer = new MutationObserver(collect);
      observer.observe(node, {
        attributeFilter: [
          'data-select-option',
          'data-select-search',
          'aria-disabled',
        ],
        characterData: true,
        childList: true,
        subtree: true,
      });
      return () => observer.disconnect();
    },
    [setOptions]
  );

  if (!open)
    return detached
      ? createPortal(<div ref={listRef}>{children}</div>, detached)
      : null;
  return (
    <OpenSelectContent {...props} className={className} listRef={listRef}>
      {children}
    </OpenSelectContent>
  );
}

function OpenSelectContent({
  align = 'start',
  children,
  className,
  collisionPadding = 8,
  listRef,
  onCloseAutoFocus,
  onKeyDown,
  onOpenAutoFocus,
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof Popover.Content> & {
  listRef: React.RefCallback<HTMLDivElement>;
}) {
  const state = useSelect();
  const [query, setQuery] = React.useState('');
  const [activeValue, setActive] = React.useState<string>();
  const input = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const tabbing = React.useRef(false);
  const queryText = normalize(query);
  const visible = React.useMemo(
    () =>
      state.options.filter((option) =>
        normalize(option.searchText ?? option.label).includes(queryText)
      ),
    [queryText, state.options]
  );
  const matches = React.useMemo(
    () =>
      queryText ? new Set(visible.map((option) => option.value)) : undefined,
    [queryText, visible]
  );
  const enabled = React.useMemo(
    () => visible.filter((option) => !option.disabled),
    [visible]
  );
  const active =
    enabled.find(
      (option) => option.value === (activeValue ?? state.selected?.value)
    ) ?? (state.openingEdge === 'last' ? enabled.at(-1) : enabled[0]);
  const activeId = active && optionId(state.listId, active.value);
  const connectList = React.useCallback(
    (node: HTMLDivElement | null) => {
      list.current = node;
      return listRef(node);
    },
    [listRef]
  );

  React.useLayoutEffect(() => {
    if (!activeId || !list.current) return;
    const row = list.current.querySelector('[data-active]');
    if (!row) return;
    const viewport = list.current.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    if (bounds.top < viewport.top)
      list.current.scrollTop += bounds.top - viewport.top;
    if (bounds.bottom > viewport.bottom)
      list.current.scrollTop += bounds.bottom - viewport.bottom;
  }, [activeId]);

  return (
    <Popover.Portal>
      <Popover.Content
        {...props}
        align={align}
        className={cn(
          'bg-popover text-popover-foreground z-50 flex max-h-[min(20rem,var(--radix-popover-content-available-height))] w-max max-w-[var(--radix-popover-content-available-width)] min-w-[min(var(--radix-popover-trigger-width),var(--radix-popover-content-available-width))] flex-col overflow-hidden rounded-lg border shadow-lg outline-none',
          className
        )}
        collisionPadding={collisionPadding}
        data-slot="select-content"
        dir={state.dir}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (tabbing.current) event.preventDefault();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing) return;
          const index = active ? enabled.indexOf(active) : -1;
          let next: Option | undefined;
          switch (event.key) {
            case 'Tab': {
              tabbing.current = true;
              event.stopPropagation();
              state.trigger.current?.focus();
              state.changeOpen(false);
              return;
            }
            case 'ArrowDown': {
              next = enabled[Math.min(index + 1, enabled.length - 1)];
              break;
            }
            case 'ArrowUp': {
              next = enabled[Math.max(index - 1, 0)];
              break;
            }
            case 'Home':
            case 'End': {
              next = event.key === 'Home' ? enabled[0] : enabled.at(-1);
              break;
            }
            case 'Enter':
            case ' ': {
              if (event.key === ' ' && state.searchable) return;
              event.preventDefault();
              if (active) state.choose(active.value);
              return;
            }
            default: {
              if (
                state.searchable ||
                event.key.length !== 1 ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey
              )
                return;
              next = state.findByKey(event.key, enabled, active?.value);
            }
          }
          event.preventDefault();
          if (next) setActive(next.value);
        }}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          (input.current ?? list.current)?.focus({ preventScroll: true });
        }}
        role="presentation"
        sideOffset={sideOffset}
      >
        {state.searchable && (
          <div className="relative border-b p-2">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute start-5 top-1/2 size-4 -translate-y-1/2"
            />
            <Input
              aria-activedescendant={activeId}
              aria-controls={state.listId}
              aria-label="Search options"
              className="ps-9"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(undefined);
              }}
              placeholder="Search…"
              ref={input}
              type="search"
              value={query}
            />
          </div>
        )}
        <div
          aria-activedescendant={state.searchable ? undefined : activeId}
          aria-label={
            state.trigger.current?.getAttribute('aria-label') ?? 'Options'
          }
          aria-labelledby={
            state.trigger.current?.getAttribute('aria-labelledby') ?? undefined
          }
          className="min-h-0 overflow-y-auto overscroll-contain p-1 outline-none"
          id={state.listId}
          ref={connectList}
          role="listbox"
          tabIndex={-1}
        >
          <ListContext.Provider value={{ active: active?.value, matches }}>
            {children}
          </ListContext.Provider>
        </div>
        {visible.length === 0 && (
          <p
            className="text-muted-foreground px-3 py-4 text-center text-sm"
            role="status"
          >
            No matches
          </p>
        )}
      </Popover.Content>
    </Popover.Portal>
  );
}

function SelectItem({
  children,
  className,
  disabled,
  onClick,
  textValue,
  value,
  ...props
}: React.ComponentProps<'div'> & {
  disabled?: boolean;
  textValue?: string;
  value: string;
}) {
  const state = useSelect();
  const { active, matches } = React.useContext(ListContext);
  const selected = value === state.value;
  return (
    <div
      {...props}
      aria-disabled={disabled || undefined}
      aria-selected={selected}
      className={cn(
        'data-[active]:bg-accent data-[active]:text-accent-foreground [&:not([aria-disabled])]:hover:bg-accent/70 flex min-h-8 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm select-none aria-disabled:opacity-50 [&_svg]:shrink-0 [&[hidden]]:hidden',
        className
      )}
      data-active={active === value || undefined}
      data-select-option={value}
      data-select-search={textValue}
      data-slot="select-item"
      hidden={matches && !matches.has(value)}
      id={state.open ? optionId(state.listId, value) : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) state.choose(value);
      }}
      role={state.open ? 'option' : undefined}
    >
      <span className="min-w-0 flex-1 truncate" data-select-label>
        {children}
      </span>
      <span
        className="text-primary flex size-4 shrink-0 items-center"
        aria-hidden="true"
      >
        {selected && <Check className="size-4" />}
      </span>
    </div>
  );
}

const GroupContext = React.createContext<string | undefined>(undefined);

function SelectGroup({
  children,
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const id = React.useId();
  return (
    <GroupContext.Provider value={id}>
      <div
        {...props}
        aria-labelledby={props['aria-labelledby'] ?? id}
        className={cn(
          '[&:not(:has([data-select-option]:not([hidden])))]:hidden',
          className
        )}
        data-slot="select-group"
        role="group"
      >
        {children}
      </div>
    </GroupContext.Provider>
  );
}

function SelectLabel({ className, ...props }: React.ComponentProps<'div'>) {
  const id = React.useContext(GroupContext);
  return (
    <div
      id={id}
      {...props}
      className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)}
      data-slot="select-label"
    />
  );
}

function SelectSeparator({ className, ...props }: React.ComponentProps<'div'>) {
  const { matches } = React.useContext(ListContext);
  return (
    <div
      {...props}
      className={cn('bg-border my-1 h-px', className)}
      data-slot="select-separator"
      hidden={Boolean(matches)}
      role="separator"
    />
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  selectTriggerClassName,
  SelectValue,
};
