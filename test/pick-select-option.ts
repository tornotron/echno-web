import { fireEvent, within } from '@testing-library/react';

export function pickSelectOption(trigger: HTMLElement, value: string) {
  fireEvent.click(trigger);
  const list = within(trigger.ownerDocument.body).getByRole('listbox');
  const option = within(list)
    .getAllByRole('option')
    .find((entry) => entry.dataset.selectOption === value);
  if (!option) throw new Error(`Dropdown option "${value}" was unavailable`);
  fireEvent.click(option);
}
