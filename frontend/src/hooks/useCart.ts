import { useQuery } from '@tanstack/react-query';
import { cartApi } from '../api/orders';
import { useAuth } from '../contexts/AuthContext';

/** The signed-in customer's cart; stays idle for everyone else. */
export function useCart() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['cart'], queryFn: cartApi.get, enabled: user?.role === 'CUSTOMER' && user.status === 'ACTIVE' });
}
