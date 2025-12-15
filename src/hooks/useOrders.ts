import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Order, MaterialType } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          clients (
            name,
            city
          )
        `)
        .order('order_date', { ascending: false })
        .order('order_time', { ascending: false });
      
      if (error) throw error;
      return data as Order[];
    },
  });
}

export function useOrdersByClient(clientId: string, month?: string) {
  return useQuery({
    queryKey: ['orders', 'client', clientId, month],
    queryFn: async () => {
      let query = supabase
        .from('orders')
        .select(`
          *,
          clients (
            name,
            city
          )
        `)
        .eq('client_id', clientId)
        .order('order_date', { ascending: false });
      
      if (month) {
        const startDate = `${month}-01`;
        const endDate = new Date(parseInt(month.split('-')[0]), parseInt(month.split('-')[1]), 0)
          .toISOString().split('T')[0];
        query = query.gte('order_date', startDate).lte('order_date', endDate);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as Order[];
    },
    enabled: !!clientId,
  });
}

// Get all orders before a specific month for previous balance calculation
export function useOrdersBeforeMonth(clientId: string, month?: string) {
  return useQuery({
    queryKey: ['orders', 'client', clientId, 'before', month],
    queryFn: async () => {
      if (!month) return [];
      
      const endDate = `${month}-01`; // First day of selected month (exclusive)
      
      const { data, error } = await supabase
        .from('orders')
        .select('total')
        .eq('client_id', clientId)
        .lt('order_date', endDate);
      
      if (error) throw error;
      return data;
    },
    enabled: !!clientId && !!month,
  });
}

interface AddOrderInput {
  client_id: string;
  order_date: string;
  order_time: string;
  weight: number;
  material: MaterialType;
  rate: number;
  total: number;
  location?: string;
  truck_number?: string;
  notes?: string;
}

export function useAddOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (order: AddOrderInput) => {
      const { data, error } = await supabase
        .from('orders')
        .insert({
          ...order,
          created_by: user?.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Order Added',
        description: 'New delivery order has been recorded.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...order }: Partial<Order> & { id: string }) => {
      const { data, error } = await supabase
        .from('orders')
        .update(order)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Order Updated',
        description: 'Order has been updated.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Order Deleted',
        description: 'Order has been removed.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}
