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
import { ChildPage } from '@/features/maternal/ChildPage';
import { DangerSignsPage } from '@/features/maternal/DangerSignsPage';
import { MaternalHomePage } from '@/features/maternal/MaternalHomePage';
import { PregnancyPage } from '@/features/maternal/PregnancyPage';
import { CheckupsPage } from '@/features/health/CheckupsPage';
import { DoctorAccessPage } from '@/features/health/DoctorAccessPage';
import { HealthDashboardPage } from '@/features/health/HealthDashboardPage';
import { LifestylePage } from '@/features/health/LifestylePage';
import { MedsPage } from '@/features/health/MedsPage';
import { MindPage } from '@/features/health/MindPage';
import { RecordsPage } from '@/features/health/RecordsPage';
import { SharePage } from '@/features/health/SharePage';
import { TipsPage } from '@/features/health/TipsPage';
import { EmergencyPage } from '@/features/emergency/EmergencyPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { HealthCardPage } from '@/features/profile/HealthCardPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { LanguageProvider, useLanguage } from '@/i18n/LanguageContext';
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
                  <Route path="compare" element={<ComparePage />} />
                  <Route path="book/:doctorId" element={<BookAppointmentPage />} />
                  <Route path="appointments" element={<MyAppointmentsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="health-card" element={<HealthCardPage />} />
                  <Route path="emergency" element={<EmergencyPage />} />
                  <Route path="health" element={<HealthDashboardPage />} />
                  <Route path="health/records" element={<RecordsPage />} />
                  <Route path="health/checkups" element={<CheckupsPage />} />
                  <Route path="health/meds" element={<MedsPage />} />
                  <Route path="health/lifestyle" element={<LifestylePage />} />
                  <Route path="health/mind" element={<MindPage />} />
                  <Route path="health/tips" element={<TipsPage />} />
                  <Route path="health/share" element={<SharePage />} />
                  <Route path="doctor" element={<DoctorAccessPage />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </BrowserRouter>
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
