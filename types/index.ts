// ============================================
// EEG LAB APP - Type Definitions
// ============================================

export type UserRole = 'ADMIN' | 'RICERCATORE';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Invite {
  id: string;
  email: string;
  role: UserRole;
  invited_by: string | null;
  token: string;
  used: boolean;
  expires_at: string;
  created_at: string;
}

export interface Experiment {
  id: string;
  name: string;
  researcher_id: string;
  researcher_name: string;
  experiment_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  experiment_id: string;
  subject_id: string;
  session_date: string;
  eeg_filename: string | null;
  bad_channels: string[] | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionPhoto {
  id: string;
  session_id: string;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  caption: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface ExperimentFormData {
  name: string;
  researcher_name: string;
  experiment_date: string;
  notes?: string;
}

export interface SessionFormData {
  subject_id: string;
  session_date: string;
  eeg_filename?: string;
  bad_channels?: string[];
  notes?: string;
}

export interface InviteFormData {
  email: string;
  role: UserRole;
}

export interface ExperimentWithSessions extends Experiment {
  sessions: Session[];
}

export interface SessionWithPhotos extends Session {
  session_photos: SessionPhoto[];
}