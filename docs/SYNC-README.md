# PSK Group – Sync & AWS How It Works

This document explains how offline/online sync works in the app, step by step, how AWS (S3) is used, and lists the files involved.

The app is **offline-first**. Data lives in local SQLite (`app.db`). There are **two sync paths**:

| Path | Direction | Purpose |
|------|-----------|---------|
| **Pull sync** | Server → Device | Download master/ERP data via changelog |
| **Push sync (Force Sync)** | Device → Server | Upload pending offline actions from `*_POST` outbox tables |

There is **no merge/conflict resolver**. Pull uses server-wins (`INSERT OR REPLACE`). Push drains outbox rows and deletes them only after a successful API call.

---

## Architecture overview

```
┌─────────────────┐                         ┌──────────────────────┐
│   ERP Server    │                         │  Device (SQLite)     │
│                 │  1. /module/changelog   │                      │
│                 │  2. /fetch-records      │  Master tables       │
│                 │  3. /acknowledge-sync   │  CHANGELOG           │
│                 │ ──────────────────────► │                      │
│                 │                         │  *_POST outbox       │
│                 │ ◄────────────────────── │                      │
│                 │  REST create/update     │                      │
│                 │  (via Force Sync)       │                      │
└─────────────────┘                         └──────────────────────┘
```

**Environment URLs** (see `.env.example`):

- `EXPO_PUBLIC_API_BASE_URL` → pull APIs (changelog / fetch / acknowledge)
- `EXPO_PUBLIC_API_POST_URL` → push/REST APIs (create, approve, upload, etc.)

---

## Step-by-step: what happens when

### 1. App start / login

**File:** `app/index.tsx`

1. Resolve **device ID** (Android ID / iOS vendor ID).
2. On login:
   - Call `initDB()` → open/copy seed DB (`assets/databases/app.db`) and create module tables.
   - Run **initial pull**: `syncService.sync(deviceId)`.
   - Start **background scheduler** (`syncScheduler.start(...)`).
3. While logged in:
   - When connectivity is restored → `runForceSync()` (push outbox).
   - After each background pull completes (`useSyncListener`) → `runForceSync()` again.
4. On logout → stop scheduler (`utils/logout.ts`).

---

### 2. Pull sync (Server → Device)

**Files:** `services/sqlitedb/SyncService.ts`, `services/sqlitedb/SyncScheduler.ts`

#### Step 2.1 – Decide sync mode

Read local cursor via `select_syncmode`:

- If `CHANGELOG` already has rows → mode = `increment`, cursor = `MAX(AUTOID)`
- Else → mode = `full`

#### Step 2.2 – Fetch changelog

`POST` `{EXPO_PUBLIC_API_BASE_URL}/module/changelog` with:

- `deviceId`
- `syncmode` (`full` or `increment`)
- `module` (from logged-in user)
- `userid` (user mail id)

Response includes changelog rows (`AUTOID`, `TABLENAME`, `RECTYPE`, `RECORDID`) and `pendingcount`.

`RECTYPE` values:

- `I` = Insert
- `U` = Update
- `D` = Delete

#### Step 2.3 – Save changelog locally

Insert into SQLite `CHANGELOG` with `INSERT OR IGNORE`.

#### Step 2.4 – Apply changes per table

Group changelog by `TABLENAME`. Only tables present in `TABLE_PRIMARY_KEYS` are processed.

For each table:

1. **Deletes (`D`)** – delete local rows by primary key (batched).
2. **Inserts / Updates (`I` / `U`)**:
   - `POST` `/fetch-records` with table name + record IDs (batches of up to 40,000 IDs).
   - Upsert into SQLite with `INSERT OR REPLACE` (**server wins**).
3. Mark those changelog rows as processed (`SYNCSTATUS = 1`).

#### Step 2.5 – Acknowledge

`POST` `/acknowledge-sync` with:

- `deviceId`
- `lastChangelogId` (max `AUTOID` from this batch)

Server advances the device cursor so the next pull only sends newer changes.

#### Step 2.6 – Loop until done

While `pendingcount > 0`, repeat from Step 2.2 using `increment` mode.

#### Step 2.7 – Notify UI

`SyncScheduler` notifies listeners. Screens using `useSyncListener()` re-render and refresh data.

**Background schedule:** `SyncScheduler` runs pull periodically while the app is active (interval configured from `app/index.tsx`).

---

### 3. Offline write (user action while offline / outbox pattern)

**Where:** Feature screens (GRN, DP, follow-up, expenses, tender, QC, etc.)

