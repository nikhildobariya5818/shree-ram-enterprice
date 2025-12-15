import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Payment, PaymentMode } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export function usePayments() {
  return useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select(`
          *,
          clients (
            name
          )
        `)
        .order('payment_date', { ascending: false });
      
      if (error) throw error;
      return data as Payment[];
    },
  });
}

export function usePaymentsByClient(clientId: string, month?: string) {
  return useQuery({
    queryKey: ['payments', 'client', clientId, month],
    queryFn: async () => {
      let query = supabase
        .from('payments')
        .select(`
          *,
          clients (
            name
          )
        `)
        .eq('client_id', clientId)
        .order('payment_date', { ascending: false });
      
      if (month) {
        const startDate = `${month}-01`;
        const endDate = new Date(parseInt(month.split('-')[0]), parseInt(month.split('-')[1]), 0)
          .toISOString().split('T')[0];
        query = query.gte('payment_date', startDate).lte('payment_date', endDate);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as Payment[];
    },
    enabled: !!clientId,
  });
}

// Get all payments before a specific month for previous balance calculation
export function usePaymentsBeforeMonth(clientId: string, month?: string) {
  return useQuery({
    queryKey: ['payments', 'client', clientId, 'before', month],
    queryFn: async () => {
      if (!month) return [];
      
      const endDate = `${month}-01`; // First day of selected month (exclusive)
      
      const { data, error } = await supabase
        .from('payments')
        .select('amount')
        .eq('client_id', clientId)
        .lt('payment_date', endDate);
      
      if (error) throw error;
      return data;
    },
    enabled: !!clientId && !!month,
  });
}

interface AddPaymentInput {
  client_id: string;
  payment_date: string;
  amount: number;
  mode: PaymentMode;
  notes?: string;
}

export function useAddPayment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (payment: AddPaymentInput) => {
      const { data, error } = await supabase
        .from('payments')
        .insert({
          ...payment,
          created_by: user?.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Payment Recorded',
        description: 'Payment has been recorded successfully.',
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

export function useDeletePayment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Payment Deleted',
        description: 'Payment has been removed.',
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
