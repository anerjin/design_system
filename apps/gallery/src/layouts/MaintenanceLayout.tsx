import { Link } from '@neowave/core';
import { EntryFrame } from './EntryFrame';
import { MaintenanceModule } from '../modules/MaintenanceModule';

/** 점검 안내 — 남은 시간, 작업 진행, 서비스 상태, 끝나면 알림 받기 */
export function MaintenanceLayout() {
  return (
    <EntryFrame
      variant="center"
      width="md"
      label="점검 안내"
      footer={
        <>
          급한 문의는 <Link href="mailto:support@neowave.example">support@neowave.example</Link>로 보내 주세요.
        </>
      }
    >
      <MaintenanceModule />
    </EntryFrame>
  );
}