1. Screen may check network via NetInfo / `useNetworkStatus`.
2. User action is written into a local **`*_POST` outbox table** (e.g. `GRN_POST`, `TFUBASIC_POST`) via insert queries.
3. If online, the screen may also try the REST API immediately; on success, delete the outbox row.
4. If offline (or API fails), the outbox row stays with pending status until Force Sync.

---

### 4. Push sync / Force Sync (Device → Server)

**File:** `services/forceSyncFunc.ts` (`runForceSync`)

Triggered when:

- App comes **online**
- Background **pull completes**
- User taps **“Force Sync Now”** on Profile

#### Steps

1. Guard: only one force-sync runs at a time.
2. `initDB()`.
3. Select all pending outbox rows via `force_sync_*` queries (`syncstatus = 0` style).
4. Build API call list for each module (follow-up, escalation, GRN, DP, QC, site expense, tender, hindrance, stock issue, etc.).
5. Execute in **batches of 5** (`Promise.allSettled`).
6. On **success** → delete corresponding `*_POST` row(s).
7. On **failure** → leave row in outbox for retry next time.
8. Documents often upload first via `docuploadAPI`, then the main create/update API.

---

### 5. Conflict model (important)

| Scenario | Behavior |
|----------|----------|
| Pull updates a master row | Local row replaced (`INSERT OR REPLACE`) — **server wins** |
| Push pending in outbox | Independent; not merged with pull |
| Same record changed offline and on server | Pull can overwrite local master data; outbox still tries to push separately |
| Failed push | Kept in outbox and retried |

There is **no** etag/version merge between push and pull.

---

## Key APIs

| API | Env base | Endpoint | Role |
|-----|----------|----------|------|
| Changelog | `EXPO_PUBLIC_API_BASE_URL` | `/module/changelog` | Delta catalog of changes |
| Fetch records | same | `/fetch-records` | Full row payloads by table + IDs |
| Acknowledge | same | `/acknowledge-sync` | Advance per-device cursor |
| Push / create / approve | `EXPO_PUBLIC_API_POST_URL` | various REST paths in `endpoints.ts` | Upload outbox actions |
| File upload | post URL | `/rest/api/files/upload?...` | Docs during push |

Defined in: `services/api/endpoints.ts`  
HTTP clients: `services/api/postAPI.ts`

---

## Important local tables

| Table / pattern | Role |
|-----------------|------|
| `CHANGELOG` | Pull cursor + pending change list |
| Domain master tables (`POBASIC`, `GRNBASIC`, `PROJECTMAST`, …) | Synced ERP data |
| `*_POST` tables | Outbox for offline writes awaiting push |

Seed DB: `assets/databases/app.db` (copied on first launch via `initDB`).

---

## Files involved

### Core sync engine

| File | Role |
|------|------|
| `services/sqlitedb/SyncService.ts` | **Pull engine**: changelog → fetch → upsert/delete → acknowledge. Holds billtrack PK map + merges module PK maps. |
| `services/sqlitedb/SyncScheduler.ts` | Periodic pull; completion listeners; single-flight guard. |
| `services/forceSyncFunc.ts` | **Push engine**: drain `*_POST` → REST APIs → delete on success. |
| `services/sqlitedb/db.ts` | Open DB, seed copy, `initDB`, `selectByKey` / `insertByKey` / delete helpers. |
| `services/OfflineService.ts` | Separate AsyncStorage helper (not the main ERP sync). |
| `services/HandleincomingNotification.ts` | Local notification writes; can emit sync-related events. |

### Module primary-key maps (merged into SyncService)

| File | Role |
|------|------|
| `services/sqlitedb/(tender)/SyncService.ts` | Tender table → PK map |
| `services/sqlitedb/(site-expense)/SyncServices.ts` | Site-expense table → PK map |
| `services/sqlitedb/(employee)/SyncServices.ts` | Employee table → PK map |

### Schema & SQL queries (per module)

| Path | Role |
|------|------|
| `services/sqlitedb/(billtrack)/createTables.ts` | `CHANGELOG`, masters, many `*_POST` outbox tables |
| `services/sqlitedb/(billtrack)/queries/select.ts` | `select_syncmode`, changelog selects, `force_sync_*` selects |
| `services/sqlitedb/(billtrack)/queries/insert.ts` | Outbox / changelog inserts |
| `services/sqlitedb/(billtrack)/queries/delete.ts` | Outbox deletes after successful push |
| `services/sqlitedb/(billtrack)/queries/update.ts` | Local updates |
| Same pattern under `(tender)/`, `(site-expense)/`, `(employee)/` | Module schemas + force-sync selects/inserts/deletes |

