/**
 * A client or owner reads tasks, projects and organizations in a reduced
 * form (echno-backend #1263): each person is a summary (id, name,
 * designation, photo), a task carries only the files shared with the client
 * and no issues, and an organization comes without its roster or project
 * tree. These bodies must parse and render without the fields staff get.
 */
import { afterEach, describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { parseTask } from '@tornotron/echno-core/task/types';
import { parseProject } from '@tornotron/echno-core/project/types';
import { parseOrganization } from '@tornotron/echno-core/organization/types';
import { TeamMembersSection } from './team-members-section';

afterEach(cleanup);

function person(id: number, name: string) {
  return {
    id,
    organizationId: 3,
    employeeName: name,
    designation: 'Site Engineer',
    profilePictureUrl: null,
    employeeId: null,
    emailAddress: null,
    phoneNumber: null,
    address: null,
    dateOfBirth: null,
    bloodGroup: null,
    emergencyContact: null,
    cvUrl: null,
    attachments: null,
    skills: null,
    department: null,
    status: null,
    orgRoles: null,
    accessRoles: null,
  };
}

const sharedFile = {
  id: 41,
  fileName: 'slab-photo.jpg',
  originalFilename: 'slab-photo.jpg',
  contentType: 'image/jpeg',
  fileSize: 2048,
  entityType: 'TASK_ATTACHMENTS',
  entityId: 9,
  sharedWithClient: true,
  url: 'https://files.test/slab-photo.jpg',
  createdAt: '2026-12-30T10:00:00Z',
};

const clientTask = {
  id: 9,
  title: 'Pour slab',
  projectId: 7,
  status: 'onGoing',
  creator: person(11, 'Priya Nair'),
  assignees: [person(12, 'Arjun Menon'), person(13, 'Kavya Iyer')],
  attachments: [sharedFile],
  issues: [],
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  createdAt: '2026-12-01T09:00:00Z',
  updatedAt: '2026-12-30T09:00:00Z',
};

describe('the reduced bodies a client reads', () => {
  test('a task parses with summary people, the shared file and no issues', () => {
    const task = parseTask(clientTask);

    expect(task.creator?.name).toBe('Priya Nair');
    expect(task.creator?.email).toBe('');
    expect(task.creator?.phone).toBe('');
    expect(task.creator?.emergencyContact).toBeUndefined();
    expect(task.assignees?.map((a) => a.name)).toEqual([
      'Arjun Menon',
      'Kavya Iyer',
    ]);
    expect(task.attachments).toHaveLength(1);
    expect(task.issues).toEqual([]);
  });

  test('a task with no issues field at all parses to an empty list', () => {
    const { issues: _omitted, ...withoutIssues } = clientTask;
    expect(parseTask(withoutIssues).issues).toEqual([]);
  });

  test('a project parses with a summary team and reduced tasks', () => {
    const project = parseProject({
      id: 7,
      projectName: 'Tower',
      employees: [person(11, 'Priya Nair'), person(12, 'Arjun Menon')],
      attachments: [],
      tasks: [clientTask],
    });

    expect(project.members?.map((e) => e.name)).toEqual([
      'Priya Nair',
      'Arjun Menon',
    ]);
    expect(project.members?.[0]?.email).toBe('');
  });

  test('an organization without its roster or project tree parses', () => {
    const organization = parseOrganization({
      id: 3,
      organizationName: 'Asset Homes',
      employees: null,
      projects: null,
    });

    expect(organization.organizationName).toBe('Asset Homes');
    expect(organization.employees ?? []).toEqual([]);
    expect(organization.projects ?? []).toEqual([]);
  });

  test('the project team renders summary people for a viewer who cannot manage it', () => {
    const project = parseProject({
      id: 7,
      projectName: 'Tower',
      employees: [person(11, 'Priya Nair'), person(12, 'Arjun Menon')],
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const view = render(
      createElement(
        QueryClientProvider,
        { client },
        createElement(TeamMembersSection, {
          projectId: 7,
          members: project.members ?? [],
          isDialogOpen: false,
          onDialogOpenChange: () => {},
          canManage: false,
        })
      )
    );

    expect(view.getByText('Priya Nair')).toBeTruthy();
    expect(view.getByText('Arjun Menon')).toBeTruthy();
    expect(view.getAllByText(/Site Engineer/)).toHaveLength(2);
  });
});
