import { ModulePlaceholder } from '@/features/common/ModulePlaceholder';

export function ContentPage() {
  return (
    <ModulePlaceholder
      title="Content Manager"
      sprint="Sprint 2"
      summary="Module quản lý nội dung bài viết và hình ảnh đính kèm cục bộ sẽ được triển khai ở Sprint 2 trên nền tảng SQLite đã khởi tạo."
      plannedCapabilities={[
        'Tạo, chỉnh sửa, tìm kiếm và xóa nội dung bài viết (CRUD).',
        'Quản lý hình ảnh đính kèm cho từng bài viết.',
        'Gắn thẻ (tags) và phân loại trạng thái nháp / sẵn sàng.',
      ]}
    />
  );
}
