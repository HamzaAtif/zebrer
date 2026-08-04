import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

if (process.env.ALLOW_DEVELOPMENT_SEED !== "true") throw new Error("Set ALLOW_DEVELOPMENT_SEED=true explicitly. Never run this against production.");
if (process.env.NODE_ENV === "production") throw new Error("Development seed is blocked in production mode.");
const projectId = process.env.FIREBASE_PROJECT_ID || "zebrer-local";
const credential = process.env.FIRESTORE_EMULATOR_HOST ? undefined : process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
  ? cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL, privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") })
  : applicationDefault();
const app = getApps()[0] || initializeApp({ projectId, ...(credential ? { credential } : {}) });
const db = getFirestore(app);
const products = [
  { id: "midnight-drop", slug: "midnight-drop-shoulder", name: "Midnight Drop Shoulder", category: "drop-shoulders", categoryLabel: "Drop Shoulders", price: 3000, compareAtPrice: 5000, published: true, developmentOnly: true, images: ["/images/development/drop-black.png"], variants: ["M", "L", "XL"].map((size, index) => ({ id: `midnight-drop-black-${size.toLowerCase()}`, sku: `ZBR-MIDN-BL-${size}`, size, color: "Black", stock: [9, 6, 3][index], measurements: { chestIn: 44 + index * 3, lengthIn: 28 + index, shoulderIn: 21 + index } })) },
  { id: "sand-overshirt", slug: "sand-structure-overshirt", name: "Sand Structure Overshirt", category: "imported-shirts", categoryLabel: "Imported Shirts", price: 2200, compareAtPrice: 4400, published: true, developmentOnly: true, images: ["/images/development/overshirt-sand.png"], variants: ["M", "L", "XL"].map((size, index) => ({ id: `sand-overshirt-sand-${size.toLowerCase()}`, sku: `ZBR-SAND-SA-${size}`, size, color: "Sand", stock: [7, 7, 5][index], measurements: { chestIn: 44 + index * 3, lengthIn: 28 + index, shoulderIn: 21 + index } })) }
];
const batch = db.batch();
for (const product of products) {
  batch.set(db.collection("products").doc(product.id), product);
  for (const variant of product.variants) batch.set(db.collection("inventory").doc(variant.id), { productId: product.id, variantId: variant.id, sku: variant.sku, stock: variant.stock, updatedAt: new Date().toISOString() });
}
for (const zone of [{ id: "karachi", label: "Karachi local", fee: 200 }, { id: "major", label: "Major cities", fee: 280 }, { id: "other", label: "Other serviceable cities", fee: 350 }]) batch.set(db.collection("shippingZones").doc(zone.id), { ...zone, active: true, developmentOnly: true });
await batch.commit();
console.log(`Seeded ${products.length} development products into ${projectId}. Replace before launch.`);

