"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { maxCartQuantity, mergeCarts } from "@/lib/commerce/cart";
import { products } from "@/lib/catalog";
import { getFirebaseClient } from "@/lib/firebase/client";
import { isFirebaseClientConfigured } from "@/lib/config";
import type { CartLine, Product } from "@/lib/types";

export interface SessionUser {
  uid: string;
  email: string;
  verified: boolean;
  isAdmin: boolean;
  demo: boolean;
}

interface AuthContextValue {
  user: SessionUser | null;
  ready: boolean;
  firebaseEnabled: boolean;
  login(email: string, password: string): Promise<void>;
  signup(email: string, password: string): Promise<void>;
  loginWithGoogle(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  logout(): Promise<void>;
  enterDemoAdmin(): void;
  getIdToken(): Promise<string | null>;
}

interface CartContextValue {
  lines: CartLine[];
  catalog: Product[];
  announcement: string;
  ready: boolean;
  notices: string[];
  add(productId: string, variantId: string, quantity?: number): void;
  update(productId: string, variantId: string, quantity: number): void;
  remove(productId: string, variantId: string): void;
  clear(): void;
  count: number;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const CartContext = createContext<CartContextValue | null>(null);
const demoUserKey = "zebrer_demo_user_v1";
const cartKey = "zebrer_cart_v1";

function parseStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const firebase = getFirebaseClient();
    if (!firebase) {
      queueMicrotask(() => {
        setUser(parseStored<SessionUser | null>(demoUserKey, null));
        setReady(true);
      });
      return;
    }
    return onAuthStateChanged(firebase.auth, async (firebaseUser) => {
      if (!firebaseUser) setUser(null);
      else {
        const token = await firebaseUser.getIdTokenResult();
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email || "",
          verified: firebaseUser.emailVerified,
          isAdmin: token.claims.admin === true,
          demo: false,
        });
      }
      setReady(true);
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const firebase = getFirebaseClient();
    if (!firebase) {
      if (!email.includes("@") || password.length < 8) throw new Error("Enter a valid email and at least 8 characters.");
      const next = { uid: `demo-${email.toLowerCase()}`, email: email.toLowerCase(), verified: true, isAdmin: false, demo: true };
      window.localStorage.setItem(demoUserKey, JSON.stringify(next));
      setUser(next);
      return;
    }
    await signInWithEmailAndPassword(firebase.auth, email, password);
  }, []);

  const signup = useCallback(async (email: string, password: string) => {
    const firebase = getFirebaseClient();
    if (!firebase) return login(email, password);
    const credential = await createUserWithEmailAndPassword(firebase.auth, email, password);
    await sendEmailVerification(credential.user);
  }, [login]);

  const loginWithGoogle = useCallback(async () => {
    const firebase = getFirebaseClient();
    if (!firebase) throw new Error("Google sign-in is available only when Firebase is configured.");
    await signInWithPopup(firebase.auth, new GoogleAuthProvider());
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const firebase = getFirebaseClient();
    if (!firebase) return;
    await sendPasswordResetEmail(firebase.auth, email);
  }, []);

  const logout = useCallback(async () => {
    const firebase = getFirebaseClient();
    if (firebase) await signOut(firebase.auth);
    window.localStorage.removeItem(demoUserKey);
    setUser(null);
  }, []);

  const enterDemoAdmin = useCallback(() => {
    if (isFirebaseClientConfigured) return;
    const next = { uid: "demo-admin", email: "local-admin@zebrer.invalid", verified: true, isAdmin: true, demo: true };
    window.localStorage.setItem(demoUserKey, JSON.stringify(next));
    setUser(next);
  }, []);

  const getIdToken = useCallback(async () => getFirebaseClient()?.auth.currentUser?.getIdToken() || null, []);

  const value = useMemo(
    () => ({ user, ready, firebaseEnabled: isFirebaseClientConfigured, login, signup, loginWithGoogle, resetPassword, logout, enterDemoAdmin, getIdToken }),
    [user, ready, login, signup, loginWithGoogle, resetPassword, logout, enterDemoAdmin, getIdToken],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [catalog, setCatalog] = useState<Product[]>(products);
  const [announcement, setAnnouncement] = useState("Development storefront · draft catalog and shipping require owner approval");
  const [catalogReady, setCatalogReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [notices, setNotices] = useState<string[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      setLines(parseStored<CartLine[]>(cartKey, []));
      setReady(true);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog").then(async (response) => {
      const data = await response.json();
      if (!cancelled && response.ok && Array.isArray(data.products)) {
        setCatalog(data.products as Product[]);
        if (Array.isArray(data.content) && typeof data.content[0]?.announcement === "string") setAnnouncement(data.content[0].announcement);
      }
    }).catch(() => undefined).finally(() => { if (!cancelled) setCatalogReady(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(cartKey, JSON.stringify(lines));
  }, [lines, ready]);

  useEffect(() => {
    const firebase = getFirebaseClient();
    if (!ready || !catalogReady || !user || !firebase) return;
    let cancelled = false;
    (async () => {
      const cartRef = doc(firebase.db, "carts", user.uid);
      const snapshot = await getDoc(cartRef);
      const remote = snapshot.exists() && Array.isArray(snapshot.data().items) ? (snapshot.data().items as CartLine[]) : [];
      const merged = mergeCarts(lines, remote, catalog);
      if (cancelled) return;
      setLines(merged.lines);
      setNotices(merged.notices);
      await setDoc(cartRef, { userId: user.uid, items: merged.lines, updatedAt: serverTimestamp(), version: 1 }, { merge: true });
    })().catch(() => setNotices(["Cart sync is temporarily unavailable; this device copy is safe."]));
    return () => { cancelled = true; };
    // Merge once for each authenticated identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, ready, catalogReady, catalog]);

  useEffect(() => {
    const firebase = getFirebaseClient();
    if (!ready || !user || !firebase) return;
    const timeout = window.setTimeout(() => {
      setDoc(doc(firebase.db, "carts", user.uid), { userId: user.uid, items: lines, updatedAt: serverTimestamp(), version: 1 }, { merge: true })
        .catch(() => setNotices(["Cart changes are saved on this device and will sync when the connection recovers."]));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [lines, ready, user]);

  const add = useCallback((productId: string, variantId: string, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((line) => line.productId === productId && line.variantId === variantId);
      return existing ? current.map((line) => line === existing ? { ...line, quantity: Math.min(maxCartQuantity, line.quantity + quantity) } : line) : [...current, { productId, variantId, quantity: Math.min(maxCartQuantity, Math.max(1, quantity)) }];
    });
  }, []);
  const update = useCallback((productId: string, variantId: string, quantity: number) => {
    setLines((current) => quantity <= 0 ? current.filter((line) => line.productId !== productId || line.variantId !== variantId) : current.map((line) => line.productId === productId && line.variantId === variantId ? { ...line, quantity: Math.min(quantity, maxCartQuantity) } : line));
  }, []);
  const remove = useCallback((productId: string, variantId: string) => setLines((current) => current.filter((line) => line.productId !== productId || line.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const value = useMemo(() => ({ lines, catalog, announcement, ready, notices, add, update, remove, clear, count: lines.reduce((sum, line) => sum + line.quantity, 0) }), [lines, catalog, announcement, ready, notices, add, update, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return <AuthProvider><CartProvider>{children}</CartProvider></AuthProvider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within Providers");
  return context;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within Providers");
  return context;
}
