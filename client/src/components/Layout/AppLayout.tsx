import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import NotificationToast from './NotificationToast';

/**
 * Root layout wrapper.
 * Uses h-dvh (dynamic viewport height) instead of h-screen so the layout
 * does not overflow on mobile browsers where the address bar eats space.
 */
export default function AppLayout() {
  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 dark:bg-slate-900">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6" id="main-content">
          <Outlet />
        </main>
      </div>
      <NotificationToast />
    </div>
  );
}
