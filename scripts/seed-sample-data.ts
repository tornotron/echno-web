/* eslint-disable unicorn/no-array-for-each, unicorn/no-process-exit, unicorn/numeric-separators-style, unicorn/number-literal-case, unicorn/prefer-math-trunc, unicorn/no-array-sort, unicorn/no-array-callback-reference, unicorn/consistent-function-scoping, unicorn/prefer-array-find, unicorn/no-negated-condition -- a command-line script of plain data */
/**
 * Fills the LOCAL development database with sample data.
 *
 *   bun scripts/seed-sample-data.ts            add the sample data
 *   bun scripts/seed-sample-data.ts --dry-run  build it, write nothing
 *   bun scripts/seed-sample-data.ts --remove   take the sample data out again
 *
 * Writes to the "Local Development" organization only, in one transaction, and
 * never changes a record it did not create. Seeded rows have ids from 1001 to
 * 99999 (or UUIDs starting 5eed0000), which is how `--remove` finds them.
 */
import { addVendorBankAccounts } from './seed/api';
import {
  assertLocal,
  readSchema,
  Seeder,
  sql,
  FIRST_ID,
  LAST_ID,
  UUID_PREFIX,
  type Row,
} from './seed/db';
import {
  ASSETS,
  CHAT_LINES,
  CHECKS,
  DEFECTS,
  DEPARTMENTS,
  FIRST_NAMES,
  ISSUES,
  LAST_NAMES,
  MATERIALS,
  PHASES,
  PROJECTS,
  PROJECT_STATUSES,
  RISKS,
  TALKS,
  TASKS,
  TRADES,
  VENDOR_LINES,
  VENDOR_STEMS,
} from './seed/names';

const ORGANIZATION = 'Local Development';
/** Tables without an id of their own, with the column that ties them to a seeded row. */
const LINK_TABLES: Record<string, string> = {
  employee_org_roles: 'employee_id',
  project_employees: 'project_id',
  task_assignees: 'task_id',
  task_tags: 'id',
  inspection_attendees: 'inspection_id',
  chat_message_mentions: 'message_id',
  chat_message_entity_mentions: 'message_id',
};
/** Number counters stay behind on removal, so a number is never issued twice. */
const KEEP_ON_REMOVE = new Set([
  'document_number_sequence',
  'document_sequence',
]);

assertLocal();
const mode = process.argv[2] ?? '';
if (!['', '--dry-run', '--remove'].includes(mode)) {
  throw new Error(`Unknown option ${mode}`);
}
const org = Number(
  sql(
    `SELECT id FROM organization WHERE organization_name = '${ORGANIZATION}';`
  )[0]?.[0]
);
if (!org)
  throw new Error(
    `No "${ORGANIZATION}" organization. Start the backend once first.`
  );
const dev = Number(
  sql(
    `SELECT id FROM employee WHERE organization_id = ${org} ORDER BY id LIMIT 1;`
  )[0]?.[0]
);

const schema = readSchema();
const pad = (n: number, size = 2) => String(n).padStart(size, '0');

// ---------------------------------------------------------------- helpers
let state = 20260101;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const chance = (p: number) => random() < p;
const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];
const sample = <T>(list: readonly T[], n: number): T[] => {
  const pool = [...list];
  return Array.from(
    { length: Math.min(n, pool.length) },
    () => pool.splice(int(0, pool.length - 1), 1)[0]
  );
};
const money = (n: number) => Math.round(n * 100) / 100;

const now = new Date();
const TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
const DAY = 86_400_000;
const date = (offset: number) =>
  new Date(TODAY + offset * DAY).toISOString().slice(0, 10);
const time = (offset: number, hour = 10, minute = int(0, 59)) =>
  `${date(offset)} ${pad(hour)}:${pad(minute)}:00`;
const weekday = (offset: number) => new Date(TODAY + offset * DAY).getUTCDay();
const offsetOf = (iso: string) =>
  Math.round((Date.parse(iso.slice(0, 10)) - TODAY) / DAY);
const fiscalYear = (offset: number) => {
  const d = new Date(TODAY + offset * DAY);
  return d.getUTCFullYear() + (d.getUTCMonth() >= 3 ? 1 : 0);
};

const db = new Seeder(schema, time(-400, 9, 0));
const counters = new Map<string, number>();
/** Next number in the form the backend issues: PO-2027-000012. */
const number = (prefix: string, year: number) => {
  const key = `${prefix}:${year}`;
  counters.set(key, (counters.get(key) ?? 0) + 1);
  return `${prefix}-${year}-${pad(counters.get(key)!, 6)}`;
};
const calendarNumber = (prefix: string, offset: number) =>
  number(prefix, Number(date(offset).slice(0, 4)));
const financeNumber = (prefix: string, offset: number) =>
  number(prefix, fiscalYear(offset));

// ---------------------------------------------------------------- removal
function inSeed(column: string, type: string) {
  return type === 'uuid'
    ? `${column} >= '${UUID_PREFIX}-0000-0000-0000-000000000000' AND ${column} <= '${UUID_PREFIX}-ffff-ffff-ffff-ffffffffffff'`
    : `${column} BETWEEN ${FIRST_ID} AND ${LAST_ID}`;
}
function seededTables(names: Iterable<string>) {
  return [...names].filter((t) => schema.get(t)?.has('id') || LINK_TABLES[t]);
}

build();

if (mode === '--remove') {
  const tables = seededTables(db.inOrder())
    .filter((t) => !KEEP_ON_REMOVE.has(t))
    .toReversed();
  sql(
    [
      'BEGIN;',
      // Added through the backend, so their own ids are ordinary ones.
      `DELETE FROM vendor_bank_account WHERE ${inSeed('vendor_id', 'bigint')};`,
      ...tables.map((t) => {
        const column = LINK_TABLES[t] ?? 'id';
        return `DELETE FROM ${t} WHERE ${inSeed(column, schema.get(t)!.get(column)!.type)};`;
      }),
      'COMMIT;',
    ].join('\n')
  );
  console.log(`Removed the sample data from ${tables.length} tables.`);
  process.exit(0);
}

const total = [...db.tables.values()].reduce(
  (sum, rows) => sum + rows.length,
  0
);
if (mode === '--dry-run') {
  for (const [table, rows] of db.tables)
    console.log(String(rows.length).padStart(7), table);
  console.log(
    `${total} rows in ${db.tables.size} tables. Nothing was written.`
  );
  process.exit(0);
}

const withId = [...db.tables.keys()].filter(
  (t) => schema.get(t)!.has('id') && !LINK_TABLES[t]
);
const taken = sql(
  withId
    .map(
      (t) =>
        `SELECT '${t}' AS t, count(*) AS n FROM ${t} WHERE ${inSeed('id', schema.get(t)!.get('id')!.type)}`
    )
    .join(' UNION ALL ') + ';'
).filter(([t, n]) => Number(n) > 0 && !KEEP_ON_REMOVE.has(t));
if (taken.length > 0) {
  console.log(
    `Already seeded (or those ids are in use): ${taken
      .slice(0, 5)
      .map(([t, n]) => `${t} ${n}`)
      .join(', ')}.\n` + 'Run with --remove first to start again.'
  );
  process.exit(1);
}

const calendarTypes: Record<string, string> = {
  PO: 'PURCHASE_ORDER',
  IND: 'INDENT',
  GRN: 'GOODS_RECEIVED_NOTE',
  TRF: 'SITE_TRANSFER',
  LR: 'LEAVE_REQUEST',
};
const sequences = [...counters].map(([key, last]) => {
  const [prefix, year] = key.split(':');
  return calendarTypes[prefix]
    ? `INSERT INTO document_number_sequence (organization_id, document_type, sequence_year, last_allocated, created_at, updated_at)
         VALUES (${org}, '${calendarTypes[prefix]}', ${year}, ${last}, now(), now())
         ON CONFLICT (organization_id, document_type, sequence_year)
         DO UPDATE SET last_allocated = greatest(document_number_sequence.last_allocated, excluded.last_allocated);`
    : `INSERT INTO document_sequence (doc_type, fiscal_year, next_value, organization_id)
         VALUES ('${prefix}', ${year}, ${last + 1}, ${org})
         ON CONFLICT (organization_id, doc_type, fiscal_year)
         DO UPDATE SET next_value = greatest(document_sequence.next_value, excluded.next_value);`;
});
// New records made in the app continue above the seeded range.
const setSequences = withId
  .filter((t) => schema.get(t)!.get('id')!.type !== 'uuid')
  .map(
    (t) =>
      `SELECT setval('public.${t}_id_seq', (SELECT greatest(${LAST_ID + 1}, coalesce(max(id), 0) + 1) FROM ${t}), false);`
  );
sql([db.toSql(), ...sequences, 'COMMIT;', ...setSequences].join('\n'));
console.log(`Added ${total} rows to ${db.tables.size} tables.`);
try {
  const added = await addVendorBankAccounts(
    org,
    db.tables.get('vendor')!.map((v) => ({
      id: Number(v.id),
      name: String(v.vendor_name),
    }))
  );
  console.log(`Added ${added} vendor bank accounts through the backend.`);
} catch (error) {
  console.warn(
    `Vendor bank accounts were skipped; is the backend running? ${(error as Error).message}`
  );
}

