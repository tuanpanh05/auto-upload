# SPRINT 01 REPORT — GROUP PUBLISHER (FOUNDATION)

## 1. Tổng quan Sprint 1

- **Mục tiêu**: Xây dựng hoàn chỉnh nền tảng kỹ thuật (Foundation) cho ứng dụng desktop Windows **GROUP PUBLISHER** gồm Electron, React, TypeScript, Vite, Tailwind CSS, Zustand, SQLite (`better-sqlite3`), IPC bảo mật, logging/error handling và giao diện nền tảng (Sidebar + Dashboard + Settings/Placeholders).
- **Phạm vi**: Chỉ thực hiện Sprint 1 (Foundation). Không triển khai CRUD nghiệp vụ của Sprint 2 hoặc quy trình đăng bài/chiến dịch của Sprint 3.
- **Ghi nhận quan trọng về `docs/SRS.md`**: Tại thời điểm kiểm tra workspace ban đầu, thư mục dự án trống và **không có tệp `docs/SRS.md`**. Toàn bộ triển khai Sprint 1 tuân thủ chặt chẽ các yêu cầu kỹ thuật trong Master Development Prompt và thiết kế schema/kiến trúc mở rộng được thông qua hệ thống migration để dễ dàng đồng bộ khi `docs/SRS.md` được bổ sung.

---

## 2. Các chức năng đã hoàn thành

