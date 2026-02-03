'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Experiment } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function EditExperimentPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [name, setName] = useState('');
  const [researcherName, setResearcherName] = useState('');
  const [experimentDate, setExperimentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const supabase = createClient();

  const experimentId = params.id as string;

  useEffect(() => {
    const fetchExperiment = async () => {
      const { data, error } = await supabase
        .from('experiments')
        .select('*')
        .eq('id', experimentId)
        .single();

      if (error || !data) {
        toast.error('Esperimento non trovato');
        router.push('/experiments');
        return;
      }

      // Check permissions
      if (!isAdmin && data.researcher_id !== user?.id) {
        toast.error('Non hai i permessi per modificare questo esperimento');
        router.push(`/experiments/${experimentId}`);
        return;
      }

      setExperiment(data);
      setName(data.name);
      setResearcherName(data.researcher_name);
      setExperimentDate(
        new Date(data.experiment_date).toISOString().slice(0, 16)
      );
      setNotes(data.notes || '');
      setIsLoading(false);
    };

    if (user !== undefined) {
      fetchExperiment();
    }
  }, [experimentId, supabase, router, user, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const { error } = await supabase
      .from('experiments')
      .update({
        name,
        researcher_name: researcherName,
        experiment_date: new Date(experimentDate).toISOString(),
        notes: notes || null,
      })
      .eq('id', experimentId);

    if (error) {
      toast.error('Errore nel salvataggio', {
        description: error.message,
      });
      setIsSaving(false);
      return;
    }

    toast.success('Esperimento aggiornato!');
    router.push(`/experiments/${experimentId}`);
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
        <Link href={`/experiments/${experimentId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Modifica Esperimento</h1>
          <p className="text-slate-500 mt-1">Aggiorna i dettagli dell'esperimento</p>
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Dettagli Esperimento</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Esperimento *</Label>
              <Input
                id="name"
                placeholder="Es: Studio P300 su pazienti ADHD"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="researcherName">Nome Sperimentatore *</Label>
              <Input
                id="researcherName"
                placeholder="Es: Dr. Mario Rossi"
                value={researcherName}
                onChange={(e) => setResearcherName(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="experimentDate">Data e Ora *</Label>
              <Input
                id="experimentDate"
                type="datetime-local"
                value={experimentDate}
                onChange={(e) => setExperimentDate(e.target.value)}
                required
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Note</Label>
              <Textarea
                id="notes"
                placeholder="Aggiungi note o descrizione dell'esperimento..."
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
              <Link href={`/experiments/${experimentId}`} className="flex-1">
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