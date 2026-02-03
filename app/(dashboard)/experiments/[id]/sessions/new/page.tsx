'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function NewSessionPage() {
  const params = useParams();
  const router = useRouter();
  const [subjectId, setSubjectId] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [eegFilename, setEegFilename] = useState('');
  const [badChannels, setBadChannels] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const experimentId = params.id as string;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Parse bad channels (comma-separated)
    const badChannelsArray = badChannels
      .split(',')
      .map((ch) => ch.trim())
      .filter((ch) => ch.length > 0);

    const { data, error } = await supabase
      .from('sessions')
      .insert({
        experiment_id: experimentId,
        subject_id: subjectId,
        session_date: new Date(sessionDate).toISOString(),
        eeg_filename: eegFilename || null,
        bad_channels: badChannelsArray.length > 0 ? badChannelsArray : null,
        notes: notes || null,
      })
      .select()
      .single();

    if (error) {
      toast.error('Errore nella creazione', {
        description: error.message,
      });
      setIsLoading(false);
      return;
    }

    toast.success('Sessione creata!');
    router.push(`/experiments/${experimentId}/sessions/${data.id}`);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/experiments/${experimentId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nuova Sessione</h1>
          <p className="text-slate-500 mt-1">Inserisci i dettagli della sessione</p>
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
                disabled={isLoading}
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
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="eegFilename">Nome File EEG</Label>
              <Input
                id="eegFilename"
                placeholder="Es: sub001_session1.edf"
                value={eegFilename}
                onChange={(e) => setEegFilename(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="badChannels">Canali Bad</Label>
              <Input
                id="badChannels"
                placeholder="Es: Fp1, Fp2, O1 (separati da virgola)"
                value={badChannels}
                onChange={(e) => setBadChannels(e.target.value)}
                disabled={isLoading}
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
                disabled={isLoading}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creazione...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Crea Sessione
                  </>
                )}
              </Button>
              <Link href={`/experiments/${experimentId}`} className="flex-1">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={isLoading}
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