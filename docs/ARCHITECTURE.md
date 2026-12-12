# ARCHITECTURE — GROUP PUBLISHER

## 1. Tổng quan kiến trúc

**GROUP PUBLISHER** là ứng dụng desktop trên Windows (offline-first) được xây dựng theo kiến trúc 3 lớp tiêu chuẩn của **Electron**:

1. **Main Process** (`electron/main/`): Chạy trên môi trường Node.js/Electron, sở hữu vòng đời cửa sổ, cơ sở dữ liệu SQLite cục bộ, hệ thống logging, kiểm tra/mở trình duyệt Google Chrome bên ngoài, thao tác clipboard có kiểm soát và xác thực đầu vào IPC.
2. **Preload Script** (`electron/preload/index.ts`): Lớp cầu nối bảo mật chạy trong ngữ cảnh cô lập, chỉ expose một bề mặt API định kiểu rõ ràng (`window.groupPublisherAPI`) thông qua `contextBridge.exposeInMainWorld`.
3. **Renderer Process** (`src/`): Ứng dụng React + TypeScript + Tailwind CSS + Zustand, chỉ hiển thị giao diện và tương tác với Main Process thông qua `desktopBridge` -> `window.groupPublisherAPI`. Không có quyền truy cập trực tiếp Node.js hay filesystem.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         RENDERER PROCESS                             │
│  React 18 + TypeScript + Tailwind CSS + Zustand (App / UI / Business)│
│                       src/lib/desktop-bridge.ts                      │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ window.groupPublisherAPI (typed)
┌─────────────────────────────────▼────────────────────────────────────┐
│                           PRELOAD LAYER                              │
│  electron/preload/index.ts (contextBridge + ALLOWED_IPC_CHANNELS)    │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ ipcRenderer.invoke (whitelisted)
┌─────────────────────────────────▼────────────────────────────────────┐
│                            MAIN PROCESS                              │
│  electron/main/index.ts                                              │
│   ├── ipc/register-handlers.ts   (Zod validation + IpcResult<T>)     │
│   ├── database/connection.ts     (better-sqlite3 + WAL + migrations) │
│   ├── services/chrome-service.ts (Chrome detection + safe spawn)     │
│   └── services/logger.ts         (File logger + secret redaction)    │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │
                                  ▼
             Windows %APPDATA%\group-publisher\
               ├── data\group-publisher.db (SQLite)
               └── logs\app.log            (Application logs)
```

---

## 2. Công nghệ sử dụng

| Lớp | Công nghệ | Phiên bản chính |
|---|---|---|
| Desktop Shell | Electron | `^33.4.5` |
| Frontend | React, TypeScript, Vite | React `^18.3.1`, TS `^5.7.3`, Vite `^6.1.0` |
| Styling & Icons | Tailwind CSS, Lucide React | Tailwind `^3.4.17`, Lucide `^0.475.0` |
| State Management | Zustand | `^5.0.3` |
| Local Database | SQLite (`better-sqlite3`) | `^11.8.1` (rebuilt via `@electron/rebuild`) |
| Validation | Zod | `^3.24.2` |
| Build & Packaging | esbuild (via Vite), electron-builder (NSIS) | `electron-builder ^25.1.8` |
| Testing | Vitest | `^3.0.5` |

---

## 3. Vai trò các thành phần và nguyên tắc bảo mật Electron

### Thiết lập BrowserWindow (`electron/main/index.ts`)
- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`
- `webSecurity: true`
- `allowRunningInsecureContent: false`
- `webviewTag: false`
- Chặn mở cửa sổ mới (`setWindowOpenHandler(() => ({ action: 'deny' }))`).
- Chặn điều hướng ra URL ngoài (`will-navigate` chỉ cho phép `http://127.0.0.1:5173` khi dev và `file://` khi production). Không nhúng Facebook vào Electron BrowserWindow.
- Áp dụng Content Security Policy (CSP) ở chế độ production qua `session.defaultSession.webRequest.onHeadersReceived`.
- Khóa single-instance (`app.requestSingleInstanceLock()`) để tránh mở nhiều phiên cùng ghi vào SQLite.

### Luồng giao tiếp IPC
- Danh sách channel hợp lệ được định nghĩa tập trung trong `electron/shared/ipc-channels.ts` (`ALLOWED_IPC_CHANNELS`).
- Preload chỉ cho phép gọi channel nằm trong whitelist.
- Main Process kiểm tra whitelist khi đăng ký handler, xác thực payload bằng **Zod**, xử lý lỗi tập trung và luôn trả về định dạng thống nhất `IpcResult<T>`:
  - Thành công: `{ ok: true, data: T }`
  - Lỗi: `{ ok: false, error: { code, message, details? } }`

#### Các IPC channel ở Sprint 1
| Channel | Mục đích |
|---|---|
| `app:get-info` | Trả về thông tin phiên bản, runtime và đường dẫn `userData`, DB, log |
| `app:health-check` | Kiểm tra kết nối IPC, trạng thái SQLite và phát hiện Google Chrome |
| `chrome:check` | Kiểm tra khả dụng của Google Chrome (mặc định Windows hoặc đường dẫn tùy chỉnh) |
| `chrome:open-url` | Xác thực URL `http(s)://` và mở bằng `chrome.exe` qua `spawn(..., { shell: false })` |
| `clipboard:copy-text` | Xác thực độ dài chuỗi và sao chép văn bản qua Electron `clipboard.writeText` |
| `logger:report-renderer-error` | Nhận báo cáo lỗi giao diện từ Renderer/ErrorBoundary để ghi vào log cục bộ |

---

## 4. Cơ chế lưu trữ SQLite & Migration

