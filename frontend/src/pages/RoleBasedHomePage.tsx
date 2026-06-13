import HomePage from './HomePage';
import BusinessHomeDashboardPage from './BusinessHomeDashboardPage';
import BusinessLayout from '../layouts/BusinessLayout';
import { useAppContext } from '../context/AppContext';

export default function RoleBasedHomePage() {
  const { isBusinessman } = useAppContext();

  return isBusinessman ? (
    <BusinessLayout>
      <BusinessHomeDashboardPage />
    </BusinessLayout>
  ) : (
    <HomePage />
  );
}
