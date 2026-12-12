import { ModulePlaceholder } from '@/features/common/ModulePlaceholder';

export function GroupsPage() {
  return (
    <ModulePlaceholder
      title="Group Manager"
      sprint="Sprint 2"
      summary="Module quản lý danh sách Facebook Groups và nhập dữ liệu từ CSV sẽ được triển khai ở Sprint 2."
      plannedCapabilities={[
        'Thêm, sửa, xóa và phân loại Facebook Groups.',
        'Kiểm tra tính hợp lệ của URL Facebook Group.',
        'Nhập nhanh danh sách nhóm từ tệp CSV.',
      ]}
    />
  );
}
