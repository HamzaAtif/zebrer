// @vitest-environment node
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";

let environment: RulesTestEnvironment;
beforeAll(async () => { environment = await initializeTestEnvironment({ projectId: "zebrer-rules-test", firestore: { rules: await readFile("firestore.rules", "utf8") } }); });
beforeEach(async () => { await environment.clearFirestore(); await environment.withSecurityRulesDisabled(async (context) => { const db = context.firestore(); await setDoc(doc(db, "products/published"), { published: true, name: "Visible" }); await setDoc(doc(db, "products/draft"), { published: false, name: "Draft" }); await setDoc(doc(db, "orders/order-a"), { userId: "customer-a", total: 3200, status: "Pending" }); }); });
afterAll(async () => environment.cleanup());

describe("Firestore security rules", () => {
  it("allows only published product reads to anonymous visitors", async () => { const db = environment.unauthenticatedContext().firestore(); await assertSucceeds(getDoc(doc(db, "products/published"))); await assertFails(getDoc(doc(db, "products/draft"))); });
  it("limits customers to their own orders and denies protected writes", async () => { const owner = environment.authenticatedContext("customer-a", { email: "a@example.com" }).firestore(); const other = environment.authenticatedContext("customer-b", { email: "b@example.com" }).firestore(); await assertSucceeds(getDoc(doc(owner, "orders/order-a"))); await assertFails(getDoc(doc(other, "orders/order-a"))); await assertFails(setDoc(doc(owner, "orders/order-b"), { userId: "customer-a", total: 1, status: "Delivered" })); });
  it("prevents role escalation, allows admin draft reads, and forces privileged writes through trusted code", async () => { const customer = environment.authenticatedContext("customer-a", { email: "a@example.com" }).firestore(); const admin = environment.authenticatedContext("admin-a", { email: "admin@example.com", admin: true }).firestore(); await assertFails(setDoc(doc(customer, "users/customer-a"), { uid: "customer-a", email: "a@example.com", role: "admin" })); await assertSucceeds(getDoc(doc(admin, "products/draft"))); await assertFails(setDoc(doc(admin, "products/new"), { published: false, name: "Admin draft" })); });
});
