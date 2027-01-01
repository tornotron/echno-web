import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Input, type InputProps } from './input';

afterEach(cleanup);

const typed = (value: string) => ({ target: { value } });

/** `value={n}` with `Number.parseFloat(text) || 0`, the commonest call site. */
function NumberState({
  start = 0,
  onValue,
  read = (text: string) => Number.parseFloat(text) || 0,
  ...props
}: Omit<InputProps, 'start'> & {
  start?: number;
  onValue?: (value: number) => void;
  read?: (text: string) => number;
}) {
  const [value, setValue] = useState(start);
  return (
    <>
      <Input
        type="number"
        aria-label="n"
        {...props}
        value={value}
        onChange={(e) => {
          setValue(read(e.target.value));
          onValue?.(read(e.target.value));
        }}
      />
      <button type="button" onClick={() => setValue(40)}>
        set
      </button>
    </>
  );
}

const field = (view: ReturnType<typeof render>) =>
  view.getByLabelText('n') as HTMLInputElement;

describe('number field text', () => {
  test('a 0 bound to a number can be deleted', () => {
    const view = render(<NumberState />);
    expect(field(view).value).toBe('0');
    fireEvent.change(field(view), typed(''));
    expect(field(view).value).toBe('');
  });

  test('a 0 that a clamping handler puts back as text can be deleted', () => {
    function Clamped() {
      const [value, setValue] = useState('0');
      return (
        <Input
          type="number"
          aria-label="n"
          value={value}
          onChange={(e) =>
            setValue(String(Math.min(100, Math.max(0, Number(e.target.value)))))
          }
        />
      );
    }
    const view = render(<Clamped />);
    fireEvent.change(field(view), typed(''));
    expect(field(view).value).toBe('');
    fireEvent.change(field(view), typed('150'));
    expect(field(view).value).toBe('100');
  });

  test('a field bound to value || "" can start with 0.0', () => {
    function Blankable() {
      const [value, setValue] = useState(0);
      return (
        <Input
          type="number"
          aria-label="n"
          value={value || ''}
          onChange={(e) => setValue(Number.parseFloat(e.target.value) || 0)}
        />
      );
    }
    const view = render(<Blankable />);
    for (const text of ['0', '0.0', '0.05']) {
      fireEvent.change(field(view), typed(text));
      expect(field(view).value).toBe(text);
    }
  });

  test('blankZero shows an untouched 0 as a placeholder, and a typed 0', () => {
    const view = render(<NumberState blankZero required />);
    expect(field(view).value).toBe('');
    expect(field(view).placeholder).toBe('0');
    // The form still holds 0, so the browser must not ask for an answer.
    expect(field(view).required).toBe(false);
    fireEvent.change(field(view), typed('5'));
    fireEvent.change(field(view), typed('0'));
    expect(field(view).value).toBe('0');
  });

  test('a value set from elsewhere replaces what was typed', () => {
    const view = render(<NumberState />);
    fireEvent.change(field(view), typed('12'));
    fireEvent.click(view.getByText('set'));
    expect(field(view).value).toBe('40');
  });

  test('a string field reset to empty drops a typed 0', () => {
    const view = render(
      <Input type="number" aria-label="n" value="" onChange={() => {}} />
    );
    fireEvent.change(field(view), typed('0'));
    view.rerender(
      <Input type="number" aria-label="n" value="0" onChange={() => {}} />
    );
    expect(field(view).value).toBe('0');
    view.rerender(
      <Input type="number" aria-label="n" value="" onChange={() => {}} />
    );
    expect(field(view).value).toBe('');
  });

  test('a pasted amount loses its commas and currency', () => {
    const view = render(<NumberState />);
    fireEvent.paste(field(view), {
      clipboardData: { getData: () => '₹ 1,23,456.50' },
    });
    expect(field(view).value).toBe('123456.50');
  });
});

