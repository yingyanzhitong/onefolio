import type {Observation} from "./observation";
export interface DatabaseResult<T = Record<string, unknown>> {
  success: boolean;
  results: T[];
  meta: {changes: number; duration: number; last_row_id?: number; [key: string]: unknown};
}
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<DatabaseResult<T>>;
  run<T = Record<string, unknown>>(): Promise<DatabaseResult<T>>;
}

export interface Database {
  withObservation?(observation: Observation): Database;
  prepare(sql: string): Statement;
  batch<T = Record<string, unknown>>(statements: Statement[]): Promise<DatabaseResult<T>[]>;
}
