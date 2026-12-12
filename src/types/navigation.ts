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
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Tổng quan hệ thống, chỉ số thực tế và hướng dẫn nhanh',
  },
  {
    id: 'content',
    label: 'Content Manager',
    description: 'Quản lý nội dung bài viết và hình ảnh đính kèm',
  },
  {
    id: 'groups',
    label: 'Group Manager',
    description: 'Quản lý danh sách Facebook Groups và nhập CSV',
  },
  {
    id: 'campaigns',
    label: 'Campaign Manager',
    description: 'Tạo và quản lý các chiến dịch đăng bài theo nhóm',
  },
  {
    id: 'publishing',
    label: 'Publishing Assistant',
    description: 'Chuẩn bị bài đăng, mở Google Chrome, sao chép và xác nhận thủ công',
  },
  {
    id: 'history',
    label: 'History',
    description: 'Lịch sử thao tác và trạng thái bài đăng do người dùng xác nhận',
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Cấu hình đường dẫn Google Chrome và thông tin lưu trữ cục bộ',
  },
];
