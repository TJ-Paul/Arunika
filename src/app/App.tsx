import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { ProfilePage } from '@/features/profile/ProfilePage';
import { CompareProvider } from './CompareContext';
import { LookupsProvider } from './LookupsContext';
import { ProfileProvider } from './ProfileContext';

/** App shell: global providers + route table. New modules add routes here. */
export function App() {
  return (
    <LookupsProvider>
      <ProfileProvider>
        <CompareProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="hospitals" element={<HospitalListPage />} />
                <Route path="hospitals/:id" element={<HospitalDetailPage />} />
                <Route path="doctors" element={<DoctorListPage />} />
                <Route path="doctors/:id" element={<DoctorDetailPage />} />
                <Route path="diagnostics" element={<DiagnosticListPage />} />
                <Route path="diagnostics/:id" element={<DiagnosticDetailPage />} />
                <Route path="availability" element={<AvailabilityPage />} />
                <Route path="compare" element={<ComparePage />} />
                <Route path="book/:doctorId" element={<BookAppointmentPage />} />
                <Route path="appointments" element={<MyAppointmentsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="*" element={<EmptyState message="Page not found." />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CompareProvider>
      </ProfileProvider>
    </LookupsProvider>
  );
}
