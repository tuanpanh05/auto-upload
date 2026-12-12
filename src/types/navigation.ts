export type NavSectionId =
  | 'dashboard'
  | 'content'
  | 'groups'
  | 'campaigns'
  | 'publishing'
  | 'history'
  | 'settings';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  description: string;
  sprintBadge?: string;
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Tổng quan hệ thống, trạng thái lưu trữ và hướng dẫn nhanh',
  },
  {
    id: 'content',
    label: 'Content Manager',
    description: 'Quản lý nội dung bài viết và hình ảnh đính kèm',
    sprintBadge: 'Sprint 2',
  },
  {
    id: 'groups',
    label: 'Group Manager',
    description: 'Quản lý danh sách Facebook Groups và phân loại nhóm',
    sprintBadge: 'Sprint 2',
  },
  {
    id: 'campaigns',
    label: 'Campaign Manager',
    description: 'Tạo và quản lý các chiến dịch đăng bài theo nhóm',
    sprintBadge: 'Sprint 3',
  },
  {
    id: 'publishing',
    label: 'Publishing Assistant',
    description: 'Chuẩn bị bài đăng, mở Google Chrome, sao chép và xác nhận thủ công',
    sprintBadge: 'Sprint 3',
  },
  {
    id: 'history',
    label: 'History',
    description: 'Lịch sử thao tác và trạng thái bài đăng do người dùng xác nhận',
    sprintBadge: 'Sprint 3',
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Thông tin lưu trữ, kiểm tra Google Chrome và cấu hình hệ thống',
  },
];