### API layer

| File | Role |
|------|------|
| `services/api/endpoints.ts` | Changelog / fetch / acknowledge + all POST paths |
| `services/api/postAPI.ts` | Push & upload HTTP client functions used by Force Sync |
| `services/api/useFetch.ts` | Alternate/legacy changelog & fetch helpers |

### Hooks & utilities

| File | Role |
|------|------|
| `hooks/useSyncListener.ts` | Re-render UI when pull finishes; also triggers Force Sync from `app/index.tsx` |
| `hooks/useNetworkStatus.ts` | Connectivity status |
| `utils/syncemitter.ts` | `DB_SYNC` event emitter |
| `utils/logout.ts` | Stops sync scheduler on logout |
| `utils/storage.ts` | Session/user (`module`, `userid`) used by changelog request |

### App entry & UI

| File | Role |
|------|------|
| `app/index.tsx` | Login → `initDB` → initial pull → start scheduler → online/post-pull Force Sync |
| `app/(profile)/Profile.tsx` | Manual **Force Sync Now**, last sync status |
| `app/(modules)/LogsDebug.tsx` | Debug pending changelog / export DB |
| Feature screens (inventory, expenses, tender, etc.) | Write `*_POST` outbox when offline or as part of save flow |

### Config & assets

| File | Role |
|------|------|
| `.env.example` | `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_API_POST_URL` |
| `assets/databases/app.db` | Bundled seed SQLite database |
| `docs/PSK-Sync-Architecture-Notes.docx` | Internal review notes (known issues, gaps) |
| `docs/SYNC-README.md` | This document |

---

## AWS connection (how it works in this project)

### Important: no direct AWS SDK on the device

This mobile app **does not connect to AWS directly**.

- There is **no** `@aws-sdk/*`, `aws-sdk`, Cognito, or S3 client in `package.json`.
- There are **no** AWS access keys / secret keys / region env vars in the app (`.env.example`, `eas.json`).
- The device never talks to `*.amazonaws.com` for sync or document APIs.

AWS (mainly **S3** for face/attendance images) is used on the **backend**. The app only calls backend HTTP APIs; the server handles S3 upload/storage/URL generation.

```
┌──────────────┐     HTTPS REST      ┌──────────────────┐     AWS SDK      ┌─────────────┐
│  Mobile App  │ ──────────────────► │  Backend API     │ ───────────────► │  AWS S3     │
│  (Expo RN)   │ ◄──── JSON/URLs ─── │  (mobdev / ERP)  │ ◄─ object keys ─ │  (faces)    │
└──────────────┘                     └──────────────────┘                  └─────────────┘
        │
        │  ERP docs use a different path (not direct S3 from app):
        ▼
┌──────────────────┐     /rest/api/files/*      ┌─────────────────────────────┐
│  Mobile App      │ ─────────────────────────► │  File service (GridFS-style │
│  docuploadAPI    │ ◄── fileId / ObjectId ──── │  griduploadcollection)      │
└──────────────────┘                            └─────────────────────────────┘
```

---

### Path A – Attendance / face APIs (backend uses S3)

Used for group photo check and official attendance face verification.

#### Step-by-step

1. User captures a photo in the app (camera / ImagePicker).
2. App builds `FormData` with the image (`photo` field).
3. App sends `POST` to the backend with optional `Authorization: Bearer <accessToken>`.
4. Backend (server-side):
   - Stores / processes the image (S3 — response fields include `s3_key`, `face_url`).
   - Runs face match / liveness logic.
   - Returns identified / unidentified faces + image URLs.
5. App displays results using returned URLs (`face_url`, `group_image_url`, etc.). It only uses `s3_key` as a UI key/id — it does **not** open S3 with AWS credentials.

#### APIs used

| Feature | API URL (current code) | Auth |
|---------|------------------------|------|
| Group photo check | `https://mobdev.techsigaram.com/api/dev/attendance/group-photo` | Bearer token |
| Employee attendance photo | same `/attendance/group-photo` | Bearer token |
| Official attendance liveness / face upload | `https://mobdev.techsigaram.com/api/dev/face/upload` | Bearer token |

> Note: these URLs are currently **hardcoded** in screens (not always taken from `EXPO_PUBLIC_API_BASE_URL`).

#### Response shape (AWS-related fields)

From group-photo responses the app expects:

