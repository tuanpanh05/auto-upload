# SPRINT 02 PLAN — CONTENT & GROUP MANAGEMENT

> **Scope**: Sprint 2 ONLY — Content Manager, Image Manager, Facebook Group Manager, and CSV Group Import.  
> **Architecture Constraint**: Preserve the existing Sprint 1 Electron Main / Preload / Renderer separation, SQLite (`better-sqlite3`), Zustand stores, Tailwind design system, and offline-first local storage (no Supabase, no automatic Facebook posting, no Sprint 3 features).  
> **SRS Status**: `docs/SRS.md` is not yet present in `docs/`. Items marked `[PENDING SRS CONFIRMATION]` reflect safe, standard defaults that will be reconciled immediately once `docs/SRS.md` is added.

---

## 1. Content Manager Implementation Plan

### Capabilities
- Full CRUD for post content records (`contents` table): create, view list, search/filter, edit, duplicate, and delete.
- Fields:
  - `id` (UUID v4 generated in Main Process via `node:crypto.randomUUID()`).
  - `title` (required, trimmed string).
  - `body` (required, multi-line post text preserving line breaks and emojis).
  - `tags` (array of normalized lowercase/trimmed tags stored as JSON string in SQLite).
  - `status` (`'draft' | 'ready' | 'archived'`).
  - `created_at`, `updated_at` (ISO-8601 UTC timestamps).
- Search & Filtering:
  - Keyword search across `title`, `body`, and `tags`.
  - Filter by `status` (`all`, `draft`, `ready`, `archived`) and tag.
  - Sort by `updated_at DESC` (default) or `title ASC`.
- Deletion behavior:
  - Deleting a content item cascades to `content_images` rows in SQLite (`ON DELETE CASCADE`) and cleans up associated managed image files on disk inside `<userData>/media/images/<contentId>/` (best-effort cleanup with error logging).

### Architecture Layers
- **Main Process**: `electron/main/repositories/content-repository.ts` + `electron/main/services/content-service.ts`.
- **IPC**: `electron/main/ipc/content-handlers.ts` registered via `register-handlers.ts`.
- **Renderer Store**: Extend `src/stores/useBusinessStore.ts` (or compose clean domain slices `contentSlice` + `groupSlice` inside `useBusinessStore.ts` to keep business state centralized and decoupled from UI state).

---

## 2. Image Manager Implementation Plan

