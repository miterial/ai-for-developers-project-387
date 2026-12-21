import { Navigate, Route, Routes } from 'react-router';

import CalendarOwnerMeetingTypesPage from './pages/CalendarOwnerMeetingTypesPage';
import CalendarOwnerUpcomingBookingsPage from './pages/CalendarOwnerUpcomingBookingsPage';
import BookingDetailPage from './pages/BookingDetailPage';
import BookingPage from './pages/BookingPage';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/booking" element={<BookingPage />} />
      <Route path="/booking/:meetingTypeId" element={<BookingDetailPage />} />
      <Route path="/admin" element={<CalendarOwnerMeetingTypesPage />} />
      <Route path="/admin/meetings" element={<CalendarOwnerUpcomingBookingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
