import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import { Check } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

afterEach(cleanup);

function WrappedOption({ label }: { label: string }) {
  return (
    <SelectGroup>
      <SelectItem value="wrapped">
        <Check />
        <span>{label}</span>
      </SelectItem>
    </SelectGroup>
  );
}

function Picker({
  count = 0,
  label,
  ...props
}: Omit<React.ComponentProps<typeof Select>, 'children'> & {
  count?: number;
  label?: string;
}) {
  return (
    <Select {...props}>
      <SelectTrigger aria-label="Project">
        <SelectValue placeholder="Select project" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="first">First project</SelectItem>
        {label && <WrappedOption label={label} />}
        <SelectItem disabled value="locked">
          Locked project
        </SelectItem>
        {Array.from({ length: count }, (_, index) => (
          <SelectItem key={index} value={String(index)}>
            Site {index}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

describe('Select', () => {
  test('resolves labels from wrapped JSX and later options while closed', async () => {
    const view = render(<Picker value="wrapped" />);
    const trigger = view.getByRole('combobox');
    expect(trigger.textContent).toBe('Select project');
    view.rerender(<Picker label="Central library" value="wrapped" />);
    await waitFor(() => expect(trigger.textContent).toBe('Central library'));
    view.rerender(<Picker label="Central library" value="0" />);
    expect(trigger.textContent).toBe('Select project');
    view.rerender(<Picker label="Central library" value="" />);
    expect(trigger.textContent).toBe('Select project');
  });

  test('focuses search and filters labels in a long list', async () => {
    const onValueChange = mock();
    const view = render(<Picker count={9} onValueChange={onValueChange} />);
    fireEvent.click(view.getByRole('combobox'));
    const search = await view.findByRole('searchbox');
    await waitFor(() => expect(document.activeElement).toBe(search));
    fireEvent.change(search, { target: { value: 'missing' } });
    expect(view.getByRole('status').textContent).toBe('No matches');
    fireEvent.change(search, { target: { value: 'SITE 8' } });
    expect(view.getAllByRole('option')).toHaveLength(1);
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('8');
    expect(view.getByRole('combobox').textContent).toBe('Site 8');
  });

  test('navigates with the keyboard, skips disabled options and restores focus', async () => {
    const onValueChange = mock();
    const view = render(
      <Picker label="Central library" onValueChange={onValueChange} />
    );
    const trigger = view.getByRole('combobox');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const list = await view.findByRole('listbox');
    expect(view.queryByRole('searchbox')).toBeNull();
    fireEvent.keyDown(list, { key: 'End' });
    fireEvent.keyDown(list, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('wrapped');
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    fireEvent.keyDown(trigger, { key: 'f' });
    expect(onValueChange).toHaveBeenLastCalledWith('first');
  });

  test('Escape closes the list and returns focus to the trigger', async () => {
    const view = render(<Picker count={8} />);
    const trigger = view.getByRole('combobox');
    fireEvent.click(trigger);
    const search = await view.findByRole('searchbox');
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(view.queryByRole('listbox')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  test('supports a search override and a disabled trigger', async () => {
    const view = render(<Picker disabled searchable />);
    fireEvent.click(view.getByRole('combobox'));
    expect(view.queryByRole('listbox')).toBeNull();
    view.rerender(<Picker searchable />);
    fireEvent.click(view.getByRole('combobox'));
    expect(await view.findByRole('searchbox')).toBeTruthy();
  });
});

test('an empty value shows the row that stands for it', () => {
  const view = render(
    <Select value="" onValueChange={() => {}}>
      <SelectTrigger aria-label="Trade">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">All trades</SelectItem>
        <SelectItem value="1">Masonry</SelectItem>
      </SelectContent>
    </Select>
  );
  expect(view.getByRole('combobox').textContent).toBe('All trades');
});

test('the first client render matches the server markup', async () => {
  const errors: unknown[] = [];
  const element = (
    <Select value="1" onValueChange={() => {}}>
      <SelectTrigger aria-label="Trade">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="1">Masonry</SelectItem>
      </SelectContent>
    </Select>
  );
  const container = document.createElement('div');
  const { renderToString } = await import('react-dom/server');
  container.innerHTML = renderToString(element);
  document.body.append(container);
  render(element, {
    container,
    hydrate: true,
    onRecoverableError: (error) => errors.push(error),
  });
  expect(errors).toEqual([]);
});
