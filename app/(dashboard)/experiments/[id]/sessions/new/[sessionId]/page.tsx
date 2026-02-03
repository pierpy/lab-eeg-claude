'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import { Session, SessionPhoto, Experiment } from '@/types';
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
  FileText,
  Edit,
  Trash2,
  Loader2,
  ImagePlus,
  X,
  ZoomIn,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';
import imageCompression from 'browser-image-compression';

export default function SessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [photos, setPhotos] = useState<SessionPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<SessionPhoto | null>(null);
  const supabase = createClient();

  const experimentId = params.id as string;
  const sessionId = params.sessionId as string;

  const fetchPhotos = useCallback(async () => {
    const { data } = await supabase
      .from('session_photos')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });

    setPhotos(data || []);
  }, [sessionId, supabase]);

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

      setSession(sessData);

      // Fetch experiment for permissions
      const { data: expData } = await supabase
        .from('experiments')
        .select('*')
        .eq('id', experimentId)
        .single();

      setExperiment(expData);

      // Fetch photos
      await fetchPhotos();

      setIsLoading(false);
    };

    fetchData();
  }, [sessionId, experimentId, supabase, router, fetchPhotos]);

  const handleDeleteSession = async () => {
    setIsDeleting(true);

    const { error } = await supabase
      .from('sessions')
      .delete()
      .eq('id', sessionId);

    if (error) {
      toast.error('Errore durante l\'eliminazione', {
        description: error.message,
      });
      setIsDeleting(false);
      return;
    }

    toast.success('Sessione eliminata');
    router.push(`/experiments/${experimentId}`);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    try {
      for (const file of Array.from(files)) {
        // Compress image
        const compressedFile = await imageCompression(file, {
          maxSizeMB: 1,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        });

        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${experimentId}/${sessionId}/${fileName}`;

        // Upload to storage
        const { error: uploadError } = await supabase.storage
          .from('session-photos')
          .upload(filePath, compressedFile);

        if (uploadError) {
          toast.error(`Errore upload ${file.name}`, {
            description: uploadError.message,
          });
          continue;
        }

        // Save to database
        const { error: dbError } = await supabase.from('session_photos').insert({
          session_id: sessionId,
          file_path: filePath,
          file_name: file.name,
          file_size: compressedFile.size,
          mime_type: compressedFile.type,
          uploaded_by: user?.id,
        });

        if (dbError) {
          toast.error(`Errore salvataggio ${file.name}`, {
            description: dbError.message,
          });
        }
      }

      toast.success('Foto caricate con successo!');
      await fetchPhotos();
    } catch (error) {
      toast.error('Errore durante il caricamento');
      console.error(error);
    } finally {
      setIsUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleDeletePhoto = async (photo: SessionPhoto) => {
    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('session-photos')
      .remove([photo.file_path]);

    if (storageError) {
      toast.error('Errore eliminazione file', {
        description: storageError.message,
      });
      return;
    }

    // Delete from database
    const { error: dbError } = await supabase
      .from('session_photos')
      .delete()
      .eq('id', photo.id);

    if (dbError) {
      toast.error('Errore eliminazione record', {
        description: dbError.message,
      });
      return;
    }

    toast.success('Foto eliminata');
    setSelectedPhoto(null);
    await fetchPhotos();
  };

  const getPhotoUrl = (filePath: string) => {
    const { data } = supabase.storage
      .from('session-photos')
      .getPublicUrl(filePath);
    return data.publicUrl;
  };

  const canEdit = isAdmin || experiment?.researcher_id === user?.id;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link href={`/experiments/${experimentId}`}>
            <Button variant="ghost" size="icon" className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Soggetto: {session.subject_id}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-slate-500">
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {formatDate(session.session_date)}
              </span>
              {session.eeg_filename && (
                <span className="flex items-center gap-1">
                  <FileText className="h-4 w-4" />
                  {session.eeg_filename}
                </span>
              )}
            </div>
          </div>
        </div>

        {canEdit && (
          <div className="flex gap-2">
            <Link href={`/experiments/${experimentId}/sessions/${sessionId}/edit`}>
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
                  <AlertDialogTitle>Eliminare la sessione?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Questa azione è irreversibile. Verranno eliminate anche tutte le foto associate.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annulla</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteSession}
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

      {/* Bad Channels */}
      {session.bad_channels && session.bad_channels.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Canali Bad</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {session.bad_channels.map((channel, index) => (
                <Badge key={index} variant="secondary">
                  {channel}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {session.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Note</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-600 whitespace-pre-wrap">{session.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Photos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Foto ({photos.length})</CardTitle>
          {canEdit && (
            <div>
              <input
                type="file"
                id="photo-upload"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={isUploading}
              />
              <label htmlFor="photo-upload">
                <Button
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  disabled={isUploading}
                  asChild
                >
                  <span>
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Caricamento...
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4 mr-2" />
                        Aggiungi Foto
                      </>
                    )}
                  </span>
                </Button>
              </label>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {photos.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <ImagePlus className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p>Nessuna foto ancora</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-square rounded-lg overflow-hidden bg-slate-100 cursor-pointer group"
                  onClick={() => setSelectedPhoto(photo)}
                >
                  <img
                    src={getPhotoUrl(photo.file_path)}
                    alt={photo.file_name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Photo Lightbox */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-white hover:bg-white/20"
            onClick={() => setSelectedPhoto(null)}
          >
            <X className="h-6 w-6" />
          </Button>

          {canEdit && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-4 left-4 text-white hover:bg-white/20"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Trash2 className="h-6 w-6" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminare la foto?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Questa azione è irreversibile.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annulla</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleDeletePhoto(selectedPhoto)}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Elimina
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <img
            src={getPhotoUrl(selectedPhoto.file_path)}
            alt={selectedPhoto.file_name}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}