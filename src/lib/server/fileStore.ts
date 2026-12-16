// Local development store: one JSON file per collection under .data/.
import fs from 'node:fs';
import path from 'node:path';
import type { FindOpts, Store } from './store';

type Row = { id: string } & Record<string, unknown>;

export class FileStore implements Store {
  private dir = path.join(process.cwd(), '.data');
  private cols = new Map<string, Map<string, Row>>();
  private dirty = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  private col(name: string) {
    let c = this.cols.get(name);
    if (!c) {
      c = new Map();
      const file = path.join(this.dir, `${name}.json`);
      if (fs.existsSync(file)) for (const r of JSON.parse(fs.readFileSync(file, 'utf8')) as Row[]) c.set(r.id, r);
      this.cols.set(name, c);
    }
    return c;
  }
  private touch(name: string) {
    this.dirty.add(name);
    this.timer ??= setTimeout(() => this.flush(), 150);
  }
  private flush() {
    this.timer = null;
    fs.mkdirSync(this.dir, { recursive: true });
    for (const name of this.dirty) {
      const file = path.join(this.dir, `${name}.json`);
      fs.writeFileSync(`${file}.tmp`, JSON.stringify([...this.col(name).values()]));
      fs.renameSync(`${file}.tmp`, file);
    }
    this.dirty.clear();
  }
  async get<T>(coll: string, id: string) {
    const r = this.col(coll).get(id);
    return r ? (structuredClone(r) as T) : null;
  }
  async put<T extends { id: string }>(coll: string, item: T) {
    this.col(coll).set(item.id, structuredClone(item) as Row);
    this.touch(coll);
  }
  async insertMany<T extends { id: string }>(coll: string, items: T[]) {
    if (!items.length) return;
    const c = this.col(coll);
    for (const it of items) c.set(it.id, structuredClone(it) as Row);
    this.touch(coll);
  }
  async find<T>(coll: string, where: Record<string, string | number | boolean> = {}, opts: FindOpts = {}) {
    let rows = [...this.col(coll).values()].filter((r) => Object.entries(where).every(([k, v]) => r[k] === v));
    if (opts.gt) rows = rows.filter((r) => Number(r[opts.gt!.field]) > opts.gt!.value);
    if (opts.sort) {
      const f = opts.sort, dir = opts.desc ? -1 : 1;
      rows.sort((a, b) => ((a[f] as number) < (b[f] as number) ? -dir : (a[f] as number) > (b[f] as number) ? dir : 0));
    }
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return structuredClone(rows) as T[];
  }
  async remove(coll: string, id: string) {
    this.col(coll).delete(id);
    this.touch(coll);
  }
}
