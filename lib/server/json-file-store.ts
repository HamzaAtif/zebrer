import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export const dataDirectory = path.join(process.cwd(), ".data");

export interface JsonFileStore<T> {
  read(): Promise<T>;
  write(value: T): Promise<void>;
  serialize<R>(operation: () => Promise<R>): Promise<R>;
}

/**
 * Atomically persisted JSON document with serialized read-modify-write access,
 * used by the local development stores that stand in for Firestore.
 */
export function createJsonFileStore<T>(fileName: string, options: { createDefault: () => T; hydrate?: (stored: T) => T; prepare?: (value: T) => T }): JsonFileStore<T> {
  const filePath = path.join(dataDirectory, fileName);
  let queue = Promise.resolve();

  return {
    async read() {
      try {
        const stored = JSON.parse(await readFile(filePath, "utf8")) as T;
        return options.hydrate ? options.hydrate(stored) : stored;
      } catch {
        return options.createDefault();
      }
    },
    async write(value: T) {
      await mkdir(dataDirectory, { recursive: true });
      const temporary = `${filePath}.${process.pid}.tmp`;
      await writeFile(temporary, JSON.stringify(options.prepare ? options.prepare(value) : value, null, 2), "utf8");
      await rename(temporary, filePath);
    },
    serialize<R>(operation: () => Promise<R>) {
      const result = queue.then(operation, operation);
      queue = result.then(() => undefined, () => undefined);
      return result;
    },
  };
}
