// Wix deploy store: Wix Data collections, called with elevated (backend) permissions.
// Each record is one item: `_id` = record id, query fields at the top level, the record itself in `json`.
import { collections as dataCollections, items } from '@wix/data';
import { auth } from '@wix/essentials';
import type { FindOpts, Store } from './store';

/** collection -> [text fields used in filters, numeric field used for sorting] */
const COLLECTIONS: Record<string, [string[], string]> = {
  users: [['email'], 'createdAt'], runs: [['userId', 'status'], 'createdAt'], messages: [['runId', 'channel'], 'seq'],
  events: [['runId'], 'tsReal'], evidence: [['runId'], 'tsSim'], queries: [['runId'], 'createdSim'],
  decks: [['runId'], 'updatedSim'], deliverables: [['runId'], 'submittedSim'], notes: [['userId'], 'createdAt'], artifacts: [['runId'], 'updatedSim'],
};
const collectionId = (name: string) => `step_${name}`;
// Only backend code with elevated permissions (and site admins in the CMS) can read or write.
const ADMIN_ONLY = { insert: 'ADMIN', update: 'ADMIN', remove: 'ADMIN', read: 'ADMIN' } as const;

type Row = { _id: string; json: string } & Record<string, unknown>;
const PAGE = 1000;
const CONSISTENT = { consistentRead: true };

export class WixStore implements Store {
  private ready: Promise<Set<string>> | null = null;

  /** Resolve a collection id, creating the site's STEP collections on first use. */
  private async id(coll: string): Promise<string> {
    if (!COLLECTIONS[coll]) throw new Error(`Unknown collection ${coll}`);
    this.ready ??= this.ensureCollections().catch((e) => { this.ready = null; throw e; });
    await this.ready;
    return collectionId(coll);
  }
  private async ensureCollections(): Promise<Set<string>> {
    const res = await auth.elevate(dataCollections.listDataCollections)({ paging: { limit: 1000 } });
    const have = new Set((res.collections ?? []).map((c) => c._id ?? ''));
    for (const [name, [text, num]] of Object.entries(COLLECTIONS)) {
      const _id = collectionId(name);
      if (have.has(_id)) continue;
      try {
        await auth.elevate(dataCollections.createDataCollection)({
          _id, displayName: `STEP ${name}`, permissions: ADMIN_ONLY,
          fields: [...text.map((key) => ({ key, displayName: key, type: 'TEXT' as const })), { key: num, displayName: num, type: 'NUMBER' as const }, { key: 'json', displayName: 'Record (JSON)', type: 'TEXT' as const }],
        });
        console.log(`[wixStore] created collection ${_id}`);
      } catch (e) {
        // Another request may have created it a moment ago; anything else is a real failure.
        const again = await auth.elevate(dataCollections.listDataCollections)({ paging: { limit: 1000 } });
        if (!(again.collections ?? []).some((c) => c._id === _id)) throw e;
      }
      have.add(_id);
    }
    return have;
  }
  private row(coll: string, item: { id: string }): Row {
    const [text, num] = COLLECTIONS[coll];
    const rec = item as unknown as Record<string, unknown>;
    const row: Row = { _id: item.id, json: JSON.stringify(item) };
    for (const k of [...text, num]) if (rec[k] != null) row[k] = rec[k];
    return row;
  }
  private parse<T>(row: unknown): T { return JSON.parse((row as Row).json) as T; }

  async get<T>(coll: string, id: string) {
    const row = await auth.elevate(items.get)(await this.id(coll), id, CONSISTENT);
    return row ? this.parse<T>(row) : null;
  }
  async put<T extends { id: string }>(coll: string, item: T) {
    await auth.elevate(items.save)(await this.id(coll), this.row(coll, item));
  }
  async insertMany<T extends { id: string }>(coll: string, list: T[]) {
    if (!list.length) return;
    const id = await this.id(coll);
    for (let i = 0; i < list.length; i += 200) await auth.elevate(items.bulkSave)(id, list.slice(i, i + 200).map((it) => this.row(coll, it)));
  }
  async find<T>(coll: string, where: Record<string, string | number | boolean> = {}, opts: FindOpts = {}) {
    const id = await this.id(coll);
    const [text, num] = COLLECTIONS[coll];
    const known = (f: string) => { if (f !== num && !text.includes(f)) throw new Error(`Field ${f} is not queryable on ${coll}`); return f; };
    const out: T[] = [];
    for (let skip = 0; ; skip += PAGE) {
      let q = auth.elevate(items.query)(id);
      for (const [k, v] of Object.entries(where)) q = q.eq(known(k), v);
      if (opts.gt) q = q.gt(known(opts.gt.field), opts.gt.value);
      if (opts.sort) q = opts.desc ? q.descending(known(opts.sort)) : q.ascending(known(opts.sort));
      const limit = Math.min(PAGE, opts.limit ?? PAGE);
      const res = await q.skip(skip).limit(limit).find(CONSISTENT);
      for (const r of res.items) out.push(this.parse<T>(r));
      if (res.items.length < limit || (opts.limit && out.length >= opts.limit)) break;
    }
    return opts.limit ? out.slice(0, opts.limit) : out;
  }
  async remove(coll: string, id: string) {
    try { await auth.elevate(items.remove)(await this.id(coll), id); } catch (e) { console.warn(`[wixStore] remove ${coll}/${id}`, e); }
  }
}
