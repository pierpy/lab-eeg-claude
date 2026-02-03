'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Experiment } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Plus, 
  Search, 
  FlaskConical, 
  Calendar, 
  User,
  ChevronRight,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { formatDateShort } from '@/lib/utils';

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [filteredExperiments, setFilteredExperiments] = useState<Experiment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { isAdmin } = useAuth();
  const supabase = createClient();

  useEffect(() => {
    const fetchExperiments = async () => {
      const { data, error } = await supabase
        .from('experiments')
        .select('*')
        .order('experiment_date', { ascending: false });

      if (error) {
        console.error('Error fetching experiments:', error);
        return;
      }

      setExperiments(data || []);
      setFilteredExperiments(data || []);
      setIsLoading(false);
    };

    fetchExperiments();
  }, [supabase]);

  useEffect(() => {
    const filtered = experiments.filter(
      (exp) =>
        exp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.researcher_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredExperiments(filtered);
  }, [searchQuery, experiments]);

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Esperimenti</h1>
          <p className="text-slate-500 mt-1">
            {isAdmin ? 'Tutti gli esperimenti' : 'I tuoi esperimenti'}
          </p>
        </div>
        <Link href="/experiments/new">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Nuovo Esperimento
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Cerca per nome o ricercatore..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Experiments List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : filteredExperiments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FlaskConical className="h-12 w-12 text-slate-300 mb-4" />
            {searchQuery ? (
              <>
                <p className="text-slate-500 text-center">
                  Nessun esperimento trovato per "{searchQuery}"
                </p>
                <Button
                  variant="link"
                  onClick={() => setSearchQuery('')}
                  className="mt-2"
                >
                  Cancella ricerca
                </Button>
              </>
            ) : (
              <>
                <p className="text-slate-500 text-center">
                  Non hai ancora creato nessun esperimento
                </p>
                <Link href="/experiments/new">
                  <Button variant="link" className="mt-2">
                    Crea il primo esperimento
                  </Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredExperiments.map((experiment) => (
            <Link key={experiment.id} href={`/experiments/${experiment.id}`}>
              <Card className="hover:bg-slate-50 transition-colors cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">
                        {experiment.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {experiment.researcher_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {formatDateShort(experiment.experiment_date)}
                        </span>
                      </div>
                      {experiment.notes && (
                        <p className="text-sm text-slate-400 mt-2 line-clamp-1">
                          {experiment.notes}
                        </p>
                      )}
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
  );
}