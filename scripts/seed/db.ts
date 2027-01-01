/**
 * Database side of the sample-data seeder: reaches the local CockroachDB
 * container, collects rows, and writes them in one transaction.
 */
import { spawnSync } from 'node:child_process';

const CONTAINER = process.env.SEED_DB_CONTAINER ?? 'echno-dev-cockroachdb-1';
const DATABASE = process.env.SEED_DB_NAME ?? 'echno';

/** Seeded numeric ids live in this range, so they can be found again. */
export const FIRST_ID = 1001;
export const LAST_ID = 99_999;
/** Seeded UUIDs start with this. */
export const UUID_PREFIX = '5eed0000';

export type Value = string | number | boolean | null | undefined;
export type Row = Record<string, Value>;

/** Stops unless Docker itself runs on this computer. */
export function assertLocal(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed with NODE_ENV=production.');
  }
  const host =
    process.env.DOCKER_HOST ||
    spawnSync(
      'docker',
      ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'],
      { encoding: 'utf8' }
    ).stdout.trim();
  if (!/^(unix|npipe):\/\//.test(host)) {
    throw new Error(`Refusing to seed: Docker is not local (${host || '?'}).`);
  }
}

export function sql(statement: string): string[][] {
  const run = spawnSync(
    'docker',
    [
      'exec',
      '-i',
      CONTAINER,
      'cockroach',
      'sql',
      '--insecure',
      '-d',
      DATABASE,
      '--format=tsv',
      '--set=errexit=true',
    ],
    { input: statement, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }
  );
  if (run.status !== 0) {
    throw new Error((run.stderr || run.stdout).slice(0, 2000));
  }
  return run.stdout
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t'));
}

interface Column {
  type: string;
  maxLength: number | null;
  required: boolean;
}
export type Schema = Map<string, Map<string, Column>>;

export function readSchema(): Schema {
  const schema: Schema = new Map();
  for (const [table, name, type, length, nullable, fallback] of sql(
    `SELECT table_name, column_name, data_type,
            coalesce(character_maximum_length, 0), is_nullable,
            column_default IS NOT NULL
       FROM information_schema.columns WHERE table_schema = 'public';`
  )) {
    if (!schema.has(table)) schema.set(table, new Map());
    schema.get(table)!.set(name, {
      type,
      maxLength: Number(length) || null,
      required: nullable === 'NO' && fallback !== 't',
    });
  }
  return schema;
}

/** Which tables each table points at. */
function readReferences(): Map<string, string[]> {
  const references = new Map<string, string[]>();
  for (const [from, to] of sql(
    `SELECT DISTINCT conrelid::regclass::text, confrelid::regclass::text
       FROM pg_constraint WHERE contype = 'f' AND conrelid <> confrelid;`
  )) {
    references.set(from, [...(references.get(from) ?? []), to]);
  }
  return references;
}

const literal = (value: Value): string => {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'string') return `'${value.replaceAll("'", "''")}'`;
  return String(value);
};

/** Collects rows per table, in the order the tables are first used. */
export class Seeder {
  readonly tables = new Map<string, Row[]>();
  constructor(
    readonly schema: Schema,
    readonly stamp: string
  ) {}

  private columns(table: string) {
    const columns = this.schema.get(table);
    if (!columns) throw new Error(`No table ${table}`);
    return columns;
  }

  /** Adds a row and returns it with its id filled in. */
  add<T extends Row>(table: string, row: T): T & { id: number & string } {
    const columns = this.columns(table);
    if (!this.tables.has(table)) this.tables.set(table, []);
    const rows = this.tables.get(table)!;
    const full: Row = { ...row };
    const id = columns.get('id');
    if (id && full.id === undefined) {
      if (id.type === 'uuid') {
        const tableNo = [...this.tables.keys()].indexOf(table) + 1;
        const hex = (n: number, size: number) =>
          n.toString(16).padStart(size, '0');
        full.id = `${UUID_PREFIX}-${hex(tableNo, 4)}-4000-8000-${hex(rows.length + 1, 12)}`;
      } else {
        full.id = FIRST_ID + rows.length;
        if ((full.id as number) > LAST_ID) throw new Error(`${table} is full`);
      }
    }
    for (const stampColumn of ['created_at', 'updated_at']) {
      if (columns.has(stampColumn)) full[stampColumn] ??= this.stamp;
    }
    for (const [name, value] of Object.entries(full)) {
      const column = columns.get(name);
      // Not every table keeps a history of its own; the rest must match.
      if (!column && /^(created|updated)_(at|by)$/.test(name)) {
        delete full[name];
        continue;
      }
      if (!column) throw new Error(`${table} has no column ${name}`);
      if (
        column.maxLength &&
        typeof value === 'string' &&
        value.length > column.maxLength
      ) {
        throw new Error(`${table}.${name} is too long: ${value}`);
      }
      if (typeof value === 'number' && !Number.isFinite(value)) {
        throw new TypeError(`${table}.${name} is not a number`);
      }
    }
    for (const [name, column] of columns) {
      if (column.required && (full[name] ?? null) === null) {
        throw new Error(`${table}.${name} is required`);
      }
    }
    rows.push(full);
    return full as T & { id: number & string };
  }

  /** Table names with every table after the ones it points at. */
  inOrder(): string[] {
    const references = readReferences();
    const ordered = new Set<string>();
    const visiting = new Set<string>();
    const visit = (table: string) => {
      if (ordered.has(table) || visiting.has(table)) return;
      visiting.add(table);
      for (const target of references.get(table) ?? []) {
        if (this.tables.has(target)) visit(target);
      }
      ordered.add(table);
    };
    for (const table of this.tables.keys()) visit(table);
    return [...ordered];
  }

  /** The start of the transaction; the caller commits it. */
  toSql(): string {
    const out = ['BEGIN;'];
    for (const table of this.inOrder()) {
      const rows = this.tables.get(table)!;
      const names = [...new Set(rows.flatMap((row) => Object.keys(row)))];
      for (let at = 0; at < rows.length; at += 500) {
        const values = rows.slice(at, at + 500).map(
          (row) =>
            `(${names
              // A column another row sets falls back to its own default.
              .map((n) => (row[n] === undefined ? 'DEFAULT' : literal(row[n])))
              .join(',')})`
        );
        out.push(
          `INSERT INTO ${table} (${names.join(',')}) VALUES ${values.join(',\n')};`
        );
      }
    }
    return out.join('\n');
  }
}