- Đường dẫn lưu trữ: `<userData>/data/group-publisher.db` (trên Windows: `C:\Users\<user>\AppData\Roaming\group-publisher\data\group-publisher.db`). Không lưu DB trong source code hoặc thư mục cài đặt ứng dụng.
- Cấu hình SQLite:
  - `PRAGMA journal_mode = WAL`
  - `PRAGMA foreign_keys = ON`
  - `PRAGMA busy_timeout = 5000`
- Hệ thống migration (`electron/main/database/migrations.ts` & `connection.ts`):
  - Lưu lịch sử migration trong bảng `schema_migrations`.
  - Thực thi từng migration trong transaction đảm bảo tính nguyên tử (atomic).
  - Migration `001_initial_foundation_schema` khởi tạo sẵn lược đồ nền tảng (`app_settings`, `contents`, `content_images`, `facebook_groups`, `campaigns`, `campaign_group_items`, `publishing_logs`) phục vụ cho Sprint 2 và Sprint 3.
  - Nếu DB không thể mở hoặc lỗi migration, lỗi được ghi log và lưu vào trạng thái health để UI hiển thị cảnh báo thay vì làm crash ứng dụng.
- Native module: `better-sqlite3` được rebuild tương thích với Electron ABI thông qua `@electron/rebuild` (`npm run rebuild:native`) và cấu hình `asarUnpack` trong `package.json` cho `electron-builder`.

---

## 5. Quản lý trạng thái phía Renderer (Zustand)

State được tách biệt rõ ràng thành 3 store độc lập trong `src/stores/`:
- `useAppStore.ts`: **Global application state** (`appInfo`, `systemHealth`, trạng thái khởi tạo, lỗi hệ thống).
- `useUiStore.ts`: **UI state** (`activeNav`, `sidebarCollapsed`, danh sách thông báo UI).
- `useBusinessStore.ts`: **Business state** (khung dữ liệu nghiệp vụ cho Sprint 2–3; ở Sprint 1 giữ giá trị `null` rõ ràng, không tạo dữ liệu giả).

---

## 6. Cơ chế Logging & Error Handling

- `electron/main/services/logger.ts` ghi log ra `<userData>/logs/app.log` và tự động xoay vòng khi vượt quá 5 MB.
- Tự động che giấu (`[REDACTED]`) mọi khóa nhạy cảm (`password`, `cookie`, `token`, `secret`, `authorization`, `session`, `credential`).
- Main Process đăng ký `uncaughtException` và `unhandledRejection`.
- Renderer có `ErrorBoundary` cùng listener `window.error` và `window.unhandledrejection` chuyển tiếp lỗi về Main Process.

---

## 7. Cấu trúc thư mục

```text
GROUP-PUBLISHER/
├── docs/
│   ├── ARCHITECTURE.md
│   └── SPRINT_01_REPORT.md
├── electron/
│   ├── main/
│   │   ├── index.ts
│   │   ├── database/
│   │   │   ├── connection.ts
│   │   │   └── migrations.ts
│   │   ├── ipc/
│   │   │   └── register-handlers.ts
│   │   └── services/
│   │       ├── chrome-service.ts
│   │       └── logger.ts
│   ├── preload/
│   │   └── index.ts
│   └── shared/
│       ├── ipc-channels.ts
│       └── types.ts
├── scripts/
│   └── build-electron.mjs
├── src/
│   ├── app/
│   │   └── App.tsx
│   ├── components/
│   │   ├── common/ErrorBoundary.tsx
│   │   ├── layout/{AppShell,Header,Sidebar}.tsx
│   │   └── ui/{Badge,Card}.tsx
│   ├── features/
│   │   ├── common/ModulePlaceholder.tsx
│   │   ├── dashboard/DashboardPage.tsx
│   │   ├── content/ContentPage.tsx
│   │   ├── groups/GroupsPage.tsx
│   │   ├── campaigns/CampaignsPage.tsx
│   │   ├── publishing/PublishingPage.tsx
│   │   ├── history/HistoryPage.tsx
│   │   └── settings/SettingsPage.tsx
│   ├── lib/desktop-bridge.ts
│   ├── stores/{useAppStore,useUiStore,useBusinessStore}.ts
│   ├── styles/index.css
│   ├── types/{global.d.ts,navigation.ts}
│   └── main.tsx
├── tests/
│   ├── chrome-service.test.ts
│   ├── ipc-channels.test.ts
│   └── stores.test.ts
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── tsconfig.electron.json
├── vite.config.ts
└── README.md
```

---

## 8. Các quyết định kỹ thuật quan trọng & Giả định

1. **Tài liệu `docs/SRS.md` chưa có trong workspace**: Tại thời điểm thực hiện Sprint 1, workspace hoàn toàn trống và chưa có tệp `docs/SRS.md`. Lược đồ database ban đầu và cấu trúc ứng dụng được thiết kế bám sát Master Development Prompt, sử dụng hệ thống migration để dễ dàng điều chỉnh ngay khi `docs/SRS.md` được bổ sung.
2. **Đóng gói Main & Preload bằng `esbuild` (`scripts/build-electron.mjs`)**: Vì `sandbox: true` được bật cho BrowserWindow, Preload script không thể gọi `require()` tương đối tới file cục bộ. Bundle preload thành một tệp CJS duy nhất giúp vừa duy trì `sandbox: true` vừa chia sẻ type/constant an toàn với Main và Renderer.
3. **Tương tác Facebook an toàn**: Không sử dụng Puppeteer/Playwright, không thu thập mật khẩu/cookie, không nhúng Facebook vào Electron. Chrome service chỉ kiểm tra đường dẫn `chrome.exe` hợp lệ và mở URL `http(s)://` bằng `spawn` với `shell: false`.
