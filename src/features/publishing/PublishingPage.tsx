import { ModulePlaceholder } from '@/features/common/ModulePlaceholder';

export function PublishingPage() {
  return (
    <ModulePlaceholder
      title="Publishing Assistant"
      sprint="Sprint 3"
      summary="Trợ lý chuẩn bị đăng bài thủ công sẽ giúp mở từng Facebook Group bằng Google Chrome, sao chép nội dung vào clipboard và ghi nhận trạng thái do người dùng tự xác nhận."
      plannedCapabilities={[
        'Chuẩn bị nội dung bài đăng cho từng nhóm trong chiến dịch.',
        'Mở URL Facebook Group bằng trình duyệt Google Chrome bên ngoài ứng dụng.',
        'Sao chép nội dung vào clipboard theo thao tác người dùng.',
        'Ghi nhận trạng thái Published (User Confirmed) do người dùng tự xác nhận.',
      ]}
    />
  );
}
