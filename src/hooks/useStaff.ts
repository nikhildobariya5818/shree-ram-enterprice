import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { UserRole } from '@/types';

interface StaffMember {
  id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  profile?: {
    full_name: string | null;
    email: string | null;
  };
}

export function useStaffMembers() {
  return useQuery({
    queryKey: ['staff-members'],
    queryFn: async () => {
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*')
        .order('created_at', { ascending: false });

      if (rolesError) throw rolesError;

      // Fetch profiles for each user
      const staffWithProfiles: StaffMember[] = [];
      for (const role of roles || []) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('user_id', role.user_id)
          .maybeSingle();

        staffWithProfiles.push({
          ...role,
          role: role.role as UserRole,
          profile: profile || undefined,
        });
      }

      return staffWithProfiles;
    },
  });
}

export function useAddStaff() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ email, password, fullName, role }: { email: string; password: string; fullName: string; role: UserRole }) => {
      // Create the user via Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;
      if (!data.user) throw new Error('Failed to create user');

      // Add user role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: data.user.id,
          role: role,
        });

      if (roleError) throw roleError;

      return data.user;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      toast({
        title: 'Staff added',
        description: 'New staff member has been created successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to add staff',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useDeleteStaff() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userId: string) => {
      // Delete from user_roles (profiles will be handled by cascade)
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-members'] });
      toast({
        title: 'Staff removed',
        description: 'Staff member has been removed.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to remove staff',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}
