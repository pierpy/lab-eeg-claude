'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Profile, UserRole } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Users, Loader2, Shield, User } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';

export default function UsersPage() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      toast.error('Accesso negato');
      router.push('/dashboard');
    }
  }, [authLoading, isAdmin, router]);

  useEffect(() => {
    const fetchUsers = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching users:', error);
        return;
      }

      setUsers(data || []);
      setIsLoading(false);
    };

    if (isAdmin) {
      fetchUsers();
    }
  }, [supabase, isAdmin]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (userId === user?.id) {
      toast.error('Non puoi modificare il tuo ruolo');
      return;
    }

    setUpdatingUserId(userId);

    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      toast.error('Errore nell\'aggiornamento', {
        description: error.message,
      });
      setUpdatingUserId(null);
      return;
    }

    setUsers(
      users.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    setUpdatingUserId(null);
    toast.success('Ruolo aggiornato!');
  };

  const getInitials = (name: string | null) => {
    if (!name) return '??';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (authLoading || !isAdmin) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Gestione Utenti</h1>
        <p className="text-slate-500 mt-1">
          {users.length} utenti registrati
        </p>
      </div>

      {/* Users List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : users.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">
              Nessun utente registrato
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {users.map((profile) => {
            const isCurrentUser = profile.id === user?.id;

            return (
              <Card key={profile.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback className="bg-slate-900 text-white">
                          {getInitials(profile.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-slate-900 truncate">
                            {profile.full_name || 'Nome non impostato'}
                          </p>
                          {isCurrentUser && (
                            <Badge variant="outline" className="text-xs">
                              Tu
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 truncate">
                          {profile.email}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Registrato: {formatDate(profile.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {profile.role === 'ADMIN' ? (
                        <Shield className="h-4 w-4 text-slate-400" />
                      ) : (
                        <User className="h-4 w-4 text-slate-400" />
                      )}
                      
                      <Select
                        value={profile.role}
                        onValueChange={(value: UserRole) =>
                          handleRoleChange(profile.id, value)
                        }
                        disabled={isCurrentUser || updatingUserId === profile.id}
                      >
                        <SelectTrigger className="w-40">
                          {updatingUserId === profile.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <SelectValue />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="RICERCATORE">Ricercatore</SelectItem>
                          <SelectItem value="ADMIN">Amministratore</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}