| Task | Hạng mục | Trạng thái |
|---|---|---|
| Task 1 | Khởi tạo dự án Electron + React + TypeScript + Vite + Tailwind + Zustand + Lucide + electron-builder | Hoàn thành |
| Task 2 | Thiết lập kiến trúc Main / Preload / Renderer + IPC whitelist + bảo mật Electron (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`) | Hoàn thành |
| Task 3 | Cài đặt `better-sqlite3`, rebuild native module cho Electron ABI, lưu DB trong `userData`, xây dựng migration system và xử lý lỗi khởi tạo | Hoàn thành |
| Task 4 | Xây dựng giao diện nền tảng tối giản (Sidebar 7 mục, Header, Dashboard với placeholder rõ ràng, chẩn đoán hệ thống thực tế, hướng dẫn nhanh, Settings và placeholder cho các module Sprint 2–3) | Hoàn thành |
| Task 5 | Thiết lập Zustand tách biệt `useAppStore`, `useUiStore`, `useBusinessStore` | Hoàn thành |
| Task 6 | Tổ chức cấu trúc code phân lớp, strict TypeScript (`noEmit` 0 lỗi, không dùng `any`) | Hoàn thành |
| Task 7 | Thiết lập File Logger (tự động che giấu thông tin nhạy cảm), Global Error Handlers (Main + Renderer) và React `ErrorBoundary` | Hoàn thành |

---

## 3. Các file và module quan trọng đã tạo

- **Cấu hình & Build**: `package.json`, `tsconfig.json`, `tsconfig.electron.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `scripts/build-electron.mjs`, `index.html`.
- **Electron Shared**: `electron/shared/ipc-channels.ts`, `electron/shared/types.ts`.
- **Electron Main**:
  - `electron/main/index.ts` (khởi tạo cửa sổ, bảo mật, CSP, single-instance lock, lifecycle).
  - `electron/main/database/connection.ts` & `migrations.ts` (SQLite trong `userData`, WAL mode, migration engine).
  - `electron/main/ipc/register-handlers.ts` (whitelist IPC + Zod validation).
  - `electron/main/services/chrome-service.ts` (phát hiện và mở Google Chrome an toàn).
  - `electron/main/services/logger.ts` (ghi log cục bộ + redaction).
- **Electron Preload**: `electron/preload/index.ts`.
- **Renderer (React + Zustand)**:
  - `src/lib/desktop-bridge.ts`
  - `src/stores/useAppStore.ts`, `useUiStore.ts`, `useBusinessStore.ts`
  - `src/components/layout/{AppShell,Header,Sidebar}.tsx`, `src/components/common/ErrorBoundary.tsx`, `src/components/ui/{Badge,Card}.tsx`
  - `src/features/dashboard/DashboardPage.tsx`, `src/features/settings/SettingsPage.tsx`, `src/features/common/ModulePlaceholder.tsx` và các màn hình placeholder (`content`, `groups`, `campaigns`, `publishing`, `history`).
- **Tests**: `tests/ipc-channels.test.ts`, `tests/chrome-service.test.ts`, `tests/stores.test.ts`.

---

## 4. Dependencies đã cài

### Runtime Dependencies
- `better-sqlite3` (`^11.8.1`)
- `react` (`^18.3.1`), `react-dom` (`^18.3.1`)
- `zustand` (`^5.0.3`)
- `lucide-react` (`^0.475.0`)
- `zod` (`^3.24.2`)

### Dev Dependencies
- `electron` (`^33.4.5`)
- `@electron/rebuild` (`^3.7.2`)
- `electron-builder` (`^25.1.8`)
- `vite` (`^6.1.0`), `@vitejs/plugin-react` (`^4.3.4`)
- `typescript` (`^5.7.3`), `@types/node`, `@types/react`, `@types/react-dom`, `@types/better-sqlite3`
- `tailwindcss` (`^3.4.17`), `postcss`, `autoprefixer`
- `vitest` (`^3.0.5`)
- `concurrently`, `wait-on`, `cross-env`

---

## 5. Kiến trúc đã triển khai

Chi tiết đầy đủ được trình bày trong [ARCHITECTURE.md](./ARCHITECTURE.md):
- Tách biệt hoàn toàn Main / Preload / Renderer.
- Bảo mật Electron đầy đủ (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, chặn `will-navigate` và `setWindowOpenHandler`, CSP ở production).
- SQLite đặt tại `%APPDATA%\group-publisher\data\group-publisher.db`.
- Không tạo dữ liệu giả cho các chỉ số nghiệp vụ.

---

## 6. Kết quả kiểm thử

| Hạng mục kiểm thử | Lệnh / Phương thức | Kết quả | Chi tiết |
|---|---|---|---|
| TypeScript check (Renderer + Electron) | `npm run typecheck` | **PASS** | 0 lỗi trên cả `tsconfig.json` và `tsconfig.electron.json` |
| Unit tests | `npm test` (Vitest) | **PASS** | 3 test files, 7/7 tests pass (`ipc-channels`, `chrome-service`, `stores`) |
| Native module rebuild | `npm run rebuild:native` | **PASS** | `electron-rebuild -f -w better-sqlite3` hoàn tất sạch |
| Production build | `npm run build` | **PASS** | `dist/` (Vite) và `dist-electron/{main,preload}/index.js` build thành công |
| Electron Runtime, Preload & Security Smoke Test | Chạy `electron.exe` kiểm tra `better-sqlite3`, Preload, DOM và cô lập bảo mật | **PASS** | `sqliteNative.ok=true`, `hasRequire=false`, `hasProcess=false`, `hasPreloadApi=true`, UI hiển thị đầy đủ Dashboard & Sidebar |
| Real App Boot & `userData` DB Verification | Khởi chạy thực tế `electron.exe .` | **PASS** | Ứng dụng chạy ổn định, tạo DB tại `C:\Users\adona\AppData\Roaming\group-publisher\data\group-publisher.db`, chạy migration `001_initial_foundation_schema`, đăng ký 6 IPC channel và đóng DB sạch khi thoát |

### Kiểm tra tiêu chí nghiệm thu Sprint 1

| ID | Tiêu chí | Trạng thái |
|---|---|---|
| S1-01 | Khởi tạo dự án (Electron + React + TypeScript) | **ĐẠT** |
| S1-02 | Development & chạy được ứng dụng desktop | **ĐẠT** |
| S1-03 | UI hiển thị Dashboard và Sidebar | **ĐẠT** |
| S1-04 | Preload cung cấp API an toàn | **ĐẠT** |
| S1-05 | Main và Renderer giao tiếp qua IPC | **ĐẠT** |
| S1-06 | SQLite database khởi tạo thành công | **ĐẠT** |
| S1-07 | Database nằm trong `userData` | **ĐẠT** |
| S1-08 | TypeScript không có lỗi | **ĐẠT** |
| S1-09 | Production build thành công | **ĐẠT** |
| S1-10 | Có `README.md`, `ARCHITECTURE.md` và `SPRINT_01_REPORT.md` | **ĐẠT** |

---

## 7. Các lỗi đã phát hiện và cách xử lý

1. **Biến môi trường `ELECTRON_RUN_AS_NODE` kế thừa từ terminal IDE**:
   - *Nguyên nhân*: Khi chạy Electron từ một số terminal IDE trên Windows, biến `ELECTRON_RUN_AS_NODE=1` khiến `electron.exe` chạy như Node thuần và báo `Cannot find module 'electron'`.
   - *Cách xử lý*: Cập nhật script `dev` trong `package.json` sử dụng `cross-env ELECTRON_RUN_AS_NODE= NODE_ENV=development electron .` để luôn khởi động Electron đúng chế độ desktop.
2. **Điều kiện `isDev` khi chạy bản build cục bộ (`electron .`)**:
   - *Nguyên nhân*: Ban đầu dùng `process.env.NODE_ENV === 'development' || !app.isPackaged`, khiến lệnh chạy bản production build cục bộ (`electron .`) vẫn cố kết nối tới Vite dev server (`http://127.0.0.1:5173`).
   - *Cách xử lý*: Đổi sang `process.env.NODE_ENV === 'development' && !app.isPackaged` trong `electron/main/index.ts` và `electron/main/ipc/register-handlers.ts`, sau đó build và kiểm thử lại thành công không còn lỗi.

---

## 8. Các vấn đề chưa giải quyết

- **Thiếu tệp `docs/SRS.md` trong workspace**: Cần bổ sung tệp `docs/SRS.md` chính thức trước khi bước vào Sprint 2 để đối chiếu chi tiết từng trường dữ liệu nghiệp vụ (Content, Images, Groups, Campaigns, History) và các quy tắc ràng buộc.
- **Đóng gói NSIS `.exe` (`npm run package:win`)**: Cấu hình `electron-builder` (NSIS + `asarUnpack` cho `better-sqlite3`) đã được thiết lập sẵn trong `package.json`, tuy nhiên việc kiểm thử cài đặt/gỡ cài đặt bộ cài `.exe` thuộc phạm vi Sprint 4 theo lộ trình.

---

## 9. Những nội dung chưa hoàn thành (nằm ngoài phạm vi Sprint 1)

- CRUD nội dung bài viết và quản lý hình ảnh (Sprint 2).
- CRUD Facebook Groups và nhập CSV (Sprint 2).
- Tạo chiến dịch, trợ lý đăng bài, mở Chrome theo từng nhóm và xác nhận trạng thái thủ công (Sprint 3).
- Backup/Restore và kiểm thử bộ cài Windows Installer `.exe` (Sprint 4).

---

## 10. Hướng dẫn chạy dự án

```powershell
# 1. Cài đặt dependencies
npm install

# 2. Rebuild native module better-sqlite3 cho Electron (nếu cần)
npm run rebuild:native

# 3. Chạy ứng dụng ở chế độ Development
npm run dev
```

---

## 11. Hướng dẫn build ứng dụng

```powershell
# Kiểm tra TypeScript
npm run typecheck

# Chạy unit tests
npm test

# Production build (Renderer + Electron Main/Preload)
npm run build

# Đóng gói thư mục chạy thử (unpacked)
npm run package:dir

# Đóng gói Windows NSIS Installer (.exe)
npm run package:win
```

---

## 12. Đề xuất cho Sprint 2

1. Bổ sung tệp `docs/SRS.md` vào thư mục `docs/` và đối chiếu lại schema `contents`, `content_images`, `facebook_groups` (tạo migration `v2` nếu cần bổ sung cột).
2. Triển khai Repository layer phía Main Process cho Content Manager và Group Manager kèm Zod validation trên IPC.
3. Xây dựng giao diện CRUD cho Content Manager (hỗ trợ chọn và lưu đường dẫn ảnh cục bộ) và Group Manager (bao gồm kiểm tra URL hợp lệ và Import CSV).
4. Bổ sung unit test cho Repository layer và CSV parser.