### Storage Strategy (Offline-First & Safe)
- Never reference volatile user paths (like Desktop or Downloads) directly for long-term storage, because moving or deleting the source file would break the post.
- When a user attaches images to a content item:
  1. Renderer invokes `content:pick-images` (opens Electron native `dialog.showOpenDialog` in Main Process with `properties: ['openFile', 'multiSelections']` and image extension filter).
  2. Main Process validates each selected file (allowed extension/MIME: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`; max file size e.g. 10 MB `[PENDING SRS CONFIRMATION]`; max images per post e.g. 10 `[PENDING SRS CONFIRMATION]`).
  3. Main Process copies validated images into `<userData>/media/images/<contentId>/<imageId>.<ext>`.
  4. Main Process inserts metadata rows into `content_images` (`id`, `content_id`, `file_path` stored as relative path under `media/images/`, `file_name` original filename, `mime_type`, `file_size_bytes`, `sort_order`, `created_at`).
- **Secure Thumbnail Rendering in Renderer**:
  - Register a custom read-only Electron protocol (`gp-media://`) in Main Process using `protocol.handle('gp-media', ...)`.
  - Strictly resolve requested paths inside `<userData>/media/images/` and reject any path traversal (`..`, absolute paths, symlinks escaping root).
  - Update production CSP in `electron/main/index.ts` to allow `img-src 'self' data: gp-media:`.
- **Image Operations**:
  - Attach one or multiple images via native file picker.
  - Preview thumbnails in Content Editor and Content List.
  - Reorder images (`sort_order` up/down).
  - Remove an image (deletes DB row + deletes managed file from `<userData>/media/images/`).

---

## 3. Facebook Group Manager Implementation Plan

### Capabilities
- Full CRUD for Facebook Groups (`facebook_groups` table): create, list, search/filter, edit, toggle status, and delete.
- Fields:
  - `id` (UUID v4).
  - `name` (required group display name).
  - `url` (required Facebook Group URL).
  - `normalized_url` (canonical lowercase URL stripped of query params/trailing slash for reliable duplicate detection).
  - `category` (optional category/topic string, e.g., "Bất động sản", "Marketing").
  - `notes` (optional notes such as group posting rules or admin guidelines).
  - `status` (`'active' | 'inactive' | 'archived'`).
  - `created_at`, `updated_at`.
- Search & Filtering:
  - Search by `name`, `url`, `category`, or `notes`.
  - Filter by `status` and `category` (derived dynamically from distinct categories in DB).
- Duplicate Handling:
  - Prevent duplicate groups by `normalized_url` (enforced both in service validation and via SQLite unique index).

---

## 4. CSV Import Implementation Plan

### Workflow (Preview-Before-Commit)
1. User clicks **Import CSV** in Group Manager.
2. Renderer calls `groups:pick-csv-file` -> Main Process opens Electron `dialog.showOpenDialog` restricted to `.csv` files (max file size e.g. 5 MB).
3. Renderer calls `groups:preview-csv-import` with the selected file path (or Main Process returns a short-lived import token/preview directly from the dialog call so Renderer never passes arbitrary filesystem paths — **preferred for security!**).
   - **Security Note**: Combining file selection + parsing in Main Process (`groups:pick-and-preview-csv`) avoids letting Renderer pass arbitrary file paths to Main Process!
4. Main Process parses CSV (RFC 4180 compliant parser handling UTF-8 BOM, quoted commas, CRLF/LF):
   - Supported header aliases (case-insensitive):
     - `name` / `group_name` / `ten_nhom`
     - `url` / `group_url` / `link`
     - `category` / `danh_muc` (optional)
     - `notes` / `note` / `ghi_chu` (optional)
     - `status` (optional, defaults to `'active'`)
   - Validates every row with the same Zod schema used by manual Group CRUD.
   - Classifies each row into:
     - `valid`: Ready to insert.
     - `duplicate_in_db`: `normalized_url` already exists in `facebook_groups`.
     - `duplicate_in_file`: `normalized_url` appears earlier in the same CSV.
     - `invalid`: Missing required fields or invalid Facebook Group URL (with exact row number and reason).
5. UI displays a clear **Import Preview Modal** showing counts (`Valid`, `Duplicate`, `Invalid`) and row-level error messages.
6. User confirms import (with option: `Skip duplicates` as default).
7. Main Process executes batch insert inside a single SQLite `db.transaction(...)` and returns an import summary (`insertedCount`, `skippedDuplicates`, `invalidCount`).
8. Provide a **Download / Export CSV Template** button (generates a sample `.csv` header via `dialog.showSaveDialog` in Main Process) to reduce user formatting errors.

---

## 5. Database Schema Changes (Non-Destructive Additive Migration)

**Rule**: Do NOT modify `001_initial_foundation_schema` and do NOT drop/recreate existing tables. Add migration `version: 2` (`002_sprint2_content_and_groups`) in `electron/main/database/migrations.ts`:

```sql
-- 1. Enhance content_images with file metadata
ALTER TABLE content_images ADD COLUMN mime_type TEXT NOT NULL DEFAULT '';
ALTER TABLE content_images ADD COLUMN file_size_bytes INTEGER NOT NULL DEFAULT 0;

-- 2. Enhance facebook_groups with canonical normalized_url for duplicate detection
ALTER TABLE facebook_groups ADD COLUMN normalized_url TEXT NOT NULL DEFAULT '';

-- Backfill normalized_url for any existing rows (safe no-op on empty DB)
UPDATE facebook_groups
SET normalized_url = lower(rtrim(trim(url), '/'))
WHERE normalized_url = '';

-- Unique index on non-empty normalized_url
CREATE UNIQUE INDEX IF NOT EXISTS idx_facebook_groups_normalized_url
  ON facebook_groups(normalized_url)
  WHERE normalized_url != '';

-- 3. Query performance indexes for list sorting & filtering
CREATE INDEX IF NOT EXISTS idx_contents_updated_at ON contents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_contents_status ON contents(status);
CREATE INDEX IF NOT EXISTS idx_facebook_groups_category ON facebook_groups(category);
```

*Note*: Once `docs/SRS.md` is provided, we will verify whether additional columns (e.g., `member_count`, `privacy_type`, `content_category`) are required and include them in migration `002` before execution.

---

## 6. IPC APIs Required

All new channels will be added to `IPC_CHANNELS` / `ALLOWED_IPC_CHANNELS` in `electron/shared/ipc-channels.ts`, exposed as typed methods in `electron/preload/index.ts`, wrapped in `src/lib/desktop-bridge.ts`, and validated with Zod + sender-frame origin verification in Main Process.

### Content & Image IPC Channels
| Channel | Input | Output (`IpcResult<T>`) |
|---|---|---|
| `content:list` | `{ search?, status?, tag? }` | `ContentWithImages[]` |
| `content:get` | `{ id }` | `ContentWithImages` |
| `content:create` | `{ title, body, tags?, status? }` | `ContentWithImages` |
| `content:update` | `{ id, title, body, tags?, status? }` | `ContentWithImages` |
| `content:delete` | `{ id }` | `{ deleted: boolean }` |
| `content:attach-images` | `{ contentId }` (opens native dialog in Main) | `ContentImage[]` |
| `content:remove-image` | `{ contentId, imageId }` | `{ deleted: boolean }` |
| `content:reorder-images` | `{ contentId, orderedImageIds: string[] }` | `ContentImage[]` |

### Group & CSV IPC Channels
| Channel | Input | Output (`IpcResult<T>`) |
|---|---|---|
| `groups:list` | `{ search?, status?, category? }` | `{ items: FacebookGroup[]; categories: string[] }` |
| `groups:create` | `{ name, url, category?, notes?, status? }` | `FacebookGroup` |
| `groups:update` | `{ id, name, url, category?, notes?, status? }` | `FacebookGroup` |
| `groups:delete` | `{ id }` | `{ deleted: boolean }` |
| `groups:pick-and-preview-csv` | `{}` (opens native CSV dialog in Main) | `CsvImportPreview` (includes `previewId`, valid/duplicate/invalid rows) |
| `groups:commit-csv-import` | `{ previewId, skipDuplicates: boolean }` | `CsvImportCommitResult` |
| `groups:export-csv-template` | `{}` (opens native save dialog in Main) | `{ saved: boolean; filePath?: string }` |

### Dashboard Summary Channel
| Channel | Input | Output (`IpcResult<T>`) |
|---|---|---|
| `dashboard:get-summary` | `{}` | `{ totalContents, totalGroups, totalCampaigns: null, userConfirmedPosts: null }` |

*(Keeps Sprint 3 metrics honestly `null` while showing real SQLite counts for Contents and Groups.)*

---

## 7. UI Screens and Components

Preserve the minimalist desktop SaaS design system (`Sidebar`, `Header`, `Card`, `Badge`, slate/blue palette).

### Content Manager (`src/features/content/`)
- `ContentPage.tsx`: Master-detail or list + slide-over/modal editor layout.
- `ContentToolbar.tsx`: Search input, status filter pills, tag filter, "Tạo bài viết" primary button.
- `ContentList.tsx`: Clean table/list with title, body preview, image count badge, tags, status badge, updated date, and quick actions (Edit, Duplicate, Delete).
- `ContentEditorModal.tsx` (or split editor panel): Form for title, body (with character counter), tag chips input, status selector, and embedded `ImageGalleryManager.tsx`.
- `ImageGalleryManager.tsx`: Thumbnail grid using `gp-media://`, "Thêm hình ảnh" button, reorder buttons, remove button, and file size/count indicator.

### Group Manager (`src/features/groups/`)
- `GroupsPage.tsx`: Clean management view with toolbar, table, empty state, and modals.
- `GroupToolbar.tsx`: Search input, category dropdown, status filter, "Import CSV", "Tải mẫu CSV", and "Thêm nhóm" buttons.
- `GroupTable.tsx`: Columns for Name, URL (truncated with copy button), Category, Status badge, Notes preview, and Edit/Delete actions.
- `GroupFormModal.tsx`: Create/Edit modal with inline Zod validation feedback.
- `CsvImportModal.tsx`: Two-step modal (1. Pick CSV & review Valid/Duplicate/Invalid rows table; 2. Commit & view import result summary).

### Shared UI Components (`src/components/ui/`)
- `Button.tsx`, `Input.tsx`, `Modal.tsx`, `ConfirmDialog.tsx`, `EmptyState.tsx`.

---

## 8. Validation Rules (Zod in Main Process + UI Feedback)

1. **Content**:
   - `title`: Required, trimmed, 1–200 characters.
   - `body`: Required, trimmed, 1–50,000 characters.
   - `tags`: Optional array, max 20 tags, each 1–40 characters, deduplicated.
   - `status`: Enum `'draft' | 'ready' | 'archived'`.
2. **Images**:
   - Allowed extensions: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`.
   - Max file size: 10 MB per image `[PENDING SRS CONFIRMATION]`.
   - Max images per content: 10 `[PENDING SRS CONFIRMATION]`.
   - File must exist and be a regular file; magic-byte or extension validation before copying.
3. **Facebook Groups**:
   - `name`: Required, trimmed, 1–200 characters.
   - `url`: Required, valid `https://` URL whose hostname is `facebook.com`, `www.facebook.com`, `m.facebook.com`, or `mbasic.facebook.com` and whose pathname starts with `/groups/` (with a non-empty group slug/ID) `[PENDING SRS CONFIRMATION]`.
   - `normalized_url`: `https://www.facebook.com/groups/<slug>` (lowercase, stripped of query params and trailing slashes).
   - `category`: Optional, max 100 characters.
   - `notes`: Optional, max 2,000 characters.
   - `status`: Enum `'active' | 'inactive' | 'archived'`.
4. **CSV Import**:
   - Max file size: 5 MB; max rows per import: 5,000 `[PENDING SRS CONFIRMATION]`.
   - Must contain at least `name` and `url` columns (or supported aliases).
   - Every row validated individually; invalid rows never abort valid rows in preview.

---

## 9. Unit and Integration Tests

1. **Pure Logic Unit Tests (`npm test` via Vitest)**:
   - `tests/csv-parser.test.ts`: UTF-8 BOM, quoted fields with commas/newlines, missing headers, duplicate-in-file detection, invalid URLs.
   - `tests/group-url.test.ts`: URL normalization (`m.facebook.com`, trailing slashes, query strings, rejecting non-Facebook or non-group URLs).
   - `tests/validation-schemas.test.ts`: Content, Image, and Group Zod schemas (valid + edge/invalid cases).
   - `tests/logger.test.ts`: Sensitive key redaction verification.
2. **SQLite Repository & Migration Integration Tests (`npm run test:db` via Electron Node ABI)**:
   - Run using `ELECTRON_RUN_AS_NODE=1` against a temporary DB file so `better-sqlite3` runs under the exact Electron ABI without needing to rebuild back and forth.
   - Verify migration `001` -> `002` upgrade path and idempotency.
   - Verify Content CRUD + cascade image deletion.
   - Verify Group CRUD + unique `normalized_url` enforcement + transactional CSV batch insert.

---

## 10. Risks and Recommended Implementation Order

### Key Risks & Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| `docs/SRS.md` still missing | Potential mismatch in field names, URL rules, or image/CSV limits | Confirm `docs/SRS.md` before writing migration `002`; keep schema additive and clean. |
| `better-sqlite3` ABI mismatch during Vitest | DB tests fail under system Node v22 | Run DB integration tests via `ELECTRON_RUN_AS_NODE=1` (`npm run test:db`) while keeping pure unit tests in Vitest. |
| Path traversal or broken image links | Security risk or missing thumbnails | Copy images into `<userData>/media/images/<contentId>/` and serve via strict `gp-media://` protocol with canonical path check. |
| Malformed CSV encodings (Excel UTF-8 BOM / Windows CRLF) | Garbled Vietnamese characters or header mismatch | Strip UTF-8 BOM, normalize CRLF/LF, and support Vietnamese + English header aliases. |

### Recommended Implementation Order
1. **Reconcile `docs/SRS.md`** (once provided) and finalize migration `002_sprint2_content_and_groups`.
2. **Hardening**: Add `event.senderFrame` origin check in `register-handlers.ts` and register the `gp-media://` protocol + CSP update in `electron/main/index.ts`.
3. **Database & Repositories**: Add migration `002`, `content-repository.ts`, `group-repository.ts`, and `npm run test:db` integration tests.
4. **Services & CSV Parser**: Implement `image-service.ts`, `csv-group-parser.ts`, and pure Vitest unit tests.
5. **IPC & Preload**: Register Content, Image, Group, CSV, and Dashboard Summary IPC channels with Zod validation; expose in Preload and `desktop-bridge.ts`.
6. **Zustand Business Store**: Connect `useBusinessStore.ts` to live IPC for Contents, Groups, and Dashboard counts (keeping Sprint 3 metrics as `null`).
7. **UI Implementation**: Build shared UI primitives (`Button`, `Modal`, `ConfirmDialog`), then **Content Manager + Image Gallery**, then **Group Manager + CSV Import Modal**, and wire real Content/Group counts into `DashboardPage`.
8. **Full Verification**: Run `npm run typecheck`, `npm test`, `npm run test:db`, `npm run build`, and end-to-end Electron manual/smoke verification, then produce `docs/SPRINT_02_REPORT.md`.
