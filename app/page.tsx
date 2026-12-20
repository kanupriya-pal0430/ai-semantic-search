import { Search } from '@/components/search';
import { isDemo } from '@/lib/model';

export const dynamic = 'force-dynamic';

export default function Page() {
  return <Search isDemo={isDemo} />;
}
