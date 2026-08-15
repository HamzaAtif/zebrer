import "server-only";
import type { DocumentSnapshot, QueryDocumentSnapshot, QuerySnapshot } from "firebase-admin/firestore";

export function withId<T>(document: QueryDocumentSnapshot): T {
  return { id: document.id, ...document.data() } as T;
}

export function docsWithId<T>(snapshot: QuerySnapshot): T[] {
  return snapshot.docs.map((document) => withId<T>(document));
}

export function stockValue(document: DocumentSnapshot) {
  return Number(document.get("stock") || 0);
}

export function stockByVariantId(snapshot: QuerySnapshot): Record<string, number> {
  return Object.fromEntries(snapshot.docs.map((document) => [document.id, stockValue(document)]));
}
