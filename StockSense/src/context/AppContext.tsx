import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { createDemoDataset, DEMO_BUSINESS_ID } from '../data/demoData';
import {
  AppNotification,
  Business,
  BusinessMember,
  BusinessSettings,
  Language,
  Product,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  RestockRecommendation,
  StockTransaction,
  Supplier,
  ThemeMode,
  TransactionType,
  UserProfile,
  UserRole,
} from '../types';
import {
  calculateInventoryHealthScore,
  calculateRestockRecommendations,
  InventoryHealthSummary,
} from '../utils/restocking';

const DEMO_STORAGE_KEY = 'stocksense_ai_demo_state_v1';
const DEMO_SESSION_KEY = 'stocksense_ai_demo_session_v1';
const THEME_STORAGE_KEY = 'stocksense_ai_theme';
const LANG_STORAGE_KEY = 'stocksense_ai_lang';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

interface DemoPersistedState {
  business: Business;
  members: BusinessMember[];
  suppliers: Supplier[];
  products: Product[];
  transactions: StockTransaction[];
  purchaseOrders: PurchaseOrder[];
  notifications: AppNotification[];
  settings: BusinessSettings;
}

interface AppContextValue {
  user: UserProfile | null;
  business: Business | null;
  isDemoMode: boolean;
  isFirebaseReady: boolean;
  authLoading: boolean;
  theme: ThemeMode;
  language: Language;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;

  // Data
  products: Product[];
  transactions: StockTransaction[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  notifications: AppNotification[];
  settings: BusinessSettings;
  members: BusinessMember[];
  recommendations: RestockRecommendation[];
  healthSummary: InventoryHealthSummary;
  unreadNotificationsCount: number;

  // Auth actions
  loginDemo: (role?: UserRole) => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    businessName: string
  ) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;

  // Product actions
  addProduct: (
    data: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  bulkImportProducts: (
    items: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>[]
  ) => Promise<number>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  // Stock actions
  recordStockMovement: (params: {
    productId: string;
    type: TransactionType;
    quantity: number;
    reason: string;
    idempotencyKey?: string;
  }) => Promise<void>;

  // Supplier actions
  addSupplier: (data: Omit<Supplier, 'id' | 'businessId' | 'createdAt'>) => Promise<void>;
  updateSupplier: (id: string, patch: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;

  // Purchase Order actions
  createPurchaseOrder: (params: {
    supplierId: string;
    items: PurchaseOrderItem[];
    expectedDeliveryDate: string;
    notes?: string;
    status?: PurchaseOrderStatus;
  }) => Promise<void>;
  updatePurchaseOrderStatus: (
    poId: string,
    nextStatus: PurchaseOrderStatus
  ) => Promise<void>;

  // Notifications & Settings
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateSettings: (patch: Partial<BusinessSettings>) => Promise<void>;
  resetDemoData: () => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadDemoState(): DemoPersistedState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoPersistedState;
      if (parsed?.products?.length > 0 && parsed?.settings) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  const fresh = createDemoDataset();
  const state: DemoPersistedState = {
    business: fresh.business,
    members: fresh.members,
    suppliers: fresh.suppliers,
    products: fresh.products,
    transactions: fresh.transactions,
    purchaseOrders: fresh.purchaseOrders,
    notifications: fresh.notifications,
    settings: fresh.settings,
  };
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  return state;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'te' || saved === 'hi' ? saved : 'en';
  });

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [demoState, setDemoState] = useState<DemoPersistedState>(() => loadDemoState());
  const [fbBusiness, setFbBusiness] = useState<Business | null>(null);
  const [fbProducts, setFbProducts] = useState<Product[]>([]);
  const [fbTransactions, setFbTransactions] = useState<StockTransaction[]>([]);
  const [fbSuppliers, setFbSuppliers] = useState<Supplier[]>([]);
  const [fbPurchaseOrders, setFbPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [fbNotifications, setFbNotifications] = useState<AppNotification[]>([]);
  const [fbMembers, setFbMembers] = useState<BusinessMember[]>([]);
  const [fbSettings, setFbSettings] = useState<BusinessSettings>(demoState.settings);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = (t: ThemeMode) => setThemeState(t);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  };

