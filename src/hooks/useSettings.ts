import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { MaterialRate, CompanySettings, Vehicle, MaterialType } from '@/types';
import { useToast } from '@/hooks/use-toast';

export function useMaterialRates() {
  return useQuery({
    queryKey: ['material_rates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('material_rates')
        .select('*')
        .order('material');
      
      if (error) throw error;
      return data as MaterialRate[];
    },
  });
}

export function useUpdateMaterialRate() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ material, rate }: { material: MaterialType; rate: number }) => {
      const { data, error } = await supabase
        .from('material_rates')
        .update({ rate, updated_at: new Date().toISOString() })
        .eq('material', material)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material_rates'] });
      toast({
        title: 'Rate Updated',
        description: 'Material rate has been updated.',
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

export function useCompanySettings() {
  return useQuery({
    queryKey: ['company_settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('company_settings')
        .select('*')
        .limit(1)
        .single();
      
      if (error) throw error;
      return data as CompanySettings;
    },
  });
}

export function useUpdateCompanySettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (settings: Partial<CompanySettings>) => {
      const { data: existing } = await supabase
        .from('company_settings')
        .select('id')
        .limit(1)
        .single();

      if (!existing) throw new Error('No settings found');

      const { data, error } = await supabase
        .from('company_settings')
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company_settings'] });
      toast({
        title: 'Settings Saved',
        description: 'Company settings have been updated.',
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

export function useVehicles() {
  return useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('vehicle_number');
      
      if (error) throw error;
      return data as Vehicle[];
    },
  });
}

export function useAddVehicle() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (vehicleNumber: string) => {
      const { data, error } = await supabase
        .from('vehicles')
        .insert({ vehicle_number: vehicleNumber })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast({
        title: 'Vehicle Added',
        description: 'Vehicle has been added to the list.',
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

export function useDeleteVehicle() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast({
        title: 'Vehicle Removed',
        description: 'Vehicle has been removed.',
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
