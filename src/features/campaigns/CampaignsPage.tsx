import { ModulePlaceholder } from '@/features/common/ModulePlaceholder';

export function CampaignsPage() {
  return (
    <ModulePlaceholder
      title="Campaign Manager"
      sprint="Sprint 3"
      summary="Module tạo chiến dịch đăng bài, kết nối bài viết với danh sách nhóm mục tiêu và theo dõi tiến độ sẽ được triển khai ở Sprint 3."
      plannedCapabilities={[
        'Tạo chiến dịch từ nội dung đã chuẩn bị và chọn các nhóm mục tiêu.',
        'Theo dõi danh sách nhóm chờ xử lý và đã hoàn tất trong từng chiến dịch.',
        'Quản lý ghi chú riêng cho từng nhóm trong chiến dịch.',
      ]}
    />
  );
}
