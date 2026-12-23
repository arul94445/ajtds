import { useCallback, useEffect, useState } from 'react';
import { AccessibilityDrawer } from './components/AccessibilityDrawer';
import { AnnouncementsTicker } from './components/AnnouncementsTicker';
import { ChangePasswordCard } from './components/ChangePasswordCard';
import { InfoModals, type InfoModalType } from './components/InfoModals';
import { SignInCard } from './components/SignInCard';
import { TopNavbar, type NavItemKey } from './components/TopNavbar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserDashboard } from './components/user/UserDashboard';
import { DEFAULT_ANNOUNCEMENTS } from './data/schools';
import {
  applyAccessibilitySettings,
  loadAccessibilitySettings,
  saveAccessibilitySettings,
} from './services/accessibility';
import {
  fetchAdminPortalState,
  fetchPublicAnnouncements,
  fetchUserPortalState,
  warmUpLocalPdfStore,
} from './services/cloudSync';
import type {
  AccessibilitySettings,
  AnnouncementItem,
  AuthSession,
  PortalState,
  UserPortalData,
} from './types';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [navKey, setNavKey] = useState<NavItemKey>('home');
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [a11y, setA11y] = useState<AccessibilitySettings>(() => loadAccessibilitySettings());

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(DEFAULT_ANNOUNCEMENTS);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [adminState, setAdminState] = useState<PortalState | null>(null);
  const [userData, setUserData] = useState<UserPortalData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [voluntaryPwdChange, setVoluntaryPwdChange] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Apply and persist accessibility settings
  useEffect(() => {
    applyAccessibilitySettings(a11y);
    saveAccessibilitySettings(a11y);
  }, [a11y]);

  // Warm up IndexedDB PDF store and load live announcements on boot
  useEffect(() => {
    let active = true;
    void (async () => {
      await warmUpLocalPdfStore().catch(() => []);
      const res = await fetchPublicAnnouncements();
      if (active) setAnnouncements(res.announcements);
    })();
    return () => {
      active = false;
    };
  }, []);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const loadRoleData = useCallback(async (activeSession: AuthSession) => {
    setLoadingDashboard(true);
    try {
      await warmUpLocalPdfStore().catch(() => []);
      if (activeSession.role === 'admin') {
        const state = await fetchAdminPortalState(activeSession);
        setAdminState(state);
        setAnnouncements(state.announcements);
      } else {
        const data = await fetchUserPortalState(activeSession);
        setUserData(data);
        setAnnouncements(data.announcements);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load portal data.', 'error');
      setSession(null);
      setAdminState(null);
      setUserData(null);
    } finally {
      setLoadingDashboard(false);
    }
  }, [notify]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    setVoluntaryPwdChange(false);
    void loadRoleData(newSession);
  };

  const handleSignOut = () => {
    setSession(null);
    setAdminState(null);
    setUserData(null);
    setVoluntaryPwdChange(false);
    setNavKey('home');
    void fetchPublicAnnouncements().then((res) => setAnnouncements(res.announcements));
  };

  const handleNavSelect = (key: NavItemKey) => {
    setNavKey(key);
    if (key === 'contact') setInfoModal('contact');
    else if (key === 'help') setInfoModal('help');
    else if (key === 'manual') setInfoModal('manual');
    else setInfoModal(null);
  };

  const closeInfoModal = () => {
    setInfoModal(null);
    setNavKey('home');
  };

  const handlePasswordUpdated = (freshToken?: string) => {
    if (!session) return;
    const wasMandatory = Boolean(session.mustChangePassword);
    const updatedSession: AuthSession = {
      ...session,
      mustChangePassword: false,
      token: freshToken || session.token,
    };
    setSession(updatedSession);
    setVoluntaryPwdChange(false);
    setUserData((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    notify('Password updated successfully.');
    if (wasMandatory) {
      void loadRoleData(updatedSession);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Navy Navigation Bar — strictly 4 items */}
      <TopNavbar activeKey={navKey} onSelect={handleNavSelect} />

      {/* Live Amber Announcements Ticker Bar */}
      <AnnouncementsTicker
        announcements={announcements}
        onViewAll={() => setInfoModal('announcements')}
      />

      {/* Main Content Area — no footer */}
      <main className="pb-24 sm:pb-16">
        {!session && (
          <div className="px-4 pt-5 pb-4 sm:py-14">
            <SignInCard
              onSuccess={handleLoginSuccess}
              onForgotPassword={() => setInfoModal('forgot')}
            />
          </div>
        )}

        {session && session.role === 'user' && (session.mustChangePassword || voluntaryPwdChange) && (
          <div className="px-4 pt-5 pb-4 sm:py-14">
            <ChangePasswordCard
              session={session}
              mandatory={Boolean(session.mustChangePassword)}
              onSuccess={handlePasswordUpdated}
              onCancel={() => setVoluntaryPwdChange(false)}
              onSignOut={handleSignOut}
            />
          </div>
        )}

        {session && loadingDashboard && !(session.role === 'user' && session.mustChangePassword) && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading TDS Portal workspace...
          </div>
        )}

        {session && !loadingDashboard && session.role === 'admin' && adminState && (
          <AdminDashboard
            session={session}
            portalState={adminState}
            onUpdateState={(updater) =>
              setAdminState((prev) => (prev ? updater(prev) : prev))
            }
            onAnnouncementsUpdated={setAnnouncements}
            onSignOut={handleSignOut}
            onNotify={notify}
          />
        )}

        {session &&
          !loadingDashboard &&
          session.role === 'user' &&
          !session.mustChangePassword &&
          !voluntaryPwdChange &&
          userData && (
            <UserDashboard
              session={session}
              data={userData}
              onRequestChangePassword={() => setVoluntaryPwdChange(true)}
              onSignOut={handleSignOut}
              onNotify={notify}
            />
          )}
      </main>

      {/* Info Modals (Contact, Help, User Manual, Forgot Password, View All Announcements) */}
      <InfoModals
        activeModal={infoModal}
        onClose={closeInfoModal}
        announcements={announcements}
      />

      {/* Floating Bottom-Right Accessibility Button + Drawer */}
      <AccessibilityDrawer
        open={a11yOpen}
        onOpenChange={setA11yOpen}
        settings={a11y}
        onChange={setA11y}
      />

      {/* Feedback Toast — lifted above the Accessibility button on mobile */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:max-w-md z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold border text-center transition-all break-words ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-[#0f2a52] text-white border-amber-400/60'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
