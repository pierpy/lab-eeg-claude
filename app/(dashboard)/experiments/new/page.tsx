'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function NewExperimentPage() {
  const [name, setName] = useState('');
  const [researcherName, setResearcherName] = useState('');
  const [experimentDate, setExperimentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { user, profile } = useAuth();
  const supabase = createClient();

  // Pre-fill researcher name with user's name
  useState(() => {
    if (profile?.full_name) {
      setResearcherName(profile.full_name);
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('Devi essere autenticato');
      return;
    }

    setIsLoading(true);

    const { data, error } = await supabase
      .from('experiments')
      .insert({
        name,
        researcher_id: user.id,
        researcher_name: researcherName,
        experiment_date: new Date(experimentDate).toISOString(),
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

    toast.success('Esperimento creato!');
    router.push(`/experiments/${data.id}`);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/experiments">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nuovo Esperimento</h1>
          <p className="text-slate-500 mt-1">Inserisci i dettagli dell'esperimento</p>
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
                disabled={isLoading}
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
                disabled={isLoading}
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
                disabled={isLoading}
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
                    Crea Esperimento
                  </>
                )}
              </Button>
              <Link href="/experiments" className="flex-1">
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