- `s3_key` – S3 object key for an unidentified face crop (server-side storage reference)
- `face_url` / `group_image_url` – HTTP URLs the app loads in `<Image>`
- `identified` / `unidentified` arrays with employee match metadata

#### Files involved (AWS-related attendance)

| File | Role |
|------|------|
| `app/(inventory)/(group-photo)/GroupPhoto.tsx` | Capture → POST group-photo API; types include `s3_key`; shows face URLs |
| `app/(employee)/(attendance)/attendancephoto.tsx` | Site/employee photo verify via `/attendance/group-photo` |
| `app/(employee)/(attendance)/officalattendance.tsx` | Liveness → `/face/upload`; location check + face verify |
| `services/api/postAPI.ts` | `getAccessToken()` used for Authorization header |
| `app/(inventory)/(dashboard)/SiteInventory.tsx` | Navigation entry to Group Photo Verify |

---

### Path B – ERP document upload / view (not direct S3 from app)

Most GRN, DP, QC, expense, tender documents go through the **ERP file REST API**, not through an AWS SDK in the app.

#### Step-by-step (upload)

1. Screen or Force Sync has a local file URI (`file://`, `content://`, etc.).
2. Call `docuploadAPI(fileUri, fileName, username, eformid)`.
3. `POST` `{EXPO_PUBLIC_API_POST_URL}/rest/api/files/upload?collection=griduploadcollection`
   - Header: `Authorization: Bearer <token>`
   - Body: FormData (`file`, `eformid`, `username`)
4. API returns `{ fileId, fileName }` (`fileId` is typically a 24-char hex ObjectId).
5. App stores that `fileId` as `objectid` in business payloads / SQLite outbox / create APIs.
6. On Force Sync success, outbox rows are deleted after the main create API succeeds.

#### Step-by-step (view / download)

1. Screen has an `objectid` / document id.
2. `viewdocumentAPI(objectId)` → `GET /rest/api/files/view/{id}?collection=griduploadcollection`
3. `documentdownloadAPI(objectId)` → `GET /rest/api/files/download{id}?collection=griduploadcollection`
4. App receives blob/JSON; opens or displays the file.

Whether the **server** later stores those files on S3, Mongo GridFS, or disk is **server-side**. From the mobile app’s perspective this is only a REST file service (`griduploadcollection`).

#### Files involved (document upload path)

| File | Role |
|------|------|
| `services/api/endpoints.ts` | `DOCUMENT_UPLOAD`, `DOCUMENT_VIEW`, `DOCUMENT_DOWNLOAD` |
| `services/api/postAPI.ts` | `docuploadAPI`, `viewdocumentAPI`, `documentdownloadAPI`, `isDocumentViewIdValid` |
| `services/forceSyncFunc.ts` | Uploads outbox docs via `docuploadAPI` before create APIs |
| Feature screens (GRN, DP, QC, expense, tender, etc.) | Attach photos/docs; pass `objectid` in request bodies |
| `.env.example` / `eas.json` | `EXPO_PUBLIC_API_POST_URL` for file REST host |

---

### What is *not* AWS in this app

| Item | What it actually is |
|------|---------------------|
| `google-services.json` → `storage_bucket` | **Firebase** Cloud Messaging / project config (`psk-group.firebasestorage.app`), not AWS |
| Sync pull/push | Custom ERP APIs + local SQLite (see sections above) |
| Direct S3 bucket reads/writes from the phone | **Not implemented** |

---

### Quick summary – AWS

1. App never holds AWS credentials.
2. Face/attendance features call backend face APIs; backend uses **S3** (visible via `s3_key` / face URLs in responses).
3. ERP document attachments use **file REST + ObjectId**, wired through `docuploadAPI` / view APIs during online save and Force Sync.
4. To change AWS bucket/region/credentials, change the **backend** — not this Expo app (unless you later add a real AWS SDK client).

---

## Quick mental model

1. **Login** → init DB → full/incremental **pull**.
2. **Scheduler** keeps pulling in the background.
3. User works **offline** → writes go to `*_POST` outbox.
4. Device goes **online** (or pull finishes / user force-syncs) → **push** drains outbox.
5. Pull always **server-wins** on master tables; push is a separate outbox pipeline.
6. **AWS/S3** is backend-only for face/attendance; ERP docs use file REST + `objectid`.

---

## Related notes

For known issues and review comments (e.g. `select_syncmode` SQL dialect, device ID defaults, bundled DB size), see:

- [`docs/PSK-Sync-Architecture-Notes.docx`](./PSK-Sync-Architecture-Notes.docx)
