# Kode Lengkap Aplikasi — Sistem Laporan SPJ & Kwitansi BOSP

Berkas ini berisi seluruh kode sumber dan konfigurasi proyek **Sistem Laporan SPJ & Kwitansi BOSP** (Next.js App Router + TypeScript + Tailwind CSS v4 + Firebase Auth & Cloud Firestore).

## Cara Menjalankan Lokal

```bash
npm install
npm run dev
```

## Daftar Berkas (32 berkas)

1. [`package.json`](#package-json)
2. [`tsconfig.json`](#tsconfig-json)
3. [`next.config.ts`](#next-config-ts)
4. [`postcss.config.mjs`](#postcss-config-mjs)
5. [`eslint.config.mjs`](#eslint-config-mjs)
6. [`.eslintrc.json`](#eslintrc-json)
7. [`.env.example`](#env-example)
8. [`metadata.json`](#metadata-json)
9. [`firebase-applet-config.json`](#firebase-applet-config-json)
10. [`firebase-blueprint.json`](#firebase-blueprint-json)
11. [`firestore.rules`](#firestore-rules)
12. [`app/globals.css`](#app-globals-css)
13. [`app/layout.tsx`](#app-layout-tsx)
14. [`app/page.tsx`](#app-page-tsx)
15. [`lib/types.ts`](#lib-types-ts)
16. [`lib/utils.ts`](#lib-utils-ts)
17. [`lib/default-data.ts`](#lib-default-data-ts)
18. [`lib/formatters.ts`](#lib-formatters-ts)
19. [`lib/firebase.ts`](#lib-firebase-ts)
20. [`lib/firestore-service.ts`](#lib-firestore-service-ts)
21. [`lib/master-io.ts`](#lib-master-io-ts)
22. [`hooks/use-mobile.ts`](#hooks-use-mobile-ts)
23. [`components/ErrorBoundary.tsx`](#components-errorboundary-tsx)
24. [`components/LoginPage.tsx`](#components-loginpage-tsx)
25. [`components/AccountStatusGate.tsx`](#components-accountstatusgate-tsx)
26. [`components/DocumentPreview.tsx`](#components-documentpreview-tsx)
27. [`components/Tab1ReportBuilder.tsx`](#components-tab1reportbuilder-tsx)
28. [`components/Tab2MasterActivities.tsx`](#components-tab2masteractivities-tsx)
29. [`components/Tab3MasterRecipients.tsx`](#components-tab3masterrecipients-tsx)
30. [`components/Tab4SchoolProfile.tsx`](#components-tab4schoolprofile-tsx)
31. [`components/Tab5UserManagement.tsx`](#components-tab5usermanagement-tsx)
32. [`components/BospWorkspace.tsx`](#components-bospworkspace-tsx)

---

## `package.json`

```json
{
  "name": "ai-studio-applet",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "clean": "next clean"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@hookform/resolvers": "^5.2.1",
    "autoprefixer": "^10.4.21",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "firebase": "^13.5.0",
    "lucide-react": "^0.553.0",
    "motion": "^12.23.24",
    "next": "^15.4.9",
    "postcss": "^8.5.6",
    "react": "^19.2.1",
    "react-dom": "^19.2.1",
    "read-excel-file": "^9.3.26",
    "tailwind-merge": "^3.3.1",
    "write-excel-file": "^4.1.13"
  },
  "devDependencies": {
    "@firebase/eslint-plugin-security-rules": "^0.0.2",
    "@tailwindcss/postcss": "4.1.11",
    "@tailwindcss/typography": "^0.5.19",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "9.39.1",
    "eslint-config-next": "16.0.8",
    "firebase-tools": "^15.0.0",
    "tailwindcss": "4.1.11",
    "tw-animate-css": "^1.4.0",
    "typescript": "5.9.3"
  }
}
```

---

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

---

## `next.config.ts`

```ts
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
```

---

## `postcss.config.mjs`

```javascript
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
};

export default config;
```

---

## `eslint.config.mjs`

```javascript
import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

export default defineConfig([
  {
    ignores: ["dist/**/*", ".next/**/*"],
  },
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    extends: [...next],
  },
  firebaseRulesPlugin.configs["flat/recommended"],
]);
```

---

## `.eslintrc.json`

```json
{
  "extends": "next"
}
```

---

## `.env.example`

```text
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

---

## `metadata.json`

```json
{
  "name": "Sistem Laporan SPJ & Kwitansi BOSP",
  "description": "Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
```

---

## `firebase-applet-config.json`

```json
{
  "projectId": "inspired-deck-mf38q",
  "appId": "1:402775876615:web:384789da1dc6c6931bb6a2",
  "apiKey": "AIzaSyAAraC-TDSlBjzV4pdC08XnbVpPAKU228s",
  "authDomain": "inspired-deck-mf38q.firebaseapp.com",
  "firestoreDatabaseId": "ai-studio-sistemlaporanspj-d85703df-1038-4214-9cfe-f46acac55b08",
  "storageBucket": "inspired-deck-mf38q.firebasestorage.app",
  "messagingSenderId": "402775876615",
  "measurementId": "",
  "oAuthClientId": "402775876615-dqn47ki0aqjkb4e8jb66nr67cubsc08a.apps.googleusercontent.com",
  "recaptchaSiteKey": ""
}
```

---

## `firebase-blueprint.json`

```json
{
  "entities": {
    "SystemBootstrap": {
      "title": "SystemBootstrap",
      "description": "Dokumen kunci atomik untuk menetapkan Admin pertama sistem.",
      "type": "object",
      "properties": {
        "adminUid": {
          "type": "string",
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["adminUid", "createdAt"]
    },
    "UserAccount": {
      "title": "UserAccount",
      "description": "Akun pengguna terdaftar beserta peran (admin/operator) dan status persetujuan (pending/active/disabled).",
      "type": "object",
      "properties": {
        "uid": {
          "type": "string",
          "maxLength": 128,
          "pattern": "^[a-zA-Z0-9_\\-]+$"
        },
        "email": {
          "type": "string",
          "maxLength": 200
        },
        "displayName": {
          "type": "string",
          "maxLength": 150
        },
        "role": {
          "type": "string",
          "enum": ["admin", "operator"]
        },
        "status": {
          "type": "string",
          "enum": ["pending", "active", "disabled"]
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        },
        "updatedAt": {
          "type": "string",
          "format": "date-time"
        }
      },
      "required": ["uid", "email", "displayName", "role", "status", "createdAt", "updatedAt"]
    },
    "SchoolProfile": {
      "title": "SchoolProfile",
      "description": "Identitas sekolah bersama, pejabat penandatangan, kop surat 3 baris, alamat, dan dua logo kop surat.",
      "type": "object",
      "properties": {
        "schoolName": { "type": "string", "maxLength": 200 },
        "addressRegion": { "type": "string", "maxLength": 300 },
        "principalName": { "type": "string", "maxLength": 200 },
        "principalNip": { "type": "string", "maxLength": 60 },
        "treasurerName": { "type": "string", "maxLength": 200 },
        "treasurerNip": { "type": "string", "maxLength": 60 },
        "letterheadLine1": { "type": "string", "maxLength": 200 },
        "letterheadLine2": { "type": "string", "maxLength": 200 },
        "letterheadLine3": { "type": "string", "maxLength": 200 },
        "letterheadSize1": { "type": "number" },
        "letterheadSize2": { "type": "number" },
        "letterheadSize3": { "type": "number" },
        "logoLeftDataUrl": { "type": "string", "maxLength": 300000 },
        "logoRightDataUrl": { "type": "string", "maxLength": 300000 },
        "createdBy": { "type": "string", "maxLength": 128 },
        "updatedBy": { "type": "string", "maxLength": 128 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "schoolName",
        "addressRegion",
        "principalName",
        "principalNip",
        "treasurerName",
        "treasurerNip",
        "letterheadLine1",
        "letterheadLine2",
        "letterheadLine3",
        "logoLeftDataUrl",
        "logoRightDataUrl",
        "createdBy",
        "updatedBy",
        "createdAt",
        "updatedAt"
      ]
    },
    "MasterActivity": {
      "title": "MasterActivity",
      "description": "Data master kegiatan ARKAS bersama beserta kode rekening dan uraian pembayaran default.",
      "type": "object",
      "properties": {
        "id": { "type": "string", "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "arkasCode": { "type": "string", "maxLength": 300 },
        "activityCode": { "type": "string", "maxLength": 100 },
        "activityName": { "type": "string", "maxLength": 250 },
        "accountCode": { "type": "string", "maxLength": 300 },
        "accountNumber": { "type": "string", "maxLength": 100 },
        "accountName": { "type": "string", "maxLength": 250 },
        "paymentDescription": { "type": "string", "maxLength": 500 },
        "createdBy": { "type": "string", "maxLength": 128 },
        "updatedBy": { "type": "string", "maxLength": 128 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "id",
        "arkasCode",
        "accountCode",
        "paymentDescription",
        "createdBy",
        "updatedBy",
        "createdAt",
        "updatedAt"
      ]
    },
    "MasterRecipient": {
      "title": "MasterRecipient",
      "description": "Data master penerima honorarium bersama (guru, tenaga kependidikan, atau instruktur eksternal).",
      "type": "object",
      "properties": {
        "id": { "type": "string", "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "fullName": { "type": "string", "maxLength": 200 },
        "roleStatus": { "type": "string", "maxLength": 100 },
        "nipOrNuptk": { "type": "string", "maxLength": 100 },
        "bankAccount": { "type": "string", "maxLength": 100 },
        "createdBy": { "type": "string", "maxLength": 128 },
        "updatedBy": { "type": "string", "maxLength": 128 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "id",
        "fullName",
        "roleStatus",
        "nipOrNuptk",
        "bankAccount",
        "createdBy",
        "updatedBy",
        "createdAt",
        "updatedAt"
      ]
    },
    "ArchivedSpjReport": {
      "title": "ArchivedSpjReport",
      "description": "Laporan SPJ BOSP bersama yang tersimpan beserta daftar baris penerima transaksi.",
      "type": "object",
      "properties": {
        "id": { "type": "string", "maxLength": 128, "pattern": "^[a-zA-Z0-9_\\-]+$" },
        "activityId": { "type": "string", "maxLength": 128 },
        "arkasCode": { "type": "string", "maxLength": 300 },
        "activityCode": { "type": "string", "maxLength": 100 },
        "activityName": { "type": "string", "maxLength": 250 },
        "accountCode": { "type": "string", "maxLength": 300 },
        "accountNumber": { "type": "string", "maxLength": 100 },
        "accountName": { "type": "string", "maxLength": 250 },
        "paymentDescription": { "type": "string", "maxLength": 500 },
        "fiscalYear": { "type": "string", "maxLength": 20 },
        "fundingSource": { "type": "string", "maxLength": 100 },
        "periodStage": { "type": "string", "maxLength": 150 },
        "placeAndDate": { "type": "string", "maxLength": 150 },
        "attachmentTitle": { "type": "string", "maxLength": 300 },
        "printFont": { "type": "string", "enum": ["times", "arial"] },
        "items": { "type": "array" },
        "totalGross": { "type": "number" },
        "totalPph21": { "type": "number" },
        "totalNet": { "type": "number" },
        "terbilangText": { "type": "string", "maxLength": 500 },
        "savedAt": { "type": "string", "maxLength": 60 },
        "createdBy": { "type": "string", "maxLength": 128 },
        "updatedBy": { "type": "string", "maxLength": 128 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "id",
        "activityId",
        "arkasCode",
        "accountCode",
        "paymentDescription",
        "fiscalYear",
        "fundingSource",
        "periodStage",
        "placeAndDate",
        "attachmentTitle",
        "printFont",
        "items",
        "totalGross",
        "totalPph21",
        "totalNet",
        "terbilangText",
        "savedAt",
        "createdBy",
        "updatedBy",
        "createdAt",
        "updatedAt"
      ]
    }
  },
  "firestore": {
    "/system/{docId}": {
      "schema": { "$ref": "#/entities/SystemBootstrap" },
      "description": "Klaim atomik admin pertama pada dokumen bootstrap."
    },
    "/user_accounts/{userId}": {
      "schema": { "$ref": "#/entities/UserAccount" },
      "description": "Daftar akun pengguna, peran (admin/operator), dan status persetujuan (pending/active/disabled)."
    },
    "/school_profile/{docId}": {
      "schema": { "$ref": "#/entities/SchoolProfile" },
      "description": "Profil sekolah bersama dan dua logo kop surat (docId: main)."
    },
    "/activities/{activityId}": {
      "schema": { "$ref": "#/entities/MasterActivity" },
      "description": "Koleksi bersama Master Kegiatan ARKAS sekolah."
    },
    "/recipients/{recipientId}": {
      "schema": { "$ref": "#/entities/MasterRecipient" },
      "description": "Koleksi bersama Master Penerima honorarium sekolah."
    },
    "/archives/{reportId}": {
      "schema": { "$ref": "#/entities/ArchivedSpjReport" },
      "description": "Koleksi bersama laporan SPJ & Kwitansi BOSP yang tersimpan."
    }
  }
}
```

---

## `firestore.rules`

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Global default-deny safety net
    match /{document=**} {
      allow read, write: if false;
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isVerifiedUser() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function isBootstrapAdminEmail() {
      return isVerifiedUser() && request.auth.token.email == 'samebrewing.coffehouse@gmail.com';
    }

    function userAccountExists(uid) {
      return exists(/databases/$(database)/documents/user_accounts/$(uid));
    }

    function getUserAccount(uid) {
      return get(/databases/$(database)/documents/user_accounts/$(uid)).data;
    }

    function isAdmin() {
      return isVerifiedUser() && (
        isBootstrapAdminEmail() ||
        (
          userAccountExists(request.auth.uid) &&
          getUserAccount(request.auth.uid).role == 'admin' &&
          getUserAccount(request.auth.uid).status == 'active'
        )
      );
    }

    function isActiveMember() {
      return isAdmin() || (
        isVerifiedUser() &&
        userAccountExists(request.auth.uid) &&
        getUserAccount(request.auth.uid).status == 'active'
      );
    }

    function isValidUserAccount(data, userId) {
      return data.keys().hasAll(['uid', 'email', 'displayName', 'role', 'status', 'createdAt', 'updatedAt'])
        && data.keys().hasOnly(['uid', 'email', 'displayName', 'role', 'status', 'createdAt', 'updatedAt'])
        && data.uid is string && data.uid == userId && isValidId(data.uid)
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 200
        && data.displayName is string && data.displayName.size() >= 1 && data.displayName.size() <= 150
        && data.role is string && (data.role == 'admin' || data.role == 'operator')
        && data.status is string && (data.status == 'pending' || data.status == 'active' || data.status == 'disabled')
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidSchoolProfile(data) {
      return data.keys().hasAll([
          'schoolName', 'addressRegion', 'principalName', 'principalNip',
          'treasurerName', 'treasurerNip', 'letterheadLine1', 'letterheadLine2',
          'letterheadLine3', 'logoLeftDataUrl', 'logoRightDataUrl',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'schoolName', 'addressRegion', 'principalName', 'principalNip',
          'treasurerName', 'treasurerNip', 'letterheadLine1', 'letterheadLine2',
          'letterheadLine3', 'letterheadSize1', 'letterheadSize2', 'letterheadSize3',
          'logoLeftDataUrl', 'logoRightDataUrl',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.schoolName is string && data.schoolName.size() >= 1 && data.schoolName.size() <= 200
        && data.addressRegion is string && data.addressRegion.size() >= 1 && data.addressRegion.size() <= 300
        && data.principalName is string && data.principalName.size() >= 1 && data.principalName.size() <= 200
        && data.principalNip is string && data.principalNip.size() >= 1 && data.principalNip.size() <= 60
        && data.treasurerName is string && data.treasurerName.size() >= 1 && data.treasurerName.size() <= 200
        && data.treasurerNip is string && data.treasurerNip.size() >= 1 && data.treasurerNip.size() <= 60
        && data.letterheadLine1 is string && data.letterheadLine1.size() >= 1 && data.letterheadLine1.size() <= 200
        && data.letterheadLine2 is string && data.letterheadLine2.size() >= 1 && data.letterheadLine2.size() <= 200
        && data.letterheadLine3 is string && data.letterheadLine3.size() >= 1 && data.letterheadLine3.size() <= 200
        && (!('letterheadSize1' in data) || (data.letterheadSize1 is number && data.letterheadSize1 >= 8 && data.letterheadSize1 <= 24))
        && (!('letterheadSize2' in data) || (data.letterheadSize2 is number && data.letterheadSize2 >= 8 && data.letterheadSize2 <= 24))
        && (!('letterheadSize3' in data) || (data.letterheadSize3 is number && data.letterheadSize3 >= 8 && data.letterheadSize3 <= 24))
        && data.logoLeftDataUrl is string && data.logoLeftDataUrl.size() <= 300000
        && data.logoRightDataUrl is string && data.logoRightDataUrl.size() <= 300000
        && data.createdBy is string && isValidId(data.createdBy)
        && data.updatedBy is string && data.updatedBy == request.auth.uid && isValidId(data.updatedBy)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidActivity(data, activityId) {
      return data.keys().hasAll([
          'id', 'arkasCode', 'accountCode', 'paymentDescription',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'id', 'arkasCode', 'activityCode', 'activityName',
          'accountCode', 'accountNumber', 'accountName',
          'paymentDescription', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.id is string && data.id == activityId && isValidId(data.id)
        && data.arkasCode is string && data.arkasCode.size() >= 1 && data.arkasCode.size() <= 300
        && (!('activityCode' in data) || (data.activityCode is string && data.activityCode.size() <= 100))
        && (!('activityName' in data) || (data.activityName is string && data.activityName.size() <= 250))
        && data.accountCode is string && data.accountCode.size() >= 1 && data.accountCode.size() <= 300
        && (!('accountNumber' in data) || (data.accountNumber is string && data.accountNumber.size() <= 100))
        && (!('accountName' in data) || (data.accountName is string && data.accountName.size() <= 250))
        && data.paymentDescription is string && data.paymentDescription.size() >= 1 && data.paymentDescription.size() <= 500
        && data.createdBy is string && isValidId(data.createdBy)
        && data.updatedBy is string && data.updatedBy == request.auth.uid && isValidId(data.updatedBy)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidRecipient(data, recipientId) {
      return data.keys().hasAll([
          'id', 'fullName', 'roleStatus', 'nipOrNuptk', 'bankAccount',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'id', 'fullName', 'roleStatus', 'nipOrNuptk', 'bankAccount',
          'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.id is string && data.id == recipientId && isValidId(data.id)
        && data.fullName is string && data.fullName.size() >= 1 && data.fullName.size() <= 200
        && data.roleStatus is string && data.roleStatus.size() >= 1 && data.roleStatus.size() <= 100
        && data.nipOrNuptk is string && data.nipOrNuptk.size() >= 1 && data.nipOrNuptk.size() <= 100
        && data.bankAccount is string && data.bankAccount.size() >= 1 && data.bankAccount.size() <= 100
        && data.createdBy is string && isValidId(data.createdBy)
        && data.updatedBy is string && data.updatedBy == request.auth.uid && isValidId(data.updatedBy)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    function isValidArchiveReport(data, reportId) {
      return data.keys().hasAll([
          'id', 'activityId', 'arkasCode', 'accountCode', 'paymentDescription',
          'fiscalYear', 'fundingSource', 'periodStage', 'placeAndDate', 'attachmentTitle',
          'printFont', 'items', 'totalGross', 'totalPph21', 'totalNet', 'terbilangText',
          'savedAt', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.keys().hasOnly([
          'id', 'activityId', 'arkasCode', 'activityCode', 'activityName',
          'accountCode', 'accountNumber', 'accountName', 'paymentDescription',
          'fiscalYear', 'fundingSource', 'periodStage', 'placeAndDate', 'attachmentTitle',
          'printFont', 'items', 'totalGross', 'totalPph21', 'totalNet', 'terbilangText',
          'savedAt', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt'
        ])
        && data.id is string && data.id == reportId && isValidId(data.id)
        && data.activityId is string && data.activityId.size() <= 128
        && data.arkasCode is string && data.arkasCode.size() >= 1 && data.arkasCode.size() <= 300
        && (!('activityCode' in data) || (data.activityCode is string && data.activityCode.size() <= 100))
        && (!('activityName' in data) || (data.activityName is string && data.activityName.size() <= 250))
        && data.accountCode is string && data.accountCode.size() >= 1 && data.accountCode.size() <= 300
        && (!('accountNumber' in data) || (data.accountNumber is string && data.accountNumber.size() <= 100))
        && (!('accountName' in data) || (data.accountName is string && data.accountName.size() <= 250))
        && data.paymentDescription is string && data.paymentDescription.size() >= 1 && data.paymentDescription.size() <= 500
        && data.fiscalYear is string && data.fiscalYear.size() >= 1 && data.fiscalYear.size() <= 20
        && data.fundingSource is string && data.fundingSource.size() >= 1 && data.fundingSource.size() <= 100
        && data.periodStage is string && data.periodStage.size() >= 1 && data.periodStage.size() <= 150
        && data.placeAndDate is string && data.placeAndDate.size() >= 1 && data.placeAndDate.size() <= 150
        && data.attachmentTitle is string && data.attachmentTitle.size() >= 1 && data.attachmentTitle.size() <= 300
        && data.printFont is string && (data.printFont == 'times' || data.printFont == 'arial')
        && data.items is list && data.items.size() >= 1 && data.items.size() <= 100 && data.items[0] is map
        && data.totalGross is number && data.totalGross >= 0
        && data.totalPph21 is number && data.totalPph21 >= 0
        && data.totalNet is number && data.totalNet >= 0
        && data.terbilangText is string && data.terbilangText.size() >= 1 && data.terbilangText.size() <= 500
        && data.savedAt is string && data.savedAt.size() >= 1 && data.savedAt.size() <= 60
        && data.createdBy is string && isValidId(data.createdBy)
        && data.updatedBy is string && data.updatedBy == request.auth.uid && isValidId(data.updatedBy)
        && data.createdAt is timestamp
        && data.updatedAt is timestamp;
    }

    // Atomic First-Run Admin Bootstrap Lock
    match /system/{docId} {
      allow get: if isVerifiedUser() && docId == 'bootstrap';
      allow list: if false;
      allow create: if isVerifiedUser()
        && docId == 'bootstrap'
        && !exists(/databases/$(database)/documents/system/bootstrap)
        && incoming().keys().hasAll(['adminUid', 'createdAt'])
        && incoming().keys().hasOnly(['adminUid', 'createdAt'])
        && incoming().adminUid is string && incoming().adminUid == request.auth.uid
        && incoming().createdAt == request.time
        && existsAfter(/databases/$(database)/documents/user_accounts/$(request.auth.uid));
      allow update, delete: if false;
    }

    // RBAC User Accounts & Approval Queue
    match /user_accounts/{userId} {
      allow get: if isVerifiedUser() && isValidId(userId) && (request.auth.uid == userId || isAdmin());
      allow list: if isAdmin();
      allow create: if isVerifiedUser()
        && isValidId(userId)
        && isValidUserAccount(incoming(), userId)
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time
        && (
          isAdmin() ||
          (
            request.auth.uid == userId && (
              (
                (
                  isBootstrapAdminEmail() ||
                  (
                    !exists(/databases/$(database)/documents/system/bootstrap) &&
                    existsAfter(/databases/$(database)/documents/system/bootstrap)
                  )
                ) &&
                incoming().role == 'admin' &&
                incoming().status == 'active'
              ) ||
              (
                incoming().role == 'operator' &&
                incoming().status == 'pending'
              )
            )
          )
        );
      allow update: if isVerifiedUser()
        && isValidId(userId)
        && isValidUserAccount(incoming(), userId)
        && incoming().uid == existing().uid
        && incoming().email == existing().email
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && (
          (
            isAdmin() &&
            incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'role', 'status', 'updatedAt'])
          ) ||
          (
            request.auth.uid == userId &&
            incoming().role == existing().role &&
            incoming().status == existing().status &&
            incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'updatedAt'])
          )
        );
      allow delete: if isAdmin() && isValidId(userId) && userId != request.auth.uid;
    }

    // Shared School Profile (Single Document: main)
    match /school_profile/{docId} {
      allow get: if docId == 'main' && isActiveMember();
      allow list: if false;
      allow create: if docId == 'main'
        && isActiveMember()
        && isValidSchoolProfile(incoming())
        && incoming().createdBy == request.auth.uid
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if docId == 'main'
        && isActiveMember()
        && isValidSchoolProfile(incoming())
        && incoming().createdBy == existing().createdBy
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'schoolName', 'addressRegion', 'principalName', 'principalNip',
          'treasurerName', 'treasurerNip', 'letterheadLine1', 'letterheadLine2',
          'letterheadLine3', 'letterheadSize1', 'letterheadSize2', 'letterheadSize3',
          'logoLeftDataUrl', 'logoRightDataUrl', 'updatedBy', 'updatedAt'
        ]);
      allow delete: if false;
    }

    // Shared Master Activities
    match /activities/{activityId} {
      allow get: if isValidId(activityId) && isActiveMember();
      allow list: if isActiveMember();
      allow create: if isValidId(activityId)
        && isActiveMember()
        && isValidActivity(incoming(), activityId)
        && incoming().createdBy == request.auth.uid
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isValidId(activityId)
        && isActiveMember()
        && isValidActivity(incoming(), activityId)
        && incoming().id == existing().id
        && incoming().createdBy == existing().createdBy
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'arkasCode', 'activityCode', 'activityName',
          'accountCode', 'accountNumber', 'accountName',
          'paymentDescription', 'updatedBy', 'updatedAt'
        ]);
      allow delete: if isValidId(activityId) && isActiveMember();
    }

    // Shared Master Recipients
    match /recipients/{recipientId} {
      allow get: if isValidId(recipientId) && isActiveMember();
      allow list: if isActiveMember();
      allow create: if isValidId(recipientId)
        && isActiveMember()
        && isValidRecipient(incoming(), recipientId)
        && incoming().createdBy == request.auth.uid
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isValidId(recipientId)
        && isActiveMember()
        && isValidRecipient(incoming(), recipientId)
        && incoming().id == existing().id
        && incoming().createdBy == existing().createdBy
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'fullName', 'roleStatus', 'nipOrNuptk', 'bankAccount', 'updatedBy', 'updatedAt'
        ]);
      allow delete: if isValidId(recipientId) && isActiveMember();
    }

    // Shared Report Archives
    match /archives/{reportId} {
      allow get: if isValidId(reportId) && isActiveMember();
      allow list: if isActiveMember();
      allow create: if isValidId(reportId)
        && isActiveMember()
        && isValidArchiveReport(incoming(), reportId)
        && incoming().createdBy == request.auth.uid
        && incoming().createdAt == request.time
        && incoming().updatedAt == request.time;
      allow update: if isValidId(reportId)
        && isActiveMember()
        && isValidArchiveReport(incoming(), reportId)
        && incoming().id == existing().id
        && incoming().createdBy == existing().createdBy
        && incoming().createdAt == existing().createdAt
        && incoming().updatedAt == request.time
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'activityId', 'arkasCode', 'activityCode', 'activityName',
          'accountCode', 'accountNumber', 'accountName', 'paymentDescription',
          'fiscalYear', 'fundingSource', 'periodStage', 'placeAndDate',
          'attachmentTitle', 'printFont', 'items', 'totalGross', 'totalPph21',
          'totalNet', 'terbilangText', 'savedAt', 'updatedBy', 'updatedAt'
        ]);
      allow delete: if isValidId(reportId) && isActiveMember();
    }
  }
}
```

---

## `app/globals.css`

```css
@import "tailwindcss";

@theme {
  --font-display: var(--font-display), "Plus Jakarta Sans", sans-serif;
  --font-sans: var(--font-sans), "Public Sans", sans-serif;
  --font-mono: var(--font-mono), "JetBrains Mono", monospace;
}

/* Formal Print Typography Helpers */
.doc-font-times {
  font-family: "Times New Roman", Times, Georgia, serif;
}

.doc-font-arial {
  font-family: Arial, Helvetica, sans-serif;
}

/* A4 & F4 Paper Sheet Preview on Screen */
.a4-sheet {
  width: 210mm;
  min-height: 297mm;
  background-color: #ffffff;
  color: #000000;
  padding: 16mm 18mm;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
  border: 1px solid #cbd5e1;
  box-sizing: border-box;
}

.a4-sheet.paper-f4 {
  width: 215mm;
  min-height: 330mm;
  padding: 17mm 19mm;
}

@media print {
  @page {
    size: 210mm 297mm;
    margin: 0;
  }

  html,
  body {
    background: #ffffff !important;
    color: #000000 !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .no-print {
    display: none !important;
  }

  .print-only-container {
    display: block !important;
    width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    background: transparent !important;
    overflow: visible !important;
    zoom: 1 !important;
  }

  .a4-sheet {
    width: 100% !important;
    min-height: auto !important;
    padding: 14mm 16mm !important;
    margin: 0 !important;
    border: none !important;
    box-shadow: none !important;
    box-sizing: border-box !important;
  }

  .a4-sheet.paper-f4 {
    padding: 15mm 18mm !important;
  }

  .print-page-break {
    page-break-after: always !important;
    break-after: page !important;
  }

  table {
    page-break-inside: auto;
  }

  tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
}
```

---

## `app/layout.tsx`

```tsx
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sistem Laporan SPJ & Kwitansi BOSP',
  description:
    'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
  openGraph: {
    title: 'Sistem Laporan SPJ & Kwitansi BOSP',
    description:
      'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sistem Laporan SPJ & Kwitansi BOSP',
    description:
      'Aplikasi pelaporan SPJ dan Kwitansi Pengeluaran BOSP berbasis Master Data dengan cetak PDF A4 presisi dan sinkronisasi Firebase Firestore.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#F8FAFC] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
      >
        {children}
      </body>
    </html>
  );
}
```

---

## `app/page.tsx`

```tsx
import BospWorkspace from '@/components/BospWorkspace';

export default function HomePage() {
  return <BospWorkspace />;
}
```

---

## `lib/types.ts`

```ts
export type PrintFontOption = 'times' | 'arial';
export type PrintScope = 'both' | 'kwitansi' | 'lampiran';
export type PrintPaperSize = 'a4' | 'f4';

export type UserRole = 'admin' | 'operator';
export type UserStatus = 'pending' | 'active' | 'disabled';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SchoolProfile {
  schoolName: string;
  addressRegion: string;
  principalName: string;
  principalNip: string;
  treasurerName: string;
  treasurerNip: string;
  letterheadLine1: string;
  letterheadLine2: string;
  letterheadLine3: string;
  letterheadSize1: number;
  letterheadSize2: number;
  letterheadSize3: number;
  logoLeftDataUrl: string;
  logoRightDataUrl: string;
  updatedAt?: string;
}

export interface MasterActivity {
  id: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
}

export interface MasterRecipient {
  id: string;
  fullName: string;
  roleStatus: string;
  nipOrNuptk: string;
  bankAccount: string;
}

export interface ReportLineItem {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientNip: string;
  recipientRoleStatus: string;
  recipientBank: string;
  executionDates: string;
  activityType: string;
  volumeUnit: string;
  unitHonor: number;
  pph21: number;
}

export interface ComputedLineItem extends ReportLineItem {
  quantity: number;
  grossAmount: number;
  netAmount: number;
}

export interface SpjReportDraft {
  id: string;
  activityId: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
  fiscalYear: string;
  fundingSource: string;
  periodStage: string;
  placeAndDate: string;
  attachmentTitle: string;
  printFont: PrintFontOption;
  items: ReportLineItem[];
}

export interface ArchivedSpjReport extends SpjReportDraft {
  totalGross: number;
  totalPph21: number;
  totalNet: number;
  terbilangText: string;
  savedAt: string;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  schoolProfile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
}

export type ActiveTab = 'report' | 'activities' | 'recipients' | 'profile' | 'users';
```

---

## `lib/utils.ts`

```ts
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

---

## `lib/default-data.ts`

```ts
import { splitAccountCode } from './formatters';
import {
  MasterActivity,
  MasterRecipient,
  SchoolProfile,
  SpjReportDraft,
} from './types';

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  schoolName: 'SD NEGERI TAMBAKAN I',
  addressRegion: 'Kecamatan Jalancagak, Kabupaten Subang',
  principalName: 'Asep Hidayat, S.Pd., M.Pd.',
  principalNip: '19751014 201001 1 008',
  treasurerName: 'Dian Novitasari, S.S.',
  treasurerNip: '19811107 202221 2 033',
  letterheadLine1: 'PEMERINTAH KABUPATEN SUBANG',
  letterheadLine2: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
  letterheadLine3: 'SD NEGERI TAMBAKAN I',
  letterheadSize1: 11.5,
  letterheadSize2: 12,
  letterheadSize3: 14,
  logoLeftDataUrl: '',
  logoRightDataUrl: '',
};

export const DEFAULT_ACTIVITIES: MasterActivity[] = [
  {
    id: 'act-pramuka-01',
    activityCode: '03.03.06',
    activityName: 'Pelaksanaan Ekstrakurikuler Kepramukaan',
    arkasCode: '03.03.06 Pelaksanaan Ekstrakurikuler Kepramukaan',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Instruktur dari Luar Pemda Subang',
    accountCode: '5.1.02.02.01.0003 - Honorarium Instruktur dari Luar Pemda Subang',
    paymentDescription:
      'Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal',
  },
];

export const DEFAULT_RECIPIENTS: MasterRecipient[] = [
  {
    id: 'rec-budiman-01',
    fullName: 'Budiman',
    roleStatus: 'Instruktur Luar',
    nipOrNuptk: '-',
    bankAccount: '-',
  },
];

export function createInitialReportDraft(
  activities: MasterActivity[] = DEFAULT_ACTIVITIES,
  recipients: MasterRecipient[] = DEFAULT_RECIPIENTS
): SpjReportDraft {
  const firstAct = activities[0] ?? DEFAULT_ACTIVITIES[0];
  const firstRec = recipients[0] ?? DEFAULT_RECIPIENTS[0];
  const initialActivityType =
    firstAct.accountName || splitAccountCode(firstAct.accountCode).accountName;

  return {
    id: `spj-${Date.now()}`,
    activityId: firstAct.id,
    activityCode: firstAct.activityCode,
    activityName: firstAct.activityName,
    arkasCode: firstAct.arkasCode,
    accountNumber: firstAct.accountNumber,
    accountName: firstAct.accountName,
    accountCode: firstAct.accountCode,
    paymentDescription: firstAct.paymentDescription,
    fiscalYear: '2026',
    fundingSource: 'BOSP Reguler',
    periodStage: 'Desember / Tahap II Tahun 2026',
    placeAndDate: 'Subang, 08 Desember 2026',
    attachmentTitle:
      'DAFTAR PENERIMAAN HONORARIUM KEGIATAN EKSTRAKURIKULER KEPRAMUKAAN',
    printFont: 'times',
    items: [
      {
        id: 'item-initial-1',
        recipientId: firstRec.id,
        recipientName: firstRec.fullName,
        recipientNip: firstRec.nipOrNuptk,
        recipientRoleStatus: firstRec.roleStatus,
        recipientBank: firstRec.bankAccount,
        executionDates: '5, 12, 19, 26 November 2026',
        activityType: initialActivityType,
        volumeUnit: '4 Orang/hari',
        unitHonor: 70000,
        pph21: 0,
      },
    ],
  };
}
```

---

## `lib/formatters.ts`

```ts
import { ComputedLineItem, ReportLineItem } from './types';

export function formatRupiah(amount: number, withPrefix = true): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  const sign = safe < 0 ? '-' : '';
  return withPrefix ? `${sign}Rp${formatted}` : `${sign}${formatted}`;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function convertBelowTrillion(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num === 0) return '';
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${convertBelowTrillion(num - 10)} Belas`;
  if (num < 100) {
    const tens = Math.floor(num / 10);
    const rem = num % 10;
    return `${SATUAN[tens]} Puluh${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 200) {
    const rem = num - 100;
    return `Seratus${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1000) {
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;
    return `${SATUAN[hundreds]} Ratus${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 2000) {
    const rem = num - 1000;
    return `Seribu${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000) {
    const thousands = Math.floor(num / 1000);
    const rem = num % 1000;
    return `${convertBelowTrillion(thousands)} Ribu${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000_000) {
    const millions = Math.floor(num / 1_000_000);
    const rem = num % 1_000_000;
    return `${convertBelowTrillion(millions)} Juta${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const billions = Math.floor(num / 1_000_000_000);
    const rem = num % 1_000_000_000;
    return `${convertBelowTrillion(billions)} Miliar${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  const trillions = Math.floor(num / 1_000_000_000_000);
  const rem = num % 1_000_000_000_000;
  return `${convertBelowTrillion(trillions)} Triliun${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
}

export function terbilangIndonesia(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  if (safe === 0) return 'Nol Rupiah';
  const prefix = safe < 0 ? 'Minus ' : '';
  const words = convertBelowTrillion(Math.abs(safe)).replace(/\s+/g, ' ').trim();
  return `${prefix}${words} Rupiah`;
}

export function extractVolumeQuantity(volumeUnit: string): number {
  if (!volumeUnit) return 1;
  const trimmed = volumeUnit.trim();
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)/);
  if (!match) return 1;
  const parsed = parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1;
}

export function computeLineItem(item: ReportLineItem): ComputedLineItem {
  const quantity = extractVolumeQuantity(item.volumeUnit);
  const unitHonor = Number.isFinite(item.unitHonor) ? Math.max(0, item.unitHonor) : 0;
  const pph21 = Number.isFinite(item.pph21) ? Math.max(0, item.pph21) : 0;
  const grossAmount = Math.round(quantity * unitHonor);
  const netAmount = Math.max(0, grossAmount - pph21);
  return {
    ...item,
    quantity,
    grossAmount,
    netAmount,
  };
}

export function splitArkasCode(raw: string): {
  activityCode: string;
  activityName: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { activityCode: '', activityName: '' };
  const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)*)\s*(?:[-–]\s*)?(.*)$/);
  if (match && match[1]) {
    return {
      activityCode: match[1].trim(),
      activityName: (match[2] || '').trim(),
    };
  }
  const dashSplit = trimmed.match(/^([^\s-–]+)\s+[-–]\s+(.+)$/);
  if (dashSplit) {
    return {
      activityCode: dashSplit[1].trim(),
      activityName: dashSplit[2].trim(),
    };
  }
  return { activityCode: '', activityName: trimmed };
}

export function combineArkasCode(
  activityCode: string,
  activityName: string
): string {
  const code = (activityCode || '').trim();
  const name = (activityName || '').trim();
  return [code, name].filter(Boolean).join(' ');
}

export function splitAccountCode(raw: string): {
  accountNumber: string;
  accountName: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { accountNumber: '', accountName: '' };
  const numDash = trimmed.match(/^([0-9]+(?:\.[0-9]+)*)\s*[-–]\s*(.+)$/);
  if (numDash) {
    return {
      accountNumber: numDash[1].trim(),
      accountName: numDash[2].trim(),
    };
  }
  const numSpace = trimmed.match(/^([0-9]+(?:\.[0-9]+)+)\s+(.+)$/);
  if (numSpace) {
    return {
      accountNumber: numSpace[1].trim(),
      accountName: numSpace[2].trim(),
    };
  }
  const anyDash = trimmed.match(/^(.+?)\s+[-–]\s+(.+)$/);
  if (anyDash) {
    return {
      accountNumber: anyDash[1].trim(),
      accountName: anyDash[2].trim(),
    };
  }
  return { accountNumber: '', accountName: trimmed };
}

export function combineAccountCode(
  accountNumber: string,
  accountName: string
): string {
  const code = (accountNumber || '').trim();
  const name = (accountName || '').trim();
  if (code && name) return `${code} - ${name}`;
  return code || name;
}

export function deriveActivityShortName(arkasCode: string): string {
  const { activityName } = splitArkasCode(arkasCode);
  return activityName || arkasCode.trim();
}

export function compressImageToDataUrl(file: File, maxDimension = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Berkas bukan gambar yang valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di browser.'));
          return;
        }
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // Prefer PNG to preserve transparent backgrounds on official crests/logos
        let dataUrl = canvas.toDataURL('image/png');
        // Fallback to WebP if PNG exceeds ~120KB so Firestore doc stays lightweight
        if (dataUrl.length > 160_000) {
          dataUrl = canvas.toDataURL('image/webp', 0.85);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const LETTERHEAD_FONT_SIZES = [
  8, 9, 10, 10.5, 11, 11.5, 12, 13, 14, 15, 16, 18, 20, 22, 24,
] as const;

export const DEFAULT_LETTERHEAD_SIZES = {
  line1: 11.5,
  line2: 12,
  line3: 14,
} as const;

export function normalizeLetterheadFontSize(
  value: unknown,
  fallback: number
): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 8 || num > 24) {
    return fallback;
  }
  let closest: number = LETTERHEAD_FONT_SIZES[0];
  let minDiff = Math.abs(num - closest);
  for (const candidate of LETTERHEAD_FONT_SIZES) {
    const diff = Math.abs(num - candidate);
    if (diff < minDiff) {
      minDiff = diff;
      closest = candidate;
    }
  }
  return closest;
}

const LETTERHEAD_PRINT_SIZE_CLASSES: Record<number, string> = {
  8: 'text-[8pt]',
  9: 'text-[9pt]',
  10: 'text-[10pt]',
  10.5: 'text-[10.5pt]',
  11: 'text-[11pt]',
  11.5: 'text-[11.5pt]',
  12: 'text-[12pt]',
  13: 'text-[13pt]',
  14: 'text-[14pt]',
  15: 'text-[15pt]',
  16: 'text-[16pt]',
  18: 'text-[18pt]',
  20: 'text-[20pt]',
  22: 'text-[22pt]',
  24: 'text-[24pt]',
};

const LETTERHEAD_MINI_SIZE_CLASSES: Record<number, string> = {
  8: 'text-[7.5px]',
  9: 'text-[8px]',
  10: 'text-[9px]',
  10.5: 'text-[9.5px]',
  11: 'text-[10px]',
  11.5: 'text-[10px]',
  12: 'text-[11px]',
  13: 'text-[11.5px]',
  14: 'text-[12.5px]',
  15: 'text-[13.5px]',
  16: 'text-[14.5px]',
  18: 'text-[16px]',
  20: 'text-[18px]',
  22: 'text-[19.5px]',
  24: 'text-[21px]',
};

export function getLetterheadPrintClass(
  value: unknown,
  fallback: number
): string {
  const normalized = normalizeLetterheadFontSize(value, fallback);
  return LETTERHEAD_PRINT_SIZE_CLASSES[normalized] || 'text-[12pt]';
}

export function getLetterheadMiniClass(
  value: unknown,
  fallback: number
): string {
  const normalized = normalizeLetterheadFontSize(value, fallback);
  return LETTERHEAD_MINI_SIZE_CLASSES[normalized] || 'text-[11px]';
}
```

---

## `lib/firebase.ts`

```ts
'use client';

import { deleteApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

/**
 * Creates a Firebase Auth user using a secondary app instance so the active
 * Admin session in the browser is never disrupted or signed out.
 */
export async function createSecondaryAuthUser(
  email: string,
  password: string,
  displayName: string
): Promise<{ uid: string; email: string; displayName: string }> {
  const secondaryName = `bosp-creator-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    await updateProfile(credential.user, { displayName: displayName.trim() });
    await sendEmailVerification(credential.user);
    const created = {
      uid: credential.user.uid,
      email: credential.user.email || email.trim(),
      displayName: displayName.trim(),
    };
    await signOut(secondaryAuth);
    return created;
  } finally {
    await deleteApp(secondaryApp);
  }
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}
```

---

## `lib/firestore-service.ts`

```ts
'use client';

import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_RECIPIENTS,
  DEFAULT_SCHOOL_PROFILE,
} from './default-data';
import {
  combineAccountCode,
  combineArkasCode,
  normalizeLetterheadFontSize,
  splitAccountCode,
  splitArkasCode,
} from './formatters';
import { auth, db } from './firebase';
import {
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  SchoolProfile,
  UserAccount,
  UserRole,
  UserStatus,
} from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function buildProfilePayload(profile: SchoolProfile) {
  return {
    schoolName:
      profile.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_PROFILE.schoolName,
    addressRegion:
      profile.addressRegion.trim().slice(0, 300) ||
      DEFAULT_SCHOOL_PROFILE.addressRegion,
    principalName:
      profile.principalName.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.principalName,
    principalNip:
      profile.principalNip.trim().slice(0, 60) ||
      DEFAULT_SCHOOL_PROFILE.principalNip,
    treasurerName:
      profile.treasurerName.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.treasurerName,
    treasurerNip:
      profile.treasurerNip.trim().slice(0, 60) ||
      DEFAULT_SCHOOL_PROFILE.treasurerNip,
    letterheadLine1:
      profile.letterheadLine1.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine1,
    letterheadLine2:
      profile.letterheadLine2.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine2,
    letterheadLine3:
      profile.letterheadLine3.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine3,
    letterheadSize1: normalizeLetterheadFontSize(
      profile.letterheadSize1,
      DEFAULT_SCHOOL_PROFILE.letterheadSize1
    ),
    letterheadSize2: normalizeLetterheadFontSize(
      profile.letterheadSize2,
      DEFAULT_SCHOOL_PROFILE.letterheadSize2
    ),
    letterheadSize3: normalizeLetterheadFontSize(
      profile.letterheadSize3,
      DEFAULT_SCHOOL_PROFILE.letterheadSize3
    ),
    logoLeftDataUrl: (profile.logoLeftDataUrl || '').slice(0, 300000),
    logoRightDataUrl: (profile.logoRightDataUrl || '').slice(0, 300000),
  };
}

/**
 * Ensures a verified Firebase user has a /user_accounts/{uid} document.
 * First-run user atomically claims /system/bootstrap + admin role.
 * Subsequent self-registered users default to role: 'operator', status: 'pending'.
 */
export async function ensureUserAccountRecord(user: User): Promise<UserAccount> {
  const accountPath = `user_accounts/${user.uid}`;
  const accountRef = doc(db, 'user_accounts', user.uid);

  let snap;
  try {
    snap = await getDoc(accountRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, accountPath);
  }

  if (snap.exists()) {
    const raw = snap.data();
    return {
      uid: raw.uid || user.uid,
      email: raw.email || user.email || '',
      displayName: raw.displayName || user.displayName || user.email || 'Pengguna',
      role: raw.role === 'admin' ? 'admin' : 'operator',
      status:
        raw.status === 'active' || raw.status === 'disabled'
          ? raw.status
          : 'pending',
      createdAt: timestampToIso(raw.createdAt),
      updatedAt: timestampToIso(raw.updatedAt),
    };
  }

  const bootstrapRef = doc(db, 'system', 'bootstrap');
  let bootstrapExists = false;
  try {
    const bootstrapSnap = await getDoc(bootstrapRef);
    bootstrapExists = bootstrapSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'system/bootstrap');
  }

  const email = (user.email || '').trim().slice(0, 200);
  const displayName = (
    user.displayName ||
    email.split('@')[0] ||
    'Pengguna'
  )
    .trim()
    .slice(0, 150);

  const isRuntimeAdminEmail =
    email.toLowerCase() === 'samebrewing.coffehouse@gmail.com';

  if (!bootstrapExists) {
    // Atomic first-run admin claim
    const batch = writeBatch(db);
    batch.set(bootstrapRef, {
      adminUid: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(accountRef, {
      uid: user.uid,
      email,
      displayName,
      role: 'admin',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, accountPath);
    }
    return {
      uid: user.uid,
      email,
      displayName,
      role: 'admin',
      status: 'active',
    };
  }

  const assignedRole: UserRole = isRuntimeAdminEmail ? 'admin' : 'operator';
  const assignedStatus: UserStatus = isRuntimeAdminEmail ? 'active' : 'pending';

  try {
    await setDoc(accountRef, {
      uid: user.uid,
      email,
      displayName,
      role: assignedRole,
      status: assignedStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, accountPath);
  }

  return {
    uid: user.uid,
    email,
    displayName,
    role: assignedRole,
    status: assignedStatus,
  };
}

export async function listUserAccountsCloud(): Promise<UserAccount[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'user_accounts'), limit(200))
    );
    const list = snap.docs.map((d) => {
      const raw = d.data();
      return {
        uid: raw.uid || d.id,
        email: raw.email || '',
        displayName: raw.displayName || '',
        role: (raw.role === 'admin' ? 'admin' : 'operator') as UserRole,
        status: (raw.status === 'active' || raw.status === 'disabled'
          ? raw.status
          : 'pending') as UserStatus,
        createdAt: timestampToIso(raw.createdAt),
        updatedAt: timestampToIso(raw.updatedAt),
      };
    });
    list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_accounts');
  }
}

export async function createUserAccountDocAsAdmin(params: {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
}): Promise<void> {
  const path = `user_accounts/${params.uid}`;
  try {
    await setDoc(doc(db, 'user_accounts', params.uid), {
      uid: params.uid,
      email: params.email.trim().slice(0, 200),
      displayName: params.displayName.trim().slice(0, 150),
      role: params.role,
      status: params.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserAccountAsAdmin(
  uid: string,
  updates: { displayName: string; role: UserRole; status: UserStatus }
): Promise<void> {
  const path = `user_accounts/${uid}`;
  try {
    await updateDoc(doc(db, 'user_accounts', uid), {
      displayName: updates.displayName.trim().slice(0, 150),
      role: updates.role,
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAccountAsAdmin(uid: string): Promise<void> {
  const path = `user_accounts/${uid}`;
  try {
    await deleteDoc(doc(db, 'user_accounts', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Shared School Data Loader (Anti-Reset Rule):
 * Reads /school_profile/main FIRST via getDoc.
 * Never overwrites existing Firestore data with defaultData.
 * Seeds defaultData ONLY if !profileSnap.exists().
 */
export async function loadSharedSchoolData(uid: string): Promise<{
  schoolProfile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
}> {
  const profileRef = doc(db, 'school_profile', 'main');
  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'school_profile/main');
  }

  let schoolProfile: SchoolProfile;
  let activities: MasterActivity[] = [];
  let recipients: MasterRecipient[] = [];
  let archives: ArchivedSpjReport[] = [];

  if (profileSnap.exists()) {
    const raw = profileSnap.data();
    schoolProfile = {
      schoolName: raw.schoolName ?? DEFAULT_SCHOOL_PROFILE.schoolName,
      addressRegion: raw.addressRegion ?? DEFAULT_SCHOOL_PROFILE.addressRegion,
      principalName: raw.principalName ?? DEFAULT_SCHOOL_PROFILE.principalName,
      principalNip: raw.principalNip ?? DEFAULT_SCHOOL_PROFILE.principalNip,
      treasurerName: raw.treasurerName ?? DEFAULT_SCHOOL_PROFILE.treasurerName,
      treasurerNip: raw.treasurerNip ?? DEFAULT_SCHOOL_PROFILE.treasurerNip,
      letterheadLine1:
        raw.letterheadLine1 ?? DEFAULT_SCHOOL_PROFILE.letterheadLine1,
      letterheadLine2:
        raw.letterheadLine2 ?? DEFAULT_SCHOOL_PROFILE.letterheadLine2,
      letterheadLine3:
        raw.letterheadLine3 ?? DEFAULT_SCHOOL_PROFILE.letterheadLine3,
      letterheadSize1: normalizeLetterheadFontSize(
        raw.letterheadSize1,
        DEFAULT_SCHOOL_PROFILE.letterheadSize1
      ),
      letterheadSize2: normalizeLetterheadFontSize(
        raw.letterheadSize2,
        DEFAULT_SCHOOL_PROFILE.letterheadSize2
      ),
      letterheadSize3: normalizeLetterheadFontSize(
        raw.letterheadSize3,
        DEFAULT_SCHOOL_PROFILE.letterheadSize3
      ),
      logoLeftDataUrl: raw.logoLeftDataUrl ?? '',
      logoRightDataUrl: raw.logoRightDataUrl ?? '',
      updatedAt: timestampToIso(raw.updatedAt),
    };

    try {
      const [actSnap, recSnap, arcSnap] = await Promise.all([
        getDocs(query(collection(db, 'activities'), limit(500))),
        getDocs(query(collection(db, 'recipients'), limit(500))),
        getDocs(query(collection(db, 'archives'), limit(200))),
      ]);

      activities = actSnap.docs.map((d) => {
        const data = d.data();
        const arkasFallback = splitArkasCode(data.arkasCode || '');
        const accountFallback = splitAccountCode(data.accountCode || '');
        const activityCode =
          typeof data.activityCode === 'string'
            ? data.activityCode
            : arkasFallback.activityCode;
        const activityName =
          typeof data.activityName === 'string'
            ? data.activityName
            : arkasFallback.activityName;
        const accountNumber =
          typeof data.accountNumber === 'string'
            ? data.accountNumber
            : accountFallback.accountNumber;
        const accountName =
          typeof data.accountName === 'string'
            ? data.accountName
            : accountFallback.accountName;
        return {
          id: data.id || d.id,
          activityCode,
          activityName,
          arkasCode:
            data.arkasCode || combineArkasCode(activityCode, activityName),
          accountNumber,
          accountName,
          accountCode:
            data.accountCode || combineAccountCode(accountNumber, accountName),
          paymentDescription: data.paymentDescription || '',
        };
      });

      recipients = recSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          fullName: data.fullName || '',
          roleStatus: data.roleStatus || 'Honorer',
          nipOrNuptk: data.nipOrNuptk || '-',
          bankAccount: data.bankAccount || '-',
        };
      });

      archives = arcSnap.docs.map((d) => {
        const data = d.data();
        const arkasFallback = splitArkasCode(data.arkasCode || '');
        const accountFallback = splitAccountCode(data.accountCode || '');
        const activityCode =
          typeof data.activityCode === 'string'
            ? data.activityCode
            : arkasFallback.activityCode;
        const activityName =
          typeof data.activityName === 'string'
            ? data.activityName
            : arkasFallback.activityName;
        const accountNumber =
          typeof data.accountNumber === 'string'
            ? data.accountNumber
            : accountFallback.accountNumber;
        const accountName =
          typeof data.accountName === 'string'
            ? data.accountName
            : accountFallback.accountName;
        return {
          id: data.id || d.id,
          activityId: data.activityId || '',
          activityCode,
          activityName,
          arkasCode:
            data.arkasCode || combineArkasCode(activityCode, activityName),
          accountNumber,
          accountName,
          accountCode:
            data.accountCode || combineAccountCode(accountNumber, accountName),
          paymentDescription: data.paymentDescription || '',
          fiscalYear: data.fiscalYear || '2026',
          fundingSource: data.fundingSource || 'BOSP Reguler',
          periodStage: data.periodStage || '',
          placeAndDate: data.placeAndDate || '',
          attachmentTitle: data.attachmentTitle || '',
          printFont: data.printFont === 'arial' ? 'arial' : 'times',
          items: Array.isArray(data.items) ? data.items : [],
          totalGross: Number(data.totalGross) || 0,
          totalPph21: Number(data.totalPph21) || 0,
          totalNet: Number(data.totalNet) || 0,
          terbilangText: data.terbilangText || '',
          savedAt: data.savedAt || timestampToIso(data.updatedAt),
        };
      });

      archives.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.LIST,
        'activities | recipients | archives'
      );
    }
  } else {
    // Seed initial shared school data ONLY when !profileSnap.exists()
    schoolProfile = {
      ...DEFAULT_SCHOOL_PROFILE,
      updatedAt: new Date().toISOString(),
    };
    activities = [...DEFAULT_ACTIVITIES];
    recipients = [...DEFAULT_RECIPIENTS];
    archives = [];

    try {
      await setDoc(profileRef, {
        ...buildProfilePayload(DEFAULT_SCHOOL_PROFILE),
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await Promise.all([
        ...DEFAULT_ACTIVITIES.map((act) =>
          setDoc(doc(db, 'activities', act.id), {
            id: act.id,
            activityCode: act.activityCode.slice(0, 100),
            activityName: act.activityName.slice(0, 250),
            arkasCode: act.arkasCode.slice(0, 300),
            accountNumber: act.accountNumber.slice(0, 100),
            accountName: act.accountName.slice(0, 250),
            accountCode: act.accountCode.slice(0, 300),
            paymentDescription: act.paymentDescription.slice(0, 500),
            createdBy: uid,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        ...DEFAULT_RECIPIENTS.map((rec) =>
          setDoc(doc(db, 'recipients', rec.id), {
            id: rec.id,
            fullName: rec.fullName.slice(0, 200),
            roleStatus: rec.roleStatus.slice(0, 100),
            nipOrNuptk: rec.nipOrNuptk.slice(0, 100),
            bankAccount: rec.bankAccount.slice(0, 100),
            createdBy: uid,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'school_profile/main');
    }
  }

  return { schoolProfile, activities, recipients, archives };
}

export async function saveSchoolProfileCloud(
  uid: string,
  profile: SchoolProfile
): Promise<void> {
  const path = 'school_profile/main';
  const ref = doc(db, 'school_profile', 'main');
  try {
    const snap = await getDoc(ref);
    const payload = buildProfilePayload(profile);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertActivityCloud(
  uid: string,
  activity: MasterActivity,
  isNew: boolean
): Promise<void> {
  const path = `activities/${activity.id}`;
  const ref = doc(db, 'activities', activity.id);
  const activityCode = activity.activityCode.trim().slice(0, 100);
  const activityName = activity.activityName.trim().slice(0, 250);
  const arkasCode = (
    combineArkasCode(activityCode, activityName) ||
    activity.arkasCode.trim() ||
    '-'
  ).slice(0, 300);
  const accountNumber = activity.accountNumber.trim().slice(0, 100);
  const accountName = activity.accountName.trim().slice(0, 250);
  const accountCode = (
    combineAccountCode(accountNumber, accountName) ||
    activity.accountCode.trim() ||
    '-'
  ).slice(0, 300);
  const paymentDescription = activity.paymentDescription.trim().slice(0, 500);

  try {
    if (isNew) {
      await setDoc(ref, {
        id: activity.id,
        activityCode,
        activityName,
        arkasCode,
        accountNumber,
        accountName,
        accountCode,
        paymentDescription,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        activityCode,
        activityName,
        arkasCode,
        accountNumber,
        accountName,
        accountCode,
        paymentDescription,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteActivityCloud(activityId: string): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    await deleteDoc(doc(db, 'activities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertRecipientCloud(
  uid: string,
  recipient: MasterRecipient,
  isNew: boolean
): Promise<void> {
  const path = `recipients/${recipient.id}`;
  const ref = doc(db, 'recipients', recipient.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: recipient.id,
        fullName: recipient.fullName.trim().slice(0, 200),
        roleStatus: (recipient.roleStatus.trim() || 'Honorer').slice(0, 100),
        nipOrNuptk: (recipient.nipOrNuptk.trim() || '-').slice(0, 100),
        bankAccount: (recipient.bankAccount.trim() || '-').slice(0, 100),
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: recipient.fullName.trim().slice(0, 200),
        roleStatus: (recipient.roleStatus.trim() || 'Honorer').slice(0, 100),
        nipOrNuptk: (recipient.nipOrNuptk.trim() || '-').slice(0, 100),
        bankAccount: (recipient.bankAccount.trim() || '-').slice(0, 100),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteRecipientCloud(recipientId: string): Promise<void> {
  const path = `recipients/${recipientId}`;
  try {
    await deleteDoc(doc(db, 'recipients', recipientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveArchiveCloud(
  uid: string,
  report: ArchivedSpjReport,
  isExisting: boolean
): Promise<void> {
  const path = `archives/${report.id}`;
  const ref = doc(db, 'archives', report.id);
  const activityCode = (report.activityCode || '').trim().slice(0, 100);
  const activityName = (report.activityName || '').trim().slice(0, 250);
  const arkasCode = (
    combineArkasCode(activityCode, activityName) ||
    report.arkasCode.trim() ||
    '-'
  ).slice(0, 300);
  const accountNumber = (report.accountNumber || '').trim().slice(0, 100);
  const accountName = (report.accountName || '').trim().slice(0, 250);
  const accountCode = (
    combineAccountCode(accountNumber, accountName) ||
    report.accountCode.trim() ||
    '-'
  ).slice(0, 300);

  const fields = {
    activityId: (report.activityId || '').slice(0, 128),
    activityCode,
    activityName,
    arkasCode,
    accountNumber,
    accountName,
    accountCode,
    paymentDescription: (report.paymentDescription.trim() || '-').slice(0, 500),
    fiscalYear: (report.fiscalYear.trim() || '2026').slice(0, 20),
    fundingSource: (report.fundingSource.trim() || 'BOSP Reguler').slice(0, 100),
    periodStage: (report.periodStage.trim() || '-').slice(0, 150),
    placeAndDate: (report.placeAndDate.trim() || '-').slice(0, 150),
    attachmentTitle: (report.attachmentTitle.trim() || 'DAFTAR PENERIMA').slice(
      0,
      300
    ),
    printFont: report.printFont === 'arial' ? 'arial' : 'times',
    items: report.items.slice(0, 100),
    totalGross: Math.max(0, Number(report.totalGross) || 0),
    totalPph21: Math.max(0, Number(report.totalPph21) || 0),
    totalNet: Math.max(0, Number(report.totalNet) || 0),
    terbilangText: (report.terbilangText || 'Nol Rupiah').slice(0, 500),
    savedAt: (report.savedAt || new Date().toISOString()).slice(0, 60),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, {
        id: report.id,
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteArchiveCloud(reportId: string): Promise<void> {
  const path = `archives/${reportId}`;
  try {
    await deleteDoc(doc(db, 'archives', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
```

---

## `lib/master-io.ts`

```ts
'use client';

import { readSheet, type Row as ReadRow } from 'read-excel-file/browser';
import writeXlsxFile, { type Row as WriteRow } from 'write-excel-file/browser';
import {
  combineAccountCode,
  combineArkasCode,
  splitAccountCode,
  splitArkasCode,
} from './formatters';
import { MasterActivity, MasterRecipient } from './types';

export type MasterFileFormat = 'xlsx' | 'csv';
export type DownloadScope = 'data' | 'template';
export type UploadMergeMode = 'append' | 'replace';

export interface ParsedUploadResult<T> {
  items: T[];
  skippedCount: number;
  warnings: string[];
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function makeSafeId(prefix: string, idx: number): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${idx}-${rand}`;
}

function sanitizeFileName(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\.(xlsx|csv)$/i, '');
  return cleaned || fallback;
}

function detectCsvDelimiter(text: string): ',' | ';' {
  const firstLine = text.split(/\r?\n/)[0] || '';
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas++;
      if (ch === ';') semicolons++;
    }
  }
  return semicolons > commas ? ';' : ',';
}

function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectCsvDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }

  return rows;
}

async function readSpreadsheetRows(file: File): Promise<ReadRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return parseCsvText(text);
  }
  if (name.endsWith('.xlsx')) {
    return await readSheet(file);
  }
  throw new Error(
    'Format berkas tidak didukung. Gunakan berkas Excel (.xlsx) atau CSV (.csv).'
  );
}

function escapeCsvCell(value: string): string {
  const needsQuote = /[",\n\r;]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuote ? `"${escaped}"` : escaped;
}

function triggerCsvDownload(rows: string[][], fileName: string) {
  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// ============================================================================
// MASTER KEGIATAN ARKAS: UPLOAD & DOWNLOAD
// ============================================================================

const ACTIVITY_TEMPLATE_ROWS: Omit<MasterActivity, 'id'>[] = [
  {
    activityCode: '03.03.06',
    activityName: 'Pelaksanaan Ekstrakurikuler Kepramukaan',
    arkasCode: '03.03.06 Pelaksanaan Ekstrakurikuler Kepramukaan',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Instruktur dari Luar Pemda Subang',
    accountCode:
      '5.1.02.02.01.0003 - Honorarium Instruktur dari Luar Pemda Subang',
    paymentDescription:
      'Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal',
  },
  {
    activityCode: '03.03.07',
    activityName: 'Pelaksanaan Ekstrakurikuler Olahraga/Kesenian',
    arkasCode: '03.03.07 Pelaksanaan Ekstrakurikuler Olahraga/Kesenian',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Narasumber / Pembina Ekstrakurikuler',
    accountCode:
      '5.1.02.02.01.0003 - Honorarium Narasumber / Pembina Ekstrakurikuler',
    paymentDescription: 'Honorarium Pembina Ekstrakurikuler Sekolah Dasar',
  },
];

export async function downloadActivitiesFile(params: {
  activities: MasterActivity[];
  scope: DownloadScope;
  format: MasterFileFormat;
  customFileName?: string;
}): Promise<number> {
  const sourceRows =
    params.scope === 'template'
      ? ACTIVITY_TEMPLATE_ROWS
      : params.activities;

  const baseName = sanitizeFileName(
    params.customFileName || '',
    params.scope === 'template'
      ? 'template-master-kegiatan-arkas'
      : 'data-master-kegiatan-arkas'
  );

  const headers = [
    'Kode Kegiatan',
    'Nama Kegiatan',
    'Kode Rekening Belanja',
    'Nama Rekening Belanja',
    'Uraian Pembayaran Default',
  ];

  const mappedRows = sourceRows.map((a) => {
    const arkasSplit = splitArkasCode(a.arkasCode);
    const accSplit = splitAccountCode(a.accountCode);
    return {
      activityCode: a.activityCode || arkasSplit.activityCode,
      activityName: a.activityName || arkasSplit.activityName,
      accountNumber: a.accountNumber || accSplit.accountNumber,
      accountName: a.accountName || accSplit.accountName,
      paymentDescription: a.paymentDescription,
    };
  });

  if (params.format === 'csv') {
    const csvRows = [
      headers,
      ...mappedRows.map((a) => [
        a.activityCode,
        a.activityName,
        a.accountNumber,
        a.accountName,
        a.paymentDescription,
      ]),
    ];
    triggerCsvDownload(csvRows, `${baseName}.csv`);
    return mappedRows.length;
  }

  const sheetData: WriteRow[] = [
    headers.map((h) => ({
      value: h,
      fontWeight: 'bold' as const,
      backgroundColor: '#E2E8F0',
    })),
    ...mappedRows.map((a) => [
      { value: a.activityCode, type: String },
      { value: a.activityName, type: String },
      { value: a.accountNumber, type: String },
      { value: a.accountName, type: String },
      { value: a.paymentDescription, type: String },
    ]),
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Master Kegiatan',
    columns: [
      { width: 18 },
      { width: 38 },
      { width: 24 },
      { width: 40 },
      { width: 52 },
    ],
  }).toFile(`${baseName}.xlsx`);

  return mappedRows.length;
}

export async function parseActivitiesUploadFile(
  file: File
): Promise<ParsedUploadResult<MasterActivity>> {
  const rows = await readSpreadsheetRows(file);
  if (rows.length === 0) {
    throw new Error('Berkas kosong atau tidak memiliki baris data.');
  }

  const firstHeaders = rows[0].map(normalizeHeader);
  const startsWithNo =
    firstHeaders[0] === 'no' ||
    firstHeaders[0] === 'no.' ||
    firstHeaders[0] === 'nomor';
  const offset = startsWithNo ? 1 : 0;

  let colActCode = firstHeaders.findIndex(
    (h) => h.includes('kode kegiatan') || h === 'activitycode' || h === 'arkascode'
  );
  let colActName = firstHeaders.findIndex(
    (h) => h.includes('nama kegiatan') || h === 'activityname'
  );
  let colAccNum = firstHeaders.findIndex(
    (h) => h.includes('kode rekening') || h === 'accountnumber' || h === 'accountcode'
  );
  let colAccName = firstHeaders.findIndex(
    (h) => h.includes('nama rekening') || h === 'accountname'
  );
  let colDesc = firstHeaders.findIndex(
    (h) =>
      h.includes('uraian') ||
      h.includes('pembayaran') ||
      h.includes('keterangan') ||
      h === 'paymentdescription'
  );

  const hasRecognizedHeader =
    colActCode !== -1 ||
    colActName !== -1 ||
    colAccNum !== -1 ||
    colAccName !== -1 ||
    colDesc !== -1;

  let startRow = 1;
  let isLegacyThreeCol = false;

  if (!hasRecognizedHeader) {
    startRow = startsWithNo ? 1 : 0;
    if (startRow >= rows.length) {
      throw new Error('Berkas tidak memiliki baris data kegiatan.');
    }
    const dataColsCount = rows[startRow].length - offset;
    if (dataColsCount >= 5) {
      colActCode = offset;
      colActName = offset + 1;
      colAccNum = offset + 2;
      colAccName = offset + 3;
      colDesc = offset + 4;
    } else {
      isLegacyThreeCol = true;
      colActCode = offset;
      colAccNum = offset + 1;
      colDesc = offset + 2;
    }
  } else if (colActName === -1 && colAccName === -1) {
    isLegacyThreeCol = true;
    if (colActCode === -1) colActCode = offset;
    if (colAccNum === -1) colAccNum = offset + 1;
    if (colDesc === -1) colDesc = offset + 2;
  } else {
    if (colActCode === -1) colActCode = offset;
    if (colActName === -1) colActName = offset + 1;
    if (colAccNum === -1) colAccNum = offset + 2;
    if (colAccName === -1) colAccName = offset + 3;
    if (colDesc === -1) colDesc = offset + 4;
  }

  const items: MasterActivity[] = [];
  let skippedCount = 0;
  const warnings: string[] = [];

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    let activityCode = '';
    let activityName = '';
    let accountNumber = '';
    let accountName = '';
    const paymentDescription = cellToString(row[colDesc]).slice(0, 500);

    if (isLegacyThreeCol) {
      const rawArkas = cellToString(row[colActCode]);
      const rawAccount = cellToString(row[colAccNum]);
      if (!rawArkas && !rawAccount && !paymentDescription) continue;
      const arkasSplit = splitArkasCode(rawArkas);
      const accSplit = splitAccountCode(rawAccount);
      activityCode = arkasSplit.activityCode.slice(0, 100);
      activityName = arkasSplit.activityName.slice(0, 250);
      accountNumber = accSplit.accountNumber.slice(0, 100);
      accountName = accSplit.accountName.slice(0, 250);
    } else {
      activityCode = cellToString(row[colActCode]).slice(0, 100);
      activityName = cellToString(row[colActName]).slice(0, 250);
      accountNumber = cellToString(row[colAccNum]).slice(0, 100);
      accountName = cellToString(row[colAccName]).slice(0, 250);
      if (
        !activityCode &&
        !activityName &&
        !accountNumber &&
        !accountName &&
        !paymentDescription
      ) {
        continue;
      }
    }

    const arkasCode = combineArkasCode(activityCode, activityName).slice(0, 300);
    const accountCode = combineAccountCode(accountNumber, accountName).slice(
      0,
      300
    );

    if (!arkasCode || !accountCode || !paymentDescription) {
      skippedCount++;
      if (warnings.length < 3) {
        warnings.push(
          `Baris ${i + 1} dilewati karena Kode/Nama Kegiatan, Kode/Nama Rekening, atau Uraian belum lengkap.`
        );
      }
      continue;
    }

    items.push({
      id: makeSafeId('act', i),
      activityCode,
      activityName,
      arkasCode,
      accountNumber,
      accountName,
      accountCode,
      paymentDescription,
    });
  }

  if (items.length === 0) {
    throw new Error(
      'Tidak ada baris Master Kegiatan yang valid. Pastikan kolom berisi Kode Kegiatan, Nama Kegiatan, Kode Rekening Belanja, Nama Rekening Belanja, dan Uraian Pembayaran.'
    );
  }

  return { items, skippedCount, warnings };
}

// ============================================================================
// MASTER PENERIMA (GURU / INSTRUKTUR): UPLOAD & DOWNLOAD
// ============================================================================

const RECIPIENT_TEMPLATE_ROWS: Omit<MasterRecipient, 'id'>[] = [
  {
    fullName: 'Budiman',
    roleStatus: 'Instruktur Luar',
    nipOrNuptk: '-',
    bankAccount: '-',
  },
  {
    fullName: 'Siti Aminah, S.Pd.',
    roleStatus: 'PNS',
    nipOrNuptk: '19840512 201001 2 015',
    bankAccount: '001234567890 (BJB)',
  },
];

export async function downloadRecipientsFile(params: {
  recipients: MasterRecipient[];
  scope: DownloadScope;
  format: MasterFileFormat;
  roleFilter?: string;
  customFileName?: string;
}): Promise<number> {
  const filtered =
    params.scope === 'template'
      ? RECIPIENT_TEMPLATE_ROWS
      : params.recipients.filter(
          (r) =>
            !params.roleFilter ||
            params.roleFilter === 'Semua' ||
            r.roleStatus.toLowerCase() === params.roleFilter.toLowerCase()
        );

  const baseName = sanitizeFileName(
    params.customFileName || '',
    params.scope === 'template'
      ? 'template-master-penerima'
      : 'data-master-penerima'
  );

  const headers = [
    'Nama Lengkap & Gelar',
    'Jabatan / Status',
    'NIP / NUPTK',
    'Nomor Rekening',
  ];

  if (params.format === 'csv') {
    const csvRows = [
      headers,
      ...filtered.map((r) => [
        r.fullName,
        r.roleStatus,
        r.nipOrNuptk,
        r.bankAccount,
      ]),
    ];
    triggerCsvDownload(csvRows, `${baseName}.csv`);
    return filtered.length;
  }

  const sheetData: WriteRow[] = [
    headers.map((h) => ({
      value: h,
      fontWeight: 'bold' as const,
      backgroundColor: '#E2E8F0',
    })),
    ...filtered.map((r) => [
      { value: r.fullName, type: String },
      { value: r.roleStatus, type: String },
      { value: r.nipOrNuptk, type: String },
      { value: r.bankAccount, type: String },
    ]),
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Master Penerima',
    columns: [{ width: 34 }, { width: 20 }, { width: 28 }, { width: 28 }],
  }).toFile(`${baseName}.xlsx`);

  return filtered.length;
}

export async function parseRecipientsUploadFile(
  file: File
): Promise<ParsedUploadResult<MasterRecipient>> {
  const rows = await readSpreadsheetRows(file);
  if (rows.length === 0) {
    throw new Error('Berkas kosong atau tidak memiliki baris data.');
  }

  const firstHeaders = rows[0].map(normalizeHeader);
  let colName = firstHeaders.findIndex(
    (h) =>
      h.includes('nama') ||
      h === 'fullname'
  );
  let colRole = firstHeaders.findIndex(
    (h) =>
      h.includes('jabatan') ||
      h.includes('status') ||
      h === 'rolestatus'
  );
  let colNip = firstHeaders.findIndex(
    (h) =>
      h.includes('nip') ||
      h.includes('nuptk') ||
      h === 'nipornuptk'
  );
  let colBank = firstHeaders.findIndex(
    (h) =>
      h.includes('rekening') ||
      h.includes('bank') ||
      h === 'bankaccount'
  );

  const hasRecognizedHeader =
    colName !== -1 || colRole !== -1 || colNip !== -1 || colBank !== -1;

  let startRow = 1;
  const startsWithNo =
    firstHeaders[0] === 'no' ||
    firstHeaders[0] === 'no.' ||
    firstHeaders[0] === 'nomor';
  const offset = startsWithNo ? 1 : 0;

  if (!hasRecognizedHeader) {
    startRow = startsWithNo ? 1 : 0;
    colName = offset;
    colRole = offset + 1;
    colNip = offset + 2;
    colBank = offset + 3;
  } else {
    if (colName === -1) colName = offset;
    if (colRole === -1) colRole = offset + 1;
    if (colNip === -1) colNip = offset + 2;
    if (colBank === -1) colBank = offset + 3;
  }

  const items: MasterRecipient[] = [];
  let skippedCount = 0;
  const warnings: string[] = [];

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    const fullName = cellToString(row[colName]).slice(0, 200);
    const rawRole = cellToString(row[colRole]).slice(0, 100);
    const rawNip = cellToString(row[colNip]).slice(0, 100);
    const rawBank = cellToString(row[colBank]).slice(0, 100);

    if (!fullName && !rawRole && !rawNip && !rawBank) {
      continue;
    }

    if (!fullName) {
      skippedCount++;
      if (warnings.length < 3) {
        warnings.push(`Baris ${i + 1} dilewati karena Nama Lengkap kosong.`);
      }
      continue;
    }

    items.push({
      id: makeSafeId('rec', i),
      fullName,
      roleStatus: rawRole || 'Honorer',
      nipOrNuptk: rawNip || '-',
      bankAccount: rawBank || '-',
    });
  }

  if (items.length === 0) {
    throw new Error(
      'Tidak ada baris Master Penerima yang valid. Pastikan minimal kolom Nama Lengkap & Gelar terisi.'
    );
  }

  return { items, skippedCount, warnings };
}
```

---

## `hooks/use-mobile.ts`

```ts
import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

function subscribe(callback: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

function getServerSnapshot() {
  return false;
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
```

---

## `components/ErrorBoundary.tsx`

```tsx
'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="bg-white border border-red-200 rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Terjadi Kendala Koneksi Data
                </h2>
                <p className="text-xs text-slate-600 mt-1 break-words">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
```

---

## `components/LoginPage.tsx`

```tsx
'use client';

import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { auth } from '@/lib/firebase';

type AuthMode = 'login' | 'register' | 'reset';

interface LoginPageProps {
  onAuthCompleted: () => void;
}

function translateAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return 'Email atau kata sandi yang Anda masukkan tidak sesuai.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'Email tersebut sudah terdaftar. Silakan masuk melalui tab Masuk atau klik "Lupa Kata Sandi?" untuk mengatur kata sandi baru.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Kata sandi minimal terdiri dari 6 karakter.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Format alamat email tidak valid.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Penyedia login Email/Password belum diaktifkan di Firebase Console (Authentication -> Sign-in method).';
  }
  return raw || 'Terjadi kendala saat memproses autentikasi.';
}

export default function LoginPage({ onAuthCompleted }: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthCompleted();
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setFeedback({
            type: 'error',
            text: 'Nama lengkap wajib diisi untuk pendaftaran akun.',
          });
          return;
        }
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(credential.user, {
          displayName: displayName.trim(),
        });
        await sendEmailVerification(credential.user);
        onAuthCompleted();
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setFeedback({
          type: 'success',
          text: `Tautan pengaturan ulang kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam Anda.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: translateAuthError(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 items-stretch bg-[#F8FAFC]">
      {/* Kolom Kiri: Panel Info Kedinasan */}
      <aside className="bg-[#0F172A] text-white px-8 py-12 sm:px-14 lg:px-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div>
          <div className="text-sm font-display font-semibold text-blue-300 tracking-wide">
            Sistem Laporan SPJ &amp; Kwitansi BOSP
          </div>

          <div className="mt-10 max-w-lg space-y-5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white [text-wrap:balance]">
              Portal Pelaporan Administrasi BOSP Terpadu
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Susun Kwitansi Pengeluaran dan Lampiran Daftar Penerima siap cetak A4 dari satu basis data sekolah yang dikelola bersama oleh Admin dan Bendahara.
            </p>
          </div>

          <div className="mt-10 max-w-lg space-y-5 pt-8 border-t border-slate-800">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                01. Dokumen Cetak A4 Presisi
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Menghasilkan Kwitansi Pengeluaran dan Lampiran Daftar Penerima dengan perhitungan bruto, PPh 21, dan Terbilang otomatis.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                02. Master Data Sekolah Bersama
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Kode kegiatan ARKAS, daftar penerima honorarium, profil pejabat, dan dua logo kop surat tersinkronisasi untuk seluruh tim aktif.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                03. Kendali Akses Admin &amp; Operator
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Pendaftaran pengguna baru melalui verifikasi email dan persetujuan Admin guna menjaga keutuhan arsip keuangan sekolah.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 text-xs text-slate-400">
          Seluruh data master dan laporan tersimpan otomatis di Cloud Firebase Firestore.
        </div>
      </aside>

      {/* Kolom Kanan: Kartu Formulir Login */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-7 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {mode === 'login'
                ? 'Masuk ke Ruang Kerja'
                : mode === 'register'
                  ? 'Daftar Akun Baru'
                  : 'Atur Ulang Kata Sandi'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login'
                ? 'Gunakan email dan kata sandi yang terdaftar pada portal sekolah.'
                : mode === 'register'
                  ? 'Daftarkan akun baru dengan email aktif untuk menerima verifikasi.'
                  : 'Masukkan email terdaftar untuk menerima tautan pemulihan kata sandi.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-xs font-semibold rounded transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-xs font-semibold rounded transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar Akun
              </button>
            </div>
          )}

          {feedback && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 p-3 text-xs border rounded-md ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap &amp; Gelar
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Dian Novitasari, S.S."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Kata Sandi
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Lupa Kata Sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {mode === 'reset' && <KeyRound className="w-4 h-4" />}
              {isSubmitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk ke Portal BOSP'
                  : mode === 'register'
                    ? 'Daftar & Kirim Verifikasi'
                    : 'Kirim Tautan Reset Sandi'}
            </button>
          </form>

          {mode === 'login' && (
            <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
              Belum punya akun Admin? Buka tab{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Daftar Akun
              </button>{' '}
              (akun terverifikasi pertama otomatis menjadi Admin Utama), atau gunakan{' '}
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Lupa Kata Sandi?
              </button>{' '}
              jika email Anda sudah terdaftar sebelumnya.
            </p>
          )}

          {mode === 'register' && (
            <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
              Akun pertama yang terdaftar otomatis menjadi Admin Utama. Pendaftar berikutnya akan berstatus Menunggu Persetujuan hingga diaktifkan oleh Admin.
            </p>
          )}

          {mode === 'reset' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Kembali ke Halaman Masuk
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
```

---

## `components/AccountStatusGate.tsx`

```tsx
'use client';

import React, { useState } from 'react';
import { User, sendEmailVerification, signOut } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { auth } from '@/lib/firebase';
import { UserAccount } from '@/lib/types';

interface AccountStatusGateProps {
  firebaseUser: User;
  account: UserAccount | null;
  onRefreshStatus: () => Promise<void>;
}

export default function AccountStatusGate({
  firebaseUser,
  account,
  onRefreshStatus,
}: AccountStatusGateProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const needsEmailVerification = !firebaseUser.emailVerified;
  const isDisabled = account?.status === 'disabled';

  const handleResendVerification = async () => {
    setIsBusy(true);
    setFeedback(null);
    try {
      await sendEmailVerification(firebaseUser);
      setFeedback({
        type: 'success',
        text: `Email verifikasi baru telah dikirim ke ${firebaseUser.email}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim ulang email verifikasi.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckStatus = async () => {
    setIsBusy(true);
    setFeedback(null);
    try {
      await firebaseUser.reload();
      await onRefreshStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Gagal memeriksa status akun.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-7 space-y-5">
        <div className="flex items-start gap-3">
          {needsEmailVerification ? (
            <MailCheck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5" />
          ) : isDisabled ? (
            <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              {needsEmailVerification
                ? 'Verifikasi Alamat Email Anda'
                : isDisabled
                  ? 'Akses Akun Dinonaktifkan'
                  : 'Menunggu Persetujuan Admin'}
            </h1>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {needsEmailVerification
                ? `Kami telah mengirimkan tautan verifikasi ke ${firebaseUser.email}. Buka email Anda dan klik tautan tersebut sebelum melanjutkan.`
                : isDisabled
                  ? `Akun ${account?.email || firebaseUser.email} saat ini berstatus nonaktif. Hubungi Admin sekolah untuk mengaktifkan kembali akses Anda.`
                  : `Akun ${account?.email || firebaseUser.email} telah terverifikasi dan tercatat sebagai Operator. Silakan tunggu persetujuan Admin sekolah di menu Manajemen User.`}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2 p-3 text-xs border rounded-md ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleCheckStatus}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {needsEmailVerification
              ? 'Saya Sudah Verifikasi (Cek Status)'
              : 'Periksa Status Persetujuan'}
          </button>

          {needsEmailVerification && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleResendVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors"
            >
              Kirim Ulang Email Verifikasi
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar ke Halaman Login
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## `components/DocumentPreview.tsx`

```tsx
'use client';

import React from 'react';
import {
  DEFAULT_LETTERHEAD_SIZES,
  combineAccountCode,
  combineArkasCode,
  computeLineItem,
  formatRupiah,
  getLetterheadPrintClass,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  PrintPaperSize,
  PrintScope,
  SchoolProfile,
  SpjReportDraft,
} from '@/lib/types';

interface DocumentPreviewProps {
  profile: SchoolProfile;
  draft: SpjReportDraft;
  previewScale?: number;
  printScope?: PrintScope;
  paperSize?: PrintPaperSize;
}

export default function DocumentPreview({
  profile,
  draft,
  previewScale = 1,
  printScope = 'both',
  paperSize = 'a4',
}: DocumentPreviewProps) {
  const computedItems = draft.items.map(computeLineItem);
  const totalGross = computedItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalNet = computedItems.reduce((sum, item) => sum + item.netAmount, 0);
  const terbilangText = terbilangIndonesia(totalNet);
  const fontClass = draft.printFont === 'arial' ? 'doc-font-arial' : 'doc-font-times';
  const displayArkas =
    combineArkasCode(draft.activityCode, draft.activityName) ||
    draft.arkasCode ||
    '-';
  const displayAccount =
    combineAccountCode(draft.accountNumber, draft.accountName) ||
    draft.accountCode ||
    '-';

  const paperClass = paperSize === 'f4' ? 'paper-f4' : '';

  return (
    <div
      className="print-only-container flex flex-col items-center gap-6 print:block print:gap-0"
      style={
        previewScale !== 1
          ? ({ zoom: previewScale } as React.CSSProperties)
          : undefined
      }
    >
      {/* DOKUMEN 1: KWITANSI PENGELUARAN (HALAMAN 1) */}
      <article
        aria-label="Dokumen 1: Kwitansi Pengeluaran"
        className={`a4-sheet ${paperClass} ${
          printScope === 'both' ? 'print-page-break' : ''
        } ${
          printScope === 'lampiran' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        <div>
          {/* Pojok Kiri Atas: Tanpa Kop Surat 3 Baris & Tanpa Logo (Hanya Nama Sekolah) */}
          <div className="text-left leading-snug mb-8">
            <div className="text-[11pt] font-bold uppercase tracking-wide">
              {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
            </div>
          </div>

          {/* Judul Kwitansi */}
          <h2 className="text-center text-[15pt] font-bold uppercase underline underline-offset-4 tracking-wider mb-8">
            KWITANSI PENGELUARAN
          </h2>

          {/* Rincian Sejajar Titik Dua */}
          <table className="w-full border-collapse text-[11pt] leading-relaxed mb-8">
            <tbody>
              <tr>
                <td className="w-[185px] py-1.5 align-top whitespace-nowrap">
                  Kode Kegiatan ARKAS
                </td>
                <td className="w-[18px] py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">{displayArkas}</td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Kode Rekening Belanja
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">{displayAccount}</td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Sudah Terima Dari
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">
                  Bendahara BOSP {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
                </td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">Uang Sejumlah</td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top font-bold italic">
                  # {terbilangText} #
                </td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Untuk Pembayaran
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">
                  {draft.paymentDescription || '-'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Kotak Nominal Berbingkai Hitam Tegas */}
          <div className="mb-12">
            <div className="inline-block border-2 border-black px-6 py-2 text-[13pt] font-bold tabular-nums">
              {formatRupiah(totalNet, true)}
            </div>
          </div>

          {/* Susunan Tanda Tangan (Tanpa Setuju Dibayar & Tanpa Lunas Dibayar) */}
          <div
            className={`grid grid-cols-2 gap-10 text-[11pt] leading-snug ${
              paperSize === 'f4' ? 'mt-8' : 'mt-4'
            }`}
          >
            {/* Kolom Kiri: Bendahara BOSP */}
            <div className="text-left pl-2">
              <div className="invisible" aria-hidden="true">
                {draft.placeAndDate || 'Tempat, Tanggal'}
              </div>
              <div className="invisible" aria-hidden="true">
                Mengetahui,
              </div>
              <div>Bendahara BOSP</div>
              <div className={paperSize === 'f4' ? 'h-24' : 'h-20'} />
              <div className="font-bold underline underline-offset-2">
                {profile.treasurerName || '-'}
              </div>
              <div>NIP. {profile.treasurerNip || '-'}</div>
            </div>

            {/* Kolom Kanan: Tempat & Tanggal, Mengetahui, Kepala Sekolah */}
            <div className="text-left pl-10">
              <div>{draft.placeAndDate || '-'}</div>
              <div>Mengetahui,</div>
              <div>Kepala Sekolah</div>
              <div className={paperSize === 'f4' ? 'h-24' : 'h-20'} />
              <div className="font-bold underline underline-offset-2">
                {profile.principalName || '-'}
              </div>
              <div>NIP. {profile.principalNip || '-'}</div>
            </div>
          </div>
        </div>
      </article>

      {/* DOKUMEN 2: LAMPIRAN DAFTAR PENERIMA (HALAMAN 2 - PAGE BREAK) */}
      <article
        aria-label="Dokumen 2: Lampiran Daftar Penerima"
        className={`a4-sheet ${paperClass} ${
          printScope === 'kwitansi' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        <div>
          {/* Kop Surat 3 Baris + Alamat + 2 Logo dengan Garis Bawah Ganda Tebal-Tipis */}
          <header className="pb-2 mb-4 border-b-[3px] border-black relative">
            <div className="grid grid-cols-[72px_1fr_72px] items-center gap-3 pb-2">
              <div className="flex items-center justify-start h-[72px]">
                {profile.logoLeftDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.logoLeftDataUrl}
                    alt="Logo Kiri Pemda"
                    referrerPolicy="no-referrer"
                    className="max-h-[72px] max-w-[72px] w-auto h-auto object-contain"
                  />
                ) : null}
              </div>

              <div className="text-center leading-tight">
                <div
                  className={`uppercase font-bold tracking-wide ${getLetterheadPrintClass(
                    profile.letterheadSize1,
                    DEFAULT_LETTERHEAD_SIZES.line1
                  )}`}
                >
                  {profile.letterheadLine1 || 'PEMERINTAH KABUPATEN SUBANG'}
                </div>
                <div
                  className={`uppercase font-bold tracking-wide ${getLetterheadPrintClass(
                    profile.letterheadSize2,
                    DEFAULT_LETTERHEAD_SIZES.line2
                  )}`}
                >
                  {profile.letterheadLine2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN'}
                </div>
                <div
                  className={`uppercase font-bold tracking-wider mt-0.5 ${getLetterheadPrintClass(
                    profile.letterheadSize3,
                    DEFAULT_LETTERHEAD_SIZES.line3
                  )}`}
                >
                  {profile.letterheadLine3 || 'SD NEGERI TAMBAKAN I'}
                </div>
                <div className="text-[9pt] font-normal mt-1 leading-snug">
                  {profile.addressRegion || 'Kecamatan Jalancagak, Kabupaten Subang'}
                </div>
              </div>

              <div className="flex items-center justify-end h-[72px]">
                {profile.logoRightDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.logoRightDataUrl}
                    alt="Logo Kanan Sekolah"
                    referrerPolicy="no-referrer"
                    className="max-h-[72px] max-w-[72px] w-auto h-auto object-contain"
                  />
                ) : null}
              </div>
            </div>
            {/* Garis tipis kedua membentuk garis ganda tebal-tipis */}
            <div className="border-b border-black -mb-[6px]" />
          </header>

          {/* Judul Lampiran */}
          <h2 className="text-center text-[11pt] font-bold uppercase leading-snug mt-4 mb-4">
            {draft.attachmentTitle ||
              'DAFTAR PENERIMAAN HONORARIUM KEGIATAN'}
          </h2>

          {/* Metadata Rata Kiri */}
          <table className="w-full border-collapse text-[9.5pt] leading-snug mb-3">
            <tbody>
              <tr>
                <td className="w-[125px] py-0.5 align-top">Bulan/Tahap</td>
                <td className="w-[14px] py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{draft.periodStage || '-'}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Kode/Kegiatan</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{displayArkas}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Kode Rekening</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{displayAccount}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Sumber Dana</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{draft.fundingSource || '-'}</td>
              </tr>
            </tbody>
          </table>

          {/* Tabel Formal Bergaris Hitam Penuh */}
          <table className="w-full border-collapse border border-black text-[8.5pt] leading-tight">
            <thead>
              <tr className="bg-white">
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[28px]">
                  No.
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[115px]">
                  Nama Guru &amp; NIP/NUPTK
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[85px]">
                  Tgl Pelaksanaan
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[95px]">
                  Jenis Kegiatan
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Volume
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[64px]">
                  Honor Satuan (Rp)
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Jumlah Bruto (Rp)
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Jumlah Diterima (Rp)
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[115px]">
                  No. Rekening &amp; Tanda Tangan
                </th>
              </tr>
            </thead>
            <tbody>
              {computedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="border border-black px-3 py-6 text-center italic"
                  >
                    Belum ada baris penerima transaksi yang ditambahkan.
                  </td>
                </tr>
              ) : (
                computedItems.map((item, idx) => {
                  const rowNum = idx + 1;
                  const isOdd = rowNum % 2 === 1;
                  return (
                    <tr key={item.id}>
                      <td className="border border-black px-1.5 py-2 text-center align-top tabular-nums">
                        {rowNum}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        <div className="font-semibold">
                          {item.recipientName || '-'}
                        </div>
                        <div className="text-[7.5pt]">
                          NIP/NUPTK: {item.recipientNip || '-'}
                        </div>
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        {item.executionDates || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        {item.activityType || draft.accountName || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-center align-top">
                        {item.volumeUnit || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-top tabular-nums">
                        {formatRupiah(item.unitHonor, false)}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-top tabular-nums">
                        {formatRupiah(item.grossAmount, false)}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-top font-semibold tabular-nums">
                        {formatRupiah(item.netAmount, false)}
                      </td>
                      <td className="border border-black px-1.5 py-2 align-top">
                        <div className="text-[7pt] mb-2">
                          Rek: {item.recipientBank || '-'}
                        </div>
                        <div
                          className={`text-[8.5pt] tabular-nums pt-1 ${
                            isOdd ? 'text-left' : 'text-right'
                          }`}
                        >
                          {rowNum}. ............
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Baris JUMLAH TOTAL */}
              <tr>
                <td
                  colSpan={6}
                  className="border border-black px-2 py-1.5 text-center font-bold uppercase"
                >
                  JUMLAH TOTAL
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-bold tabular-nums">
                  {formatRupiah(totalGross, false)}
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-bold tabular-nums">
                  {formatRupiah(totalNet, false)}
                </td>
                <td className="border border-black px-1.5 py-1.5" />
              </tr>
            </tbody>
          </table>

          {/* Baris Terbilang */}
          <div className="mt-2.5 text-[9.5pt]">
            <span>Terbilang: </span>
            <span className="font-bold italic">{terbilangText}</span>
          </div>

          {/* Susunan Tanda Tangan (Tanpa Lunas Dibayar) */}
          <div
            className={`grid grid-cols-2 gap-10 text-[9.5pt] leading-snug ${
              paperSize === 'f4' ? 'mt-10' : 'mt-8'
            }`}
          >
            {/* Kolom Kiri: Bendahara BOSP */}
            <div className="text-left pl-2">
              <div className="invisible" aria-hidden="true">
                {draft.placeAndDate || 'Tempat, Tanggal'}
              </div>
              <div className="invisible" aria-hidden="true">
                Mengetahui,
              </div>
              <div>Bendahara BOSP</div>
              <div className={paperSize === 'f4' ? 'h-20' : 'h-16'} />
              <div className="font-bold underline underline-offset-2">
                {profile.treasurerName || '-'}
              </div>
              <div>NIP. {profile.treasurerNip || '-'}</div>
            </div>

            {/* Kolom Kanan: Tempat & Tanggal, Mengetahui, Kepala Sekolah */}
            <div className="text-left pl-10">
              <div>{draft.placeAndDate || '-'}</div>
              <div>Mengetahui,</div>
              <div>Kepala Sekolah</div>
              <div className={paperSize === 'f4' ? 'h-20' : 'h-16'} />
              <div className="font-bold underline underline-offset-2">
                {profile.principalName || '-'}
              </div>
              <div>NIP. {profile.principalNip || '-'}</div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
```

---

## `components/Tab1ReportBuilder.tsx`

```tsx
'use client';

import React, { useState } from 'react';
import {
  Check,
  FileText,
  History,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  combineAccountCode,
  combineArkasCode,
  computeLineItem,
  formatRupiah,
  splitAccountCode,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  PrintFontOption,
  PrintPaperSize,
  PrintScope,
  ReportLineItem,
  SchoolProfile,
  SpjReportDraft,
} from '@/lib/types';
import DocumentPreview from './DocumentPreview';

interface Tab1ReportBuilderProps {
  profile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
  draft: SpjReportDraft;
  onChangeDraft: (next: SpjReportDraft) => void;
  onSaveArchive: () => Promise<void>;
  onLoadArchive: (report: ArchivedSpjReport) => void;
  onDeleteArchive: (reportId: string) => Promise<void>;
  onResetDraft: () => void;
  isSavingArchive: boolean;
  isCloudConnected: boolean;
  paperSize: PrintPaperSize;
  onChangePaperSize: (next: PrintPaperSize) => void;
}

export default function Tab1ReportBuilder({
  profile,
  activities,
  recipients,
  archives,
  draft,
  onChangeDraft,
  onSaveArchive,
  onLoadArchive,
  onDeleteArchive,
  onResetDraft,
  isSavingArchive,
  isCloudConnected,
  paperSize,
  onChangePaperSize,
}: Tab1ReportBuilderProps) {
  const [previewScale, setPreviewScale] = useState<number>(0.85);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printScope, setPrintScope] = useState<PrintScope>('both');

  const computedItems = draft.items.map(computeLineItem);
  const totalGross = computedItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalPph21 = computedItems.reduce((sum, item) => sum + item.pph21, 0);
  const totalNet = computedItems.reduce((sum, item) => sum + item.netAmount, 0);
  const terbilangText = terbilangIndonesia(totalNet);

  const handleSelectActivity = (activityId: string) => {
    const found = activities.find((a) => a.id === activityId);
    if (!found) return;
    const autoActivityType =
      found.accountName || splitAccountCode(found.accountCode).accountName;
    onChangeDraft({
      ...draft,
      activityId: found.id,
      activityCode: found.activityCode,
      activityName: found.activityName,
      arkasCode: found.arkasCode,
      accountNumber: found.accountNumber,
      accountName: found.accountName,
      accountCode: found.accountCode,
      paymentDescription: found.paymentDescription,
      items: draft.items.map((item) => ({
        ...item,
        activityType: autoActivityType,
      })),
    });
  };

  const handleAddLineItem = () => {
    const firstRecipient = recipients[0];
    const defaultActivityLabel =
      draft.accountName || splitAccountCode(draft.accountCode).accountName;
    const newItem: ReportLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientId: firstRecipient?.id ?? '',
      recipientName: firstRecipient?.fullName ?? '',
      recipientNip: firstRecipient?.nipOrNuptk ?? '-',
      recipientRoleStatus: firstRecipient?.roleStatus ?? '',
      recipientBank: firstRecipient?.bankAccount ?? '-',
      executionDates: '',
      activityType: defaultActivityLabel,
      volumeUnit: '1 Orang/hari',
      unitHonor: 70000,
      pph21: 0,
    };
    onChangeDraft({
      ...draft,
      items: [...draft.items, newItem],
    });
  };

  const handleSelectRecipientForRow = (rowId: string, recipientId: string) => {
    if (!recipientId) {
      onChangeDraft({
        ...draft,
        items: draft.items.map((item) =>
          item.id === rowId ? { ...item, recipientId: '' } : item
        ),
      });
      return;
    }
    const rec = recipients.find((r) => r.id === recipientId);
    if (!rec) return;
    onChangeDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.id === rowId
          ? {
              ...item,
              recipientId: rec.id,
              recipientName: rec.fullName,
              recipientNip: rec.nipOrNuptk,
              recipientRoleStatus: rec.roleStatus,
              recipientBank: rec.bankAccount,
            }
          : item
      ),
    });
  };

  const handleUpdateLineItem = <K extends keyof ReportLineItem>(
    rowId: string,
    field: K,
    value: ReportLineItem[K]
  ) => {
    onChangeDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.id === rowId ? { ...item, [field]: value } : item
      ),
    });
  };

  const handleRemoveLineItem = (rowId: string) => {
    onChangeDraft({
      ...draft,
      items: draft.items.filter((item) => item.id !== rowId),
    });
  };

  const handleOpenPrintOptions = () => {
    setShowPrintModal(true);
  };

  const handleConfirmPrint = () => {
    setShowPrintModal(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-[460px_minmax(0,1fr)] gap-6 items-start">
        {/* Kolom Kiri: Panel Input Laporan */}
        <section className="no-print bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900">
                Input Laporan SPJ BOSP
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih master kegiatan dan penerima untuk menyusun 2 dokumen siap cetak.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                title="Lihat laporan yang pernah disimpan"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5" />
                Riwayat ({archives.length})
              </button>
              <button
                type="button"
                onClick={onResetDraft}
                title="Buat draft laporan baru"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Bagian A: Kegiatan ARKAS & Metadata Laporan */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pilih Kegiatan ARKAS (Master Data)
              </label>
              <select
                value={draft.activityId}
                onChange={(e) => handleSelectActivity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                {activities.length === 0 ? (
                  <option value="">Belum ada Master Kegiatan</option>
                ) : (
                  <>
                    {!activities.some((a) => a.id === draft.activityId) && (
                      <option value={draft.activityId}>
                        {draft.activityCode
                          ? `${draft.activityCode} - ${draft.activityName}`
                          : draft.arkasCode || '-- Pilih Kegiatan ARKAS --'}
                      </option>
                    )}
                    {activities.map((act) => (
                      <option key={act.id} value={act.id}>
                        {act.activityCode
                          ? `${act.activityCode} - ${act.activityName}`
                          : act.arkasCode}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Kegiatan
                </label>
                <input
                  type="text"
                  value={draft.activityCode}
                  onChange={(e) => {
                    const activityCode = e.target.value;
                    onChangeDraft({
                      ...draft,
                      activityCode,
                      arkasCode: combineArkasCode(
                        activityCode,
                        draft.activityName
                      ),
                    });
                  }}
                  placeholder="03.03.06"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  value={draft.activityName}
                  onChange={(e) => {
                    const activityName = e.target.value;
                    onChangeDraft({
                      ...draft,
                      activityName,
                      arkasCode: combineArkasCode(
                        draft.activityCode,
                        activityName
                      ),
                    });
                  }}
                  placeholder="Pelaksanaan Ekstrakurikuler Kepramukaan"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Rekening
                </label>
                <input
                  type="text"
                  value={draft.accountNumber}
                  onChange={(e) => {
                    const accountNumber = e.target.value;
                    onChangeDraft({
                      ...draft,
                      accountNumber,
                      accountCode: combineAccountCode(
                        accountNumber,
                        draft.accountName
                      ),
                    });
                  }}
                  placeholder="5.1.02.02.01.0003"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Rekening Belanja
                </label>
                <input
                  type="text"
                  value={draft.accountName}
                  onChange={(e) => {
                    const accountName = e.target.value;
                    onChangeDraft({
                      ...draft,
                      accountName,
                      accountCode: combineAccountCode(
                        draft.accountNumber,
                        accountName
                      ),
                      items: draft.items.map((item) => ({
                        ...item,
                        activityType: accountName,
                      })),
                    });
                  }}
                  placeholder="Honorarium Instruktur dari Luar Pemda Subang"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uraian Pembayaran (Untuk Pembayaran)
              </label>
              <textarea
                rows={2}
                value={draft.paymentDescription}
                onChange={(e) =>
                  onChangeDraft({ ...draft, paymentDescription: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tahun Anggaran
                </label>
                <input
                  type="text"
                  value={draft.fiscalYear}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, fiscalYear: e.target.value })
                  }
                  placeholder="2026"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sumber Dana
                </label>
                <input
                  type="text"
                  value={draft.fundingSource}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, fundingSource: e.target.value })
                  }
                  placeholder="BOSP Reguler"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bulan / Tahap
                </label>
                <input
                  type="text"
                  value={draft.periodStage}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, periodStage: e.target.value })
                  }
                  placeholder="Desember / Tahap II Tahun 2026"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tempat &amp; Tanggal Dokumen
                </label>
                <input
                  type="text"
                  value={draft.placeAndDate}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, placeAndDate: e.target.value })
                  }
                  placeholder="Subang, 08 Desember 2026"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Judul Lampiran (Halaman 2)
              </label>
              <input
                type="text"
                value={draft.attachmentTitle}
                onChange={(e) =>
                  onChangeDraft({ ...draft, attachmentTitle: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Huruf Dokumen Cetak
              </label>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200">
                {(
                  [
                    { value: 'times', label: 'Times New Roman' },
                    { value: 'arial', label: 'Arial' },
                  ] as { value: PrintFontOption; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChangeDraft({ ...draft, printFont: opt.value })
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      draft.printFont === opt.value
                        ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bagian B: Daftar Penerima Transaksi */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Daftar Penerima Transaksi
                </h2>
                <p className="text-xs text-slate-500">
                  {draft.items.length} baris penerima · Total Bruto{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {formatRupiah(totalGross)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Penerima
              </button>
            </div>

            {draft.items.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-md p-6 text-center space-y-2">
                <p className="text-sm text-slate-600">
                  Belum ada penerima dalam transaksi laporan ini.
                </p>
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Penerima Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {computedItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-md p-3.5 bg-slate-50/60 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">
                        Penerima #{idx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono tabular-nums text-slate-600">
                          Diterima:{' '}
                          <strong className="text-slate-900">
                            {formatRupiah(item.netAmount)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(item.id)}
                          aria-label={`Hapus penerima ${idx + 1}`}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pilih dari Master Penerima
                      </label>
                      <select
                        value={item.recipientId}
                        onChange={(e) =>
                          handleSelectRecipientForRow(item.id, e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">-- Pilih Penerima --</option>
                        {recipients.map((rec) => (
                          <option key={rec.id} value={rec.id}>
                            {rec.fullName} ({rec.roleStatus})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Tgl Pelaksanaan
                        </label>
                        <input
                          type="text"
                          value={item.executionDates}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'executionDates',
                              e.target.value
                            )
                          }
                          placeholder="5, 12, 19, 26 November 2026"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Jenis Kegiatan (Tabel Lampiran)
                        </label>
                        <input
                          type="text"
                          value={item.activityType}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'activityType',
                              e.target.value
                            )
                          }
                          placeholder={
                            draft.accountName ||
                            'Otomatis dari Nama Rekening Belanja'
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Volume &amp; Satuan
                        </label>
                        <input
                          type="text"
                          value={item.volumeUnit}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'volumeUnit',
                              e.target.value
                            )
                          }
                          placeholder="4 Orang/hari"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Honor Satuan (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={item.unitHonor}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'unitHonor',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Potongan PPh 21
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={item.pph21}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'pph21',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ringkasan Kalkulasi Otomatis & Terbilang */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Jumlah Bruto</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(totalGross)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Total Potongan PPh 21</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(totalPph21)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-900">
                Jumlah Total Diterima
              </span>
              <span className="font-mono tabular-nums text-base font-bold text-blue-700">
                {formatRupiah(totalNet)}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 text-xs text-slate-700">
              <span className="font-medium text-slate-500">Terbilang: </span>
              <span className="italic font-semibold text-slate-900">
                {terbilangText}
              </span>
            </div>
          </div>

          {/* Tombol Aksi Utama */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={isSavingArchive || draft.items.length === 0}
              onClick={onSaveArchive}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {isSavingArchive
                ? 'Menyimpan...'
                : isCloudConnected
                  ? 'Simpan Laporan ke Cloud'
                  : 'Simpan Laporan'}
            </button>
            <button
              type="button"
              onClick={handleOpenPrintOptions}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </section>

        {/* Kolom Kanan: Pratinjau 2 Dokumen */}
        <section className="min-w-0">
          {/* Toolbar Pratinjau (disembunyikan saat cetak) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-3 px-4 py-2.5 bg-white border border-slate-200 rounded-lg">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                Pratinjau Kertas{' '}
                {paperSize === 'f4' ? 'F4 (215×330 mm)' : 'A4 (210×297 mm)'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Halaman 1: Kwitansi Pengeluaran</span>
              <span aria-hidden="true">·</span>
              <span>Halaman 2: Lampiran Penerima</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Pilih ukuran kertas"
                className="inline-flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
              >
                {(
                  [
                    { value: 'a4', label: 'A4' },
                    { value: 'f4', label: 'F4' },
                  ] as { value: PrintPaperSize; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangePaperSize(opt.value)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                      paperSize === opt.value
                        ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((s) =>
                      Math.max(0.65, Number((s - 0.1).toFixed(2)))
                    )
                  }
                  aria-label="Perkecil pratinjau"
                  className="p-1 text-slate-600 hover:text-slate-900 rounded"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
                  {Math.round(previewScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((s) =>
                      Math.min(1.1, Number((s + 0.1).toFixed(2)))
                    )
                  }
                  aria-label="Perbesar pratinjau"
                  className="p-1 text-slate-600 hover:text-slate-900 rounded"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleOpenPrintOptions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak PDF
              </button>
            </div>
          </div>

          {/* Kanvas Kertas Pratinjau */}
          <div className="bg-slate-200/80 border border-slate-300 rounded-lg p-4 sm:p-6 overflow-x-auto print:bg-transparent print:border-none print:p-0 print:overflow-visible">
            <DocumentPreview
              profile={profile}
              draft={draft}
              previewScale={previewScale}
              printScope={printScope}
              paperSize={paperSize}
            />
          </div>
        </section>
      </div>

      {/* Modal Ringkas Riwayat Laporan Tersimpan (Pengganti Tab Terpisah) */}
      {showHistoryModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Riwayat Laporan Tersimpan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {archives.length} laporan tersimpan · Muat kembali ke pratinjau untuk dicetak ulang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                aria-label="Tutup riwayat"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {archives.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Belum ada laporan yang disimpan. Klik &ldquo;Simpan Laporan&rdquo; pada formulir untuk menyimpan transaksi.
                </div>
              ) : (
                archives.map((rep) => (
                  <div
                    key={rep.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {rep.activityCode
                          ? `${rep.activityCode} - ${rep.activityName}`
                          : rep.arkasCode}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{rep.periodStage}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rep.placeAndDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-medium text-slate-800">
                          {formatRupiah(rep.totalNet)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadArchive(rep);
                          setShowHistoryModal(false);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
                      >
                        Muat ke Pratinjau
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteArchive(rep.id)}
                        aria-label="Hapus riwayat laporan"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Modal Pilih Dokumen yang Akan Dicetak */}
      {showPrintModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-choice-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="print-choice-title"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  Pengaturan Cetak Dokumen
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih ukuran kertas dan dokumen yang akan dicetak atau disimpan ke PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                aria-label="Tutup pilihan cetak"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Ukuran Kertas
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        value: 'a4',
                        label: 'Kertas A4',
                        dim: '210 × 297 mm',
                      },
                      {
                        value: 'f4',
                        label: 'Kertas F4 / Folio',
                        dim: '215 × 330 mm',
                      },
                    ] as {
                      value: PrintPaperSize;
                      label: string;
                      dim: string;
                    }[]
                  ).map((paper) => {
                    const active = paperSize === paper.value;
                    return (
                      <button
                        key={paper.value}
                        type="button"
                        onClick={() => onChangePaperSize(paper.value)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            active ? 'text-blue-900' : 'text-slate-900'
                          }`}
                        >
                          {paper.label}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          {paper.dim}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Dokumen yang Dicetak
                </div>
                {(
                  [
                    {
                      value: 'both',
                      title: 'Cetak Keduanya (2 Dokumen)',
                      description:
                        'Halaman 1 Kwitansi Pengeluaran dan Halaman 2 Lembar Penerimaan Honor.',
                    },
                    {
                      value: 'kwitansi',
                      title: 'Kwitansi Pengeluaran Saja',
                      description:
                        'Hanya mencetak Halaman 1 (Kwitansi Pengeluaran BOSP).',
                    },
                    {
                      value: 'lampiran',
                      title: 'Lembar Penerimaan Honor Saja',
                      description:
                        'Hanya mencetak Halaman 2 (Daftar Penerimaan Honorarium).',
                    },
                  ] as {
                    value: PrintScope;
                    title: string;
                    description: string;
                  }[]
                ).map((opt) => {
                  const selected = printScope === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrintScope(opt.value)}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start justify-between gap-3 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <FileText
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            selected ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div
                            className={`text-sm font-semibold ${
                              selected ? 'text-blue-900' : 'text-slate-900'
                            }`}
                          >
                            {opt.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
```

---

## `components/Tab2MasterActivities.tsx`

```tsx
'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { combineAccountCode, combineArkasCode } from '@/lib/formatters';
import {
  DownloadScope,
  MasterFileFormat,
  ParsedUploadResult,
  UploadMergeMode,
  downloadActivitiesFile,
  parseActivitiesUploadFile,
} from '@/lib/master-io';
import { MasterActivity } from '@/lib/types';

interface Tab2MasterActivitiesProps {
  activities: MasterActivity[];
  onSaveActivities: (next: MasterActivity[]) => Promise<void>;
}

export default function Tab2MasterActivities({
  activities,
  onSaveActivities,
}: Tab2MasterActivitiesProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activityCode, setActivityCode] = useState('');
  const [activityName, setActivityName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // State Form Upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [uploadMergeMode, setUploadMergeMode] =
    useState<UploadMergeMode>('append');
  const [parsedUpload, setParsedUpload] =
    useState<ParsedUploadResult<MasterActivity> | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // State Form Download
  const [downloadScope, setDownloadScope] = useState<DownloadScope>('data');
  const [downloadFormat, setDownloadFormat] =
    useState<MasterFileFormat>('xlsx');
  const [downloadFileName, setDownloadFileName] = useState('');
  const [downloadFeedback, setDownloadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setActivityCode('');
    setActivityName('');
    setAccountNumber('');
    setAccountName('');
    setPaymentDescription('');
  };

  const resetUploadForm = () => {
    setSelectedFileName('');
    setParsedUpload(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (act: MasterActivity) => {
    setEditingId(act.id);
    setActivityCode(act.activityCode);
    setActivityName(act.activityName);
    setAccountNumber(act.accountNumber);
    setAccountName(act.accountName);
    setPaymentDescription(act.paymentDescription);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activityCode.trim() ||
      !activityName.trim() ||
      !accountNumber.trim() ||
      !accountName.trim() ||
      !paymentDescription.trim()
    ) {
      return;
    }

    const cleanActCode = activityCode.trim();
    const cleanActName = activityName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanAccName = accountName.trim();
    const cleanDesc = paymentDescription.trim();

    const payload = {
      activityCode: cleanActCode,
      activityName: cleanActName,
      arkasCode: combineArkasCode(cleanActCode, cleanActName),
      accountNumber: cleanAccNum,
      accountName: cleanAccName,
      accountCode: combineAccountCode(cleanAccNum, cleanAccName),
      paymentDescription: cleanDesc,
    };

    setIsSaving(true);
    try {
      let next: MasterActivity[];
      if (editingId) {
        next = activities.map((item) =>
          item.id === editingId ? { ...item, ...payload } : item
        );
      } else {
        const newAct: MasterActivity = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...payload,
        };
        next = [...activities, newAct];
      }
      await onSaveActivities(next);
      resetForm();
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsSaving(true);
    try {
      const next = activities.filter((item) => item.id !== id);
      await onSaveActivities(next);
      if (editingId === id) {
        resetForm();
      }
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectUploadFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    setUploadSuccess(null);
    setParsedUpload(null);

    if (!file) {
      setSelectedFileName('');
      return;
    }

    setSelectedFileName(file.name);
    try {
      const parsed = await parseActivitiesUploadFile(file);
      setParsedUpload(parsed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca berkas Master Kegiatan.'
      );
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedUpload || parsedUpload.items.length === 0) {
      setUploadError(
        'Pilih berkas Excel (.xlsx) atau CSV (.csv) yang valid terlebih dahulu.'
      );
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      let next: MasterActivity[];
      let addedCount = parsedUpload.items.length;

      if (uploadMergeMode === 'replace') {
        next = parsedUpload.items;
      } else {
        const existingKeys = new Set(
          activities.map(
            (a) =>
              `${a.arkasCode.trim().toLowerCase()}||${a.accountCode.trim().toLowerCase()}`
          )
        );
        const newItems = parsedUpload.items.filter((item) => {
          const key = `${item.arkasCode.trim().toLowerCase()}||${item.accountCode.trim().toLowerCase()}`;
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        });
        addedCount = newItems.length;
        next = [...activities, ...newItems];
      }

      if (uploadMergeMode === 'append' && addedCount === 0) {
        setUploadSuccess(
          'Semua baris pada berkas sudah ada di daftar Master Kegiatan saat ini.'
        );
        resetUploadForm();
        return;
      }

      await onSaveActivities(next);
      setUploadSuccess(
        uploadMergeMode === 'replace'
          ? `Berhasil mengganti daftar dengan ${addedCount} kegiatan baru ke Cloud.`
          : `Berhasil mengunggah ${addedCount} kegiatan baru ke Master Kegiatan.`
      );
      resetUploadForm();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil upload.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDownloadFeedback(null);

    if (downloadScope === 'data' && activities.length === 0) {
      setDownloadFeedback({
        type: 'error',
        text: 'Belum ada data Master Kegiatan untuk diunduh. Pilih "Template Kosong Siap Isi" untuk mengunduh contoh format.',
      });
      return;
    }

    setIsDownloading(true);
    try {
      const count = await downloadActivitiesFile({
        activities,
        scope: downloadScope,
        format: downloadFormat,
        customFileName: downloadFileName,
      });
      setDownloadFeedback({
        type: 'success',
        text:
          downloadScope === 'template'
            ? `Template Master Kegiatan (.${downloadFormat}) berhasil diunduh.`
            : `${count} data Master Kegiatan (.${downloadFormat}) berhasil diunduh.`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh berkas Master Kegiatan.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = activities.filter((act) => {
    if (!normalizedQuery) return true;
    return (
      act.activityCode.toLowerCase().includes(normalizedQuery) ||
      act.activityName.toLowerCase().includes(normalizedQuery) ||
      act.arkasCode.toLowerCase().includes(normalizedQuery) ||
      act.accountNumber.toLowerCase().includes(normalizedQuery) ||
      act.accountName.toLowerCase().includes(normalizedQuery) ||
      act.accountCode.toLowerCase().includes(normalizedQuery) ||
      act.paymentDescription.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-6 items-start">
      {/* Kolom Kiri: Form Tambah Satuan, Form Upload, dan Form Download */}
      <div className="space-y-5">
        {/* 1. Form CRUD Kegiatan ARKAS */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 mb-4">
            <div>
              <h1 className="font-display text-base font-semibold text-slate-900">
                {editingId ? 'Ubah Master Kegiatan' : 'Tambah Kegiatan ARKAS'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Kode dan nama kegiatan serta rekening belanja terpisah untuk referensi Tab 1.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                aria-label="Batal ubah"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  required
                  value={activityCode}
                  onChange={(e) => setActivityCode(e.target.value)}
                  placeholder="03.03.06"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  required
                  value={activityName}
                  onChange={(e) => setActivityName(e.target.value)}
                  placeholder="Pelaksanaan Ekstrakurikuler Kepramukaan"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Rekening Belanja
                </label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="5.1.02.02.01.0003"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Rekening Belanja
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Honorarium Instruktur dari Luar Pemda Subang"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uraian Pembayaran Default
              </label>
              <textarea
                rows={3}
                required
                value={paymentDescription}
                onChange={(e) => setPaymentDescription(e.target.value)}
                placeholder="Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {isSaving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Tambah Kegiatan'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </section>

        {/* 2. Form Upload Master Kegiatan */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-700" />
              Form Upload Master Kegiatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah daftar kegiatan ARKAS dari berkas Excel (.xlsx) atau CSV (.csv).
            </p>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pilih Berkas (.xlsx / .csv)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleSelectUploadFile}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Kolom: Kode Kegiatan, Nama Kegiatan, Kode Rekening Belanja, Nama Rekening Belanja, Uraian Pembayaran Default.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mode Impor Data
              </label>
              <select
                value={uploadMergeMode}
                onChange={(e) =>
                  setUploadMergeMode(
                    e.target.value === 'replace' ? 'replace' : 'append'
                  )
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="append">
                  Tambahkan ke daftar saat ini (lewati duplikat)
                </option>
                <option value="replace">
                  Ganti seluruh daftar Master Kegiatan saat ini
                </option>
              </select>
            </div>

            {parsedUpload && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-xs space-y-1.5">
                <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-700" />
                  {selectedFileName}: {parsedUpload.items.length} baris siap diunggah
                </div>
                {parsedUpload.skippedCount > 0 && (
                  <div className="text-amber-800">
                    {parsedUpload.skippedCount} baris dilewati karena kolom wajib kosong.
                  </div>
                )}
                <ul className="text-[11px] text-slate-700 space-y-0.5 pl-4 list-disc">
                  {parsedUpload.items.slice(0, 3).map((item) => (
                    <li key={item.id} className="truncate">
                      {item.activityCode ? `${item.activityCode} · ` : ''}
                      {item.activityName}
                    </li>
                  ))}
                  {parsedUpload.items.length > 3 && (
                    <li className="text-slate-500">
                      +{parsedUpload.items.length - 3} baris lainnya...
                    </li>
                  )}
                </ul>
              </div>
            )}

            {uploadError && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isUploading || !parsedUpload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                {isUploading ? 'Mengunggah...' : 'Upload & Simpan ke Cloud'}
              </button>
              {selectedFileName && (
                <button
                  type="button"
                  onClick={resetUploadForm}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </section>

        {/* 3. Form Download Master Kegiatan */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-700" />
              Form Download Master Kegiatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh data tersimpan atau template kosong untuk pengisian massal.
            </p>
          </div>

          <form onSubmit={handleDownloadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis Berkas Unduhan
              </label>
              <select
                value={downloadScope}
                onChange={(e) => {
                  setDownloadScope(
                    e.target.value === 'template' ? 'template' : 'data'
                  );
                  setDownloadFeedback(null);
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="data">
                  Data Master Tersimpan ({activities.length} kegiatan)
                </option>
                <option value="template">
                  Template Kosong Siap Isi (Contoh Format)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Format Berkas
              </label>
              <select
                value={downloadFormat}
                onChange={(e) =>
                  setDownloadFormat(e.target.value === 'csv' ? 'csv' : 'xlsx')
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Berkas (Opsional)
              </label>
              <input
                type="text"
                value={downloadFileName}
                onChange={(e) => setDownloadFileName(e.target.value)}
                placeholder={
                  downloadScope === 'template'
                    ? 'template-master-kegiatan-arkas'
                    : 'data-master-kegiatan-arkas'
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {downloadFeedback && (
              <div
                className={`flex items-start gap-2 p-2.5 text-xs border rounded-md ${
                  downloadFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {downloadFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{downloadFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isDownloading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isDownloading ? 'Menyiapkan Berkas...' : 'Download Berkas'}
            </button>
          </form>
        </section>
      </div>

      {/* Tabel Master Kegiatan ARKAS */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Daftar Master Kegiatan ARKAS
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {activities.length} kegiatan tersimpan
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau nama..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {activities.length === 0
              ? 'Belum ada data kegiatan ARKAS. Tambahkan melalui formulir atau unggah berkas di sebelah kiri.'
              : 'Tidak ada kegiatan yang cocok dengan kata kunci pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10 text-center">No</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Kode Kegiatan</th>
                  <th className="py-2.5 px-3">Nama Kegiatan</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Kode Rekening</th>
                  <th className="py-2.5 px-3">Nama Rekening Belanja</th>
                  <th className="py-2.5 px-3">Uraian Pembayaran Default</th>
                  <th className="py-2.5 px-3 w-20 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((act, idx) => (
                  <tr
                    key={act.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      editingId === act.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td className="py-3 px-3 text-center text-xs font-mono tabular-nums text-slate-500 align-top">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 text-xs font-mono font-semibold text-blue-800 align-top whitespace-nowrap">
                      {act.activityCode || '-'}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 align-top">
                      {act.activityName || act.arkasCode}
                    </td>
                    <td className="py-3 px-3 text-xs font-mono text-slate-700 align-top whitespace-nowrap">
                      {act.accountNumber || '-'}
                    </td>
                    <td className="py-3 px-3 text-slate-700 align-top">
                      {act.accountName || act.accountCode}
                    </td>
                    <td className="py-3 px-3 text-slate-600 align-top">
                      {act.paymentDescription}
                    </td>
                    <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(act)}
                        aria-label={`Ubah ${act.arkasCode}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleDelete(act.id)}
                        aria-label={`Hapus ${act.arkasCode}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
```

---

## `components/Tab3MasterRecipients.tsx`

```tsx
'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DownloadScope,
  MasterFileFormat,
  ParsedUploadResult,
  UploadMergeMode,
  downloadRecipientsFile,
  parseRecipientsUploadFile,
} from '@/lib/master-io';
import { MasterRecipient } from '@/lib/types';

interface Tab3MasterRecipientsProps {
  recipients: MasterRecipient[];
  onSaveRecipients: (next: MasterRecipient[]) => Promise<void>;
}

const ROLE_OPTIONS = [
  'PNS',
  'PPPK',
  'Honorer',
  'Instruktur Luar',
  'Penyedia',
] as const;

export default function Tab3MasterRecipients({
  recipients,
  onSaveRecipients,
}: Tab3MasterRecipientsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [roleStatus, setRoleStatus] = useState<string>('PNS');
  const [nipOrNuptk, setNipOrNuptk] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('Semua');
  const [isSaving, setIsSaving] = useState(false);

  // State Form Upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [uploadMergeMode, setUploadMergeMode] =
    useState<UploadMergeMode>('append');
  const [parsedUpload, setParsedUpload] =
    useState<ParsedUploadResult<MasterRecipient> | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // State Form Download
  const [downloadScope, setDownloadScope] = useState<DownloadScope>('data');
  const [downloadRoleFilter, setDownloadRoleFilter] = useState<string>('Semua');
  const [downloadFormat, setDownloadFormat] =
    useState<MasterFileFormat>('xlsx');
  const [downloadFileName, setDownloadFileName] = useState('');
  const [downloadFeedback, setDownloadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setRoleStatus('PNS');
    setNipOrNuptk('');
    setBankAccount('');
  };

  const resetUploadForm = () => {
    setSelectedFileName('');
    setParsedUpload(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (rec: MasterRecipient) => {
    setEditingId(rec.id);
    setFullName(rec.fullName);
    setRoleStatus(rec.roleStatus);
    setNipOrNuptk(rec.nipOrNuptk);
    setBankAccount(rec.bankAccount);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    setIsSaving(true);
    try {
      let next: MasterRecipient[];
      const payload = {
        fullName: fullName.trim(),
        roleStatus: roleStatus.trim() || 'Honorer',
        nipOrNuptk: nipOrNuptk.trim() || '-',
        bankAccount: bankAccount.trim() || '-',
      };

      if (editingId) {
        next = recipients.map((item) =>
          item.id === editingId ? { ...item, ...payload } : item
        );
      } else {
        const newRec: MasterRecipient = {
          id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...payload,
        };
        next = [...recipients, newRec];
      }

      await onSaveRecipients(next);
      resetForm();
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsSaving(true);
    try {
      const next = recipients.filter((item) => item.id !== id);
      await onSaveRecipients(next);
      if (editingId === id) {
        resetForm();
      }
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectUploadFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    setUploadSuccess(null);
    setParsedUpload(null);

    if (!file) {
      setSelectedFileName('');
      return;
    }

    setSelectedFileName(file.name);
    try {
      const parsed = await parseRecipientsUploadFile(file);
      setParsedUpload(parsed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca berkas Master Penerima.'
      );
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedUpload || parsedUpload.items.length === 0) {
      setUploadError(
        'Pilih berkas Excel (.xlsx) atau CSV (.csv) yang valid terlebih dahulu.'
      );
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      let next: MasterRecipient[];
      let addedCount = parsedUpload.items.length;

      if (uploadMergeMode === 'replace') {
        next = parsedUpload.items;
      } else {
        const existingKeys = new Set(
          recipients.map(
            (r) =>
              `${r.fullName.trim().toLowerCase()}||${r.nipOrNuptk.trim().toLowerCase()}`
          )
        );
        const newItems = parsedUpload.items.filter((item) => {
          const key = `${item.fullName.trim().toLowerCase()}||${item.nipOrNuptk.trim().toLowerCase()}`;
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        });
        addedCount = newItems.length;
        next = [...recipients, ...newItems];
      }

      if (uploadMergeMode === 'append' && addedCount === 0) {
        setUploadSuccess(
          'Semua baris pada berkas sudah ada di daftar Master Penerima saat ini.'
        );
        resetUploadForm();
        return;
      }

      await onSaveRecipients(next);
      setUploadSuccess(
        uploadMergeMode === 'replace'
          ? `Berhasil mengganti daftar dengan ${addedCount} penerima baru ke Cloud.`
          : `Berhasil mengunggah ${addedCount} penerima baru ke Master Penerima.`
      );
      resetUploadForm();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil upload.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDownloadFeedback(null);

    const matchingCount = recipients.filter(
      (r) =>
        downloadRoleFilter === 'Semua' ||
        r.roleStatus.toLowerCase() === downloadRoleFilter.toLowerCase()
    ).length;

    if (downloadScope === 'data' && matchingCount === 0) {
      setDownloadFeedback({
        type: 'error',
        text: 'Tidak ada data Master Penerima sesuai filter tersebut. Pilih "Template Kosong Siap Isi" untuk mengunduh contoh format.',
      });
      return;
    }

    setIsDownloading(true);
    try {
      const count = await downloadRecipientsFile({
        recipients,
        scope: downloadScope,
        format: downloadFormat,
        roleFilter: downloadRoleFilter,
        customFileName: downloadFileName,
      });
      setDownloadFeedback({
        type: 'success',
        text:
          downloadScope === 'template'
            ? `Template Master Penerima (.${downloadFormat}) berhasil diunduh.`
            : `${count} data Master Penerima (.${downloadFormat}) berhasil diunduh.`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh berkas Master Penerima.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = recipients.filter((rec) => {
    const matchesRole =
      roleFilter === 'Semua' ||
      rec.roleStatus.toLowerCase() === roleFilter.toLowerCase();
    if (!matchesRole) return false;
    if (!normalizedQuery) return true;
    return (
      rec.fullName.toLowerCase().includes(normalizedQuery) ||
      rec.nipOrNuptk.toLowerCase().includes(normalizedQuery) ||
      rec.bankAccount.toLowerCase().includes(normalizedQuery) ||
      rec.roleStatus.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-6 items-start">
      {/* Kolom Kiri: Form Tambah Satuan, Form Upload, dan Form Download */}
      <div className="space-y-5">
        {/* 1. Form CRUD Master Penerima */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 mb-4">
            <div>
              <h1 className="font-display text-base font-semibold text-slate-900">
                {editingId ? 'Ubah Data Penerima' : 'Tambah Master Penerima'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Data guru, tenaga kependidikan, instruktur eksternal, atau penyedia.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                aria-label="Batal ubah"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Budiman"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan / Status
              </label>
              <select
                value={roleStatus}
                onChange={(e) => setRoleStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {!ROLE_OPTIONS.some((r) => r === roleStatus) && roleStatus && (
                  <option value={roleStatus}>{roleStatus}</option>
                )}
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP / NUPTK
              </label>
              <input
                type="text"
                value={nipOrNuptk}
                onChange={(e) => setNipOrNuptk(e.target.value)}
                placeholder="Isi '-' jika tidak memiliki NIP/NUPTK"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Rekening
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                placeholder="Contoh: 001234567890 (BJB) atau '-'"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {isSaving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Tambah Penerima'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </section>

        {/* 2. Form Upload Master Penerima */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-700" />
              Form Upload Master Penerima
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah daftar guru atau instruktur dari berkas Excel (.xlsx) atau CSV (.csv).
            </p>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pilih Berkas (.xlsx / .csv)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleSelectUploadFile}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Kolom: Nama Lengkap &amp; Gelar, Jabatan / Status, NIP / NUPTK, Nomor Rekening.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mode Impor Data
              </label>
              <select
                value={uploadMergeMode}
                onChange={(e) =>
                  setUploadMergeMode(
                    e.target.value === 'replace' ? 'replace' : 'append'
                  )
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="append">
                  Tambahkan ke daftar saat ini (lewati duplikat)
                </option>
                <option value="replace">
                  Ganti seluruh daftar Master Penerima saat ini
                </option>
              </select>
            </div>

            {parsedUpload && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-xs space-y-1.5">
                <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-700" />
                  {selectedFileName}: {parsedUpload.items.length} baris siap diunggah
                </div>
                {parsedUpload.skippedCount > 0 && (
                  <div className="text-amber-800">
                    {parsedUpload.skippedCount} baris dilewati karena Nama Lengkap kosong.
                  </div>
                )}
                <ul className="text-[11px] text-slate-700 space-y-0.5 pl-4 list-disc">
                  {parsedUpload.items.slice(0, 3).map((item) => (
                    <li key={item.id} className="truncate">
                      {item.fullName} ({item.roleStatus})
                    </li>
                  ))}
                  {parsedUpload.items.length > 3 && (
                    <li className="text-slate-500">
                      +{parsedUpload.items.length - 3} baris lainnya...
                    </li>
                  )}
                </ul>
              </div>
            )}

            {uploadError && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isUploading || !parsedUpload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                {isUploading ? 'Mengunggah...' : 'Upload & Simpan ke Cloud'}
              </button>
              {selectedFileName && (
                <button
                  type="button"
                  onClick={resetUploadForm}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </section>

        {/* 3. Form Download Master Penerima */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-700" />
              Form Download Master Penerima
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh data penerima tersimpan atau template kosong siap isi.
            </p>
          </div>

          <form onSubmit={handleDownloadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis Berkas Unduhan
              </label>
              <select
                value={downloadScope}
                onChange={(e) => {
                  setDownloadScope(
                    e.target.value === 'template' ? 'template' : 'data'
                  );
                  setDownloadFeedback(null);
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="data">
                  Data Master Tersimpan ({recipients.length} penerima)
                </option>
                <option value="template">
                  Template Kosong Siap Isi (Contoh Format)
                </option>
              </select>
            </div>

            {downloadScope === 'data' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Filter Jabatan / Status
                </label>
                <select
                  value={downloadRoleFilter}
                  onChange={(e) => {
                    setDownloadRoleFilter(e.target.value);
                    setDownloadFeedback(null);
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Semua">Semua Status</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Format Berkas
              </label>
              <select
                value={downloadFormat}
                onChange={(e) =>
                  setDownloadFormat(e.target.value === 'csv' ? 'csv' : 'xlsx')
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Berkas (Opsional)
              </label>
              <input
                type="text"
                value={downloadFileName}
                onChange={(e) => setDownloadFileName(e.target.value)}
                placeholder={
                  downloadScope === 'template'
                    ? 'template-master-penerima'
                    : 'data-master-penerima'
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {downloadFeedback && (
              <div
                className={`flex items-start gap-2 p-2.5 text-xs border rounded-md ${
                  downloadFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {downloadFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{downloadFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isDownloading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isDownloading ? 'Menyiapkan Berkas...' : 'Download Berkas'}
            </button>
          </form>
        </section>
      </div>

      {/* Tabel Master Penerima */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Daftar Master Penerima (Guru / Instruktur)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {recipients.length} penerima tersimpan
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIP, rekening..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit border border-slate-200">
            {['Semua', ...ROLE_OPTIONS].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  roleFilter === role
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {recipients.length === 0
              ? 'Belum ada data penerima. Tambahkan melalui formulir atau unggah berkas di sebelah kiri.'
              : 'Tidak ada penerima yang cocok dengan filter atau kata kunci pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama Lengkap &amp; Gelar</th>
                  <th className="py-2.5 px-4">Jabatan / Status</th>
                  <th className="py-2.5 px-4">NIP / NUPTK</th>
                  <th className="py-2.5 px-4">No. Rekening</th>
                  <th className="py-2.5 px-4 w-24 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rec, idx) => (
                  <tr
                    key={rec.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      editingId === rec.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td className="py-3 px-4 text-center text-xs font-mono tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {rec.fullName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{rec.roleStatus}</td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                      {rec.nipOrNuptk}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-700">
                      {rec.bankAccount}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(rec)}
                        aria-label={`Ubah ${rec.fullName}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleDelete(rec.id)}
                        aria-label={`Hapus ${rec.fullName}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
```

---

## `components/Tab4SchoolProfile.tsx`

```tsx
'use client';

import React, { useState } from 'react';
import { Image as ImageIcon, Save, Trash2, Upload } from 'lucide-react';
import {
  DEFAULT_LETTERHEAD_SIZES,
  LETTERHEAD_FONT_SIZES,
  compressImageToDataUrl,
  getLetterheadMiniClass,
} from '@/lib/formatters';
import { SchoolProfile } from '@/lib/types';

interface Tab4SchoolProfileProps {
  profile: SchoolProfile;
  onSaveProfile: (next: SchoolProfile) => Promise<void>;
}

export default function Tab4SchoolProfile({
  profile,
  onSaveProfile,
}: Tab4SchoolProfileProps) {
  const [formState, setFormState] = useState<SchoolProfile>(profile);
  const [isSaving, setIsSaving] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveProfile(formState);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (
    side: 'left' | 'right',
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setLogoError(null);
    setIsSaving(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 200);
      const updated: SchoolProfile = {
        ...formState,
        ...(side === 'left'
          ? { logoLeftDataUrl: compressedDataUrl }
          : { logoRightDataUrl: compressedDataUrl }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : 'Gagal memproses gambar logo.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveLogo = async (side: 'left' | 'right') => {
    setIsSaving(true);
    try {
      const updated: SchoolProfile = {
        ...formState,
        ...(side === 'left' ? { logoLeftDataUrl: '' } : { logoRightDataUrl: '' }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
      {/* Formulir Identitas Sekolah & Kop Surat */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="pb-4 border-b border-slate-200 mb-5">
          <h1 className="font-display text-lg font-semibold text-slate-900">
            Profil Sekolah, Pejabat Penandatangan &amp; Kop Surat
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Perubahan data langsung disimpan ke database dan diterapkan pada kedua dokumen cetak.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.schoolName}
                onChange={(e) =>
                  setFormState({ ...formState, schoolName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Sekolah (Kop Surat Lampiran)
              </label>
              <input
                type="text"
                required
                value={formState.addressRegion}
                onChange={(e) =>
                  setFormState({ ...formState, addressRegion: e.target.value })
                }
                placeholder="Jl. Raya Tambakan, Kec. Jalancagak, Kab. Subang"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.principalName}
                onChange={(e) =>
                  setFormState({ ...formState, principalName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.principalNip}
                onChange={(e) =>
                  setFormState({ ...formState, principalNip: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Bendahara BOSP
              </label>
              <input
                type="text"
                required
                value={formState.treasurerName}
                onChange={(e) =>
                  setFormState({ ...formState, treasurerName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Bendahara BOSP
              </label>
              <input
                type="text"
                required
                value={formState.treasurerNip}
                onChange={(e) =>
                  setFormState({ ...formState, treasurerNip: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Kop Surat 3 Baris (Halaman 2 Lampiran)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 1
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine1}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine1: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 1"
                  value={
                    formState.letterheadSize1 ?? DEFAULT_LETTERHEAD_SIZES.line1
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize1: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 2
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine2}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine2: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 2"
                  value={
                    formState.letterheadSize2 ?? DEFAULT_LETTERHEAD_SIZES.line2
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize2: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 3
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine3}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine3: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 3"
                  value={
                    formState.letterheadSize3 ?? DEFAULT_LETTERHEAD_SIZES.line3
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize3: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Menyimpan...' : 'Simpan Profil Sekolah'}
            </button>
          </div>
        </form>
      </section>

      {/* Panel Upload 2 Logo & Pratinjau Kop Surat */}
      <section className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Unggah 2 Logo Kop Surat
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gambar otomatis diperkecil (maksimal 200px) agar ringan dan langsung tersimpan ke Cloud.
            </p>
          </div>

          {logoError && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {logoError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Logo Kiri */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Logo Kiri (Pemda / Kabupaten)
              </div>
              <div className="w-24 h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.logoLeftDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.logoLeftDataUrl}
                    alt="Logo Kiri"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih Logo Kiri
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLogoUpload('left', e)}
                    className="sr-only"
                  />
                </label>
                {formState.logoLeftDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveLogo('left')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Logo Kiri"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Logo Kanan */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Logo Kanan (Dinas / Sekolah)
              </div>
              <div className="w-24 h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.logoRightDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.logoRightDataUrl}
                    alt="Logo Kanan"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih Logo Kanan
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLogoUpload('right', e)}
                    className="sr-only"
                  />
                </label>
                {formState.logoRightDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveLogo('right')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Logo Kanan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Pratinjau Mini Kop Surat */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-semibold text-slate-700 mb-3">
            Pratinjau Kop Surat Lampiran
          </div>
          <div className="border border-slate-200 bg-white p-4 doc-font-times text-black">
            <div className="pb-2 border-b-[3px] border-black relative">
              <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2 pb-1.5">
                <div className="flex items-center justify-start h-12">
                  {formState.logoLeftDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formState.logoLeftDataUrl}
                      alt="Pratinjau Logo Kiri"
                      referrerPolicy="no-referrer"
                      className="max-h-12 max-w-12 object-contain"
                    />
                  ) : null}
                </div>
                <div className="text-center leading-tight">
                  <div
                    className={`font-bold uppercase ${getLetterheadMiniClass(
                      formState.letterheadSize1,
                      DEFAULT_LETTERHEAD_SIZES.line1
                    )}`}
                  >
                    {formState.letterheadLine1}
                  </div>
                  <div
                    className={`font-bold uppercase ${getLetterheadMiniClass(
                      formState.letterheadSize2,
                      DEFAULT_LETTERHEAD_SIZES.line2
                    )}`}
                  >
                    {formState.letterheadLine2}
                  </div>
                  <div
                    className={`font-bold uppercase mt-0.5 ${getLetterheadMiniClass(
                      formState.letterheadSize3,
                      DEFAULT_LETTERHEAD_SIZES.line3
                    )}`}
                  >
                    {formState.letterheadLine3}
                  </div>
                  <div className="text-[8.5px] font-normal mt-0.5">
                    {formState.addressRegion}
                  </div>
                </div>
                <div className="flex items-center justify-end h-12">
                  {formState.logoRightDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formState.logoRightDataUrl}
                      alt="Pratinjau Logo Kanan"
                      referrerPolicy="no-referrer"
                      className="max-h-12 max-w-12 object-contain"
                    />
                  ) : null}
                </div>
              </div>
              <div className="border-b border-black -mb-[5px]" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
```

---

## `components/Tab5UserManagement.tsx`

```tsx
'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  User,
  UserCheck,
} from 'lucide-react';
import { createSecondaryAuthUser } from '@/lib/firebase';
import {
  createUserAccountDocAsAdmin,
  deleteUserAccountAsAdmin,
  updateUserAccountAsAdmin,
} from '@/lib/firestore-service';
import { UserAccount, UserRole, UserStatus } from '@/lib/types';

interface Tab5UserManagementProps {
  currentAdminUid: string;
  users: UserAccount[];
  onUsersChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type StatusFilter = 'all' | UserStatus;

export default function Tab5UserManagement({
  currentAdminUid,
  users,
  onUsersChanged,
  onNotify,
}: Tab5UserManagementProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('operator');
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const disabledCount = users.filter((u) => u.status === 'disabled').length;

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!displayName.trim() || !email.trim() || password.length < 6) {
      setFormError(
        'Nama, email, dan kata sandi (minimal 6 karakter) wajib diisi.'
      );
      return;
    }

    setIsCreating(true);
    try {
      const created = await createSecondaryAuthUser(
        email.trim(),
        password,
        displayName.trim()
      );
      await createUserAccountDocAsAdmin({
        uid: created.uid,
        email: created.email,
        displayName: created.displayName,
        role,
        status: 'active',
      });
      await onUsersChanged();
      setDisplayName('');
      setEmail('');
      setPassword('');
      setRole('operator');
      onNotify(
        'success',
        `Akun ${created.displayName} berhasil dibuat dan email verifikasi telah dikirim.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat akun pengguna baru.';
      setFormError(
        msg.includes('auth/email-already-in-use')
          ? 'Email tersebut sudah terdaftar di Firebase Auth.'
          : msg
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateUser = async (
    target: UserAccount,
    nextRole: UserRole,
    nextStatus: UserStatus,
    successMsg: string
  ) => {
    setBusyUid(target.uid);
    try {
      await updateUserAccountAsAdmin(target.uid, {
        displayName: target.displayName,
        role: nextRole,
        status: nextStatus,
      });
      await onUsersChanged();
      onNotify('success', successMsg);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memperbarui pengguna.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    setBusyUid(uid);
    try {
      await deleteUserAccountAsAdmin(uid);
      await onUsersChanged();
      setConfirmDeleteUid(null);
      onNotify('success', 'Data pengguna berhasil dihapus dari daftar.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus pengguna.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (!normalized) return true;
    return (
      u.displayName.toLowerCase().includes(normalized) ||
      u.email.toLowerCase().includes(normalized) ||
      u.role.toLowerCase().includes(normalized)
    );
  });

  return (
    <div className="space-y-6">
      {/* Ringkasan Statistik Pengguna */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-500">Total Akun Terdaftar</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {users.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-500">Menunggu Persetujuan</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-500">Akun Aktif</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3.5">
          <div className="text-xs text-slate-500">Akun Nonaktif</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-600 mt-1">
            {disabledCount}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        {/* Form Tambah Pengguna Langsung oleh Admin */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-4 border-b border-slate-200 mb-4">
            <h1 className="font-display text-base font-semibold text-slate-900">
              Tambah Akun Pengguna
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Buat akun Operator atau Admin baru secara langsung tanpa keluar dari sesi Anda.
            </p>
          </div>

          {formError && (
            <div className="flex items-start gap-2 p-3 mb-4 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Dian Novitasari, S.S."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@sekolah.sch.id"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kata Sandi Awal
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Peran Akses
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value === 'admin' ? 'admin' : 'operator')
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="operator">Operator / Bendahara</option>
                <option value="admin">Admin Utama</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {isCreating ? 'Membuat Akun...' : 'Buat Akun & Aktifkan'}
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Pengguna baru akan menerima tautan verifikasi email dan berstatus aktif setelah memverifikasi emailnya.
            </p>
          </form>
        </section>

        {/* Tabel Daftar Pengguna & Persetujuan */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Manajemen User &amp; Persetujuan Akses
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola persetujuan pendaftar baru, peran Admin/Operator, dan status akses tim sekolah.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama atau email..."
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onUsersChanged()}
                  title="Muat ulang daftar pengguna"
                  className="p-2 text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                  aria-label="Muat ulang daftar pengguna"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit border border-slate-200">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'pending', label: 'Menunggu' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'disabled', label: 'Nonaktif' },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada pengguna yang sesuai dengan filter atau pencarian saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 w-12 text-center">No</th>
                    <th className="py-2.5 px-4">Nama &amp; Email</th>
                    <th className="py-2.5 px-4 w-40">Peran</th>
                    <th className="py-2.5 px-4 w-36">Status</th>
                    <th className="py-2.5 px-4 text-right w-56">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((u, idx) => {
                    const isSelf = u.uid === currentAdminUid;
                    const isBusy = busyUid === u.uid;
                    return (
                      <tr
                        key={u.uid}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4 text-center text-xs font-mono tabular-nums text-slate-500 align-top">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-slate-900">
                            {u.displayName}{' '}
                            {isSelf && (
                              <span className="text-xs font-normal text-blue-700">
                                (Anda)
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-500 mt-0.5">
                            {u.email}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <select
                            disabled={isSelf || isBusy}
                            value={u.role}
                            onChange={(e) => {
                              const nextRole =
                                e.target.value === 'admin' ? 'admin' : 'operator';
                              handleUpdateUser(
                                u,
                                nextRole,
                                u.status,
                                `Peran ${u.displayName} diubah menjadi ${
                                  nextRole === 'admin' ? 'Admin' : 'Operator'
                                }.`
                              );
                            }}
                            className="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          >
                            <option value="operator">Operator</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 align-top">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Aktif
                            </span>
                          ) : u.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Menunggu
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <ShieldOff className="w-3.5 h-3.5 text-red-600" />
                              Nonaktif
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right align-top whitespace-nowrap">
                          {isSelf ? (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                              <Shield className="w-3.5 h-3.5" />
                              Sesi Aktif
                            </span>
                          ) : confirmDeleteUid === u.uid ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteUser(u.uid)}
                                className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 rounded hover:bg-red-700"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteUid(null)}
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {u.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateUser(
                                      u,
                                      u.role,
                                      'active',
                                      `Akun ${u.displayName} disetujui dan diaktifkan.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 rounded hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Setujui
                                </button>
                              )}
                              {u.status === 'active' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateUser(
                                      u,
                                      u.role,
                                      'disabled',
                                      `Akun ${u.displayName} dinonaktifkan.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 disabled:opacity-50"
                                >
                                  Nonaktifkan
                                </button>
                              )}
                              {u.status === 'disabled' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateUser(
                                      u,
                                      u.role,
                                      'active',
                                      `Akun ${u.displayName} diaktifkan kembali.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Aktifkan
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteUid(u.uid)}
                                aria-label={`Hapus ${u.displayName}`}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
```

---

## `components/BospWorkspace.tsx`

```tsx
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cloud,
  FileText,
  FolderKanban,
  Loader2,
  LogOut,
  Users,
  UserCog,
} from 'lucide-react';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_RECIPIENTS,
  DEFAULT_SCHOOL_PROFILE,
  createInitialReportDraft,
} from '@/lib/default-data';
import { auth } from '@/lib/firebase';
import {
  deleteActivityCloud,
  deleteArchiveCloud,
  deleteRecipientCloud,
  ensureUserAccountRecord,
  listUserAccountsCloud,
  loadSharedSchoolData,
  saveArchiveCloud,
  saveSchoolProfileCloud,
  upsertActivityCloud,
  upsertRecipientCloud,
} from '@/lib/firestore-service';
import {
  computeLineItem,
  splitAccountCode,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  ActiveTab,
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  PrintPaperSize,
  ReportLineItem,
  SchoolProfile,
  SpjReportDraft,
  UserAccount,
} from '@/lib/types';
import AccountStatusGate from './AccountStatusGate';
import DocumentPreview from './DocumentPreview';
import ErrorBoundary from './ErrorBoundary';
import LoginPage from './LoginPage';
import Tab1ReportBuilder from './Tab1ReportBuilder';
import Tab2MasterActivities from './Tab2MasterActivities';
import Tab3MasterRecipients from './Tab3MasterRecipients';
import Tab4SchoolProfile from './Tab4SchoolProfile';
import Tab5UserManagement from './Tab5UserManagement';

function WorkspaceInner() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('report');

  // Auth & RBAC State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);

  // Shared School State
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(
    DEFAULT_SCHOOL_PROFILE
  );
  const [activities, setActivities] =
    useState<MasterActivity[]>(DEFAULT_ACTIVITIES);
  const [recipients, setRecipients] =
    useState<MasterRecipient[]>(DEFAULT_RECIPIENTS);
  const [archives, setArchives] = useState<ArchivedSpjReport[]>([]);
  const [managedUsers, setManagedUsers] = useState<UserAccount[]>([]);
  const [draft, setDraft] = useState<SpjReportDraft>(() =>
    createInitialReportDraft(DEFAULT_ACTIVITIES, DEFAULT_RECIPIENTS)
  );

  const [isSavingArchive, setIsSavingArchive] = useState(false);
  const [paperSize, setPaperSize] = useState<PrintPaperSize>('a4');
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const styleId = 'bosp-dynamic-page-size';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      paperSize === 'f4'
        ? '@media print { @page { size: 215mm 330mm; margin: 0; } }'
        : '@media print { @page { size: 210mm 297mm; margin: 0; } }';

    return () => {
      styleEl?.remove();
    };
  }, [paperSize]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Subscribe to Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate User Account RBAC + Shared School Data once verified & approved
  const uid = currentUser?.uid ?? null;
  const emailVerified = currentUser?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function hydrateSession() {
      if (!uid || !currentUser) {
        if (!cancelled) {
          setUserAccount(null);
          setManagedUsers([]);
          setIsWorkspaceLoading(false);
        }
        return;
      }

      if (!emailVerified) {
        if (!cancelled) {
          setUserAccount(null);
          setIsWorkspaceLoading(false);
        }
        return;
      }

      setIsWorkspaceLoading(true);
      try {
        const account = await ensureUserAccountRecord(currentUser);
        if (cancelled) return;
        setUserAccount(account);

        if (account.status !== 'active') {
          setIsWorkspaceLoading(false);
          return;
        }

        const [sharedData, usersList] = await Promise.all([
          loadSharedSchoolData(uid),
          account.role === 'admin'
            ? listUserAccountsCloud()
            : Promise.resolve([] as UserAccount[]),
        ]);

        if (cancelled) return;
        setSchoolProfile(sharedData.schoolProfile);
        setActivities(sharedData.activities);
        setRecipients(sharedData.recipients);
        setArchives(sharedData.archives);
        setManagedUsers(usersList);
        setDraft(
          createInitialReportDraft(sharedData.activities, sharedData.recipients)
        );
      } catch (err) {
        if (!cancelled) {
          showToast(
            'error',
            err instanceof Error
              ? `Gagal memuat data dari Cloud: ${err.message}`
              : 'Gagal memuat data dari Firebase Firestore.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsWorkspaceLoading(false);
        }
      }
    }

    hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, emailVerified, currentUser, authRefreshTick, showToast]);

  const handleRefreshAuthAndStatus = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setCurrentUser(auth.currentUser);
    }
    setAuthRefreshTick((t) => t + 1);
  };

  const handleRefreshManagedUsers = async () => {
    if (userAccount?.role !== 'admin') return;
    const list = await listUserAccountsCloud();
    setManagedUsers(list);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('report');
    setUserAccount(null);
    setManagedUsers([]);
    showToast('success', 'Anda telah keluar dari portal.');
  };

  const syncDraftWithActivities = (
    currentDraft: SpjReportDraft,
    previousList: MasterActivity[],
    nextList: MasterActivity[]
  ): SpjReportDraft => {
    const prevAct = previousList.find((a) => a.id === currentDraft.activityId);
    const exactMatch = nextList.find((a) => a.id === currentDraft.activityId);
    const codeMatch =
      !exactMatch && currentDraft.activityCode
        ? nextList.find(
            (a) =>
              a.activityCode.trim().toLowerCase() ===
              currentDraft.activityCode.trim().toLowerCase()
          )
        : undefined;
    const targetAct = exactMatch ?? codeMatch ?? (nextList.length > 0 ? nextList[0] : undefined);

    if (!targetAct) return currentDraft;

    // If user simply added/deleted a different activity and the currently selected activity is unchanged, preserve draft
    if (
      exactMatch &&
      prevAct &&
      prevAct.activityCode === exactMatch.activityCode &&
      prevAct.activityName === exactMatch.activityName &&
      prevAct.arkasCode === exactMatch.arkasCode &&
      prevAct.accountNumber === exactMatch.accountNumber &&
      prevAct.accountName === exactMatch.accountName &&
      prevAct.accountCode === exactMatch.accountCode &&
      prevAct.paymentDescription === exactMatch.paymentDescription
    ) {
      return currentDraft;
    }

    // If draft's activity wasn't in previousList (e.g. custom manual draft) and previousList wasn't empty, keep draft
    const wasSelectedPresentInPrev = Boolean(prevAct);
    const selectedWasRemoved = wasSelectedPresentInPrev && !exactMatch;
    if (!selectedWasRemoved && !exactMatch && !codeMatch && nextList.length > 0 && previousList.length > 0) {
      return currentDraft;
    }

    const oldAccountName =
      prevAct?.accountName ||
      currentDraft.accountName ||
      splitAccountCode(currentDraft.accountCode).accountName;
    const newAccountName =
      targetAct.accountName || splitAccountCode(targetAct.accountCode).accountName;

    return {
      ...currentDraft,
      activityId: targetAct.id,
      activityCode: targetAct.activityCode,
      activityName: targetAct.activityName,
      arkasCode: targetAct.arkasCode,
      accountNumber: targetAct.accountNumber,
      accountName: targetAct.accountName,
      accountCode: targetAct.accountCode,
      paymentDescription: targetAct.paymentDescription,
      items: currentDraft.items.map((item) => ({
        ...item,
        activityType:
          !item.activityType || item.activityType === oldAccountName
            ? newAccountName
            : item.activityType,
      })),
    };
  };

  const syncDraftWithRecipients = (
    currentDraft: SpjReportDraft,
    previousList: MasterRecipient[],
    nextList: MasterRecipient[]
  ): SpjReportDraft => {
    const prevMap = new Map(previousList.map((r) => [r.id, r]));
    const nextMap = new Map(nextList.map((r) => [r.id, r]));
    const nextByName = new Map(
      nextList.map((r) => [r.fullName.trim().toLowerCase(), r])
    );

    const updatedItems: ReportLineItem[] = [];

    for (const item of currentDraft.items) {
      if (item.recipientId && nextMap.has(item.recipientId)) {
        const rec = nextMap.get(item.recipientId)!;
        updatedItems.push({
          ...item,
          recipientName: rec.fullName,
          recipientNip: rec.nipOrNuptk,
          recipientRoleStatus: rec.roleStatus,
          recipientBank: rec.bankAccount,
        });
      } else if (item.recipientId && !nextMap.has(item.recipientId)) {
        const relinked = nextByName.get(item.recipientName.trim().toLowerCase());
        if (relinked) {
          updatedItems.push({
            ...item,
            recipientId: relinked.id,
            recipientName: relinked.fullName,
            recipientNip: relinked.nipOrNuptk,
            recipientRoleStatus: relinked.roleStatus,
            recipientBank: relinked.bankAccount,
          });
        } else if (
          prevMap.has(item.recipientId) &&
          nextList.length > 0 &&
          currentDraft.items.length === 1
        ) {
          const fallbackRec = nextList[0];
          updatedItems.push({
            ...item,
            recipientId: fallbackRec.id,
            recipientName: fallbackRec.fullName,
            recipientNip: fallbackRec.nipOrNuptk,
            recipientRoleStatus: fallbackRec.roleStatus,
            recipientBank: fallbackRec.bankAccount,
          });
        } else if (!prevMap.has(item.recipientId)) {
          updatedItems.push(item);
        }
      } else if (!item.recipientId && !item.recipientName && nextList.length > 0) {
        const fallbackRec = nextList[0];
        updatedItems.push({
          ...item,
          recipientId: fallbackRec.id,
          recipientName: fallbackRec.fullName,
          recipientNip: fallbackRec.nipOrNuptk,
          recipientRoleStatus: fallbackRec.roleStatus,
          recipientBank: fallbackRec.bankAccount,
        });
      } else {
        updatedItems.push(item);
      }
    }

    if (
      updatedItems.length === 0 &&
      currentDraft.items.length > 0 &&
      nextList.length > 0
    ) {
      const fallbackRec = nextList[0];
      const baseItem = currentDraft.items[0];
      updatedItems.push({
        ...baseItem,
        recipientId: fallbackRec.id,
        recipientName: fallbackRec.fullName,
        recipientNip: fallbackRec.nipOrNuptk,
        recipientRoleStatus: fallbackRec.roleStatus,
        recipientBank: fallbackRec.bankAccount,
      });
    }

    return {
      ...currentDraft,
      items: updatedItems,
    };
  };

  // Automatic Firestore CRUD Handlers (Shared School Collections)
  const handleSaveActivities = async (next: MasterActivity[]) => {
    if (!uid) return;
    const previous = activities;
    const previousDraft = draft;
    const prevMap = new Map(previous.map((a) => [a.id, a]));
    const nextMap = new Map(next.map((a) => [a.id, a]));

    setActivities(next);
    setDraft((curr) => syncDraftWithActivities(curr, previous, next));

    try {
      const ops: Promise<void>[] = [];
      for (const item of next) {
        const prev = prevMap.get(item.id);
        if (!prev) {
          ops.push(upsertActivityCloud(uid, item, true));
        } else if (
          prev.activityCode !== item.activityCode ||
          prev.activityName !== item.activityName ||
          prev.arkasCode !== item.arkasCode ||
          prev.accountNumber !== item.accountNumber ||
          prev.accountName !== item.accountName ||
          prev.accountCode !== item.accountCode ||
          prev.paymentDescription !== item.paymentDescription
        ) {
          ops.push(upsertActivityCloud(uid, item, false));
        }
      }
      for (const prev of previous) {
        if (!nextMap.has(prev.id)) {
          ops.push(deleteActivityCloud(prev.id));
        }
      }
      await Promise.all(ops);
      showToast('success', 'Master Kegiatan otomatis tersimpan ke Firebase.');
    } catch (err) {
      setActivities(previous);
      setDraft(previousDraft);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
      throw err;
    }
  };

  const handleSaveRecipients = async (next: MasterRecipient[]) => {
    if (!uid) return;
    const previous = recipients;
    const previousDraft = draft;
    const prevMap = new Map(previous.map((r) => [r.id, r]));
    const nextMap = new Map(next.map((r) => [r.id, r]));

    setRecipients(next);
    setDraft((curr) => syncDraftWithRecipients(curr, previous, next));

    try {
      const ops: Promise<void>[] = [];
      for (const item of next) {
        const prev = prevMap.get(item.id);
        if (!prev) {
          ops.push(upsertRecipientCloud(uid, item, true));
        } else if (
          prev.fullName !== item.fullName ||
          prev.roleStatus !== item.roleStatus ||
          prev.nipOrNuptk !== item.nipOrNuptk ||
          prev.bankAccount !== item.bankAccount
        ) {
          ops.push(upsertRecipientCloud(uid, item, false));
        }
      }
      for (const prev of previous) {
        if (!nextMap.has(prev.id)) {
          ops.push(deleteRecipientCloud(prev.id));
        }
      }
      await Promise.all(ops);
      showToast('success', 'Master Penerima otomatis tersimpan ke Firebase.');
    } catch (err) {
      setRecipients(previous);
      setDraft(previousDraft);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
      throw err;
    }
  };

  const handleSaveProfile = async (next: SchoolProfile) => {
    if (!uid) return;
    const withTime: SchoolProfile = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    setSchoolProfile(withTime);

    try {
      await saveSchoolProfileCloud(uid, withTime);
      showToast(
        'success',
        'Profil Sekolah & Logo otomatis tersimpan ke Firebase.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
    }
  };

  const handleSaveArchive = async () => {
    if (!uid) return;
    setIsSavingArchive(true);
    try {
      const computed = draft.items.map(computeLineItem);
      const totalGross = computed.reduce((sum, i) => sum + i.grossAmount, 0);
      const totalPph21 = computed.reduce((sum, i) => sum + i.pph21, 0);
      const totalNet = computed.reduce((sum, i) => sum + i.netAmount, 0);
      const terbilangText = terbilangIndonesia(totalNet);

      const reportId = draft.id || `spj-${Date.now()}`;
      const isExisting = archives.some((a) => a.id === reportId);

      const archiveRecord: ArchivedSpjReport = {
        ...draft,
        id: reportId,
        totalGross,
        totalPph21,
        totalNet,
        terbilangText,
        savedAt: new Date().toISOString(),
      };

      await saveArchiveCloud(uid, archiveRecord, isExisting);

      const nextArchives = [
        archiveRecord,
        ...archives.filter((a) => a.id !== archiveRecord.id),
      ];
      setArchives(nextArchives);
      setDraft({
        ...draft,
        id: `spj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });

      showToast('success', 'Laporan otomatis tersimpan ke Cloud Firebase.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan laporan.'
      );
    } finally {
      setIsSavingArchive(false);
    }
  };

  const handleLoadArchive = (report: ArchivedSpjReport) => {
    setDraft({
      id: report.id,
      activityId: report.activityId,
      activityCode: report.activityCode,
      activityName: report.activityName,
      arkasCode: report.arkasCode,
      accountNumber: report.accountNumber,
      accountName: report.accountName,
      accountCode: report.accountCode,
      paymentDescription: report.paymentDescription,
      fiscalYear: report.fiscalYear,
      fundingSource: report.fundingSource,
      periodStage: report.periodStage,
      placeAndDate: report.placeAndDate,
      attachmentTitle: report.attachmentTitle,
      printFont: report.printFont || 'times',
      items: report.items,
    });
    showToast('success', 'Laporan dimuat ke Pratinjau. Siap dicetak atau diedit.');
  };

  const handleDeleteArchive = async (reportId: string) => {
    setArchives(archives.filter((a) => a.id !== reportId));
    try {
      await deleteArchiveCloud(reportId);
      showToast('success', 'Laporan dihapus dari Cloud Firebase.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus dari Firebase.'
      );
    }
  };

  // Gate 1: Auth Initialization Loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-lg px-8 py-7 max-w-sm w-full space-y-3">
          <Loader2 className="w-7 h-7 text-blue-700 animate-spin mx-auto" />
          <div className="font-display text-base font-semibold text-slate-900">
            Memeriksa sesi pengguna...
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Split 2-Column Login Page
  if (!currentUser) {
    return <LoginPage onAuthCompleted={handleRefreshAuthAndStatus} />;
  }

  // Gate 3: Loading Cloud Account & Data
  if (isWorkspaceLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-lg px-8 py-7 max-w-sm w-full space-y-3">
          <Loader2 className="w-7 h-7 text-blue-700 animate-spin mx-auto" />
          <div className="font-display text-base font-semibold text-slate-900">
            Memuat data dari Cloud...
          </div>
          <p className="text-xs text-slate-500">
            Menyinkronkan data sekolah, master kegiatan, penerima, dan hak akses Anda.
          </p>
        </div>
      </div>
    );
  }

  // Gate 4: Email Verification & Admin Approval Check
  if (
    !currentUser.emailVerified ||
    !userAccount ||
    userAccount.status !== 'active'
  ) {
    return (
      <AccountStatusGate
        firebaseUser={currentUser}
        account={userAccount}
        onRefreshStatus={handleRefreshAuthAndStatus}
      />
    );
  }

  const isAdmin = userAccount.role === 'admin';
  const pendingUsersCount = managedUsers.filter(
    (u) => u.status === 'pending'
  ).length;

  const visibleTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'report', label: 'Input & Pratinjau', icon: FileText },
    { id: 'activities', label: 'Master Kegiatan', icon: FolderKanban },
    { id: 'recipients', label: 'Master Penerima', icon: Users },
    { id: 'profile', label: 'Profil & Logo', icon: Building2 },
    ...(isAdmin
      ? [
          {
            id: 'users' as ActiveTab,
            label:
              pendingUsersCount > 0
                ? `Manajemen User (${pendingUsersCount})`
                : 'Manajemen User',
            icon: UserCog,
          },
        ]
      : []),
  ];

  const currentTab: ActiveTab =
    activeTab === 'users' && !isAdmin ? 'report' : activeTab;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col print:bg-white print:block">
        {/* Top Bar Contract (3 Zona Satu Baris) - Disembunyikan saat Cetak */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
            {/* Zona 1: Judul Aplikasi Satu Baris */}
            <div className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Sistem Laporan SPJ &amp; Kwitansi BOSP
            </div>

            {/* Zona 2: 4–5 Nav Links Satu Baris (Desktop) */}
            <nav
              aria-label="Navigasi Utama"
              className="hidden xl:flex items-center gap-5 h-full"
            >
              {visibleTabs.map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative h-full inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'text-blue-700'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-700" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zona 3: Status Cloud Firebase Aktif & Keluar */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span
                title={`${userAccount.displayName} (${
                  isAdmin ? 'Admin' : 'Operator'
                }) · ${userAccount.email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md whitespace-nowrap shrink-0"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                Cloud Firebase Aktif
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                title={`Keluar (${userAccount.displayName})`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>

          {/* Navigasi Responsif untuk Tablet/Mobile (< xl) */}
          <nav
            aria-label="Navigasi Responsif"
            className="xl:hidden border-t border-slate-200 bg-slate-50 px-4 overflow-x-auto"
          >
            <div className="flex items-center gap-4">
              {visibleTabs.map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2.5 inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      isActive
                        ? 'border-blue-700 text-blue-700'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Konten Utama Workspace */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 print:max-w-none print:p-0 print:m-0">
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-800">
                {userAccount.displayName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isAdmin ? 'Admin Utama' : 'Operator / Bendahara'}</span>
              <span aria-hidden="true">·</span>
              <span>Data Sekolah Bersama ({schoolProfile.schoolName})</span>
            </div>
          </div>

          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="print:transform-none print:opacity-100"
          >
            {currentTab === 'report' && (
              <Tab1ReportBuilder
                profile={schoolProfile}
                activities={activities}
                recipients={recipients}
                archives={archives}
                draft={draft}
                onChangeDraft={setDraft}
                onSaveArchive={handleSaveArchive}
                onLoadArchive={handleLoadArchive}
                onDeleteArchive={handleDeleteArchive}
                onResetDraft={() =>
                  setDraft(createInitialReportDraft(activities, recipients))
                }
                isSavingArchive={isSavingArchive}
                isCloudConnected={true}
                paperSize={paperSize}
                onChangePaperSize={setPaperSize}
              />
            )}

            {currentTab === 'activities' && (
              <Tab2MasterActivities
                activities={activities}
                onSaveActivities={handleSaveActivities}
              />
            )}

            {currentTab === 'recipients' && (
              <Tab3MasterRecipients
                recipients={recipients}
                onSaveRecipients={handleSaveRecipients}
              />
            )}

            {currentTab === 'profile' && (
              <Tab4SchoolProfile
                key={schoolProfile.updatedAt || 'profile-default'}
                profile={schoolProfile}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {currentTab === 'users' && isAdmin && (
              <Tab5UserManagement
                currentAdminUid={userAccount.uid}
                users={managedUsers}
                onUsersChanged={handleRefreshManagedUsers}
                onNotify={showToast}
              />
            )}
          </motion.div>
        </main>

        {/* Fallback Cetak jika user menekan Ctrl+P saat berada di Tab lain */}
        {currentTab !== 'report' && (
          <div className="hidden print:block">
            <DocumentPreview
              profile={schoolProfile}
              draft={draft}
              paperSize={paperSize}
            />
          </div>
        )}

        {/* Toast Notifikasi Umpan Balik */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-5 right-5 z-50 max-w-sm bg-white border border-slate-200 shadow-lg rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span className="text-slate-800 font-medium">{toast.message}</span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export default function BospWorkspace() {
  return (
    <ErrorBoundary>
      <WorkspaceInner />
    </ErrorBoundary>
  );
}
```
