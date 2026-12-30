import GovJobPulse from "@/components/GovJobPulse";
import { getVacancyFeed } from "@/lib/csb/feed";

// 每次請求都即時向公務員事務局攞最新空缺（server 端有 5 分鐘記憶體快取）
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page() {
  const feed = await getVacancyFeed();
  return <GovJobPulse initialFeed={feed} />;
}
