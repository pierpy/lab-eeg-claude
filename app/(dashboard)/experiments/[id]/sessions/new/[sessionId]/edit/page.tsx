'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Session, Experiment } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function EditSessionPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [eegFilename, setEegFilename] = useState('');
  const [badChannels, setBadChannels] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const supabase = createClient();

  const experimentId = params.id as string;
  const sessionId = params.sessionId as string;

  useEffect(() => {
    const fetchData = async () => {
      // Fetch session
      const { data: sessData, error: sessError } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessError || !sessData) {
        toast.error('Sessione non trovata');
        router.push(`/experiments/${experimentId}`);
        return;
      }

      // Fetch experiment for permissions
      const { data: expData } = await supabase
        .from('experiments')
        .select('*')
        .eq('id', experimentId)
        .single();

      // Check permissions
      if (!isAdmin && expData?.researcher_id !== user?.id) {
        toast.error('Non hai i permessi per modificare questa sessione');
        router.push(`/experiments/${experimentId}/sessions/${sessionId}`);
        return;
      }

      setSession(sessData);
      setSubjectId(sessData.subject_id);
      setSessionDate(
        new Date(sessData.session_date).toISOString().slice(0, 16)
      );
      setEegFilename(sessData.eeg_filename || '');
      setBadChannels(sessData.bad_channels?.join(', ') || '');
      setNotes(sessData.notes || '');
      setIsLoading(false);
    };

    if (user !== null) {
      fetchData();
    }
  }, [sessionId, experimentId, supabase, router, user, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    // Parse bad channels
    const badChannelsArray = badChannels
      .split(',')
      .map((ch) => ch.trim())
      .filter((ch) => ch !== '');

    const { error } = await supabase
      .from('sessions')
      .update({
        subject_id: subjectId,
        session_date: new Date(sessionDate).toISOString(),
        eeg_filename: eegFilename || null,
        bad_channels: badChannelsArray.length > 0 ? badChannelsArray : null,
        notes: notes || null,
      })
      .eq('id', sessionId);

    if (error) {
      toast.error('Errore nel salvataggio', {
        description: error.message,
      });
      setIsSaving(false);
      return;
    }

    toast.success('Sessione aggiornata!');
    router.push(`/experiments/${experimentId}/sessions/${sessionId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/experiments/${experimentId}/sessions/${sessionId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Modifica Sessione</h1>
          <p className="text-slate-500 mt-1">Aggiorna i dettagli della sessione</p>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Dettagli Sessione</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="subjectId">ID Soggetto *</Label>
              <Input
                id="subjectId"
                placeholder="Es: SUB001"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sessionDate">Data e Ora Sessione *</Label>
              <Input
                id="sessionDate"
                type="datetime-local"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="eegFilename">Nome File EEG</Label>
              <Input
                id="eegFilename"
                placeholder="Es: SUB001_session1.eeg"
                value={eegFilename}
                onChange={(e) => setEegFilename(e.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="badChannels">Canali Bad</Label>
              <Input
                id="badChannels"
                placeholder="Es: Fp1, Fp2, O1 (separati da virgola)"
                value={badChannels}
                onChange={(e) => setBadChannels(e.target.value)}
                disabled={isSaving}
              />
              <p className="text-xs text-slate-500">
                Inserisci i nomi dei canali separati da virgola
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Note</Label>
              <Textarea
                id="notes"
                placeholder="Aggiungi note sulla sessione..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                disabled={isSaving}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvataggio...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Salva Modifiche
                  </>
                )}
              </Button>
              <Link href={`/experiments/${experimentId}/sessions/${sessionId}`} className="flex-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={isSaving}
                >
                  Annulla
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}