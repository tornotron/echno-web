/**
 * Company profile: a system admin edits and saves the whole profile, a field
 * typed wrong is named before anything is sent, and anyone else reads it
 * without the controls.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { OrgRole } from '@tornotron/echno-core/employee/types';
import {
  access,
  ingest,
  installMocks,
  renderWithClient,
  resetMocks,
} from '../test/mocks';

installMocks();

const { CompanyProfileEditor } = await import('./CompanyProfileEditor');

const saved = {
  id: 'profile-1',
  yearsInBusiness: 11,
  turnover: [{ financialYear: '2024-25', amount: 120_000_000 }],
  similarProjects: [],
  equipment: [{ name: 'Tower crane', quantity: 2 }],
  personnel: [],
  evidence: [
    {
      id: 'ev-1',
      section: 'TURNOVER',
      label: 'Auditor certificate',
      fileName: 'turnover.pdf',
      contentType: 'application/pdf',
      sizeBytes: 2048,
      uploaded: true,
    },
    {
      id: 'ev-2',
      section: 'OTHER',
      fileName: 'pending.pdf',
      contentType: 'application/pdf',
      sizeBytes: 10,
      uploaded: false,
    },
  ],
  updatedAt: '2026-12-20T10:00:00',
};

beforeEach(() => {
  resetMocks();
  access.roles = [OrgRole.SYSTEM_ADMIN];
  ingest.getCompanyProfile.mockImplementation(async () => saved);
});
afterEach(cleanup);

describe('CompanyProfileEditor', () => {
  test('a system admin adds a turnover year and saves the whole profile', async () => {
    ingest.saveCompanyProfile.mockImplementation(async () => saved);
    const screen = renderWithClient(createElement(CompanyProfileEditor));
    expect(await screen.findByLabelText('Years in business')).toHaveValue('11');
    expect(screen.getByText('turnover.pdf')).toBeInTheDocument();
    expect(screen.queryByText('pending.pdf')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: 'Add a row to turnover' })
    );
    fireEvent.change(screen.getByLabelText('Turnover row 2 financial year'), {
      target: { value: '2025-26' },
    });
    fireEvent.change(screen.getByLabelText('Turnover row 2 amount'), {
      target: { value: '150000000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save the profile' }));

    await waitFor(() =>
      expect(ingest.saveCompanyProfile).toHaveBeenCalledTimes(1)
    );
    expect(ingest.saveCompanyProfile.mock.calls[0]?.[0]).toEqual({
      yearsInBusiness: 11,
      turnover: [
        { financialYear: '2024-25', amount: 120_000_000 },
        { financialYear: '2025-26', amount: 150_000_000 },
      ],
      similarProjects: [],
      equipment: [{ name: 'Tower crane', quantity: 2, details: undefined }],
      personnel: [],
    });
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  test('names a wrongly written financial year and sends nothing', async () => {
    const screen = renderWithClient(createElement(CompanyProfileEditor));
    fireEvent.change(
      await screen.findByLabelText('Turnover row 1 financial year'),
      { target: { value: 'FY25' } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save the profile' }));
    expect(
      await screen.findByText(
        'Turnover row 1: write the financial year as 2025-26, 2025-2026 or 2025.'
      )
    ).toBeInTheDocument();
    expect(ingest.saveCompanyProfile).not.toHaveBeenCalled();
  });

  test('a project manager reads the profile without the controls', async () => {
    access.roles = [OrgRole.PROJECT_MANAGER];
    const screen = renderWithClient(createElement(CompanyProfileEditor));
    expect(await screen.findByLabelText('Years in business')).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Save the profile' })
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /Add a row/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Upload a file' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Open turnover.pdf' })
    ).toBeInTheDocument();
  });
});
