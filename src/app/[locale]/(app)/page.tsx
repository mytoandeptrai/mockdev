import { getCurrentProfile } from '@/lib/server/auth';
import HomePage from '@/modules/home';

export default async function Page() {
  const profile = await getCurrentProfile();

  return <HomePage name={profile?.fullName || profile?.email.split('@')[0] || ''} />;
}
