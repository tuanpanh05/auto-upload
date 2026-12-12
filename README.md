# GROUP PUBLISHER

Ứng dụng desktop trên Windows (offline-first) hỗ trợ quản lý nội dung bài viết, danh sách Facebook Groups, chiến dịch và quy trình hỗ trợ đăng bài thủ công an toàn bằng Google Chrome.

> **Trạng thái hiện tại**: Hoàn thành **Sprint 1 — Foundation** (kiến trúc Electron + React + TypeScript + SQLite + IPC bảo mật + giao diện nền tảng).

---

## Công nghệ sử dụng

- **Desktop**: Electron 33 (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`)
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Zustand, Lucide React
- **Database**: SQLite (`better-sqlite3`) lưu trữ trong thư mục `userData` của Windows kèm hệ thống migration
- **Validation**: Zod
- **Build & Packaging**: esbuild, `electron-builder` (NSIS Installer)
- **Testing**: Vitest

---

## Yêu cầu môi trường

- Windows 10 / 11 (x64)
- Node.js 20+ (đã kiểm thử trên Node.js v22.14.0)
- npm 10+

---

## Cài đặt và chạy ứng dụng

```powershell
# 1. Cài đặt dependencies
npm install

# 2. Rebuild native module better-sqlite3 cho Electron
npm run rebuild:native

# 3. Chạy ứng dụng ở chế độ Development (Vite + Electron)
npm run dev
```

---

## Các lệnh kiểm thử và build

```powershell
# Kiểm tra TypeScript (Renderer + Electron Main/Preload)
npm run typecheck

# Chạy unit tests
npm test

# Build production (Renderer + Main/Preload)
npm run build

# Đóng gói thư mục ứng dụng Windows (unpacked)
npm run package:dir

# Đóng gói bộ cài đặt Windows NSIS (.exe)
npm run package:win
```

---

## Lưu trữ dữ liệu cục bộ

Dữ liệu ứng dụng được lưu hoàn toàn trong thư mục `userData` của Windows:

- **SQLite Database**: `%APPDATA%\group-publisher\data\group-publisher.db`
- **Log ứng dụng**: `%APPDATA%\group-publisher\logs\app.log`

---

## Tài liệu kỹ thuật

- [Kiến trúc hệ thống (ARCHITECTURE.md)](./docs/ARCHITECTURE.md)
- [Báo cáo nghiệm thu Sprint 1 (SPRINT_01_REPORT.md)](./docs/SPRINT_01_REPORT.md)
