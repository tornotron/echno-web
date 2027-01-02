import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { useState, type ComponentType } from 'react';
import {
  DatePicker,
  DateRangePicker,
  MonthPicker,
  type DatePickerProps,
  type DateRangePickerProps,
} from './date-picker';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import type { PickerProps } from './picker-field';
import { DateTimePicker, TimePicker } from './time-picker';

afterEach(cleanup);

/** Popovers land on the body, outside the rendered container. */
const screen = within(document.body);

/** Renders a picker that holds its own value, and reports every change. */
function show<P extends PickerProps>(
  Picker: ComponentType<P>,
  props: Omit<P, 'onChange' | 'value'> & { value?: string }
) {
  const onChange = mock((_: string) => {});
  function Held() {
    const [value, setValue] = useState(props.value ?? '');
    const all = {
      'aria-label': 'field',
      ...props,
      value,
      onChange: (next: string) => {
        setValue(next);
        onChange(next);
      },
    } as unknown as P;
    return <Picker {...all} />;
  }
  render(<Held />);
  const input = screen.getByLabelText('field') as HTMLInputElement;
  return { onChange, input };
}

const date = (
  props: Omit<DatePickerProps, 'onChange' | 'value'> & { value?: string } = {}
) => show(DatePicker, props);
const type = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });
const day = (name: RegExp) => screen.getByRole('button', { name });

