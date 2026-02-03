'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Experiment, Session } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  ArrowLeft,
  Calendar,
  User,
  FileText,
  Plus,
  Edit,
  Trash2,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { formatDate, formatDateShort } from '@/lib/utils';

export default function ExperimentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const supabase = createClient();

  const experimentId = params.id as string;

  useEffect(() => {
    const fetchData = async () => {
      // Fetch experiment
      const { data: expData, error: expError } = await supabase
        .from('experiments')
        .select('*')
        .eq('id', experimentId)
        .single();

      if (expError) {
        console.error('Error fetching experiment:', expError);
        toast.error('Esperimento non trovato');
        router.push('/experiments');
        return;
      }

      setExperiment(expData);

      // Fetch sessions
      const { data: sessData } = await supabase
        .from('sessions')
        .select('*')
        .eq('experiment_id', experimentId)
        .order('session_date', { ascending: false });

      setSessions(sessData || []);
      setIsLoading(false);
    };

    fetchData();
  }, [experimentId, supabase, router]);

  const handleDelete = async () => {
    setIsDeleting(true);

    const { error } = await supabase
      .from('experiments')
      .delete()
      .eq('id', experimentId);

    if (error) {
      toast.error('Errore durante l\'eliminazione', {
        description: error.message,
      });
      setIsDeleting(false);
      return;
    }

    toast.success('Esperimento eliminato');
    router.push('/experiments');
  };

  const canEdit = isAdmin || experiment?.researcher_id === user?.id;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!experiment) {
    return null;
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link href="/experiments">
            <Button variant="ghost" size="icon" className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {experiment.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-slate-500">
              <span className="flex items-center gap-1">
                <User className="h-4 w-4" />
                {experiment.researcher_name}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {formatDate(experiment.experiment_date)}
              </span>
            </div>
          </div>
        </div>

        {canEdit && (
          <div className="flex gap-2">
            <Link href={`/experiments/${experimentId}/edit`}>
              <Button variant="outline" size="icon">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon" className="text-red-600 hover:text-red-700">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminare l'esperimento?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Questa azione è irreversibile. Verranno eliminate anche tutte le sessioni e le foto associate.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annulla</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-red-600 hover:bg-red-700"
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Elimina'
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {/* Notes */}
      {experiment.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Note</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-600 whitespace-pre-wrap">{experiment.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Sessions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Sessioni ({sessions.length})
          </h2>
          {canEdit && (
            <Link href={`/experiments/${experimentId}/sessions/new`}>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Nuova Sessione
              </Button>
            </Link>
          )}
        </div>

        {sessions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500 text-center">
                Nessuna sessione ancora
              </p>
              {canEdit && (
                <Link href={`/experiments/${experimentId}/sessions/new`}>
                  <Button variant="link" className="mt-2">
                    Aggiungi la prima sessione
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <Link
                key={session.id}
                href={`/experiments/${experimentId}/sessions/${session.id}`}
              >
                <Card className="hover:bg-slate-50 transition-colors cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-900">
                            Soggetto: {session.subject_id}
                          </h3>
                          {session.bad_channels && session.bad_channels.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {session.bad_channels.length} canali bad
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {formatDateShort(session.session_date)}
                          </span>
                          {session.eeg_filename && (
                            <span className="flex items-center gap-1">
                              <FileText className="h-4 w-4" />
                              {session.eeg_filename}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400 ml-4 flex-shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}