  // Persist demo state whenever it changes
  useEffect(() => {
    if (isDemoMode) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    }
  }, [demoState, isDemoMode]);

  // Restore demo session or attach Firebase auth listener
  useEffect(() => {
    const savedDemoRole = localStorage.getItem(DEMO_SESSION_KEY) as UserRole | null;
    if (savedDemoRole === 'admin' || savedDemoRole === 'employee') {
      setIsDemoMode(true);
      setUser({
        uid: savedDemoRole === 'admin' ? 'demo-admin' : 'demo-employee',
        email:
          savedDemoRole === 'admin'
            ? 'admin@stocksense.demo'
            : 'staff@stocksense.demo',
        displayName:
          savedDemoRole === 'admin'
            ? 'Harshith (Store Admin)'
            : 'Priya (Inventory Staff)',
        role: savedDemoRole,
        businessId: DEMO_BUSINESS_ID,
        createdAt: new Date().toISOString(),
      });
      setAuthLoading(false);
      return;
    }

    if (!isFirebaseConfigured || !auth || !db) {
      setAuthLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      try {
        const userRef = doc(db!, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUser(snap.data() as UserProfile);
        } else {
          // Auto-provision business for first-time Google sign-in
          const bizId = `biz-${fbUser.uid.slice(0, 8)}`;
          const nowIso = new Date().toISOString();
          const newProfile: UserProfile = {
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? 'Store Owner',
            role: 'admin',
            businessId: bizId,
            createdAt: nowIso,
          };
          await setDoc(userRef, newProfile);
          await setDoc(doc(db!, 'businesses', bizId), {
            id: bizId,
            name: `${newProfile.displayName}'s Store`,
            industry: 'Retail',
            currency: 'INR',
            ownerId: fbUser.uid,
            createdAt: nowIso,
          });
          await setDoc(doc(db!, 'members', `${bizId}_${fbUser.uid}`), {
            id: `${bizId}_${fbUser.uid}`,
            businessId: bizId,
            uid: fbUser.uid,
            email: newProfile.email,
            displayName: newProfile.displayName,
            role: 'admin',
            joinedAt: nowIso,
          });
          await setDoc(doc(db!, 'settings', bizId), {
            id: bizId,
            businessId: bizId,
            businessName: `${newProfile.displayName}'s Store`,
            currency: 'INR',
            observationDays: 30,
            targetDaysOfStock: 21,
            excessMultiplier: 2.0,
            enableBrowserPush: false,
            updatedAt: nowIso,
          });
          setUser(newProfile);
        }
      } catch (err) {
        console.error('Auth profile load error:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Real-time Firestore listeners when authenticated in Firebase mode
  useEffect(() => {
    if (isDemoMode || !isFirebaseConfigured || !db || !user?.businessId) return;

    const bizId = user.businessId;

    const unsubBiz = onSnapshot(doc(db, 'businesses', bizId), (snap) => {
      if (snap.exists()) setFbBusiness(snap.data() as Business);
    });

    const unsubSettings = onSnapshot(doc(db, 'settings', bizId), (snap) => {
      if (snap.exists()) setFbSettings(snap.data() as BusinessSettings);
    });

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('businessId', '==', bizId)),
      (snap) => {
        setFbProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
      }
    );

    const unsubTx = onSnapshot(
      query(
        collection(db, 'transactions'),
        where('businessId', '==', bizId),
        orderBy('timestamp', 'desc'),
        limit(300)
      ),
      (snap) => {
        setFbTransactions(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as StockTransaction))
        );
      }
    );

    const unsubSuppliers = onSnapshot(
      query(collection(db, 'suppliers'), where('businessId', '==', bizId)),
      (snap) => {
        setFbSuppliers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Supplier)));
      }
    );

    const unsubPOs = onSnapshot(
      query(collection(db, 'purchaseOrders'), where('businessId', '==', bizId)),
      (snap) => {
        setFbPurchaseOrders(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as PurchaseOrder))
        );
      }
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('businessId', '==', bizId)),
      (snap) => {
        setFbNotifications(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification))
        );
      }
    );

    const unsubMembers = onSnapshot(
      query(collection(db, 'members'), where('businessId', '==', bizId)),
      (snap) => {
        setFbMembers(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as BusinessMember))
        );
      }
    );

    return () => {
      unsubBiz();
      unsubSettings();
      unsubProducts();
      unsubTx();
      unsubSuppliers();
      unsubPOs();
      unsubNotifs();
      unsubMembers();
    };
  }, [isDemoMode, user?.businessId]);

  const loginDemo = useCallback(
    (role: UserRole = 'admin') => {
      localStorage.setItem(DEMO_SESSION_KEY, role);
      setIsDemoMode(true);
      setDemoState(loadDemoState());
      setUser({
        uid: role === 'admin' ? 'demo-admin' : 'demo-employee',
        email: role === 'admin' ? 'admin@stocksense.demo' : 'staff@stocksense.demo',
        displayName:
          role === 'admin' ? 'Harshith (Store Admin)' : 'Priya (Inventory Staff)',
        role,
        businessId: DEMO_BUSINESS_ID,
        createdAt: new Date().toISOString(),
      });
      addToast({
        type: 'info',
        title: `Entered Demo Mode (${role === 'admin' ? 'Admin' : 'Employee'})`,
        description: '34 products & 90 days of synthetic history loaded.',
      });
    },
    [addToast]
  );

  const loginWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured. Use Demo Mode.');
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    businessName: string
  ) => {
    if (!auth || !db) throw new Error('Firebase is not configured. Use Demo Mode.');
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });
    const bizId = `biz-${cred.user.uid.slice(0, 8)}`;
    const nowIso = new Date().toISOString();

    const profile: UserProfile = {
      uid: cred.user.uid,
      email,
      displayName,
      role: 'admin',
      businessId: bizId,
      createdAt: nowIso,
    };

    await setDoc(doc(db, 'users', cred.user.uid), profile);
    await setDoc(doc(db, 'businesses', bizId), {
      id: bizId,
      name: businessName,
      industry: 'Retail',
      currency: 'INR',
      ownerId: cred.user.uid,
      createdAt: nowIso,
    });
    await setDoc(doc(db, 'members', `${bizId}_${cred.user.uid}`), {
      id: `${bizId}_${cred.user.uid}`,
      businessId: bizId,
      uid: cred.user.uid,
      email,
      displayName,
      role: 'admin',
      joinedAt: nowIso,
    });
    await setDoc(doc(db, 'settings', bizId), {
      id: bizId,
      businessId: bizId,
      businessName,
      currency: 'INR',
      observationDays: 30,
      targetDaysOfStock: 21,
      excessMultiplier: 2.0,
      enableBrowserPush: false,
      updatedAt: nowIso,
    });
    setUser(profile);
  };

  const loginWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase is not configured. Use Demo Mode.');
    localStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithPopup(auth, googleProvider);
  };

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (isDemoMode) {
      setIsDemoMode(false);
      setUser(null);
      return;
    }
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  // Active dataset selectors
  const business = isDemoMode ? demoState.business : fbBusiness;
  const products = isDemoMode ? demoState.products : fbProducts;
  const transactions = isDemoMode ? demoState.transactions : fbTransactions;
  const suppliers = isDemoMode ? demoState.suppliers : fbSuppliers;
  const purchaseOrders = isDemoMode ? demoState.purchaseOrders : fbPurchaseOrders;
  const notifications = isDemoMode ? demoState.notifications : fbNotifications;
  const settings = isDemoMode ? demoState.settings : fbSettings;
  const members = isDemoMode ? demoState.members : fbMembers;

  // Derived Restocking & Health
  const recommendations = useMemo(
    () =>
      calculateRestockRecommendations(products, transactions, purchaseOrders, {
        observationDays: settings.observationDays,
        targetDaysOfStock: settings.targetDaysOfStock,
        excessMultiplier: settings.excessMultiplier,
      }),
    [products, transactions, purchaseOrders, settings]
  );

  const healthSummary = useMemo(
    () => calculateInventoryHealthScore(recommendations),
    [recommendations]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // CRUD implementations
  const addProduct = async (
    data: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    const id = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newProduct: Product = {
      ...data,
      id,
      businessId: user.businessId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, products: [newProduct, ...prev.products] }));
    } else if (db) {
      await setDoc(doc(db, 'products', id), newProduct);
    }
    addToast({ type: 'success', title: 'Product added', description: `${data.name} (${data.sku})` });
  };

  const bulkImportProducts = async (
    items: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>[]
  ): Promise<number> => {
    if (!user || items.length === 0) return 0;
    const nowIso = new Date().toISOString();
    const created: Product[] = items.map((item, idx) => ({
      ...item,
      id: `prod-${Date.now()}-${idx}`,
      businessId: user.businessId,
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, products: [...created, ...prev.products] }));
    } else if (db) {
      await Promise.all(created.map((p) => setDoc(doc(db!, 'products', p.id), p)));
    }
    addToast({
      type: 'success',
      title: `Imported ${created.length} products`,
      description: 'CSV bulk import completed successfully.',
    });
    return created.length;
  };

  const updateProduct = async (id: string, patch: Partial<Product>) => {
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: nowIso } : p
        ),
      }));
    } else if (db) {
      await updateDoc(doc(db, 'products', id), { ...patch, updatedAt: nowIso });
    }
    addToast({ type: 'success', title: 'Product updated' });
  };

  const deleteProduct = async (id: string) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
    } else if (db) {
      await deleteDoc(doc(db, 'products', id));
    }
    addToast({ type: 'info', title: 'Product deleted' });
  };

  const recordStockMovement = async (params: {
    productId: string;
    type: TransactionType;
    quantity: number;
    reason: string;
    idempotencyKey?: string;
  }) => {
    if (!user) return;
    if (params.quantity <= 0 || !Number.isFinite(params.quantity)) {
      throw new Error('Quantity must be a positive number.');
    }

    const nowIso = new Date().toISOString();
    const key =
      params.idempotencyKey ??
      `${params.productId}-${params.type}-${params.quantity}-${Math.floor(Date.now() / 5000)}`;

    if (isDemoMode) {
      // Check duplicate transaction in last 5 seconds or matching idempotencyKey
      const duplicate = demoState.transactions.find(
        (t) =>
          t.idempotencyKey === key ||
          (t.productId === params.productId &&
            t.type === params.type &&
            t.quantity === params.quantity &&
            Date.now() - new Date(t.timestamp).getTime() < 5000)
      );
      if (duplicate) {
        throw new Error('Duplicate transaction prevented. Please wait a moment before repeating.');
      }

      const target = demoState.products.find((p) => p.id === params.productId);
      if (!target) throw new Error('Product not found.');

      const delta =
        params.type === 'in'
          ? params.quantity
          : params.type === 'out'
            ? -params.quantity
            : params.quantity - target.quantity;

      const newQuantity =
        params.type === 'adjustment' ? params.quantity : target.quantity + delta;

      if (newQuantity < 0) {
        throw new Error(
          `Insufficient stock for ${target.name}. Available: ${target.quantity} ${target.unit}.`
        );
      }

      const tx: StockTransaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        businessId: user.businessId,
        productId: target.id,
        productName: target.name,
        sku: target.sku,
        type: params.type,
        quantity: params.quantity,
        previousQuantity: target.quantity,
        newQuantity,
        unitPrice: params.type === 'in' ? target.purchasePrice : target.sellingPrice,
        reason: params.reason || (params.type === 'in' ? 'Stock received' : 'Sale / Outgoing'),
        performedBy: user.displayName,
        idempotencyKey: key,
        timestamp: nowIso,
      };

      const newNotifs: AppNotification[] = [];
      if (newQuantity === 0) {
        newNotifs.push({
          id: `notif-${Date.now()}`,
          businessId: user.businessId,
          type: 'out_of_stock',
          title: `Out of Stock: ${target.name}`,
          message: `${target.name} just reached 0 ${target.unit}. Restock immediately.`,
          productId: target.id,
          read: false,
          createdAt: nowIso,
        });
      } else if (newQuantity <= target.minThreshold) {
        newNotifs.push({
          id: `notif-${Date.now()}`,
          businessId: user.businessId,
          type: 'low_stock',
          title: `Low Stock Alert: ${target.name}`,
          message: `${target.name} is now at ${newQuantity} ${target.unit} (threshold: ${target.minThreshold}).`,
          productId: target.id,
          read: false,
          createdAt: nowIso,
        });
      }

      setDemoState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === target.id ? { ...p, quantity: newQuantity, updatedAt: nowIso } : p
        ),
        transactions: [tx, ...prev.transactions],
        notifications: [...newNotifs, ...prev.notifications],
      }));
    } else if (db) {
      await runTransaction(db, async (transaction) => {
        const prodRef = doc(db!, 'products', params.productId);
        const prodSnap = await transaction.get(prodRef);
        if (!prodSnap.exists()) throw new Error('Product not found.');
        const prod = prodSnap.data() as Product;

        const txId = `tx-${key}`;
        const txRef = doc(db!, 'transactions', txId);
        const existingTx = await transaction.get(txRef);
        if (existingTx.exists()) {
          throw new Error('Duplicate transaction prevented.');
        }

        const newQuantity =
          params.type === 'in'
            ? prod.quantity + params.quantity
            : params.type === 'out'
              ? prod.quantity - params.quantity
              : params.quantity;

        if (newQuantity < 0) {
          throw new Error(
            `Insufficient stock for ${prod.name}. Available: ${prod.quantity} ${prod.unit}.`
          );
        }

        transaction.update(prodRef, { quantity: newQuantity, updatedAt: nowIso });
        transaction.set(txRef, {
          id: txId,
          businessId: user.businessId,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: params.type,
          quantity: params.quantity,
          previousQuantity: prod.quantity,
          newQuantity,
          unitPrice: params.type === 'in' ? prod.purchasePrice : prod.sellingPrice,
          reason: params.reason || 'Stock movement',
          performedBy: user.displayName,
          idempotencyKey: key,
          timestamp: nowIso,
        });
      });
    }

    addToast({
      type: 'success',
      title: 'Stock updated',
      description: `${params.type.toUpperCase()} ${params.quantity} units recorded.`,
    });
  };

  const addSupplier = async (data: Omit<Supplier, 'id' | 'businessId' | 'createdAt'>) => {
    if (!user) return;
    const id = `sup-${Date.now()}`;
    const newSup: Supplier = {
      ...data,
      id,
      businessId: user.businessId,
      createdAt: new Date().toISOString(),
    };
    if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, suppliers: [newSup, ...prev.suppliers] }));
    } else if (db) {
      await setDoc(doc(db, 'suppliers', id), newSup);
    }
    addToast({ type: 'success', title: 'Supplier added', description: data.name });
  };

  const updateSupplier = async (id: string, patch: Partial<Supplier>) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    } else if (db) {
      await updateDoc(doc(db, 'suppliers', id), patch);
    }
    addToast({ type: 'success', title: 'Supplier updated' });
  };

  const deleteSupplier = async (id: string) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.id !== id),
      }));
    } else if (db) {
      await deleteDoc(doc(db, 'suppliers', id));
    }
    addToast({ type: 'info', title: 'Supplier removed' });
  };

  const createPurchaseOrder = async (params: {
    supplierId: string;
    items: PurchaseOrderItem[];
    expectedDeliveryDate: string;
    notes?: string;
    status?: PurchaseOrderStatus;
  }) => {
    if (!user) return;
    const supplier = suppliers.find((s) => s.id === params.supplierId);
    const nowIso = new Date().toISOString();
    const id = `po-${Date.now()}`;
    const totalAmount = params.items.reduce((acc, i) => acc + i.totalCost, 0);
    const po: PurchaseOrder = {
      id,
      businessId: user.businessId,
      poNumber: `PO-${new Date().getFullYear()}-${String(purchaseOrders.length + 1).padStart(3, '0')}`,
      supplierId: params.supplierId,
      supplierName: supplier?.name ?? 'Unknown Supplier',
      status: params.status ?? 'draft',
      items: params.items,
      totalAmount,
      expectedDeliveryDate: params.expectedDeliveryDate,
      notes: params.notes ?? '',
      createdBy: user.displayName,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isDemoMode) {
      setDemoState((prev) => ({ ...prev, purchaseOrders: [po, ...prev.purchaseOrders] }));
    } else if (db) {
      await setDoc(doc(db, 'purchaseOrders', id), po);
    }
    addToast({
      type: 'success',
      title: `Purchase Order ${po.poNumber} created`,
      description: `Status: ${po.status.replace('_', ' ')}`,
    });
  };

  const updatePurchaseOrderStatus = async (
    poId: string,
    nextStatus: PurchaseOrderStatus
  ) => {
    if (!user) return;
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    const nowIso = new Date().toISOString();

    if (nextStatus === 'received' && po.status !== 'received') {
      // Atomically receive items into inventory
      for (const item of po.items) {
        await recordStockMovement({
          productId: item.productId,
          type: 'in',
          quantity: item.quantity,
          reason: `Received ${po.poNumber} from ${po.supplierName}`,
          idempotencyKey: `po-recv-${po.id}-${item.productId}`,
        });
      }
    }

    const patch: Partial<PurchaseOrder> = {
      status: nextStatus,
      updatedAt: nowIso,
      ...(nextStatus === 'ordered' ? { approvedBy: user.displayName } : {}),
    };

    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === poId ? { ...p, ...patch } : p
        ),
      }));
    } else if (db) {
      await updateDoc(doc(db, 'purchaseOrders', poId), patch);
    }

    addToast({
      type: 'success',
      title: `${po.poNumber} updated`,
      description: `Status changed to ${nextStatus.replace('_', ' ')}`,
    });
  };

  const markNotificationRead = async (id: string) => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      }));
    } else if (db) {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    }
  };

  const markAllNotificationsRead = async () => {
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
    } else if (db) {
      await Promise.all(
        notifications
          .filter((n) => !n.read)
          .map((n) => updateDoc(doc(db!, 'notifications', n.id), { read: true }))
      );
    }
  };

  const updateSettings = async (patch: Partial<BusinessSettings>) => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    if (isDemoMode) {
      setDemoState((prev) => ({
        ...prev,
        business: patch.businessName
          ? { ...prev.business, name: patch.businessName }
          : prev.business,
        settings: { ...prev.settings, ...patch, updatedAt: nowIso },
      }));
    } else if (db) {
      await updateDoc(doc(db, 'settings', user.businessId), {
        ...patch,
        updatedAt: nowIso,
      });
    }
    addToast({ type: 'success', title: 'Settings saved' });
  };

  const resetDemoData = () => {
    const fresh = createDemoDataset();
    const state: DemoPersistedState = {
      business: fresh.business,
      members: fresh.members,
      suppliers: fresh.suppliers,
      products: fresh.products,
      transactions: fresh.transactions,
      purchaseOrders: fresh.purchaseOrders,
      notifications: fresh.notifications,
      settings: fresh.settings,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    setDemoState(state);
    addToast({
      type: 'info',
      title: 'Demo dataset reset',
      description: 'Restored 34 sample products and 90 days of transaction history.',
    });
  };

  return (
    <AppContext.Provider
      value={{
        user,
        business,
        isDemoMode,
        isFirebaseReady: isFirebaseConfigured,
        authLoading,
        theme,
        language,
        setTheme,
        setLanguage,
        toggleTheme,
        products,
        transactions,
        suppliers,
        purchaseOrders,
        notifications,
        settings,
        members,
        recommendations,
        healthSummary,
        unreadNotificationsCount,
        loginDemo,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        addProduct,
        bulkImportProducts,
        updateProduct,
        deleteProduct,
        recordStockMovement,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        createPurchaseOrder,
        updatePurchaseOrderStatus,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        resetDemoData,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
