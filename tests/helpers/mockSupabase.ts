type QueryResult = {
  data?: unknown;
  error?: { message: string } | null;
};

type InsertHandler = (payload: unknown) => QueryResult;
type MaybeSingleHandler = () => QueryResult;
type UpsertHandler = (payload: unknown) => QueryResult;
type RpcHandler = (payload: unknown) => QueryResult;

type MockConfig = {
  insert?: Record<string, InsertHandler | InsertHandler[]>;
  maybeSingle?: Record<string, MaybeSingleHandler>;
  upsert?: Record<string, UpsertHandler>;
  rpc?: Record<string, RpcHandler>;
};

export type MockCall = {
  table: string;
  operation: string;
  payload?: unknown;
  filters?: Record<string, unknown>;
};

export class MockSupabaseClient {
  calls: MockCall[] = [];
  private config: MockConfig;
  private insertCounts = new Map<string, number>();

  constructor(config: MockConfig = {}) {
    this.config = config;
  }

  from(table: string) {
    return new MockQuery(this, table);
  }

  rpc(functionName: string, payload: unknown) {
    this.calls.push({ table: functionName, operation: "rpc", payload });
    const result = this.config.rpc?.[functionName]?.(payload) ?? { data: null, error: null };
    return Promise.resolve({ data: result.data ?? null, error: result.error ?? null });
  }

  resolveInsert(table: string, payload: unknown): QueryResult {
    const handler = this.config.insert?.[table];

    if (Array.isArray(handler)) {
      const count = this.insertCounts.get(table) ?? 0;
      this.insertCounts.set(table, count + 1);
      return (handler[count] ?? handler[handler.length - 1])(payload);
    }

    return handler ? handler(payload) : { error: null };
  }

  resolveMaybeSingle(table: string): QueryResult {
    return this.config.maybeSingle?.[table]?.() ?? { data: null, error: null };
  }

  resolveUpsert(table: string, payload: unknown): QueryResult {
    return this.config.upsert?.[table]?.(payload) ?? { data: payload, error: null };
  }
}

class MockQuery {
  private filters: Record<string, unknown> = {};
  private upsertPayload: unknown = null;

  constructor(
    private client: MockSupabaseClient,
    private table: string
  ) {}

  insert(payload: unknown) {
    this.client.calls.push({ table: this.table, operation: "insert", payload });
    return Promise.resolve(this.client.resolveInsert(this.table, payload));
  }

  select() {
    this.client.calls.push({ table: this.table, operation: "select", filters: this.filters });
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters[column] = value;
    return this;
  }

  maybeSingle() {
    this.client.calls.push({ table: this.table, operation: "maybeSingle", filters: this.filters });
    return Promise.resolve(this.client.resolveMaybeSingle(this.table));
  }

  upsert(payload: unknown) {
    this.upsertPayload = payload;
    this.client.calls.push({ table: this.table, operation: "upsert", payload });
    return this;
  }

  single() {
    this.client.calls.push({ table: this.table, operation: "single", payload: this.upsertPayload });
    return Promise.resolve(this.client.resolveUpsert(this.table, this.upsertPayload));
  }
}