// ---------------------------------------------------------------- the data
function build() {
  const o = { organization_id: org };
  const exists = (query: string) =>
    mode !== '--remove' && Number(sql(query)[0]?.[0]) > 0;
  const byCode = (query: string) =>
    new Map(sql(query).map(([code, id]) => [code, id]));
  const accounts = byCode(
    `SELECT code, id FROM accounts WHERE organization_id = ${org};`
  );
  const costs = byCode(
    `SELECT code, id FROM cost_category WHERE organization_id = ${org};`
  );
  const trades = byCode(
    `SELECT code, id FROM inspection_trades WHERE organization_id = ${org};`
  );
  const categories = sql(
    `SELECT id FROM category WHERE organization_id = ${org} ORDER BY id;`
  ).map(([id]) => Number(id));
  const subcategories = new Map<number, string[]>();
  for (const [category, name] of sql(
    `SELECT category_id, name FROM work_subcategory WHERE organization_id = ${org};`
  )) {
    subcategories.set(Number(category), [
      ...(subcategories.get(Number(category)) ?? []),
      name,
    ]);
  }
  const policies = sql(
    `SELECT id, leave_type_code, leave_type_name, annual_quota FROM leave_policy WHERE organization_id = ${org} ORDER BY id;`
  ).map(([id, code, name, quota]) => ({
    id: Number(id),
    code,
    name,
    quota: Number(quota),
  }));
  const account = (code: string) => {
    const id = accounts.get(code);
    if (!id) throw new Error(`Account ${code} is missing`);
    return id;
  };

  // ----- company
  const shifts = [
    ['General Shift', '09:00', '18:00', '13:00', '14:00'],
    ['Early Shift', '07:00', '16:00', '12:00', '13:00'],
    ['Late Shift', '12:00', '21:00', '16:00', '17:00'],
  ].map(
    ([shift_name, start_time, end_time, lunch_break_start, lunch_break_end]) =>
      db.add('shift_timing', {
        ...o,
        shift_name,
        start_time,
        end_time,
        lunch_break_start,
        lunch_break_end,
        grace_period_minutes: 15,
        minimum_work_hours: 8,
        half_day_work_hours: 4,
        overtime_threshold: 9,
      })
  );
  if (
    !exists(
      `SELECT count(*) FROM organization_working_week WHERE organization_id = ${org};`
    )
  ) {
    db.add('organization_working_week', {
      ...o,
      working_days: 'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY,SATURDAY',
    });
  }
  const year = now.getFullYear();
  const holidays = new Set<string>();
  for (const y of [year - 1, year]) {
    for (const [day, name] of [
      ['01-26', 'Republic Day'],
      ['04-15', 'Vishu'],
      ['05-01', 'May Day'],
      ['08-15', 'Independence Day'],
      ['10-02', 'Gandhi Jayanti'],
      ['11-01', 'Kerala Piravi'],
      ['12-25', 'Christmas'],
    ]) {
      holidays.add(`${y}-${day}`);
      db.add('holiday', { ...o, holiday_date: `${y}-${day}`, name });
    }
  }
  const mapped = new Set(
    mode === '--remove'
      ? []
      : sql(
          `SELECT role FROM posting_account_mapping WHERE organization_id = ${org};`
        ).map(([r]) => r)
  );
  for (const [role, code] of [
    ['ACCOUNTS_RECEIVABLE', '1200'],
    ['GST_OUTPUT', '2210'],
    ['ACCOUNTS_PAYABLE', '2100'],
    ['GST_INPUT', '1410'],
    ['DEFAULT_REVENUE', '4100'],
    ['DEFAULT_EXPENSE', '5900'],
  ]) {
    if (!mapped.has(role))
      db.add('posting_account_mapping', {
        ...o,
        role,
        account_id: account(code),
      });
  }
  const banks = [
    'Coastal Bank',
    'Deccan National Bank',
    'Unity Co-operative Bank',
  ].map((bank_name, i) =>
    db.add('company_bank_accounts', {
      ...o,
      bank_name,
      account_number: `9990000${pad(i + 1, 5)}`,
      account_holder_name: ORGANIZATION,
      ifsc_code: `TEST000000${i + 1}`,
      is_default: i === 0,
      active: true,
      ledger_account_id: account('1120'),
    })
  );

  // ----- people. A user and their employee record share an id.
  const people: {
    id: number;
    name: string;
    department: string;
    designation: string;
    role: string;
  }[] = [];
  const names = new Set<string>();
  const departments = [
    'planning',
    'construction',
    'quality',
    'safety',
    'procurement',
    'humanResources',
    'finance',
  ];
  for (let i = 0; i < 64; i++) {
    let name = '';
    do name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    while (names.has(name));
    names.add(name);
    const line = i < 7 ? i : [0, 1, 1, 1, 2, 3, 4, 5, 6][i % 9];
    const [, designations, role] = DEPARTMENTS[line];
    const common = {
      gender: pick(['male', 'female']),
      email: `${name.toLowerCase().replace(' ', '.')}@sample.echno.local`,
      phone: `00000${pad(10001 + i, 5)}`,
      dob: `${int(1968, 2001)}-${pad(int(1, 12))}-${pad(int(1, 28))} 00:00:00`,
      address: `${int(1, 240)} Sample Street, Kochi`,
    };
    const joined = -int(120, 2200);
    const user = db.add('users_table', {
      name,
      gender: common.gender,
      email: common.email,
      phone: common.phone,
      date_of_birth: common.dob,
      address: common.address,
      blood_group: pick(['A+', 'B+', 'O+', 'AB+', 'O-']),
      role: 'EMPLOYEE',
      accept_terms: true,
      qualification: pick([
        'B.Tech Civil',
        'Diploma Civil',
        'B.Com',
        'MBA',
        'ITI',
      ]),
      experience: int(1, 24),
      default_organization_id: org,
      created_at: time(Math.max(joined, -390), 9),
    });
    const person = {
      id: Number(user.id),
      name,
      department: departments[line],
      designation: designations[i % designations.length],
      role: role || 'ORG_MANAGER',
    };
    db.add('employee', {
      id: person.id,
      ...o,
      user_id: person.id,
      employee_name: name,
      employee_id: `EMP-${pad(i + 1, 4)}`,
      designation: person.designation,
      department: person.department,
      joining_date: time(joined, 9, 0),
      salary: int(22, 160) * 1000,
      gender: common.gender,
      phone_number: common.phone,
      email_address: common.email,
      address: common.address,
      date_of_birth: common.dob,
      manager_id: i < 7 ? (i ? FIRST_ID : null) : FIRST_ID + line,
      shift_timing_id: shifts[i % 5 === 0 ? 1 : i % 11 === 0 ? 2 : 0].id,
      status:
        i < 50
          ? 'active'
          : pick([
              'active',
              'active',
              'probation',
              'onLeave',
              'inactive',
              'resigned',
            ]),
    });
    people.push(person);
  }
  for (const p of people)
    db.add('employee_org_roles', { employee_id: p.id, role: p.role });
  const staff = people.slice(0, 50);
  const by = (department: string) =>
    staff.filter((p) => p.department === department);
  const anyone = () => pick(staff);
  const me = {
    id: dev,
    name: 'Local Dev',
    department: 'planning',
    designation: '',
    role: 'SYSTEM_ADMIN',
  };

  // ----- customers, vendors, materials
  const customers = Array.from({ length: 16 }, (_, i) =>
    db.add('customers', {
      ...o,
      code: `CUST-${pad(i + 1, 3)}`,
      created_by: 'seed',
      name: `${VENDOR_STEMS[i % 20]} ${pick(['Developers', 'Estates', 'Holdings', 'Infrastructure', 'Hospitality'])}`,
      gstin: `32AAACS${pad(i + 1, 4)}C1Z${i % 10}`,
      pan: `AAACS${pad(i + 1, 4)}C`,
      email: `accounts${i + 1}@customer.sample.echno.local`,
      phone: `00000${pad(20001 + i, 5)}`,
      address_line1: `${int(1, 90)} Marine Road`,
      address_city: 'Kochi',
      address_state: 'Kerala',
      address_state_code: '32',
      address_postal_code: '682001',
      address_country: 'IN',
      credit_limit: int(10, 90) * 1e6,
      payment_terms_days: pick([15, 30, 45]),
      active: i < 15,
    })
  );
  const vendors = Array.from({ length: 48 }, (_, i) => {
    const [line, type] = VENDOR_LINES[i % 10];
    const vendor = db.add('vendor', {
      ...o,
      vendor_name: `${VENDOR_STEMS[(i * 7 + Math.floor(i / 20)) % 20]} ${line}`,
      vendor_address: `${int(1, 300)} Industrial Estate Road`,
      vendor_email: `sales${i + 1}@vendor.sample.echno.local`,
      city: pick(['Kochi', 'Thrissur', 'Chennai', 'Coimbatore']),
      state: 'Kerala',
      pin_code: `68${pad(int(1000, 9999), 4)}`,
      country: 'India',
      type,
      status: i < 41 ? 'ACTIVE' : pick(['INACTIVE', 'BLACKLISTED']),
      notes: 'Sample vendor.',
      created_at: time(-int(200, 390)),
    });
    for (let c = 0; c < (chance(0.4) ? 2 : 1); c++) {
      db.add('vendor_contact', {
        ...o,
        vendor_id: vendor.id,
        contact_person: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        email: `contact${i + 1}.${c + 1}@vendor.sample.echno.local`,
        phone: `00000${pad(30001 + i * 2 + c, 5)}`,
        is_primary: c === 0,
      });
    }
    db.add('vendor_tax_identifier', {
      ...o,
      vendor_id: vendor.id,
      type: 'GST',
      value: `32AAAVS${pad(i + 1, 4)}V1Z${i % 10}`,
    });
    db.add('vendor_tax_identifier', {
      ...o,
      vendor_id: vendor.id,
      type: 'PAN',
      value: `AAAVS${pad(i + 1, 4)}V`,
    });
    const [payment_terms, credit_days] = pick([
      ['IMMEDIATE', 0],
      ['NET15', 15],
      ['NET30', 30],
      ['NET60', 60],
    ] as [string, number][]);
    db.add('vendor_payment_terms', {
      ...o,
      vendor_id: vendor.id,
      payment_terms,
      credit_days,
      credit_limit: int(5, 60) * 1e5,
    });
    return vendor;
  });
  const supplyVendors = vendors
    .slice(0, 41)
    .filter((v) => v.type === 'MATERIALS');
  const materials = MATERIALS.map(
    ([material_name, unit, hsn, gst_rate, cost, lot], i) => ({
      ...db.add('material', {
        ...o,
        sku: `MAT-${pad(i + 1, 4)}`,
        material_name,
        unit,
        hsn,
        gst_rate,
        created_by_id: dev,
        opening_stock: 0,
        moq: Math.ceil(lot / 10),
        min_stock: Math.ceil(lot / 5),
        max_stock: lot * 4,
        safety_stock: Math.ceil(lot / 8),
        reorder_level: Math.ceil(lot / 3),
        ltc: int(2, 14),
        description: `${material_name}, supplied per ${unit}.`,
      }),
      cost,
      lot,
      gst: gst_rate,
    })
  );

  // ----- projects, sites and stores
  const spans = PROJECTS.map((_, i) => {
    const status = PROJECT_STATUSES[i];
    if (status === 'completed' || status === 'closed')
      return [-int(360, 390), -int(20, 60)];
    if (status === 'upcoming') return [int(15, 50), int(400, 620)];
    return [-int(170, 360), int(60, 420)];
  });
  const projects = PROJECTS.map(
    ([project_name, project_type, city, state, latitude, longitude], i) => {
      const [start, end] = spans[i];
      const status = PROJECT_STATUSES[i];
      const progress =
        end < 0
          ? 100
          : start > 0
            ? 0
            : Math.min(
                94,
                Math.round((-start / (end - start)) * 100 + int(-9, 7))
              );
      const row = db.add('project', {
        ...o,
        project_name,
        project_type,
        status,
        project_city: city,
        project_state: state,
        project_address: `Plot ${int(1, 90)}, ${city}`,
        project_postal_code: `6${pad(int(10000, 99999), 5)}`,
        latitude,
        longitude,
        start_date: time(start, 9, 0),
        end_date: time(end, 18, 0),
        progress,
        customer_id: customers[i % customers.length].id,
        approval_threshold: 500000,
        completed_manually: end < 0,
        description: `${project_name}: sample ${project_type.toLowerCase().replace('_', ' ')} project in ${city}.`,
        created_at: time(Math.min(start, 0) - 9),
        created_by: dev,
      });
      return {
        ...row,
        id: Number(row.id),
        name: project_name,
        start,
        end,
        status,
        progress,
        started: start < 0,
        team: sample(staff, int(16, 24)),
      };
    }
  );
  type Project = (typeof projects)[number];
  const live = projects.filter((p) => p.started);
  const history = (
    entity_type: string,
    entity_id: number,
    steps: [string, number][],
    who = me
  ) => {
    steps.forEach(([to_status, at], i) =>
      db.add('status_transition', {
        ...o,
        entity_type,
        entity_id,
        from_status: i ? steps[i - 1][0] : null,
        to_status,
        source: i ? 'UPDATE' : 'CREATION',
        occurred_at: time(Math.min(at, 0)),
        changed_by: who.id,
        changed_by_name: who.name,
      })
    );
  };
  for (const p of projects) {
    for (const person of [me, ...p.team])
      db.add('project_employees', { project_id: p.id, employee_id: person.id });
    const steps: [string, number][] = [['upcoming', Math.min(p.start, 0) - 9]];
    if (p.started) steps.push(['open', p.start]);
    if (p.status !== steps.at(-1)![0])
      steps.push([p.status, p.end < 0 ? p.end : -int(1, 12)]);
    history('PROJECT', p.id, steps);
    const manager = by('planning')[p.id % by('planning').length];
    db.add('project_payment_authorizer', {
      ...o,
      project_id: p.id,
      employee_id: manager.id,
      set_by: dev,
      set_at: time(-30),
    });
    db.add('project_payment_authorizer_change', {
      ...o,
      project_id: p.id,
      employee_id: manager.id,
      employee_name: manager.name,
      changed_by: dev,
      changed_by_name: me.name,
      changed_at: time(-30),
    });
    for (const [code, share] of [
      ['MAT', 0.42],
      ['LAB', 0.2],
      ['SUB', 0.25],
      ['PLT', 0.08],
      ['OTH', 0.05],
    ] as [string, number][]) {
      db.add('budget_allocation', {
        ...o,
        project_id: p.id,
        cost_category_id: costs.get(code)!,
        allocated_amount: money(int(60, 220) * 1e6 * share),
      });
    }
    p.team.slice(0, 4).forEach((m, k) =>
      db.add('team_member', {
        ...o,
        project_id: p.id,
        member_name: `${m.name} (${p.id}-${k + 1})`,
        member_email: `team${p.id}.${k + 1}@sample.echno.local`,
        member_phone: `00001${pad((p.id % 1000) * 10 + k, 5)}`,
        member_role: m.designation,
        department: m.department,
        designation: m.designation,
      })
    );
  }
  db.add('attendance_settings', {
    ...o,
    setting_name: 'Company default',
    check_in_out_cycles: 2,
    photo_required_on_check_in: false,
    photo_required_on_check_out: false,
    geolocation_required: true,
    geofence_radius_meters: 250,
    movement_tracking_enabled: true,
    movement_photo_required: false,
    movement_geolocation_required: false,
    auto_mark_absent_after_hours: 4,
    allow_self_regularization: true,
    regularization_approval_required: true,
    max_regularization_days_per_month: 3,
    default_shift_timing_id: shifts[0].id,
    is_active: true,
  });
  const warehouse = db.add('storage_location', {
    ...o,
    location_name: 'Central Warehouse',
    location_type: 'WAREHOUSE',
    address: 'Kalamassery, Kochi',
    is_active: true,
    capacity: '2400 m2',
    latitude: 10.0518,
    longitude: 76.3158,
  });
  const stores = new Map<number, Row[]>();
  for (const p of projects) {
    stores.set(p.id, [
      db.add('storage_location', {
        ...o,
        project_id: p.id,
        location_name: `${p.name} Main Store`,
        location_type: 'PROJECT_SITE',
        address: String(p.project_address),
        is_active: true,
        capacity: `${int(80, 400)} m2`,
        latitude: p.latitude,
        longitude: p.longitude,
      }),
      db.add('storage_location', {
        ...o,
        project_id: p.id,
        location_name: `${p.name} Yard`,
        location_type: 'GODOWN',
        address: String(p.project_address),
        is_active: p.end > 0,
        capacity: `${int(200, 900)} m2`,
        latitude: p.latitude,
        longitude: p.longitude,
      }),
    ]);
  }

  // ----- site structure
  const nodes = new Map<number, Row[]>();
  for (const p of projects) {
    const all: Row[] = [];
    const node = (
      parent: Row | null,
      level: string,
      code: string,
      name: string,
      sort_order: number,
      extra: Row = {}
    ) => {
      const row: Row = db.add('project_spatial_node', {
        ...o,
        project_id: p.id,
        parent_id: parent?.id ?? null,
        level,
        code,
        name,
        sort_order,
        path: '-',
        depth: ['BUILDING', 'FLOOR', 'ZONE', 'ELEMENT'].indexOf(level),
        ...extra,
      });
      row.path = `${parent ? parent.path : ''}/${row.id}`;
      db.tables.get('project_spatial_node')!.at(-1)!.path = row.path;
      all.push(row);
      return row;
    };
    for (let b = 0; b < 2; b++) {
      const building = node(
        null,
        'BUILDING',
        `B${b + 1}`,
        `Block ${'AB'[b]}`,
        b
      );
      for (let f = 0; f < 5; f++) {
        const floor = node(
          building,
          'FLOOR',
          `L${f}`,
          f ? `Level ${f}` : 'Ground Floor',
          f,
          { level_index: f }
        );
        ['North Wing', 'South Wing'].forEach((zoneName, z) => {
          const zone = node(floor, 'ZONE', `Z${z + 1}`, zoneName, z);
          ['column', 'slab', 'wall'].forEach((element, e) =>
            node(
              zone,
              'ELEMENT',
              `${element.slice(0, 1).toUpperCase()}${e + 1}`,
              `${element[0].toUpperCase()}${element.slice(1)} ${f}${z + 1}${e + 1}`,
              e,
              { element_type: element }
            )
          );
        });
      }
    }
    nodes.set(p.id, all);
  }

  // ----- subcontracts
  const contracts = projects.flatMap((p) =>
    sample(
      [
        'Masonry Works',
        'Electrical Works',
        'Plumbing Works',
        'Structural Steel',
        'Interior Finishes',
        'Waterproofing',
        'Facade Works',
        'HVAC Installation',
      ],
      4
    ).map((work, k) => {
      const value = int(18, 160) * 1e5;
      const status = !p.started
        ? 'draft'
        : p.end < 0
          ? 'completed'
          : ['active', 'active', 'active', 'onHold', 'completed', 'terminated'][
              (p.id + k) % 6
            ];
      const done =
        status === 'completed'
          ? 100
          : status === 'draft'
            ? 0
            : Math.max(10, Math.min(90, p.progress + int(-15, 10)));
      const paid = money(value * (done / 100) * 0.8);
      const who = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      const row = db.add('sub_contract', {
        ...o,
        contract_id: `SC-${p.id}-${pad(k + 1)}`,
        contract_name: `${work}, ${p.name}`,
        work_description: `${work} for all blocks.`,
        scope_of_work: 'Supply, labour, tools, testing and making good.',
        contractor_name: `${pick(VENDOR_STEMS)} ${work.split(' ')[0]} Contractors`,
        contractor_contact_person: who,
        contractor_phone: `00000${pad(40000 + p.id * 4 - 4000 + k, 5)}`.slice(
          0,
          12
        ),
        contractor_email: `sc${p.id}.${k + 1}@contractor.sample.echno.local`,
        contractor_address: 'Industrial Estate, Kochi',
        contractor_gst: `32AAASC${pad((p.id - 1000) * 10 + k, 4)}S1Z1`,
        contractor_pan: `AAASC${pad((p.id - 1000) * 10 + k, 4)}S`,
        contractor_license: `LIC-${int(1000, 9999)}`,
        type: pick(['lumpsum', 'itemRate', 'itemRate', 'unitPrice']),
        status,
        contract_value: value,
        currency: 'INR',
        mobilization_advance: money(value * 0.1),
        retention_percentage: 5,
        total_paid: paid,
        total_due: money(value - paid),
        payment_terms: 'Within 15 days of a certified bill.',
        start_date: date(p.start + 20),
        end_date: date(p.end - 15),
        actual_completion_date:
          status === 'completed' ? date(Math.min(-5, p.end - 10)) : null,
        completion_percentage: done,
        project_id: p.id,
        project_name: p.name,
        quality_rating: done ? int(30, 50) / 10 : null,
        timeliness_rating: done ? int(28, 50) / 10 : null,
        safety_rating: done ? int(32, 50) / 10 : null,
        overall_rating: done ? int(32, 48) / 10 : null,
        insurance_provider: 'Sample General Insurance',
        insurance_policy_number: `POL-${int(100000, 999999)}`,
        insurance_expiry: date(int(-10, 300)),
        supervisor_id: pick(p.team).id,
        account_manager_id: pick(p.team).id,
        penalty_clause: '0.5% of the contract value per week, up to 5%.',
        warranty_period: '12 months',
        created_at: time(Math.min(p.start, 0) - 4),
      });
      return {
        ...row,
        id: Number(row.id),
        value,
        done,
        status,
        project: p,
        paid,
      };
    })
  );
  for (const c of contracts) {
    const p = c.project;
    const milestones = [
      'Mobilisation',
      'First fix complete',
      'Second fix complete',
      'Handover',
    ].map((name, k) => {
      const reached = c.done >= (k + 1) * 25;
      const at = Math.round(
        p.start + 20 + ((p.end - p.start - 35) * (k + 1)) / 4
      );
      const row = db.add('contract_milestone', {
        ...o,
        sub_contract_id: c.id,
        name,
        description: `${name} for this package.`,
        target_date: date(at),
        completion_date: reached ? date(Math.min(at, -2)) : null,
        payment_percentage: 25,
        amount: money(c.value / 4),
        // The web app reads milestone statuses in lower case.
        status: reached ? 'completed' : 'pending',
      });
      [
        ['Work inspected and accepted', 'INSPECTION'],
        ['Test certificates submitted', 'DOCUMENT'],
      ].forEach(([title, requirement_type], s) =>
        db.add('contract_milestone_requirement', {
          ...o,
          sub_contract_id: c.id,
          contract_milestone_id: row.id,
          title,
          requirement_type,
          mandatory: s === 0,
          due_date: date(at),
          status: reached ? 'COMPLETED' : 'PENDING',
          sort_order: s,
        })
      );
      return row;
    });
    void milestones;
    const shares = [0.3, 0.25, 0.2, 0.15, 0.1];
    const items = [
      'Preparation and setting out',
      'Main installation, lower floors',
      'Main installation, upper floors',
      'Fittings and accessories',
      'Testing and making good',
    ].map((description, k) => {
      const contract_quantity = int(100, 1200);
      const rate = money((c.value * shares[k]) / contract_quantity);
      return db.add('contract_boq_item', {
        ...o,
        sub_contract_id: c.id,
        item_code: `${k + 1}.0`,
        description,
        unit: pick(['m2', 'm', 'nos']),
        contract_quantity,
        rate,
        amount: money(contract_quantity * rate),
        sort_order: k,
      });
    });
    const rules = [
      ['RETENTION', 'Retention', 'DEDUCT', 5],
      ['TDS', 'TDS', 'DEDUCT', 2],
      ['GST', 'GST', 'ADD', 18],
    ].map(([kind, label, effect, rate], k) =>
      db.add('contract_deduction_rule', {
        ...o,
        sub_contract_id: c.id,
        kind,
        label,
        effect,
        basis: 'PERCENT',
        rate,
        enabled: true,
        sort_order: k,
      })
    );
    if (c.status === 'draft') continue;
    const bills = Math.max(1, Math.min(4, Math.floor(c.done / 25)));
    for (let n = 1; n <= bills; n++) {
      const last = n === bills && c.status !== 'completed';
      const status = last
        ? pick(['DRAFT', 'SUBMITTED', 'VERIFIED', 'CERTIFIED'])
        : 'APPROVED';
      const ended = Math.round(
        p.start + 30 + ((Math.min(-3, p.end) - p.start - 30) * n) / (bills + 1)
      );
      const portion = c.done / 100 / bills;
      const certified = status === 'CERTIFIED' || status === 'APPROVED';
      const lines = items.map((item) => {
        const quantity =
          Math.round(Number(item.contract_quantity) * portion * 100) / 100;
        return {
          item,
          quantity,
          previous: Math.round(quantity * (n - 1) * 100) / 100,
        };
      });
      const gross = money(
        lines.reduce((s, l) => s + money(l.quantity * Number(l.item.rate)), 0)
      );
      const adjustments = rules.map((rule) => ({
        rule,
        amount: money((gross * Number(rule.rate)) / 100),
      }));
      const additions = adjustments[2].amount;
      const deductions = money(adjustments[0].amount + adjustments[1].amount);
      const net = money(gross + additions - deductions);
      const payable =
        status === 'APPROVED'
          ? db.add('payable', {
              ...o,
              payable_number: `PAYB-${c.id}-${pad(n)}`,
              contactor_name: String(c.contractor_name),
              contract_type: 'SUBCONTRACTOR',
              amount_recorded: net,
              amount_paid: n < bills ? net : 0,
              project_id: p.id,
              created_by_id: dev,
              created_at: time(ended + 2),
            })
          : null;
      const step = (order: number) =>
        ['DRAFT', 'SUBMITTED', 'VERIFIED', 'CERTIFIED', 'APPROVED'].indexOf(
          status
        ) >= order;
      const bill = db.add('contract_bill', {
        ...o,
        project_id: p.id,
        sub_contract_id: c.id,
        billing_model: 'RUNNING_ACCOUNT',
        bill_number: `RA-${pad(n)}`,
        sequence_no: n,
        status,
        period_from: date(ended - 30),
        period_to: date(ended),
        contractor_reference: `INV/${c.id}/${n}`,
        location: 'All blocks',
        measurement_date: date(ended),
        measured_by: pick(p.team).name,
        gross_certified: certified ? gross : null,
        previous_certified: certified ? money(gross * (n - 1)) : null,
        additions_total: certified ? additions : null,
        deductions_total: certified ? deductions : null,
        net_payable: certified ? net : null,
        prepared_by: dev,
        submitted_by: step(1) ? dev : null,
        submitted_at: step(1) ? time(ended) : null,
        verified_by: step(2) ? p.team[0].id : null,
        verified_at: step(2) ? time(Math.min(ended + 1, 0)) : null,
        certified_by: step(3) ? p.team[1].id : null,
        certified_at: step(3) ? time(Math.min(ended + 1, 0)) : null,
        approved_by: step(4) ? p.team[2].id : null,
        approved_at: step(4) ? time(Math.min(ended + 2, 0)) : null,
        self_approved: false,
        payable_id: payable?.id ?? null,
        created_at: time(ended),
      });
      lines.forEach(({ item, quantity, previous }, k) =>
        db.add('contract_bill_line', {
          bill_id: bill.id,
          boq_item_id: item.id,
          item_code: item.item_code,
          description: item.description,
          unit: item.unit,
          contract_quantity: item.contract_quantity,
          rate: item.rate,
          previous_quantity: previous,
          claimed_quantity: quantity,
          measured_quantity: step(2) ? quantity : null,
          accepted_quantity: step(2) ? quantity : null,
          sort_order: k,
        })
      );
      if (certified)
        adjustments.forEach(({ rule, amount }, k) =>
          db.add('contract_bill_adjustment', {
            bill_id: bill.id,
            rule_id: rule.id,
            kind: rule.kind,
            label: rule.label,
            effect: rule.effect,
            basis: 'PERCENT',
            rate: rule.rate,
            amount,
            source: 'RULE',
            sort_order: k,
          })
        );
      const flow = ['DRAFT', 'SUBMITTED', 'VERIFIED', 'CERTIFIED', 'APPROVED'];
      flow.slice(0, flow.indexOf(status) + 1).forEach((to_status, k) =>
        db.add('contract_bill_event', {
          ...o,
          bill_id: bill.id,
          event_type: k ? to_status : 'CREATED',
          from_status: k ? flow[k - 1] : null,
          to_status,
          actor_user_id: k > 1 ? p.team[k - 2].id : dev,
          actor_name: k > 1 ? p.team[k - 2].name : me.name,
          created_at: time(Math.min(ended + Math.floor(k / 2), 0), 10 + k),
        })
      );
      if (payable) {
        const settled = n < bills;
        db.add('contract_bill_payment', {
          ...o,
          bill_id: bill.id,
          payable_id: payable.id,
          amount: net,
          applied_amount: settled ? net : null,
          status: settled ? 'SETTLED' : 'REQUESTED',
          provider: 'MANUAL',
          bank_reference: settled ? `UTR${int(10000000, 99999999)}` : null,
          paid_on: settled ? date(Math.min(ended + 5, 0)) : null,
          beneficiary_name: String(c.contractor_name),
          requested_by: dev,
          requested_at: time(Math.min(ended + 3, 0)),
          authorized_by: settled ? p.team[3].id : null,
          authorized_at: settled ? time(Math.min(ended + 4, 0)) : null,
          self_authorized: false,
          settled_at: settled ? time(Math.min(ended + 5, 0)) : null,
          authorized_as: settled ? 'PROJECT_AUTHORIZER' : null,
        });
      }
    }
  }

  // ----- schedule
  const leaves = new Map<number, (Row & { id: number; title: string })[]>();
  for (const p of projects) {
    const list: (Row & { id: number; title: string })[] = [];
    let previous: Row | null = null;
    const length = (p.end - p.start) / 8;
    PHASES.forEach(([title, children], k) => {
      const from = Math.round(p.start + length * k);
      const plans = children.map((child, c) => {
        const start = Math.round(from + (length / 5) * c);
        const end = Math.max(start + 1, Math.round(start + length / 4));
        const progress =
          end < -12 || p.end < 0
            ? 100
            : start < -2
              ? Math.min(
                  95,
                  Math.max(5, Math.round((-start / (end - start)) * 80))
                )
              : 0;
        return { child, start, end, progress, budget: int(3, 60) * 1e5 };
      });
      const done = Math.round(
        plans.reduce((s, x) => s + x.progress, 0) / plans.length
      );
      const spent = (x: (typeof plans)[number]) =>
        money(x.budget * (x.progress / 100) * (0.9 + random() * 0.25));
      const actual = plans.map(spent);
      const state = (progress: number) =>
        progress >= 100
          ? 'COMPLETED'
          : progress > 0
            ? p.status === 'onHold'
              ? 'ON_HOLD'
              : 'IN_PROGRESS'
            : 'NOT_STARTED';
      const phaseEnd = Math.max(...plans.map((x) => x.end));
      const phase = db.add('wbs_element', {
        ...o,
        project_id: p.id,
        wbs_code: `${k + 1}`,
        title,
        level: 1,
        sort_order: k,
        status: state(done),
        start_date: date(from),
        end_date: date(phaseEnd),
        actual_start_date: done ? date(Math.min(from + 1, -1)) : null,
        actual_end_date: done === 100 ? date(Math.min(phaseEnd, -1)) : null,
        budgeted_cost: plans.reduce((s, x) => s + x.budget, 0),
        actual_cost: money(actual.reduce((s, x) => s + x, 0)),
        progress: done,
        weight: 1,
        is_leaf: false,
        is_milestone: false,
        responsible_employee_id: pick(p.team).id,
        created_by: dev,
      });
      plans.forEach((x, c) => {
        const contract = contracts.find((y) => y.project.id === p.id);
        const row = db.add('wbs_element', {
          ...o,
          project_id: p.id,
          parent_id: phase.id,
          wbs_code: `${k + 1}.${c + 1}`,
          title: x.child,
          level: 2,
          sort_order: c,
          status: state(x.progress),
          start_date: date(x.start),
          end_date: date(x.end),
          forecast_end_date: x.progress < 100 ? date(x.end + int(0, 9)) : null,
          actual_start_date: x.progress
            ? date(Math.min(x.start + int(0, 3), -1))
            : null,
          actual_end_date:
            x.progress === 100 ? date(Math.min(x.end + int(-1, 4), -1)) : null,
          budgeted_cost: x.budget,
          actual_cost: actual[c],
          progress: x.progress,
          weight: 1,
          is_leaf: true,
          is_milestone: false,
          responsible_employee_id: pick(p.team).id,
          responsible_sub_contract_id: k === 4 ? (contract?.id ?? null) : null,
          created_by: dev,
        });
        if (previous)
          db.add('wbs_dependency', {
            ...o,
            project_id: p.id,
            predecessor_id: previous.id,
            successor_id: row.id,
            type: chance(0.8) ? 'FS' : 'SS',
            lag_days: chance(0.2) ? int(1, 4) : 0,
          });
        previous = row;
        list.push({ ...row, id: Number(row.id), title: x.child });
      });
    });
    leaves.set(p.id, list);
    for (const leaf of list.filter((l) => Number(l.progress) > 0)) {
      const begun = offsetOf(String(leaf.actual_start_date));
      const visits =
        Number(leaf.progress) === 100 ? [50, 100] : [Number(leaf.progress)];
      visits.forEach((percent, v) => {
        const finished = percent === 100;
        const at = finished
          ? offsetOf(String(leaf.actual_end_date))
          : Math.min(-1, begun + 5 + v);
        const late = finished
          ? Math.max(0, at - offsetOf(String(leaf.end_date)))
          : 0;
        const inspector = pick(p.team);
        db.add('work_progress_inspection', {
          ...o,
          project_id: p.id,
          wbs_element_id: leaf.id,
          inspection_date: date(Math.max(at, begun)),
          outcome: finished ? 'DONE' : 'PARTIAL',
          percent_complete: percent,
          actual_start_date: String(leaf.actual_start_date),
          actual_finish_date: finished ? date(at) : null,
          forecast_finish_date: finished
            ? null
            : String(leaf.forecast_end_date ?? leaf.end_date),
          planned_finish_date: String(leaf.end_date),
          delay_days: late || null,
          delay_reason: late
            ? pick(['WEATHER', 'MATERIAL', 'LABOUR', 'EQUIPMENT'])
            : null,
          delay_notes: late ? 'Work resumed after a short stop.' : null,
          spatial_node_id: pick(nodes.get(p.id)!).id,
          remarks: finished ? 'Complete and accepted.' : 'On track.',
          inspector_employee_id: inspector.id,
          recorded_by: inspector.id,
          created_at: time(Math.max(at, begun)),
        });
      });
    }
  }

  // ----- tasks and issues
  const tasks = new Map<number, (Row & { id: number })[]>();
  const issues: (Row & { id: number })[] = [];
  for (const p of projects) {
    const list: (Row & { id: number })[] = [];
    for (let i = 0; i < 34; i++) {
      const start = p.started
        ? int(Math.max(p.start, -150), Math.min(p.end - 4, 25))
        : p.start + int(0, 40);
      const end = start + int(2, 21);
      const status =
        end < -14 || p.end < 0
          ? p.end < 0 || chance(0.93)
            ? 'completed'
            : 'onGoing'
          : start > 0
            ? 'upcoming'
            : pick(['onGoing', 'onGoing', 'onGoing', 'completed', 'onHold']);
      const category_id = pick(categories);
      const row = db.add('task', {
        ...o,
        project_id: p.id,
        title: TASKS[(i + p.id * 5) % TASKS.length],
        description:
          'See the latest drawing and method statement before starting.',
        start_date: time(start, 9, 0),
        end_date: time(end, 18, 0),
        status,
        progress:
          status === 'completed'
            ? 100
            : status === 'upcoming'
              ? 0
              : int(10, 90),
        creator_id: chance(0.3) ? dev : pick(p.team).id,
        category_id,
        sub_category: subcategories.has(category_id)
          ? pick(subcategories.get(category_id)!)
          : null,
        wbs_element_id: pick(leaves.get(p.id)!).id,
        created_at: time(Math.min(start - 3, -1)),
      });
      list.push({ ...row, id: Number(row.id) });
    }
    tasks.set(p.id, list);
    for (const t of list) {
      for (const person of sample(p.team, int(1, 3)))
        db.add('task_assignees', { task_id: t.id, creator_id: person.id });
      if (t.id % 6 === 0)
        db.add('task_assignees', { task_id: t.id, creator_id: dev });
      for (const tags of sample(
        ['urgent', 'structure', 'finishes', 'mep', 'client', 'safety'],
        int(0, 2)
      ))
        db.add('task_tags', { id: t.id, tags });
    }
    if (!p.started) continue;
    for (let i = 0; i < 16; i++) {
      const [title, type] = ISSUES[(i + p.id) % ISSUES.length];
      const at = -int(1, Math.min(150, -p.start));
      const row = db.add('issue', {
        ...o,
        project_id: p.id,
        title,
        type,
        description: `${title}. Found during the site round.`,
        status:
          p.end < 0 || at < -60
            ? pick(['resolved', 'closed', 'closed'])
            : pick([
                'open',
                'inProgress',
                'pending',
                'inReview',
                'blocked',
                'reOpened',
                'resolved',
              ]),
        priority: pick(['low', 'medium', 'medium', 'high', 'critical']),
        task_id: pick(list).id,
        assigned_to: chance(0.15) ? dev : pick(p.team).id,
        created_by: pick(p.team).id,
        category_id: pick(categories),
        created_at: time(at),
        updated_at: time(Math.min(at + int(0, 6), 0)),
      });
      issues.push({ ...row, id: Number(row.id) });
      for (let k = 0; k < int(0, 4); k++) {
        db.add('issue_comments', {
          ...o,
          issue_id: row.id,
          author_id: pick(p.team).id,
          comment: pick([
            'Checked on site, photos to follow.',
            'Crew assigned for tomorrow morning.',
            'Waiting for material.',
            'Fixed. Please verify.',
            'Discussed with the consultant.',
          ]),
          is_edited: false,
          created_at: time(Math.min(at + k, 0), 11 + k),
        });
      }
    }
  }

  // ----- risks
  for (const p of projects) {
    sample(RISKS, 9).forEach(([title, category, plan], i) => {
      const P = ['very-low', 'low', 'medium', 'high', 'very-high'];
      const I = ['negligible', 'minor', 'moderate', 'major', 'catastrophic'];
      const a = int(1, 4),
        b = int(1, 4),
        ra = int(0, a),
        rb = int(0, b);
      const status =
        p.end < 0
          ? 'closed'
          : pick([
              'identified',
              'analysed',
              'response-planned',
              'mitigated',
              'closed',
              'occurred',
            ]);
      const at = p.started ? -int(10, -p.start) : -int(1, 8);
      db.add('project_risk', {
        ...o,
        project_id: p.id,
        risk_number: i + 1,
        title,
        description: `${title}. Reviewed every month.`,
        category,
        status,
        owner: pick(p.team).name,
        probability: P[a],
        impact: I[b],
        risk_score: (a + 1) * (b + 1),
        residual_probability: P[ra],
        residual_impact: I[rb],
        residual_score: (ra + 1) * (rb + 1),
        response_type: pick([
          'mitigate',
          'mitigate',
          'avoid',
          'transfer',
          'accept',
        ]),
        contingency_plan: plan,
        identified_date: date(at),
        review_date: date(int(3, 40)),
        closed_date: status === 'closed' ? date(Math.min(at + 9, 0)) : null,
        cost_impact: int(1, 40) * 1e5,
        schedule_impact_days: int(0, 30),
        created_at: time(at),
      });
    });
  }

  // ----- buying: indent, order, receipt, payable, supplier invoice, payment
  interface Move {
    at: number;
    project: number;
    store: number;
    material: number;
    type: string;
    quantity: number;
    cost?: number;
    ref: string;
    after: number;
    by: number;
    task?: number;
  }
  const moves: Move[] = [];
  const journal = (
    at: number,
    description: string,
    reference: string | null,
    source_type: string,
    source_id: string | null,
    lines: [string, number, number][]
  ) => {
    const entry = db.add('journal_entries', {
      ...o,
      entry_number: financeNumber('JE', at),
      entry_date: date(at),
      description,
      reference,
      status: 'POSTED',
      source_type,
      source_id,
      created_by: 'seed',
      created_at: time(at),
    });
    lines
      .filter(([, debit, credit]) => debit || credit)
      .forEach(([code, debit, credit], line_order) =>
        db.add('journal_entry_lines', {
          journal_entry_id: entry.id,
          account_id: account(code),
          debit: money(debit),
          credit: money(credit),
          line_order,
        })
      );
    return entry;
  };
  journal(-395, 'Opening share capital', null, 'MANUAL', null, [
    ['1120', 1.5e8, 0],
    ['3100', 0, 1.5e8],
  ]);
  const received: {
    at: number;
    project: Project;
    material: (typeof materials)[number];
    quantity: number;
    store: number;
    ref: string;
  }[] = [];
  const events: { at: number; project: Project }[] = [];
  for (const p of live)
    for (let i = 0; i < 15; i++)
      events.push({
        project: p,
        at: int(Math.max(p.start + 3, -330), Math.min(p.end - 20, -1)),
      });
  events.sort((a, b) => a.at - b.at);
  for (const { at, project: p } of events) {
    const lines = sample(materials, int(2, 5)).map((m) => ({
      m,
      quantity: Math.max(1, Math.round(m.lot * (0.5 + random()))),
    }));
    const ordered = at < -6 || chance(0.35);
    const cancelled = !ordered && chance(0.2);
    const wbs_element_id = pick(leaves.get(p.id)!).id;
    const raiser = pick(p.team);
    const indent = db.add('indent', {
      ...o,
      indent_number: calendarNumber('IND', at),
      status: 'PENDING',
      expected_on: time(at + 14, 9, 0),
      remark: 'Needed for the next work front.',
      created_by_id: raiser.id,
      project_id: p.id,
      wbs_element_id,
      created_at: time(at),
    });
    const indentRow = db.tables.get('indent')!.at(-1)!;
    const poAt = Math.min(0, at + int(1, 4));
    const po_number = ordered ? calendarNumber('PO', poAt) : null;
    const items = lines.map((l) =>
      db.add('indent_item', {
        ...o,
        indent_id: indent.id,
        material_id: l.m.id,
        requested_quantity: l.quantity,
        ordered_quantity: ordered ? l.quantity : 0,
        converted_to_purchase_order: ordered,
        linked_purchase_order_number: po_number,
        additional_specifications: 'As per approved make list.',
      })
    );
    if (!ordered) {
      indentRow.status = cancelled
        ? 'CANCELLED'
        : at < -3
          ? 'DELAYED'
          : 'PENDING';
      continue;
    }
    const vendor = pick(supplyVendors);
    const recvAt = poAt + int(3, 12);
    const kind =
      recvAt > 0
        ? pick(['DRAFT', 'APPROVED', 'SENT_TO_VENDOR'])
        : chance(0.07)
          ? 'CANCELLED'
          : chance(0.16)
            ? 'PARTIALLY_RECEIVED'
            : 'FULLY_RECEIVED';
    indentRow.status = kind === 'FULLY_RECEIVED' ? 'ON_SITE' : 'ORDERED';
    const priced = lines.map((l) => ({
      ...l,
      price: money(l.m.cost * (0.93 + random() * 0.16)),
    }));
    const received_ = priced.map((l) =>
      kind === 'FULLY_RECEIVED'
        ? l.quantity
        : kind === 'PARTIALLY_RECEIVED'
          ? Math.max(1, Math.floor(l.quantity * 0.6))
          : 0
    );
    const order = db.add('purchase_order', {
      ...o,
      po_number,
      status: kind,
      expected_delivery_date: time(poAt + 8, 18, 0),
      remarks: 'Deliver between 8 am and 5 pm.',
      total_amount: money(priced.reduce((s, l) => s + l.quantity * l.price, 0)),
      vendor_id: vendor.id,
      indent_id: indent.id,
      created_by_id: dev,
      project_id: p.id,
      wbs_element_id,
      created_at: time(poAt),
    });
    priced.forEach((l, k) =>
      db.add('purchase_order_item', {
        ...o,
        purchase_order_id: order.id,
        material_id: l.m.id,
        indent_item_id: items[k].id,
        ordered_quantity: l.quantity,
        received_quantity: received_[k],
        unit_price: l.price,
        total_price: money(l.quantity * l.price),
      })
    );
    const steps: [string, number][] = [['DRAFT', poAt]];
    if (kind !== 'DRAFT') steps.push(['APPROVED', poAt]);
    if (!['DRAFT', 'APPROVED'].includes(kind))
      steps.push(['SENT_TO_VENDOR', poAt + 1]);
    if (!['DRAFT', 'APPROVED', 'SENT_TO_VENDOR'].includes(kind))
      steps.push([kind, recvAt]);
    history('PURCHASE_ORDER', Number(order.id), steps);
    if (!received_[0]) continue;
    const store = stores.get(p.id)![chance(0.75) ? 0 : 1];
    const grn_number = calendarNumber('GRN', recvAt);
    const net = money(
      priced.reduce((s, l, k) => s + received_[k] * l.price, 0)
    );
    const tax = money(
      priced.reduce(
        (s, l, k) => s + (received_[k] * l.price * l.m.gst) / 100,
        0
      )
    );
    const gross = money(net + tax);
    const keeper = pick(by('procurement'));
    const grn = db.add('goods_received_note', {
      ...o,
      grn_number,
      received_on: time(recvAt),
      delivery_challan_number: `DC-${int(10000, 99999)}`,
      invoice_number: `V${vendor.id}/${int(1000, 9999)}`,
      invoice_amount: gross,
      employee_id: keeper.id,
      vendor_id: vendor.id,
      purchase_order_id: order.id,
      project_id: p.id,
      storage_location_id: store.id,
      over_receipt_acknowledged: false,
      created_at: time(recvAt),
    });
    priced.forEach((l, k) => {
      db.add('grn_item', {
        ...o,
        goods_received_note_id: grn.id,
        material_id: l.m.id,
        ordered_quantity: l.quantity,
        received_quantity: received_[k],
        unit_cost: l.price,
      });
      moves.push({
        at: recvAt,
        project: p.id,
        store: Number(store.id),
        material: Number(l.m.id),
        type: 'GRN',
        quantity: received_[k],
        cost: l.price,
        ref: grn_number,
        after: 0,
        by: keeper.id,
      });
      received.push({
        at: recvAt,
        project: p,
        material: l.m,
        quantity: received_[k],
        store: Number(store.id),
        ref: grn_number,
      });
    });
    const paid =
      recvAt < -35 ? gross : recvAt < -15 && chance(0.5) ? money(gross / 2) : 0;
    db.add('payable', {
      ...o,
      payable_number: `PAYB-${grn_number}`,
      contactor_name: String(vendor.vendor_name),
      contract_type: 'MATERIAL_SUPPLY',
      amount_recorded: gross,
      amount_paid: paid,
      vendor_id: vendor.id,
      goods_received_note_id: grn.id,
      created_by_id: dev,
      project_id: p.id,
      wbs_element_id,
      created_at: time(recvAt),
    });
    const due = recvAt + 30;
    const status =
      paid === gross
        ? 'PAID'
        : paid
          ? 'PARTIALLY_PAID'
          : due < 0
            ? 'OVERDUE'
            : pick(['DRAFT', 'PENDING', 'APPROVED']);
    const invoice_number = financeNumber('CINV', recvAt);
    const invoice = db.add('construction_invoices', {
      ...o,
      invoice_number,
      type: 'PURCHASE',
      status,
      payment_status:
        paid === gross ? 'PAID' : paid ? 'PARTIALLY_PAID' : 'UNPAID',
      project_id: p.id,
      vendor_id: vendor.id,
      purchase_order_id: order.id,
      goods_receipt_id: grn.id,
      issue_date: date(recvAt),
      due_date: date(due),
      payment_date: paid ? date(Math.min(recvAt + 25, 0)) : null,
      subtotal: net,
      tax_amount: tax,
      discount_amount: 0,
      total_amount: gross,
      paid_amount: paid,
      balance_amount: money(gross - paid),
      payment_terms: 'NET30',
      payment_method: 'BANK_TRANSFER',
      tax_type: 'GST',
      submitted_by: dev,
      submitted_at: status === 'DRAFT' ? null : time(recvAt),
      approved_by: ['DRAFT', 'PENDING'].includes(status) ? null : p.team[0].id,
      approved_at: ['DRAFT', 'PENDING'].includes(status)
        ? null
        : time(Math.min(recvAt + 1, 0)),
      created_at: time(recvAt),
      created_by: 'seed',
    });
    const invoiceRow = db.tables.get('construction_invoices')!.at(-1)!;
    priced.forEach((l, k) => {
      const subtotal = money(received_[k] * l.price);
      const tax_amount = money((subtotal * l.m.gst) / 100);
      db.add('construction_invoice_lines', {
        invoice_id: invoice.id,
        description: l.m.material_name,
        quantity: received_[k],
        unit: l.m.unit,
        unit_price: l.price,
        tax_rate: l.m.gst,
        tax_amount,
        discount_rate: 0,
        discount_amount: 0,
        subtotal,
        total: money(subtotal + tax_amount),
        inventory_item_id: l.m.id,
        line_order: k,
        cost_category_id: costs.get('MAT')!,
      });
    });
    if (!['DRAFT', 'PENDING'].includes(status)) {
      invoiceRow.journal_entry_id = journal(
        recvAt,
        `Supplier invoice ${invoice_number}`,
        invoice_number,
        'CONSTRUCTION_INVOICE',
        String(invoice.id),
        [
          ['5100', net, 0],
          ['1410', tax, 0],
          ['2100', 0, gross],
        ]
      ).id;
    }
    if (paid) {
      const on = Math.min(recvAt + 25, 0);
      db.add('construction_payments', {
        ...o,
        payment_number: financeNumber('CPMT', on),
        type: 'INVOICE',
        status: 'COMPLETED',
        method: pick(['NEFT', 'RTGS', 'UPI', 'CHEQUE']),
        payee_type: 'VENDOR',
        project_id: p.id,
        invoice_id: invoice.id,
        purchase_order_id: order.id,
        vendor_id: vendor.id,
        payee_name: String(vendor.vendor_name),
        amount: paid,
        currency: 'INR',
        payment_date: date(on),
        reference_number: `UTR${int(10000000, 99999999)}`,
        bank_name: 'Coastal Bank',
        verified_by: p.team[1].id,
        verified_at: time(on),
        description: `Payment for ${invoice_number}`,
        raised_by: dev,
        created_at: time(on),
        created_by: 'seed',
      });
    }
  }

  // ----- stock out: use, transfer, adjustment. Always less than was received.
  received.forEach((r, i) => {
    let left = r.quantity;
    const use = (share: number, gap: number) => {
      const at = r.at + gap;
      const quantity = Math.floor(r.quantity * share);
      if (at > 0 || quantity < 1 || quantity > left) return;
      left -= quantity;
      const task = pick(tasks.get(r.project.id)!);
      const person = pick(r.project.team);
      db.add('material_consumption', {
        ...o,
        consumption_date: time(at, 15),
        quantity,
        consumption_type: 'USED_FROM_STOCK',
        details: 'Issued to the work front.',
        material_id: r.material.id,
        created_by_id: person.id,
        project_id: r.project.id,
        storage_location_id: r.store,
        wbs_element_id: task.wbs_element_id as number,
        task_id: task.id,
        created_at: time(at, 15),
      });
      moves.push({
        at,
        project: r.project.id,
        store: r.store,
        material: Number(r.material.id),
        type: 'USE',
        quantity: -quantity,
        ref: `USE-${r.ref}`,
        after: 1,
        by: person.id,
        task: task.id,
      });
    };
    use(0.3, int(1, 8));
    use(0.25, int(9, 25));
    use(0.2, int(26, 60));
    if (i % 9 === 0 && r.at < -4) {
      const at = r.at + int(1, 4);
      const target = pick(
        live.filter((p) => p.id !== r.project.id && p.end > 0)
      );
      const quantity = Math.max(1, Math.floor(r.quantity * 0.1));
      const done = at < -6 ? 'COMPLETED' : 'PENDING';
      const to = Number(stores.get(target.id)![0].id);
      const transfer_number = calendarNumber('TRF', at);
      const sender = pick(r.project.team);
      const t = db.add('site_transfer', {
        ...o,
        transfer_number,
        issue_date: time(at),
        status: done,
        sending_person_id: sender.id,
        sending_project_id: r.project.id,
        receiving_project_id: target.id,
        sending_storage_location_id: r.store,
        receiving_storage_location_id: to,
        created_at: time(at),
      });
      db.add('site_transfer_item', {
        ...o,
        site_transfer_id: t.id,
        material_id: r.material.id,
        sent_quantity: quantity,
        received_quantity: done === 'COMPLETED' ? quantity : 0,
        line_type: 'MATERIAL',
        asset_in_transit: false,
      });
      history(
        'SITE_TRANSFER',
        Number(t.id),
        done === 'COMPLETED'
          ? [
              ['PENDING', at],
              ['COMPLETED', at + 2],
            ]
          : [['PENDING', at]]
      );
      moves.push({
        at,
        project: r.project.id,
        store: r.store,
        material: Number(r.material.id),
        type: 'TRANSFER_OUT',
        quantity: -quantity,
        ref: transfer_number,
        after: 2,
        by: sender.id,
      });
      if (done === 'COMPLETED')
        moves.push({
          at: at + 2,
          project: target.id,
          store: to,
          material: Number(r.material.id),
          type: 'TRANSFER_IN',
          quantity,
          cost: r.material.cost,
          ref: transfer_number,
          after: 0,
          by: sender.id,
        });
    }
    if (i % 13 === 0) {
      const at = Math.min(0, r.at + 6);
      const loss = Math.max(1, Math.floor(r.quantity * 0.03));
      const status =
        at < -10
          ? pick(['processed', 'processed', 'rejected'])
          : pick(['draft', 'pending', 'approved']);
      const reason = pick(['damaged', 'physical_count', 'lost', 'expired']);
      const value = money(-loss * r.material.cost);
      const decided = !['draft', 'pending'].includes(status);
      const adjustment_number = `ADJ-${date(at).slice(0, 4)}-${pad(i + 1, 4)}`;
      const a = db.add('stock_adjustment', {
        ...o,
        adjustment_number,
        type: reason === 'physical_count' ? 'recount' : 'decrease',
        status,
        location_id: r.store,
        project_id: r.project.id,
        adjustment_date: date(at),
        effective_date: date(at),
        total_adjustment_value: value,
        primary_reason: reason,
        justification: 'Found during the store check.',
        physical_count_date: date(at),
        physical_count_by: r.project.team[0].id,
        count_method: 'CYCLE_COUNT',
        submitted_by: dev,
        submitted_at: status === 'draft' ? null : time(at),
        approved_by: ['approved', 'processed'].includes(status)
          ? r.project.team[0].id
          : null,
        approved_at: ['approved', 'processed'].includes(status)
          ? time(at)
          : null,
        rejected_by: status === 'rejected' ? r.project.team[0].id : null,
        rejected_at: status === 'rejected' ? time(at) : null,
        rejection_reason:
          status === 'rejected' ? 'Count again with the store keeper.' : null,
        processed_by: status === 'processed' ? r.project.team[1].id : null,
        processed_at: status === 'processed' ? time(at) : null,
        total_variance_quantity: -loss,
        created_at: time(at),
      });
      void decided;
      db.add('stock_adjustment_line_item', {
        ...o,
        stock_adjustment_id: a.id,
        material_id: r.material.id,
        description: r.material.material_name,
        system_quantity: r.quantity,
        physical_quantity: r.quantity - loss,
        adjustment_quantity: -loss,
        unit: r.material.unit,
        unit_value: r.material.cost,
        total_adjustment_value: value,
        reason,
        location_id: r.store,
      });
      if (status === 'processed')
        moves.push({
          at,
          project: r.project.id,
          store: r.store,
          material: Number(r.material.id),
          type: 'STOCK_TAKE_LOSS',
          quantity: -loss,
          ref: adjustment_number,
          after: 3,
          by: r.project.team[1].id,
        });
    }
  });
  moves.sort((a, b) => a.at - b.at || a.after - b.after);
  const stock = new Map<string, { m: Move; quantity: number; value: number }>();
  for (const m of moves) {
    const key = `${m.project}:${m.store}:${m.material}`;
    const held = stock.get(key) ?? { m, quantity: 0, value: 0 };
    const cost = m.cost ?? money(held.value / held.quantity);
    const closing = held.quantity + m.quantity;
    if (closing < 0) throw new Error(`Stock below zero for ${key}`);
    db.add('inventory_transaction', {
      ...o,
      transaction_date: time(m.at, 10 + m.after * 2),
      opening_stock: held.quantity,
      quantity_changed: m.quantity,
      closing_stock: closing,
      transaction_type: m.type,
      reference_number: m.ref,
      material_id: m.material,
      created_by_id: m.by,
      project_id: m.project,
      storage_location_id: m.store,
      unit_cost: cost,
      task_id: m.task ?? null,
      created_at: time(m.at),
    });
    stock.set(key, {
      m,
      quantity: closing,
      value: money(closing ? held.value + m.quantity * cost : 0),
    });
  }
  const perProject = new Map<
    string,
    { project: number; material: number; quantity: number }
  >();
  for (const { m, quantity, value } of stock.values()) {
    db.add('current_stock', {
      ...o,
      material_id: m.material,
      project_id: m.project,
      storage_location_id: m.store,
      current_quantity: quantity,
      stock_value: Math.max(0, value),
    });
    const key = `${m.project}:${m.material}`;
    const sum = perProject.get(key) ?? {
      project: m.project,
      material: m.material,
      quantity: 0,
    };
    sum.quantity += quantity;
    perProject.set(key, sum);
    const def = materials.find((x) => Number(x.id) === m.material)!;
    if (chance(0.3))
      db.add('material_location_threshold', {
        ...o,
        material_id: m.material,
        storage_location_id: m.store,
        min_stock: def.min_stock,
        max_stock: def.max_stock,
        safety_stock: def.safety_stock,
        reorder_level: def.reorder_level,
        moq: def.moq,
      });
  }
  for (const s of perProject.values()) {
    const level = Number(
      materials.find((x) => Number(x.id) === s.material)!.reorder_level
    );
    if (s.quantity <= level)
      db.add('material_reorder_alert', {
        ...o,
        project_id: s.project,
        material_id: s.material,
        notified_level: level,
        notified_quantity: s.quantity,
        recipient_count: 2,
        notified_at: time(-int(0, 9)),
      });
  }

  // ----- equipment
  for (let i = 0; i < 96; i++) {
    const [name, type, category, manufacturer, fuel, price] =
      ASSETS[i % ASSETS.length];
    const p = pick(live);
    const status = pick([
      'in-use',
      'in-use',
      'in-use',
      'available',
      'available',
      'maintenance',
      'repair',
      'damaged',
      'retired',
    ]);
    const placed = status === 'in-use';
    const holder = pick(p.team);
    const bought = -int(200, 1500);
    const location = placed ? stores.get(p.id)![1] : warehouse;
    const row = db.add('asset', {
      ...o,
      asset_id: `AST-${pad(i + 1, 4)}`,
      name: `${name} #${Math.floor(i / ASSETS.length) + 1}`,
      description: `${name} for site use.`,
      type,
      category,
      status,
      asset_condition:
        status === 'damaged'
          ? 'damaged'
          : pick(['excellent', 'good', 'good', 'fair', 'poor']),
      purchase_date: date(bought),
      purchase_price: price,
      current_value: Math.round(price * Math.max(0.2, 1 + bought / 2500)),
      depreciation_rate: 15,
      assigned_to: placed ? holder.name : null,
      assigned_to_id: placed ? holder.id : null,
      assigned_project: placed ? p.name : null,
      assigned_project_id: placed ? p.id : null,
      manufacturer,
      model: `${manufacturer.slice(0, 2).toUpperCase()}-${int(100, 900)}`,
      serial_number: `SN${int(1000000, 9999999)}`,
      registration_number: type === 'vehicle' ? `SAMPLE ${pad(i, 4)}` : null,
      warranty_expiry: date(int(-200, 500)),
      last_maintenance_date: date(-int(5, 120)),
      next_maintenance_date: date(int(-8, 90)),
      insurance_expiry: date(int(-20, 300)),
      maintenance_schedule: pick([
        'Monthly',
        'Every 3 months',
        'Every 250 hours',
      ]),
      usage_hours: int(100, 6000),
      max_usage_hours: 10000,
      fuel_type: fuel,
      insurance_provider: 'Sample General Insurance',
      policy_number: `AP-${int(10000, 99999)}`,
      vendor_id: pick(vendors).id,
      location_id: location.id,
      created_at: time(-380 + (i % 90)),
    });
    db.add('asset_movement', {
      ...o,
      asset_id: row.id,
      movement_type: 'REGISTRATION',
      to_location_id: warehouse.id,
      to_location_name: 'Central Warehouse',
      moved_at: time(-380 + (i % 90)),
      moved_by: dev,
      reason: 'Added to the register',
    });
    if (placed)
      db.add('asset_movement', {
        ...o,
        asset_id: row.id,
        movement_type: 'TRANSFER',
        from_location_id: warehouse.id,
        from_location_name: 'Central Warehouse',
        to_location_id: location.id,
        to_location_name: String(location.location_name),
        to_project_id: p.id,
        to_project_name: p.name,
        to_assigned_to_id: holder.id,
        to_assigned_to: holder.name,
        moved_at: time(-int(5, 100)),
        moved_by: dev,
        reason: 'Needed on site',
      });
  }

  // ----- labour
  for (let i = 0; i < 190; i++) {
    const p = pick(live);
    const daily_rate = int(65, 145) * 10;
    db.add('labour', {
      ...o,
      labour_id: `LAB-${pad(i + 1, 4)}`,
      full_name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone_number: `00002${pad(i + 1, 5)}`,
      email: `labour${i + 1}@sample.echno.local`,
      address: 'Workers camp, Kochi',
      emergency_contact_name: pick(FIRST_NAMES),
      emergency_contact_number: `00003${pad(i + 1, 5)}`,
      specialization: pick(TRADES),
      employment_type: pick([
        'DAILY_WAGE',
        'DAILY_WAGE',
        'MONTHLY',
        'CONTRACT',
        'PIECE_RATE',
      ]),
      skill_level: pick([
        'SKILLED',
        'SEMI_SKILLED',
        'HIGHLY_SKILLED',
        'UNSKILLED',
      ]),
      status: pick([
        'ACTIVE',
        'ACTIVE',
        'ACTIVE',
        'ACTIVE',
        'ON_LEAVE',
        'INACTIVE',
      ]),
      joining_date: date(-int(10, 380)),
      project_id: p.id,
      daily_rate,
      over_time_rate: money(daily_rate / 4),
      bank_account_number: `8880000${pad(i + 1, 5)}`,
      bank_name: 'Unity Co-operative Bank',
      ifsc_code: 'TEST0000003',
    });
  }

  // ----- leave
  const workday = (offset: number) =>
    weekday(offset) !== 0 && !holidays.has(date(offset));
  const onLeave = new Map<string, { id: number; code: string }>();
  const lastYear = year - 1;
  const yearStart = offsetOf(`${lastYear}-01-01`),
    yearEnd = offsetOf(`${lastYear}-12-31`);
  const usual = policies.filter((p) => ['CL', 'SL', 'EL'].includes(p.code));
  const approvedDays = new Map<
    string,
    { used: number; requests: { id: number; days: number; at: number }[] }
  >();
  for (const person of [me, ...staff]) {
    for (let n = 0; n < int(2, 5); n++) {
      const policy = pick(usual);
      const begin = int(Math.max(yearStart, -300), 45);
      const days = int(1, 3);
      const range = Array.from({ length: days }, (_, k) => begin + k);
      if (range.some((d) => onLeave.has(`${person.id}:${d}`))) continue;
      const status =
        begin > 0
          ? pick(['PENDING_APPROVAL', 'PENDING_APPROVAL', 'APPROVED'])
          : pick([
              'APPROVED',
              'APPROVED',
              'APPROVED',
              'APPROVED',
              'REJECTED',
              'CANCELLED',
              'WITHDRAWN',
            ]);
      const asked = Math.min(begin - int(1, 8), 0);
      const manager = person.id === FIRST_ID ? dev : FIRST_ID;
      const request = db.add('leave_request', {
        ...o,
        request_number: calendarNumber('LR', asked),
        employee_id: person.id,
        leave_policy_id: policy.id,
        start_date: date(begin),
        start_half_day_type: 'FULL_DAY',
        end_date: date(begin + days - 1),
        end_half_day_type: 'FULL_DAY',
        total_days: days,
        reason: pick([
          'Family function',
          'Fever and rest',
          'Travel to home town',
          'Personal work',
          'Medical check-up',
        ]),
        status,
        current_approver_id:
          status === 'PENDING_APPROVAL' ? (chance(0.4) ? dev : manager) : null,
        current_approval_level: 1,
        max_approval_level: 1,
        handover_to_id: pick(staff).id,
        handover_notes: 'Daily report and open tasks.',
        cancelled_at: status === 'CANCELLED' ? time(asked) : null,
        cancellation_reason: status === 'CANCELLED' ? 'Plans changed.' : null,
        deduction_rule: 'CHARGE_ALL_DAYS',
        created_at: time(asked),
      });
      const decided = ['APPROVED', 'REJECTED'].includes(status);
      if (decided || status === 'PENDING_APPROVAL')
        db.add('leave_approval', {
          ...o,
          leave_request_id: request.id,
          approver_id: (request.current_approver_id as number) ?? manager,
          approval_level: 1,
          action: decided ? status : 'PENDING',
          comments:
            status === 'REJECTED' ? 'Site pour planned on these days.' : null,
          action_at: decided ? time(Math.min(asked + 1, 0)) : null,
          created_at: time(asked),
        });
      if (status !== 'APPROVED') continue;
      for (const d of range) {
        onLeave.set(`${person.id}:${d}`, {
          id: Number(request.id),
          code: policy.code,
        });
        db.add('leave_calendar', {
          ...o,
          employee_id: person.id,
          leave_request_id: request.id,
          leave_date: date(d),
          day_type: 'FULL_DAY',
          leave_type_code: policy.code,
          leave_type_name: policy.name,
          employee_name: person.name,
          department: person.department,
        });
      }
      if (begin + days - 1 > yearEnd) continue;
      const key = `${person.id}:${policy.id}`;
      const tally = approvedDays.get(key) ?? { used: 0, requests: [] };
      tally.used += days;
      tally.requests.push({
        id: Number(request.id),
        days,
        at: Math.min(begin, 0),
      });
      approvedDays.set(key, tally);
    }
  }
  for (const person of [me, ...staff]) {
    for (const policy of usual) {
      // The local user's own balances belong to the app; leave any it has made.
      if (
        person.id === dev &&
        exists(
          `SELECT count(*) FROM leave_balance WHERE employee_id = ${dev} AND leave_policy_id = ${policy.id} AND year = ${lastYear};`
        )
      )
        continue;
      const tally = approvedDays.get(`${person.id}:${policy.id}`) ?? {
        used: 0,
        requests: [],
      };
      const balance = db.add('leave_balance', {
        ...o,
        employee_id: person.id,
        leave_policy_id: policy.id,
        year: lastYear,
        opening_balance: 0,
        accrued: policy.quota,
        used: tally.used,
        pending: 0,
        carry_forward_from_previous: 0,
        last_calculated_at: time(-1),
        last_calculation_month: 12,
      });
      let running = 0;
      const ledger = [
        ...Array.from({ length: 12 }, (_, month) => ({
          at: offsetOf(`${lastYear}-${pad(month + 1)}-01`),
          days: policy.quota / 12,
          month: month + 1,
          request: null as number | null,
        })),
        ...tally.requests.map((r) => ({
          at: r.at,
          days: -r.days,
          month: 0,
          request: r.id as number | null,
        })),
      ].sort((a, b) => a.at - b.at);
      for (const entry of ledger) {
        const before = running;
        running = money(running + entry.days);
        db.add('leave_transaction', {
          ...o,
          employee_id: person.id,
          leave_balance_id: balance.id,
          leave_request_id: entry.request,
          transaction_type: entry.request ? 'DEDUCTION' : 'ACCRUAL',
          days: Math.abs(entry.days),
          balance_before: before,
          balance_after: running,
          transaction_date: date(entry.at),
          reference_month: entry.month || null,
          reference_year: lastYear,
          description: entry.request ? 'Approved leave' : 'Monthly accrual',
          created_by_id: dev,
        });
      }
    }
  }

  // ----- attendance for the last ten weeks
  for (const person of [me, ...staff]) {
    const home =
      live.filter(
        (p) => p.end > 0 && (person === me || p.team.includes(person))
      )[0] ?? live[0];
    const general = person === me ? shifts[0] : shifts[0];
    for (let d = -70; d <= 0; d++) {
      if (!workday(d) || (person === me && d === 0)) continue;
      const leave = onLeave.get(`${person.id}:${d}`);
      const roll = random();
      const late = roll < 0.1,
        absent = roll > 0.96,
        half = roll > 0.93 && !absent,
        extra = roll > 0.8 && roll <= 0.93;
      const inMinute = late ? 9 * 60 + int(20, 70) : 8 * 60 + int(42, 72);
      const outMinute = half
        ? 13 * 60 + 5
        : extra
          ? 19 * 60 + int(10, 90)
          : 18 * 60 + int(0, 25);
      const morning = 13 * 60 - inMinute,
        afternoon = half ? 0 : outMinute - 14 * 60;
      const present = !leave && !absent;
      const today = d === 0;
      const status = leave
        ? 'LEAVE'
        : absent
          ? 'ABSENT'
          : half
            ? 'HALF_DAY'
            : late
              ? 'LATE'
              : extra
                ? 'OVERTIME'
                : 'PRESENT';
      const record = db.add('attendance', {
        ...o,
        employee_id: person.id,
        employee_name: person.name,
        attendance_date: date(d),
        project_id: home.id,
        project_name: home.name,
        status: today && present ? (late ? 'LATE' : 'PRESENT') : status,
        shift_timing_id: general.id,
        total_work_minutes: present && !today ? morning + afternoon : 0,
        morning_session_minutes: present && !today ? morning : 0,
        afternoon_session_minutes: present && !today ? afternoon : 0,
        overtime_minutes:
          present && extra && !today
            ? Math.max(0, morning + afternoon - 540)
            : 0,
        break_duration_minutes: present && !half && !today ? 60 : 0,
        is_late_arrival: present && late,
        is_early_checkout: present && half && !today,
        is_overtime: present && extra && !today,
        leave_id: leave?.id ?? null,
        leave_type: leave?.code ?? null,
        approval_status: d < -5 ? 'APPROVED' : 'PENDING',
        approved_by: d < -5 ? people[0].name : null,
        approved_by_id: d < -5 ? FIRST_ID : null,
        approved_at: d < -5 ? time(d + 1) : null,
        requires_geofence_approval: false,
        created_at: time(d, 9, 0),
        updated_at: time(d, 18, 30),
      });
      if (present) {
        const punches: [string, number][] = [['MORNING_CLOCK_IN', inMinute]];
        if (!today) punches.push(['LUNCH_BREAK_START', 13 * 60]);
        if (!today && !half)
          punches.push(
            ['LUNCH_BREAK_END', 14 * 60],
            ['EVENING_CLOCK_OUT', outMinute]
          );
        for (const [event_type, minute] of punches)
          db.add('clock_event', {
            ...o,
            attendance_id: record.id,
            event_type,
            event_timestamp: time(d, Math.floor(minute / 60), minute % 60),
            latitude: Number(home.latitude) + (random() - 0.5) / 1000,
            longitude: Number(home.longitude) + (random() - 0.5) / 1000,
            gps_accuracy: int(4, 20),
            project_id: home.id,
            project_name: home.name,
            device_platform: pick(['android', 'ios']),
            is_within_geofence: true,
            distance_from_project: int(3, 110),
            is_regularized: false,
            geofence_radius_meters: 250,
            created_at: time(d, Math.floor(minute / 60), minute % 60),
          });
        if (chance(0.04)) {
          const begin = 15;
          db.add('movement_record', {
            ...o,
            attendance_id: record.id,
            employee_id: person.id,
            employee_name: person.name,
            movement_type: pick([
              'SITE_TRAVEL',
              'CLIENT_MEETING',
              'VENDOR_MEETING',
              'MATERIAL_PROCUREMENT',
              'INSPECTION',
            ]),
            from_location: home.name,
            to_location: pick(projects).name,
            start_time: time(d, begin, 0),
            end_time: time(d, begin + 1, 30),
            duration_minutes: 90,
            distance_km: int(3, 48),
            purpose: 'Coordination visit',
            is_verified: d < -5,
            verified_by: d < -5 ? people[0].name : null,
            verified_by_id: d < -5 ? FIRST_ID : null,
            verified_at: d < -5 ? time(d + 1) : null,
          });
        }
      }
      if (absent && chance(0.6)) {
        const state = d < -10 ? pick(['APPROVED', 'REJECTED']) : 'PENDING';
        db.add('attendance_regularization', {
          ...o,
          attendance_id: record.id,
          reason: 'Phone battery was flat, I was on site.',
          requested_by: person.name,
          requested_by_id: person.id,
          requested_by_user_id: person.id,
          requested_at: time(Math.min(d + 1, 0)),
          status: state,
          approved_by: state === 'PENDING' ? null : people[0].name,
          approved_by_id: state === 'PENDING' ? null : FIRST_ID,
          approved_at: state === 'PENDING' ? null : time(d + 2),
          rejection_reason:
            state === 'REJECTED' ? 'No site record for the day.' : null,
          missing_events: '["MORNING_CLOCK_IN","EVENING_CLOCK_OUT"]',
        });
      }
    }
  }

  // ----- customer billing
  for (const p of live) {
    const customer = customers.find((c) => c.id === p.customer_id)!;
    for (let i = 0; i < 7; i++) {
      const at =
        Math.round(p.start + ((Math.min(p.end, 0) - p.start) * (i + 1)) / 7) -
        1;
      const due = at + 30;
      const amounts = [int(20, 90) * 1e5, int(5, 30) * 1e5];
      const subtotal = amounts[0] + amounts[1];
      const tax = money(subtotal * 0.18),
        all = money(subtotal + tax);
      const paid =
        due < -20 ? all : due < 5 && chance(0.6) ? money(all / 2) : 0;
      const status =
        paid === all
          ? 'PAID'
          : paid
            ? 'PARTIALLY_PAID'
            : at > -4
              ? 'DRAFT'
              : 'ISSUED';
      const invoice_number = financeNumber('INV', at);
      const invoice = db.add('invoices', {
        ...o,
        invoice_number,
        customer_id: customer.id,
        invoice_date: date(at),
        due_date: date(due),
        status,
        subtotal,
        tax_total: tax,
        total: all,
        amount_paid: paid,
        notes: `${p.name}, stage ${i + 1}`,
        created_at: time(at),
        created_by: 'seed',
      });
      const invoiceRow = db.tables.get('invoices')!.at(-1)!;
      ['Civil works completed', 'Services and finishes'].forEach(
        (description, k) => {
          const line = money(amounts[k] * 0.18);
          db.add('invoice_lines', {
            invoice_id: invoice.id,
            description: `${description}, stage ${i + 1}`,
            quantity: 1,
            unit_price: amounts[k],
            line_subtotal: amounts[k],
            tax_rate: 18,
            tax_amount: line,
            line_total: money(amounts[k] + line),
            revenue_account_id: account('4100'),
            line_order: k,
          });
        }
      );
      if (status !== 'DRAFT')
        invoiceRow.journal_entry_id = journal(
          at,
          `Invoice ${invoice_number}`,
          invoice_number,
          'INVOICE',
          String(invoice.id),
          [
            ['1200', all, 0],
            ['4100', 0, subtotal],
            ['2210', 0, tax],
          ]
        ).id;
      if (!paid) continue;
      const on = Math.min(at + int(18, 34), 0);
      const payment_number = financeNumber('PAY', on);
      const entry = journal(
        on,
        `Payment ${payment_number}`,
        payment_number,
        'PAYMENT',
        null,
        [
          ['1120', paid, 0],
          ['1200', 0, paid],
        ]
      );
      const payment = db.add('payments', {
        ...o,
        payment_number,
        customer_id: customer.id,
        payment_date: date(on),
        amount: paid,
        external_reference: `UTR${int(10000000, 99999999)}`,
        idempotency_key: `seed-${payment_number}`,
        journal_entry_id: entry.id,
        company_bank_account_id: pick(banks).id,
        created_at: time(on),
        created_by: 'seed',
      });
      db.add('payment_allocations', {
        payment_id: payment.id,
        invoice_id: invoice.id,
        allocated_amount: paid,
      });
      db.add('receipts', {
        ...o,
        receipt_number: financeNumber('RCP', on),
        type: 'payment',
        status: 'issued',
        amount: paid,
        currency: 'INR',
        receipt_date: date(on),
        payment_method: 'bank_transfer',
        reference_number: payment_number,
        received_from: String(customer.name),
        received_from_address: 'Kochi',
        tax_amount: money(paid - paid / 1.18),
        tax_rate: 18,
        tax_type: 'GST',
        description: `Received for ${invoice_number}`,
        issued_by: dev,
        project_id: p.id,
        customer_id: customer.id,
        created_at: time(on),
      });
    }
  }
  for (let i = 0; i < 260; i++) {
    const p = pick(live);
    const at = -int(0, 300);
    const category = pick([
      'materials',
      'labour',
      'equipment',
      'transport',
      'utilities',
      'rent',
      'maintenance',
      'office',
      'travel',
      'miscellaneous',
    ]);
    db.add('expenses', {
      ...o,
      expense_number: financeNumber('EXP', at),
      type: pick(['direct', 'direct', 'indirect', 'operational']),
      category,
      status:
        at < -30
          ? pick(['paid', 'reimbursed', 'approved', 'rejected'])
          : pick(['draft', 'pending', 'pending', 'approved']),
      description: `${category[0].toUpperCase()}${category.slice(1)} for ${p.name}`,
      amount: int(6, 900) * 100,
      currency: 'INR',
      expense_date: date(at),
      payment_method: pick(['cash', 'upi', 'card', 'bank_transfer']),
      project_id: p.id,
      employee_id: anyone().id,
      vendor_id: chance(0.3) ? pick(vendors).id : null,
      created_at: time(at),
    });
  }

  // ----- inspections
  const hasTemplates = new Set(
    mode === '--remove'
      ? []
      : sql(
          `SELECT trade_id FROM checklist_templates WHERE organization_id = ${org};`
        ).map(([t]) => t)
  );
  for (const [code, trade_id] of trades) {
    if (hasTemplates.has(trade_id)) continue;
    const title = code.replaceAll('-', ' ');
    const template = db.add('checklist_templates', {
      ...o,
      trade_id,
      name: `${title[0].toUpperCase()}${title.slice(1)} checklist`,
      description: 'Standard site checklist.',
      active: true,
      version: 0,
    });
    CHECKS.forEach(
      ([category, check_point, expected_value, priority], line_order) =>
        db.add('checklist_template_items', {
          template_id: template.id,
          category,
          check_point,
          expected_value,
          acceptance_criterion: expected_value,
          photos_required: line_order > 2,
          priority,
          line_order,
        })
    );
  }
  const tradeList = [...trades];
  const event = (
    p: Project,
    inspection_id: string,
    subject_type: string,
    subject_id: string,
    event_type: string,
    at: number,
    who = me,
    note: string | null = null
  ) =>
    db.add('inspection_events', {
      ...o,
      project_id: p.id,
      inspection_id,
      subject_type,
      subject_id,
      event_type,
      actor_type: 'USER',
      actor_id: String(who.id),
      occurred_at: time(Math.min(at, 0)),
      note,
      created_at: time(Math.min(at, 0)),
    });
  for (const p of live) {
    for (let i = 0; i < 18; i++) {
      const at =
        p.end < 0
          ? int(p.start + 10, p.end)
          : int(Math.max(p.start + 5, -150), 20);
      const [trade, trade_id] = pick(tradeList);
      const inspector = pick(p.team);
      const type = pick([
        'QUALITY',
        'QUALITY',
        'SAFETY',
        'STRUCTURAL',
        'ELECTRICAL',
        'PLUMBING',
        'FINISHING',
        'PROGRESS',
      ]);
      const outcome =
        at > 0
          ? 'SCHEDULED'
          : at > -3
            ? 'IN_PROGRESS'
            : pick([
                'PASSED',
                'PASSED',
                'PASSED',
                'PASSED_WITH_REMARKS',
                'FAILED',
                'CANCELLED',
              ]);
      const finished = ['PASSED', 'PASSED_WITH_REMARKS', 'FAILED'].includes(
        outcome
      );
      const fails =
        outcome === 'FAILED' ? 3 : outcome === 'PASSED_WITH_REMARKS' ? 1 : 0;
      const spot = pick(nodes.get(p.id)!);
      const row = db.add('inspections', {
        ...o,
        inspection_number: financeNumber('INSP', Math.min(at, 0)),
        title: `${trade[0].toUpperCase()}${trade.slice(1).replaceAll('-', ' ')}, ${spot.name}`,
        type,
        category: type === 'SAFETY' ? 'SAFETY' : 'QA_QC',
        status: outcome,
        result: finished ? outcome : 'PENDING',
        project_id: p.id,
        location: String(spot.name),
        area_inspected: 'Full work front',
        drawing_reference: `DRG-${int(100, 999)}-R${int(0, 4)}`,
        scheduled_date: date(at),
        scheduled_time: '10:00',
        actual_start_time: finished ? time(at, 10, 5) : null,
        actual_end_time: finished ? time(at, 11, 10) : null,
        duration: finished ? 65 : null,
        inspector_id: inspector.id,
        client_representative: 'Client site engineer',
        weather_conditions: pick(['Clear', 'Cloudy', 'Light rain']),
        temperature: `${int(25, 34)}°C`,
        total_check_points: CHECKS.length,
        passed_check_points: finished ? CHECKS.length - fails : 0,
        failed_check_points: fails,
        defects_found: fails,
        origin: 'MANUAL',
        risk_level: pick(['LOW', 'MEDIUM', 'HIGH']),
        spatial_node_id: spot.id,
        trade_id,
        created_at: time(Math.min(at - 4, 0)),
      });
      const id = String(row.id);
      event(p, id, 'INSPECTION', id, 'inspection.created', at - 4);
      for (const person of sample(p.team, 2))
        db.add('inspection_attendees', {
          inspection_id: id,
          attendee: person.name,
        });
      CHECKS.forEach(
        ([category, check_point, expected_value, priority], line_order) =>
          db.add('inspection_check_items', {
            inspection_id: id,
            category,
            check_point,
            expected_value,
            acceptance_criterion: expected_value,
            status: finished
              ? line_order >= CHECKS.length - fails
                ? 'FAILED'
                : 'PASSED'
              : 'PENDING',
            remarks:
              finished && line_order >= CHECKS.length - fails
                ? 'Does not meet the requirement.'
                : null,
            photos_required: false,
            priority,
            line_order,
            spatial_node_id: spot.id,
          })
      );
      if (finished)
        event(
          p,
          id,
          'INSPECTION',
          id,
          'inspection.result.recorded',
          at,
          inspector,
          outcome
        );
      sample(DEFECTS, fails).forEach(
        ([description, corrective_action, severity], line_order) => {
          const fixed = at < -25;
          const defect = db.add('inspection_defects', {
            inspection_id: id,
            category: trade.replaceAll('-', ' '),
            description,
            severity,
            location: String(spot.name),
            corrective_action,
            responsible_party: pick(p.team).name,
            target_date: date(at + 10),
            status: fixed
              ? pick(['RESOLVED', 'VERIFIED'])
              : pick(['OPEN', 'IN_PROGRESS']),
            resolved_date: fixed ? date(at + 9) : null,
            line_order,
            spatial_node_id: spot.id,
          });
          event(
            p,
            id,
            'DEFECT',
            String(defect.id),
            'defect.created',
            at,
            inspector
          );
          if (severity === 'MINOR') return;
          const status = fixed
            ? pick(['CLOSED', 'CLOSED', 'VERIFIED'])
            : pick(['OPEN', 'ASSIGNED', 'CORRECTIVE_ACTION_COMPLETE']);
          const acted = [
            'CLOSED',
            'VERIFIED',
            'CORRECTIVE_ACTION_COMPLETE',
          ].includes(status);
          const verified = ['CLOSED', 'VERIFIED'].includes(status);
          const ncr = db.add('ncrs', {
            ...o,
            ncr_number: financeNumber('NCR', at),
            type: type === 'SAFETY' ? 'SAFETY' : 'QUALITY',
            inspection_id: id,
            defect_id: defect.id,
            title: description,
            description: `${description} at ${spot.name}.`,
            severity,
            status,
            site_engineer_id: status === 'OPEN' ? null : pick(p.team).id,
            target_date: date(at + 10),
            raised_by_id: inspector.id,
            closed_by_id: status === 'CLOSED' ? inspector.id : null,
            corrective_action_remarks: acted ? corrective_action : null,
            verification_remarks: verified
              ? 'Checked on site and accepted.'
              : null,
            corrective_action_completed_at: acted
              ? time(Math.min(at + 7, 0))
              : null,
            verified_at: verified ? time(at + 9) : null,
            verified_by_id: verified ? inspector.id : null,
            closed_at: status === 'CLOSED' ? time(at + 10) : null,
            created_at: time(at),
          });
          event(p, id, 'NCR', String(ncr.id), 'ncr.created', at, inspector);
          if (!verified) return;
          const number_ = financeNumber('INSP', at + 9);
          const recheck = db.add('inspections', {
            ...o,
            inspection_number: number_,
            title: `Recheck: ${description}`.slice(0, 200),
            type,
            category: 'QA_QC',
            status: 'PASSED',
            result: 'PASSED',
            project_id: p.id,
            location: String(spot.name),
            scheduled_date: date(at + 9),
            scheduled_time: '15:00',
            actual_start_time: time(at + 9, 15, 0),
            actual_end_time: time(at + 9, 15, 30),
            duration: 30,
            inspector_id: inspector.id,
            total_check_points: 1,
            passed_check_points: 1,
            failed_check_points: 0,
            defects_found: 0,
            origin: 'MANUAL',
            spatial_node_id: spot.id,
            trade_id,
            created_at: time(at + 7),
          });
          db.add('inspection_check_items', {
            inspection_id: recheck.id,
            category: 'Recheck',
            check_point: corrective_action,
            status: 'PASSED',
            photos_required: false,
            priority: 'high',
            line_order: 0,
            spatial_node_id: spot.id,
          });
          db.add('inspection_reinspections', {
            ...o,
            project_id: p.id,
            ncr_id: ncr.id,
            original_inspection_id: id,
            reinspection_inspection_id: recheck.id,
            sequence: 1,
            requested_by_id: inspector.id,
            requested_at: time(at + 7),
            assigned_inspector_id: inspector.id,
            target_date: date(at + 9),
            outcome: 'PASSED',
            outcome_by_id: inspector.id,
            outcome_at: time(at + 9),
            remarks: 'Repair accepted.',
          });
        }
      );
    }
    for (let i = 0; i < 12; i++) {
      const at = -int(0, Math.min(90, -p.start - 1));
      const [title, , severity] = pick(DEFECTS);
      const reporter = pick(p.team);
      const review =
        at > -12 ? 'PENDING' : pick(['ACCEPTED', 'REJECTED', 'MODIFIED']);
      const source = pick(['HUMAN', 'HUMAN', 'DRONE', 'FIXED_CAMERA']);
      const row = db.add('inspection_observations', {
        ...o,
        project_id: p.id,
        spatial_node_id: pick(nodes.get(p.id)!).id,
        location_note: 'Near the north stair',
        source,
        confidence: source === 'HUMAN' ? null : int(60, 97) / 100,
        model_name: source === 'HUMAN' ? null : 'site-defect',
        model_version: source === 'HUMAN' ? null : '1.2',
        observed_at: time(at),
        reported_by_id: reporter.id,
        title,
        description: `${title}. Seen during the daily round.`,
        category: 'Site round',
        suggested_severity: severity,
        review_status: review,
        reviewed_by_id: review === 'PENDING' ? null : dev,
        reviewed_at: review === 'PENDING' ? null : time(Math.min(at + 1, 0)),
        reject_reason: review === 'REJECTED' ? 'DUPLICATE' : null,
        outcome_kind: 'NONE',
        created_at: time(at),
      });
      db.add('inspection_events', {
        ...o,
        project_id: p.id,
        subject_type: 'OBSERVATION',
        subject_id: row.id,
        event_type: 'observation.created',
        actor_type: source === 'HUMAN' ? 'USER' : 'DEVICE',
        actor_id: String(reporter.id),
        occurred_at: time(at),
        created_at: time(at),
      });
    }
    for (let i = 0; i < 14; i++) {
      const at = p.end < 0 ? int(p.start + 5, p.end) : 3 - i * 5;
      const talk = db.add('toolbox_talk', {
        ...o,
        project_id: p.id,
        topic: TALKS[(i + p.id) % TALKS.length],
        talk_date: date(at),
        talk_time: '08:00',
        conductor_employee_id: pick(p.team).id,
        notes: 'Key points explained and questions answered.',
        status: at < 0 ? 'RECORDED' : 'DRAFT',
        recorded_at: at < 0 ? time(at, 8, 30) : null,
        created_at: time(Math.min(at, 0), 7),
        created_by: dev,
        updated_by: dev,
      });
      for (const person of sample(p.team, int(7, 14)))
        db.add('toolbox_talk_attendee', {
          talk_id: talk.id,
          employee_id: person.id,
        });
    }
  }

  // ----- chat and notifications
  const room = (
    row: Row,
    members: { id: number }[],
    count: number,
    mentions: Project | null
  ) => {
    const r = db.add('chat_rooms', {
      ...o,
      is_archived: false,
      created_at: time(-60),
      updated_at: time(0, 9, 0),
      ...row,
    });
    members.forEach((m, k) =>
      db.add('chat_participants', {
        ...o,
        room_id: r.id,
        employee_id: m.id,
        role: k ? 'member' : 'admin',
        last_read_at: time(k ? 0 : -2, 9, 0),
        joined_at: time(-60),
      })
    );
    for (let i = 0; i < count; i++) {
      const at = Math.round(-20 + (20 * i) / count);
      const sender = pick(members);
      const text = CHAT_LINES[(i + Number(r.id)) % CHAT_LINES.length];
      const message = db.add('chat_messages', {
        ...o,
        room_id: r.id,
        sender_id: sender.id,
        content: text,
        is_edited: false,
        is_deleted: false,
        created_at: time(at - 1, 8 + (i % 10), i % 60),
        updated_at: time(at - 1, 8 + (i % 10), i % 60),
      });
      if (chance(0.2))
        db.add('chat_reactions', {
          ...o,
          message_id: message.id,
          employee_id: pick(members).id,
          emoji: pick(['👍', '✅', '🙏']),
          created_at: time(at - 1, 19),
        });
      if (mentions && i % 9 === 4) {
        const task = pick(tasks.get(mentions.id)!);
        db.add('chat_message_entity_mentions', {
          message_id: message.id,
          entity_type: 'task',
          entity_id: task.id,
          label: String(task.title),
        });
        db.add('chat_message_mentions', {
          message_id: message.id,
          employee_id: pick(members).id,
        });
      }
    }
  };
  for (const p of projects)
    room(
      {
        type: 'group',
        name: p.name,
        description: `Site group for ${p.name}`,
        project_id: p.id,
      },
      [me, ...p.team],
      26,
      p
    );
  for (const person of staff.slice(1, 11))
    room({ type: 'direct' }, [me, person], 14, null);
  const leaveRows = db.tables.get('leave_request')!;
  for (let i = 0; i < 90; i++) {
    const at = -Math.floor(i / 4);
    const request = leaveRows[i % leaveRows.length];
    const stockNote = i % 3 === 0;
    const material = pick(materials);
    db.add('notification', {
      ...o,
      recipient_id: i < 36 ? dev : anyone().id,
      notification_type: stockNote
        ? 'MATERIAL_LOW_STOCK'
        : pick(['LEAVE_PENDING_APPROVAL', 'LEAVE_APPROVED', 'LEAVE_REMINDER']),
      title: stockNote
        ? `Low stock: ${material.material_name}`
        : 'Leave update',
      message: stockNote
        ? `${material.material_name} is at or below its reorder level.`
        : `Leave request ${request.request_number} has an update.`,
      entity_type: stockNote ? 'MATERIAL' : 'LEAVE_REQUEST',
      entity_id: Number(stockNote ? material.id : request.id),
      is_read: at < -4,
      read_at: at < -4 ? time(at, 18) : null,
      created_at: time(at, 8 + (i % 9)),
    });
  }

  // ----- reversal requests on orders
  const orders = db.tables
    .get('purchase_order')!
    .filter(
      (x) => x.status === 'SENT_TO_VENDOR' || x.status === 'FULLY_RECEIVED'
    );
  orders.slice(-8).forEach((order, i) => {
    const status = i < 4 ? 'PENDING' : pick(['REJECTED', 'CANCELLED']);
    db.add('document_reversal', {
      ...o,
      document_type: 'PURCHASE_ORDER',
      document_id: order.id,
      document_number: order.po_number,
      status,
      reason: 'Ordered with the wrong delivery site.',
      requested_by: pick(staff).id,
      requested_at: time(-int(1, 4)),
      decided_by: status === 'PENDING' ? null : dev,
      decided_at: status === 'PENDING' ? null : time(0, 9),
      decision_note:
        status === 'REJECTED' ? 'Goods are needed at this site.' : null,
    });
  });
}
