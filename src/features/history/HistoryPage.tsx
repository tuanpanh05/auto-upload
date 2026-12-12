import { ModulePlaceholder } from '@/features/common/ModulePlaceholder';

export function HistoryPage() {
  return (
    <ModulePlaceholder
      title="History"
      sprint="Sprint 3"
      summary="Màn hình tra cứu lịch sử thao tác và trạng thái đăng bài do người dùng xác nhận sẽ được triển khai ở Sprint 3."
      plannedCapabilities={[
        'Xem nhật ký thao tác theo chiến dịch, nhóm và thời gian.',
        'Lọc theo trạng thái (Pending, Published — User Confirmed, Skipped).',
        'Hỗ trợ xuất báo cáo lịch sử cục bộ.',
      ]}
    />
  );
}