describe('number field stepping', () => {
  test('arrows step by step, and by ten with Shift', () => {
    const onValue = mock((_: number) => {});
    const view = render(<NumberState start={5} onValue={onValue} />);
    fireEvent.keyDown(field(view), { key: 'ArrowUp' });
    expect(onValue).toHaveBeenLastCalledWith(6);
    fireEvent.keyDown(field(view), { key: 'ArrowDown', shiftKey: true });
    // 6 - 10 stops at 0 in a field that does not take a sign.
    expect(onValue).toHaveBeenLastCalledWith(0);
  });

  test('decimal steps leave no float artefacts', () => {
    const view = render(<NumberState start={0.1} step="0.1" />);
    fireEvent.keyDown(field(view), { key: 'ArrowUp' });
    fireEvent.keyDown(field(view), { key: 'ArrowUp' });
    expect(field(view).value).toBe('0.3');
  });

  test('min and max hold, and a signed field goes below zero', () => {
    const view = render(<NumberState start={9} min={1} max={10} />);
    fireEvent.keyDown(field(view), { key: 'ArrowUp', shiftKey: true });
    expect(field(view).value).toBe('10');
    fireEvent.keyDown(field(view), { key: 'ArrowUp' });
    expect(field(view).value).toBe('10');
    cleanup();
    const signed = render(<NumberState allowSigned />);
    fireEvent.keyDown(field(signed), { key: 'ArrowDown' });
    expect(field(signed).value).toBe('-1');
  });

  test('the stepper buttons step, outside the tab order', () => {
    const view = render(<NumberState start={2} />);
    const up = view.container.querySelector<HTMLElement>('[data-step="1"]')!;
    expect(up.tabIndex).toBe(-1);
    fireEvent.click(up);
    expect(field(view).value).toBe('3');
  });

  test('read-only and disabled fields do not step', () => {
    const view = render(<NumberState start={2} readOnly />);
    fireEvent.keyDown(field(view), { key: 'ArrowUp' });
    expect(field(view).value).toBe('2');
    expect(view.container.querySelector('[data-step]')).toBeNull();
  });

  test('the wheel leaves the value alone', () => {
    const view = render(<NumberState start={2} />);
    field(view).focus();
    fireEvent.wheel(field(view), { deltaY: 100 });
    expect(document.activeElement).not.toBe(field(view));
    expect(field(view).value).toBe('2');
  });
});

describe('number field in react-hook-form', () => {
  function Form({ onSubmit }: { onSubmit: (values: unknown) => void }) {
    const { register, control, handleSubmit } = useForm({
      defaultValues: { a: 0, b: 1 },
    });
    return (
      <form onSubmit={handleSubmit((values) => onSubmit(values))}>
        <Input
          type="number"
          aria-label="a"
          {...register('a', { valueAsNumber: true })}
        />
        <Controller
          control={control}
          name="b"
          render={({ field: { onChange, ...rest } }) => (
            <Input
              type="number"
              aria-label="b"
              {...rest}
              onChange={(e) => onChange(Number(e.target.value))}
            />
          )}
        />
        <button type="submit">save</button>
      </form>
    );
  }

  test('arrow steps reach registered and controlled fields', async () => {
    const onSubmit = mock((_: unknown) => {});
    const view = render(<Form onSubmit={onSubmit} />);
    fireEvent.keyDown(view.getByLabelText('a'), { key: 'ArrowUp' });
    fireEvent.keyDown(view.getByLabelText('b'), { key: 'ArrowUp' });
    fireEvent.click(view.getByText('save'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onSubmit).toHaveBeenLastCalledWith({ a: 1, b: 2 });
  });
});

test('a prefix sits in the same box as the field', () => {
  const view = render(
    <Input type="number" aria-label="n" prefix="₹" className="w-24" />
  );
  const box = field(view).closest('[data-slot=field-box]')!;
  expect(box).toHaveTextContent('₹');
  expect(box.className).toContain('w-24');
});
