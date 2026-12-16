import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { createDemoDataset, DEMO_BUSINESS_ID } from '../shared/data/demoData';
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
} from '../shared/types';
import {
  calculateInventoryHealthScore,
  calculateRestockRecommendations,
  InventoryHealthSummary,
} from '../shared/utils/restocking';

const DEMO_STORAGE_KEY = 'stocksense_mobile_demo_state_v1';
const DEMO_SESSION_KEY = 'stocksense_mobile_demo_session_v1';
const THEME_STORAGE_KEY = 'stocksense_mobile_theme';
const LANG_STORAGE_KEY = 'stocksense_mobile_lang';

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

interface MobileAppContextValue {
  user: UserProfile | null;
  business: Business | null;
  isDemoMode: boolean;
  isFirebaseReady: boolean;
  authLoading: boolean;
  theme: ThemeMode;
  language: Language;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: Language) => void;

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

  loginDemo: (role?: UserRole) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    businessName: string
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;

  addProduct: (
    data: Omit<Product, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  recordStockMovement: (params: {
    productId: string;
    type: TransactionType;
    quantity: number;
    reason: string;
    idempotencyKey?: string;
  }) => Promise<void>;

  addSupplier: (
    data: Omit<Supplier, 'id' | 'businessId' | 'createdAt'>
  ) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;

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

  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateSettings: (patch: Partial<BusinessSettings>) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const MobileAppContext = createContext<MobileAppContextValue | undefined>(undefined);

function buildInitialDemoState(): DemoPersistedState {
  const fresh = createDemoDataset();
  return {
    business: fresh.business,
    members: fresh.members,
    suppliers: fresh.suppliers,
    products: fresh.products,
    transactions: fresh.transactions,
    purchaseOrders: fresh.purchaseOrders,
    notifications: fresh.notifications,
    settings: fresh.settings,
  };
}

export const MobileAppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [language, setLanguageState] = useState<Language>('en');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [demoState, setDemoState] = useState<DemoPersistedState>(() =>
    buildInitialDemoState()
  );

  const [fbBusiness, setFbBusiness] = useState<Business | null>(null);
  const [fbProducts, setFbProducts] = useState<Product[]>([]);
  const [fbTransactions, setFbTransactions] = useState<StockTransaction[]>([]);
  const [fbSuppliers, setFbSuppliers] = useState<Supplier[]>([]);
  const [fbPurchaseOrders, setFbPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [fbNotifications, setFbNotifications] = useState<AppNotification[]>([]);
  const [fbMembers, setFbMembers] = useState<BusinessMember[]>([]);
  const [fbSettings, setFbSettings] = useState<BusinessSettings>(demoState.settings);

  // Hydrate theme, language, and session from AsyncStorage
  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      try {
        const [savedTheme, savedLang, savedRole, savedDemo] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(LANG_STORAGE_KEY),
          AsyncStorage.getItem(DEMO_SESSION_KEY),
          AsyncStorage.getItem(DEMO_STORAGE_KEY),
        ]);

        if (!mounted) return;
        if (savedTheme === 'dark' || savedTheme === 'light') setThemeState(savedTheme);
        if (savedLang === 'en' || savedLang === 'te' || savedLang === 'hi') {
          setLanguageState(savedLang);
        }

        if (savedDemo) {
          try {
            const parsed = JSON.parse(savedDemo) as DemoPersistedState;
            if (parsed?.products?.length > 0) setDemoState(parsed);
          } catch {
            // ignore corrupted storage
          }
        }

        if (savedRole === 'admin' || savedRole === 'employee') {
          setIsDemoMode(true);
          setUser({
            uid: savedRole === 'admin' ? 'demo-admin' : 'demo-employee',
            email:
              savedRole === 'admin'
                ? 'admin@stocksense.demo'
                : 'staff@stocksense.demo',
            displayName:
              savedRole === 'admin'
                ? 'Harshith (Store Admin)'
                : 'Priya (Inventory Staff)',
            role: savedRole,
            businessId: DEMO_BUSINESS_ID,
            createdAt: new Date().toISOString(),
          });
          setAuthLoading(false);
          return;
        }
      } finally {
        if (!isFirebaseConfigured || !auth || !db) {
          if (mounted) setAuthLoading(false);
        }
      }
    };

    bootstrap();

    if (!isFirebaseConfigured || !auth || !db) {
      return () => {
        mounted = false;
      };
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      const savedRole = await AsyncStorage.getItem(DEMO_SESSION_KEY);
      if (savedRole === 'admin' || savedRole === 'employee') return;

      if (!fbUser) {
        setUser(null);
        setAuthLoading(false);
        return;
      }

      try {
        const userSnap = await getDoc(doc(db!, 'users', fbUser.uid));
        if (userSnap.exists()) {
          setUser(userSnap.data() as UserProfile);
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  // Persist demo state in AsyncStorage whenever modified
  useEffect(() => {
    if (isDemoMode) {
      AsyncStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState)).catch(() => {});
    }
  }, [demoState, isDemoMode]);

  // Real-time Firestore sync (shared collections with website)
  useEffect(() => {
    if (isDemoMode || !isFirebaseConfigured || !db || !user?.businessId) return;
    const bizId = user.businessId;

    const unsubs = [
      onSnapshot(doc(db, 'businesses', bizId), (snap) => {
        if (snap.exists()) setFbBusiness(snap.data() as Business);
      }),
      onSnapshot(doc(db, 'settings', bizId), (snap) => {
        if (snap.exists()) setFbSettings(snap.data() as BusinessSettings);
      }),
      onSnapshot(
        query(collection(db, 'products'), where('businessId', '==', bizId)),
        (snap) => {
          setFbProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)));
        }
      ),
      onSnapshot(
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
      ),
      onSnapshot(
        query(collection(db, 'suppliers'), where('businessId', '==', bizId)),
        (snap) => {
          setFbSuppliers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Supplier)));
        }
      ),
      onSnapshot(
        query(collection(db, 'purchaseOrders'), where('businessId', '==', bizId)),
        (snap) => {
          setFbPurchaseOrders(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as PurchaseOrder))
          );
        }
      ),
      onSnapshot(
        query(collection(db, 'notifications'), where('businessId', '==', bizId)),
        (snap) => {
          setFbNotifications(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification))
          );
        }
      ),
      onSnapshot(
        query(collection(db, 'members'), where('businessId', '==', bizId)),
        (snap) => {
          setFbMembers(
            snap.docs.map((d) => ({ id: d.id, ...d.data() } as BusinessMember))
          );
        }
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [isDemoMode, user?.businessId]);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANG_STORAGE_KEY, next).catch(() => {});
  };

  const loginDemo = useCallback(async (role: UserRole = 'admin') => {
    await AsyncStorage.setItem(DEMO_SESSION_KEY, role);
    const savedDemo = await AsyncStorage.getItem(DEMO_STORAGE_KEY);
    if (savedDemo) {
      try {
        const parsed = JSON.parse(savedDemo) as DemoPersistedState;
        if (parsed?.products?.length > 0) setDemoState(parsed);
      } catch {
        setDemoState(buildInitialDemoState());
      }
    } else {
      const fresh = buildInitialDemoState();
      setDemoState(fresh);
      await AsyncStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    }

    setIsDemoMode(true);
    setUser({
      uid: role === 'admin' ? 'demo-admin' : 'demo-employee',
      email: role === 'admin' ? 'admin@stocksense.demo' : 'staff@stocksense.demo',
      displayName:
        role === 'admin' ? 'Harshith (Store Admin)' : 'Priya (Inventory Staff)',
      role,
      businessId: DEMO_BUSINESS_ID,
      createdAt: new Date().toISOString(),
    });
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured. Use Offline Demo Mode.');
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemoMode(false);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    businessName: string
  ) => {
    if (!auth || !db) {
      throw new Error('Firebase is not configured. Use Offline Demo Mode.');
    }
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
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

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
    if (isDemoMode) {
      setIsDemoMode(false);
      setUser(null);
      return;
    }
    if (auth) await firebaseSignOut(auth);
    setUser(null);
  };

  const business = isDemoMode ? demoState.business : fbBusiness;
  const products = isDemoMode ? demoState.products : fbProducts;
  const transactions = isDemoMode ? demoState.transactions : fbTransactions;
  const suppliers = isDemoMode ? demoState.suppliers : fbSuppliers;
  const purchaseOrders = isDemoMode ? demoState.purchaseOrders : fbPurchaseOrders;
  const notifications = isDemoMode ? demoState.notifications : fbNotifications;
  const settings = isDemoMode ? demoState.settings : fbSettings;
  const members = isDemoMode ? demoState.members : fbMembers;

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
      const duplicate = demoState.transactions.find(
        (t) =>
          t.idempotencyKey === key ||
          (t.productId === params.productId &&
            t.type === params.type &&
            t.quantity === params.quantity &&
            Date.now() - new Date(t.timestamp).getTime() < 5000)
      );
      if (duplicate) {
        throw new Error('Duplicate transaction prevented. Please wait a moment.');
      }

      const target = demoState.products.find((p) => p.id === params.productId);
      if (!target) throw new Error('Product not found.');

      const newQuantity =
        params.type === 'in'
          ? target.quantity + params.quantity
          : params.type === 'out'
            ? target.quantity - params.quantity
            : params.quantity;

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
        reason:
          params.reason ||
          (params.type === 'in' ? 'Mobile stock receipt' : 'Mobile sale / dispatch'),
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
          reason: params.reason || 'Mobile stock movement',
          performedBy: user.displayName,
          idempotencyKey: key,
          timestamp: nowIso,
        });
      });
    }
  };

  const addSupplier = async (
    data: Omit<Supplier, 'id' | 'businessId' | 'createdAt'>
  ) => {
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
      poNumber: `PO-${new Date().getFullYear()}-${String(
        purchaseOrders.length + 1
      ).padStart(3, '0')}`,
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
      setDemoState((prev) => ({
        ...prev,
        purchaseOrders: [po, ...prev.purchaseOrders],
      }));
    } else if (db) {
      await setDoc(doc(db, 'purchaseOrders', id), po);
    }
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
  };

  const resetDemoData = async () => {
    const fresh = buildInitialDemoState();
    await AsyncStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    setDemoState(fresh);
  };

  return (
    <MobileAppContext.Provider
      value={{
        user,
        business,
        isDemoMode,
        isFirebaseReady: isFirebaseConfigured,
        authLoading,
        theme,
        language,
        setTheme,
        toggleTheme,
        setLanguage,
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
        resetPassword,
        logout,
        addProduct,
        updateProduct,
        deleteProduct,
        recordStockMovement,
        addSupplier,
        deleteSupplier,
        createPurchaseOrder,
        updatePurchaseOrderStatus,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </MobileAppContext.Provider>
  );
};

export function useMobileApp(): MobileAppContextValue {
  const ctx = useContext(MobileAppContext);
  if (!ctx) throw new Error('useMobileApp must be used inside MobileAppProvider');
  return ctx;
}
