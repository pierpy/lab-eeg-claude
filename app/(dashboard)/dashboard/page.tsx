'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FlaskConical, Calendar, FileText, Plus, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Experiment, Session } from '@/types';
import { formatDateShort } from '@/lib/utils';

interface Stats {
  totalExperiments: number;
  totalSessions: number;
  recentExperiments: Experiment[];
  upcomingSessions: Session[];
}

export default function DashboardPage() {
  const { profile, isAdmin } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalExperiments: 0,
    totalSessions: 0,
    recentExperiments: [],
    upcomingSessions: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchStats = async () => {
      // Fetch experiments count
      const { count: expCount } = await supabase
        .from('experiments')
        .select('*', { count: 'exact', head: true });

      // Fetch sessions count
      const { count: sessCount } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true });

      // Fetch recent experiments
      const { data: recentExp } = await supabase
        .from('experiments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      // Fetch upcoming sessions
      const { data: upcomingSess } = await supabase
        .from('sessions')
        .select('*')
        .gte('session_date', new Date().toISOString())
        .order('session_date', { ascending: true })
        .limit(5);

      setStats({
        totalExperiments: expCount || 0,
        totalSessions: sessCount || 0,
        recentExperiments: recentExp || [],
        upcomingSessions: upcomingSess || [],
      });
      setIsLoading(false);
    };

    fetchStats();
  }, [supabase]);

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Ciao, {profile?.full_name?.split(' ')[0] || 'Utente'}!
          </h1>
          <p className="text-slate-500 mt-1">
            Ecco un riepilogo del tuo laboratorio EEG
          </p>
        </div>
        <Link href="/experiments/new">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Nuovo Esperimento
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Esperimenti
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FlaskConical className="h-5 w-5 text-blue-600" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '-' : stats.totalExperiments}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Sessioni
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <FileText className="h-5 w-5 text-green-600" />
              </div>
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '-' : stats.totalSessions}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Experiments */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Esperimenti Recenti</CardTitle>
          <Link href="/experiments">
            <Button variant="ghost" size="sm">
              Vedi tutti
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : stats.recentExperiments.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FlaskConical className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nessun esperimento ancora</p>
              <Link href="/experiments/new">
                <Button variant="link" className="mt-2">
                  Crea il primo esperimento
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.recentExperiments.map((exp) => (
                <Link
                  key={exp.id}
                  href={`/experiments/${exp.id}`}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate">
                      {exp.name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {exp.researcher_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Calendar className="h-4 w-4" />
                    {formatDateShort(exp.experiment_date)}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Prossime Sessioni</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : stats.upcomingSessions.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Calendar className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nessuna sessione programmata</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.upcomingSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      Soggetto: {session.subject_id}
                    </p>
                    <p className="text-sm text-slate-500">
                      {session.eeg_filename || 'File non specificato'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Calendar className="h-4 w-4" />
                    {formatDateShort(session.session_date)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}