describe('DatePicker', () => {
  test('shows the day in words and reports yyyy-MM-dd', () => {
    const { input, onChange } = date({ value: '2027-01-01' });
    expect(input.value).toBe('01 Jan 2027');
    fireEvent.click(input);
    fireEvent.click(day(/January 15th, 2027/));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-15');
    expect(input.value).toBe('15 Jan 2027');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('a typed date is reported once it is whole, and tidied on leaving', () => {
    const { input, onChange } = date();
    type(input, '5/2/20');
    expect(onChange).not.toHaveBeenCalled();
    expect(input.validity.customError).toBe(false);
    type(input, '5/2/2027');
    expect(onChange).toHaveBeenLastCalledWith('2027-02-05');
    fireEvent.blur(input);
    expect(input.value).toBe('05 Feb 2027');
  });

  test('text that is not a date goes back to the last value', () => {
    const { input, onChange } = date({ value: '2027-01-01' });
    type(input, 'soon');
    expect(input.validity.customError).toBe(true);
    fireEvent.blur(input);
    expect(input.value).toBe('01 Jan 2027');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('the down arrow opens the calendar on the chosen day, and arrows move', () => {
    const { input } = date({ value: '2027-01-15' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(day(/January 15th, 2027/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(day(/January 16th, 2027/));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('min, max and disabled days are refused, typed or picked', () => {
    const { input, onChange } = date({
      value: '2027-01-15',
      min: '2027-01-10',
      max: '2027-01-20',
      disabledDays: { dayOfWeek: [0] },
    });
    type(input, '09/01/2027');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    type(input, '17/01/2027');
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(input);
    expect(day(/January 9th, 2027/)).toBeDisabled();
    expect(day(/January 17th, 2027/)).toBeDisabled();
    expect(day(/January 20th, 2027/)).toBeEnabled();
    expect(day(/Next month/)).toBeDisabled();
  });

  test('jumps to another year and month', () => {
    const { input, onChange } = date({ value: '2027-01-15' });
    fireEvent.click(input);
    fireEvent.click(day(/January 2027, choose a month or year/));
    fireEvent.click(day(/2027, choose a year/));
    fireEvent.click(day(/^2024$/));
    fireEvent.click(day(/^February 2024$/));
    fireEvent.click(day(/February 29th, 2024/));
    expect(onChange).toHaveBeenLastCalledWith('2024-02-29');
  });

  test('Clear empties it, unless the form cannot hold an empty date', () => {
    const { input, onChange } = date({ value: '2027-01-15' });
    fireEvent.click(input);
    fireEvent.click(day(/^Clear$/));
    expect(onChange).toHaveBeenLastCalledWith('');
    cleanup();
    const kept = date({ value: '2027-01-15', clearable: false });
    fireEvent.click(kept.input);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    type(kept.input, '');
    fireEvent.blur(kept.input);
    expect(kept.input.value).toBe('15 Jan 2027');
    expect(kept.onChange).not.toHaveBeenCalled();
  });

  test('a read-only field does not open', () => {
    const { input } = date({ value: '2027-01-15', readOnly: true });
    fireEvent.click(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('works inside a dialog, and Escape closes only the calendar', () => {
    const onChange = mock((_: string) => {});
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Edit</DialogTitle>
          <DatePicker
            aria-label="field"
            value="2027-01-15"
            onChange={onChange}
          />
        </DialogContent>
      </Dialog>
    );
    const input = screen.getByLabelText('field');
    fireEvent.click(input);
    const calendar = screen.getByRole('dialog', { name: 'Choose a date' });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(calendar).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeInTheDocument();
    fireEvent.click(input);
    fireEvent.click(day(/January 20th, 2027/));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-20');
  });
});

describe('TimePicker', () => {
  test('shows a 12-hour time and reports HH:mm', () => {
    const { input, onChange } = show(TimePicker, { value: '09:30' });
    expect(input.value).toBe('09:30 AM');
    fireEvent.click(input);
    fireEvent.click(day(/^PM$/));
    expect(onChange).toHaveBeenLastCalledWith('21:30');
    fireEvent.click(day(/^5 PM$/));
    fireEvent.click(day(/^45 minutes$/));
    expect(onChange).toHaveBeenLastCalledWith('17:45');
    fireEvent.click(day(/^Done$/));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('typing and the arrow keys', () => {
    const { input, onChange } = show(TimePicker, { value: '09:32' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('09:35');
    fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith('08:35');
    type(input, '2:05 pm');
    expect(onChange).toHaveBeenLastCalledWith('14:05');
  });

  test('arrows move between the choices', () => {
    const { input } = show(TimePicker, { value: '09:30' });
    fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    expect(document.activeElement).toBe(day(/^9 AM$/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(day(/^3 AM$/));
  });
});

describe('DateTimePicker', () => {
  test('reports yyyy-MM-ddTHH:mm, keeping the time when the day changes', () => {
    const { input, onChange } = show(DateTimePicker, {
      value: '2027-01-01T14:05',
    });
    expect(input.value).toBe('01 Jan 2027, 02:05 PM');
    fireEvent.click(input);
    fireEvent.click(day(/January 2nd, 2027/));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-02T14:05');
    // The time comes next.
    fireEvent.click(day(/^3 PM$/));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-02T15:05');
    type(input, '3 Jan 2027 9:15 am');
    expect(onChange).toHaveBeenLastCalledWith('2027-01-03T09:15');
  });
});

describe('MonthPicker', () => {
  test('reports yyyy-MM from the grid and from typing', () => {
    const { input, onChange } = show(MonthPicker, { value: '2027-01' });
    expect(input.value).toBe('Jan 2027');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(day(/^January 2027$/));
    fireEvent.click(day(/^March 2027$/));
    expect(onChange).toHaveBeenLastCalledWith('2027-03');
    type(input, '12/2026');
    expect(onChange).toHaveBeenLastCalledWith('2026-12');
  });
});

describe('DateRangePicker', () => {
  function range(props: Partial<DateRangePickerProps> = {}) {
    const onChange = mock((_: { from: string; to: string }) => {});
    function Held() {
      const [value, setValue] = useState({
        from: props.from ?? '',
        to: props.to ?? '',
      });
      return (
        <DateRangePicker
          {...props}
          {...value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      );
    }
    render(<Held />);
    return {
      onChange,
      from: screen.getByLabelText('From date') as HTMLInputElement,
      to: screen.getByLabelText('To date') as HTMLInputElement,
    };
  }

  test('two picks set both ends and close', () => {
    const { from, onChange } = range({ from: '2027-01-05', to: '2027-01-08' });
    fireEvent.focus(from);
    fireEvent.click(from);
    fireEvent.click(day(/January 10th, 2027/));
    expect(onChange).toHaveBeenLastCalledWith({ from: '2027-01-10', to: '' });
    fireEvent.click(day(/January 12th, 2027/));
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2027-01-10',
      to: '2027-01-12',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('an end typed past the other takes it along when empty is not allowed', () => {
    const { from, onChange } = range({
      from: '2027-01-05',
      to: '2027-01-08',
      clearable: false,
    });
    type(from, '10/01/2027');
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2027-01-10',
      to: '2027-01-10',
    });
  });

  test('offers only ranges inside the bounds', () => {
    const { from } = range({ max: '2000-01-01' });
    fireEvent.click(from);
    const panel = screen.getByRole('dialog');
    expect(
      within(panel).queryByRole('button', { name: 'This month' })
    ).toBeNull();
  });
});
