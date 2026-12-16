# StockSense AI — Intelligent Inventory Management (PS-L01)

StockSense AI is a full-stack Logistics & Supply Chain Intelligence web application designed for small retailers, pharmacies, and growing businesses to monitor stock health, prevent stockouts, detect excess inventory, forecast demand, and streamline supplier purchase orders.

## Key Features
- **Intelligent Restocking Engine**: Computes Average Daily Demand, Reorder Point (`ADD × Lead Time + Safety Stock`), Days Until Stockout, and Suggested Restock while accounting for pending Purchase Orders.
- **Demand Forecasting & What-If Simulation**: 7/14-day Simple Moving Average + Ordinary Least Squares Linear Regression predicting 7, 14, and 30-day demand with trend detection and interactive surge/lead-time simulation.
- **Atomic Stock Movements**: Prevents negative stock and duplicate transactions using Firestore `runTransaction` (or atomic localStorage updates in Demo Mode).
- **Product Management & CSV Import**: Search, filter, camera/manual barcode scanner (`html5-qrcode`), and bulk CSV import.
- **Suppliers & Purchase Orders**: Draft, submit, confirm-to-approve, and receive POs (automatically updating inventory on receipt).
- **Multi-Format Reporting**: Daily/weekly/monthly analytics, valuation, fast/slow movers, and **PDF, Excel (.xlsx), and CSV** exports.
- **Multi-Language & Theme**: English, Telugu (`తెలుగు`), and Hindi (`हिन्दी`) support with Dark & Light modes.
- **Grounded AI Assistant**: Optional Gemini API integration (with offline deterministic fallback) grounded strictly in authorized inventory data.
- **Offline Demo Mode**: 34 sample products and 90 days of synthetic transaction history persisted in `localStorage`.

## Local Setup

```bash
npm install
npm run dev
```

Run automated tests & production build:

```bash
npm test
npm run build
```

## Connecting Firebase (Spark Free Tier)
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** (Email/Password and Google Sign-In) and **Cloud Firestore**.
3. Copy `.env.example` to `.env` and fill in your Firebase Web App credentials:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
4. Deploy Firestore Security Rules, Indexes, and Hosting:
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   npm run build
   firebase deploy --only hosting
   ```

## Hackathon Demonstration Script (2 Minutes)
1. **Landing & Instant Demo**: Open the app and click **Try Interactive Demo (34 Products)** to enter Apex Retail & Pharmacy.
2. **Dashboard & Critical Alert**: Highlight the Inventory Health Score (`Grade B`), 14-day Incoming vs Outgoing chart, and the **Basmati Rice (5kg)** alert (*15 bags remaining, 5/day demand → 3 days until stockout*).
3. **Forecasting & What-If**: Open **Demand Forecasting**, select Basmati Rice, show the 7/14/30-day forecast chart, and slide the **What-If Demand Multiplier** to `1.5x` to see stockout days drop and restock quantity update live.
4. **Restocking → Purchase Order → Receive**: On **Restocking Engine**, click **Draft PO** for any low/critical item, approve it with the confirmation dialog on **Purchase Orders**, and click **Mark Received & Update Stock** to watch inventory update atomically.
5. **Reports & AI Assistant**: Export a **PDF** valuation report on **Reports & Exports**, then open the **AI Inventory Assistant** and ask *"Which items are critical?"*.

---

## Android Mobile Application (`mobile/`)

StockSense AI includes a genuine **React Native + Expo + TypeScript** Android application inside `mobile/` that shares the same Firebase project, Firestore collections, role-based security rules, forecasting algorithms, restocking engine, and 34-product demo dataset as the web app.

### Running in Development (Expo Go / Emulator)
1. Install mobile dependencies:
   ```bash
   cd mobile
   npm install
   ```
2. (Optional) To sync live with your Firebase project, copy `mobile/.env.example` to `mobile/.env` and set the same `EXPO_PUBLIC_FIREBASE_*` keys as your root `.env`. Leave blank for Offline Demo Mode.
3. Start the Expo dev server:
   ```bash
   npx expo start
   ```
   Scan the QR code with **Expo Go** on Android, or press `a` if an Android emulator is running.

### Building an Installable Android APK (EAS Build)
`mobile/eas.json` is pre-configured with an installable Android APK profile (`preview` and `production`).

```bash
cd mobile
npx eas login
npx eas build -p android --profile preview
```

Once the build finishes, download the generated `.apk` from the EAS link (or install via ADB if connected locally):
```bash
adb install path/to/stocksense-ai.apk
```
