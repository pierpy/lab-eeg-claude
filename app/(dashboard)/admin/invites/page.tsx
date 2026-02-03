'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Invite, UserRole } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Plus,
  Mail,
  Loader2,
  Copy,
  Check,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';

export default function InvitesPage() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('RICERCATORE');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      toast.error('Accesso negato');
      router.push('/dashboard');
    }
  }, [authLoading, isAdmin, router]);

  useEffect(() => {
    const fetchInvites = async () => {
      const { data, error } = await supabase
        .from('invites')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching invites:', error);
        return;
      }

      setInvites(data || []);
      setIsLoading(false);
    };

    if (isAdmin) {
      fetchInvites();
    }
  }, [supabase, isAdmin]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);

    // Check if invite already exists
    const { data: existing } = await supabase
      .from('invites')
      .select('*')
      .eq('email', newEmail)
      .eq('used', false)
      .single();

    if (existing) {
      toast.error('Esiste già un invito per questa email');
      setIsCreating(false);
      return;
    }

    const { data, error } = await supabase
      .from('invites')
      .insert({
        email: newEmail,
        role: newRole,
        invited_by: user?.id,
      })
      .select()
      .single();

    if (error) {
      toast.error('Errore nella creazione', {
        description: error.message,
      });
      setIsCreating(false);
      return;
    }

    setInvites([data, ...invites]);
    setNewEmail('');
    setNewRole('RICERCATORE');
    setDialogOpen(false);
    setIsCreating(false);
    toast.success('Invito creato!');
  };

  const handleDeleteInvite = async (inviteId: string) => {
    const { error } = await supabase
      .from('invites')
      .delete()
      .eq('id', inviteId);

    if (error) {
      toast.error('Errore durante l\'eliminazione');
      return;
    }

    setInvites(invites.filter((inv) => inv.id !== inviteId));
    toast.success('Invito eliminato');
  };

  const copyInviteLink = (invite: Invite) => {
    const link = `${window.location.origin}/register?token=${invite.token}`;
    navigator.clipboard.writeText(link);
    setCopiedId(invite.id);
    toast.success('Link copiato!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getInviteStatus = (invite: Invite) => {
    if (invite.used) {
      return { label: 'Usato', variant: 'default' as const, icon: CheckCircle };
    }
    if (new Date(invite.expires_at) < new Date()) {
      return { label: 'Scaduto', variant: 'destructive' as const, icon: XCircle };
    }
    return { label: 'Attivo', variant: 'secondary' as const, icon: Clock };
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestione Inviti</h1>
          <p className="text-slate-500 mt-1">
            Invita nuovi utenti al laboratorio
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Nuovo Invito
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreateInvite}>
              <DialogHeader>
                <DialogTitle>Crea Nuovo Invito</DialogTitle>
                <DialogDescription>
                  L'utente riceverà un link per registrarsi
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="utente@esempio.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                    disabled={isCreating}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Ruolo</Label>
                  <Select
                    value={newRole}
                    onValueChange={(value: UserRole) => setNewRole(value)}
                    disabled={isCreating}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RICERCATORE">Ricercatore</SelectItem>
                      <SelectItem value="ADMIN">Amministratore</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creazione...
                    </>
                  ) : (
                    'Crea Invito'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Invites List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : invites.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-slate-300 mb-4" />
            <p className="text-slate-500 text-center">
              Nessun invito ancora
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {invites.map((invite) => {
            const status = getInviteStatus(invite);
            const StatusIcon = status.icon;

            return (
              <Card key={invite.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-slate-900 truncate">
                          {invite.email}
                        </p>
                        <Badge variant={invite.role === 'ADMIN' ? 'default' : 'secondary'}>
                          {invite.role === 'ADMIN' ? 'Admin' : 'Ricercatore'}
                        </Badge>
                        <Badge variant={status.variant} className="flex items-center gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        Scade: {formatDate(invite.expires_at)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {!invite.used && new Date(invite.expires_at) > new Date() && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyInviteLink(invite)}
                        >
                          {copiedId === invite.id ? (
                            <>
                              <Check className="h-4 w-4 mr-1" />
                              Copiato
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 mr-1" />
                              Copia Link
                            </>
                          )}
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Eliminare l'invito?</AlertDialogTitle>
                            <AlertDialogDescription>
                              L'invito per {invite.email} verrà eliminato.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annulla</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteInvite(invite.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Elimina
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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