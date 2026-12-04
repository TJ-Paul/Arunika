import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { EmptyState } from '@/components/ui';
import { HomePage } from '@/features/HomePage';
import { AvailabilityPage } from '@/features/availability/AvailabilityPage';
import { BookAppointmentPage } from '@/features/appointments/BookAppointmentPage';
import { MyAppointmentsPage } from '@/features/appointments/MyAppointmentsPage';
import { ComparePage } from '@/features/compare/ComparePage';
import { DiagnosticDetailPage } from '@/features/diagnostics/DiagnosticDetailPage';
import { DiagnosticListPage } from '@/features/diagnostics/DiagnosticListPage';
import { DoctorDetailPage } from '@/features/doctors/DoctorDetailPage';
import { DoctorListPage } from '@/features/doctors/DoctorListPage';
import { HospitalDetailPage } from '@/features/hospitals/HospitalDetailPage';
import { HospitalListPage } from '@/features/hospitals/HospitalListPage';
import { NearbyPage } from '@/features/map/NearbyPage';
import { BabyHubPage } from '@/features/maternal/BabyHubPage';
import { ChildPage } from '@/features/maternal/ChildPage';
import { DangerSignsPage } from '@/features/maternal/DangerSignsPage';
import { MaternalHomePage } from '@/features/maternal/MaternalHomePage';
import { PregnancyPage } from '@/features/maternal/PregnancyPage';
import { FamilyMemberPage } from '@/features/family/FamilyMemberPage';
import { FamilyPage } from '@/features/family/FamilyPage';
import { CheckupsPage } from '@/features/health/CheckupsPage';
import { FitnessPage } from '@/features/health/FitnessPage';
import { HealthLayout } from '@/features/health/HealthLayout';
import { DoctorAccessPage } from '@/features/health/DoctorAccessPage';
import { HealthDashboardPage } from '@/features/health/HealthDashboardPage';
import { LifestylePage } from '@/features/health/LifestylePage';
import { MedsPage } from '@/features/health/MedsPage';
import { MindPage } from '@/features/health/MindPage';
import { RecordsPage } from '@/features/health/RecordsPage';
import { SharePage } from '@/features/health/SharePage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TipsPage } from '@/features/health/TipsPage';
import { EmergencyPage } from '@/features/emergency/EmergencyPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { HealthCardPage } from '@/features/profile/HealthCardPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { LanguageProvider, useLanguage } from '@/i18n/LanguageContext';
import { UndoProvider } from '@/components/Undo';
import { CompareProvider } from './CompareContext';
import { LookupsProvider } from './LookupsContext';
import { ProfileProvider, useProfile } from './ProfileContext';

/** App shell: global providers + route table. New modules add routes here. */
export function App() {
  return (
    <LanguageProvider>
      <LookupsProvider>
        <ProfileProvider>
          <CompareProvider>
            <UndoProvider>
            <BrowserRouter>
              <Routes>
                {/* First screen: sign in / create account / continue as guest (full screen). */}
                <Route path="login" element={<LoginPage />} />
                <Route
                  element={
                    <RequireChoice>
                      <Layout />
                    </RequireChoice>
                  }
                >
                  <Route index element={<HomePage />} />
                  <Route path="hospitals" element={<HospitalListPage />} />
                  <Route path="hospitals/:id" element={<HospitalDetailPage />} />
                  <Route path="doctors" element={<DoctorListPage />} />
                  <Route path="doctors/:id" element={<DoctorDetailPage />} />
                  <Route path="diagnostics" element={<DiagnosticListPage />} />
                  <Route path="diagnostics/:id" element={<DiagnosticDetailPage />} />
                  <Route path="availability" element={<AvailabilityPage />} />
                  <Route path="nearby" element={<NearbyPage />} />
                  <Route path="mother" element={<MaternalHomePage />} />
                  <Route path="mother/pregnancy" element={<PregnancyPage />} />
                  <Route path="mother/danger-signs" element={<DangerSignsPage />} />
                  <Route path="mother/child/:id" element={<ChildPage />} />
                  <Route path="baby" element={<BabyHubPage />} />
                  <Route path="baby/:id" element={<ChildPage />} />
                  <Route path="family" element={<FamilyPage />} />
                  <Route path="family/:id" element={<FamilyMemberPage />} />
                  <Route path="compare" element={<ComparePage />} />
                  <Route path="book/:doctorId" element={<BookAppointmentPage />} />
                  <Route path="appointments" element={<MyAppointmentsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="health-card" element={<HealthCardPage />} />
                  <Route path="emergency" element={<EmergencyPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  {/* My Health: one tab per part of the record. */}
                  <Route path="health/fitness" element={<FitnessPage />} />
                  <Route path="health" element={<HealthLayout />}>
                    <Route index element={<HealthDashboardPage />} />
                    <Route path="meds" element={<MedsPage />} />
                    <Route path="checkups" element={<CheckupsPage />} />
                    <Route path="records" element={<RecordsPage />} />
                    <Route path="lifestyle" element={<LifestylePage />} />
                    <Route path="mind" element={<MindPage />} />
                    <Route path="tips" element={<TipsPage />} />
                  </Route>
                  <Route path="health/share" element={<SharePage />} />
                  <Route path="doctor" element={<DoctorAccessPage />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </BrowserRouter>
            </UndoProvider>
          </CompareProvider>
        </ProfileProvider>
      </LookupsProvider>
    </LanguageProvider>
  );
}

/**
 * The app opens on the welcome screen: until someone signs in, creates an
 * account or chooses "continue as guest", every page redirects there.
 */
function RequireChoice({ children }: { children: ReactNode }) {
  const { profile, doctor, guest, ready } = useProfile();
  if (!ready) return null;
  if (!profile && !doctor && !guest) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** Fallback for unknown routes, shown in the current UI language. */
function NotFound() {
  const { t } = useLanguage();
  return <EmptyState message={t('personal.notFound')} />;
}
