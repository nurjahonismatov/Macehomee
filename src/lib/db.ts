import type { Project } from "./model";
const DB = "macehome", STORE = "projects";
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => res(req.result as T);
    req.onerror = () => rej(req.error);
  });
}
export const listProjects = () => tx<Project[]>("readonly", (s) => s.getAll());
export const getProject = (id: string) => tx<Project | undefined>("readonly", (s) => s.get(id));
export const putProject = (p: Project) => tx<string>("readwrite", (s) => s.put(p));
export const deleteProject = (id: string) => tx<void>("readwrite", (s) => s.delete(id));
