import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { User, WebboardPost, WebboardComment } from '../types/types.ts';
import { UserRole } from '../types/types.ts';
import { getUserDisplayBadge } from '../utils/userUtils.ts';
import { motion, AnimatePresence } from 'framer-motion';

interface HeaderProps {
  currentUser: User | null;
  onLogout: () => void;
  getAuthorDisplayName: (userId: string, fallbackName?: string) => string;
  allWebboardPostsForAdmin: WebboardPost[];
  webboardComments: WebboardComment[];
  users: User[];
}

const menuBackdropVariants = {
  open: { opacity: 1, transition: { duration: 0.15 } },
  closed: { opacity: 0, transition: { duration: 0.15 } },
};

const menuPanelVariants = {
  open: { x: 0, transition: { duration: 0.2, ease: "easeOut" as const } },
  closed: { x: '100%', transition: { duration: 0.2, ease: "easeIn" as const } },
};

const MenuToggle = ({ toggle }: { toggle: () => void }) => (
  <button
    onClick={toggle}
    className="relative w-12 h-12 p-3 flex items-center justify-center rounded-full focus:outline-none hover:bg-primary-light/50 transition-colors"
    aria-label="Open menu"
  >
    <div className="space-y-1.5">
      <span className="block w-6 h-0.5 bg-primary-dark"></span>
      <span className="block w-6 h-0.5 bg-primary-dark"></span>
      <span className="block w-6 h-0.5 bg-primary-dark"></span>
    </div>
  </button>
);

const DesktopGreeting: React.FC<{ currentUser: User }> = ({ currentUser }) => (
  <div className="hidden lg:flex items-center gap-2 font-sans font-medium text-primary-dark whitespace-nowrap">
    <span>สวัสดี, {currentUser.publicDisplayName}!</span>
  </div>
);

const MobileGreeting: React.FC<{ currentUser: User }> = ({ currentUser }) => (
  <div className="font-sans font-medium text-sm py-2 px-3 border-b border-primary-light w-full text-primary-dark text-center bg-primary/5">
    <span>สวัสดี, {currentUser.publicDisplayName}!</span>
  </div>
);

type NavItem = {
  label: string;
  path: string;
  action?: () => void;
  specialStyle?: 'login' | 'logout' | 'special';
};

export const Header: React.FC<HeaderProps> = ({ currentUser, onLogout, allWebboardPostsForAdmin, webboardComments, users }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigate = (path: string) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const getAdminNavLink = (): NavItem[] => {
    if (currentUser?.role === UserRole.Admin) {
      return [{ label: "Admin", path: "/admin" }];
    }
    if (currentUser?.role === UserRole.Writer) {
      return [{ label: "นักเขียน", path: "/admin" }];
    }
    return [];
  };

  const getButtonClass = (item: NavItem, isMobile: boolean = false) => {
    const isActive = location.pathname === '/' ? item.path === '/' : item.path !== '/' && location.pathname.startsWith(item.path);
    const baseClass = `font-sans text-sm font-medium transition-all duration-200 rounded-md relative ${isMobile ? 'px-3 py-1' : 'px-3 py-1.5'}`;

    if (item.specialStyle === 'login') {
      return `${baseClass} text-white bg-primary hover:bg-primary-hover`;
    }
    if (item.specialStyle === 'logout') {
      return `${baseClass} text-accent hover:bg-accent/10`;
    }

    if (isActive) {
      return `${baseClass} text-primary bg-primary/8`;
    }

    return `${baseClass} text-primary-dark hover:text-primary hover:bg-primary/5`;
  };

  const navItems: NavItem[] = currentUser
    ? [
      ...(location.pathname !== '/' ? [{ label: "หน้าแรก", path: "/" }] : []),
      ...getAdminNavLink(),
      { label: "ห้องของฉัน", path: "/my-room/profile" },
      { label: "ประกาศงาน", path: "/find-jobs" },
      { label: "โปรไฟล์ผู้ช่วย", path: "/find-helpers" },
      { label: "บทความ", path: "/blog" },
      { label: "ออกจากระบบ", path: "/login", action: onLogout, specialStyle: 'logout' as const },
    ]
    : [
      ...(location.pathname !== '/' ? [{ label: "หน้าแรก", path: "/" }] : []),
      { label: "เข้าสู่ระบบ", path: "/login", specialStyle: 'login' as const },
      { label: "ลงทะเบียน", path: "/register" },
      { label: "บทความ", path: "/blog" },
    ];

  const renderLinks = (isMobile: boolean) => {
    const itemWrapper = (item: NavItem) => (
      <button
        onClick={() => (item.action ? item.action() : handleNavigate(item.path))}
        className={`${getButtonClass(item, isMobile)} ${isMobile ? 'w-full text-left justify-start' : ''}`}
      >
        {item.label}
      </button>
    );
    return navItems.map(item => <React.Fragment key={item.label}>{itemWrapper(item)}</React.Fragment>);
  };

  return (
    <>
      <header className="main-navbar sticky lg:relative top-0 z-30 w-full bg-transparent text-primary-dark p-3 sm:p-4 lg:p-5">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-x-4 lg:gap-x-6 min-w-0">
            <div className="flex-shrink-0">
              <span onClick={() => handleNavigate('/')} className="cursor-pointer font-sans font-bold text-lg sm:text-xl lg:text-2xl" style={{ color: 'var(--primary-blue)' }}>HAJOBJA.COM</span>
            </div>
            {currentUser && <DesktopGreeting currentUser={currentUser} />}
          </div>
          <div className="flex-grow">
            <nav className="hidden lg:flex items-center flex-nowrap justify-end gap-2">{renderLinks(false)}</nav>
            <div className="lg:hidden flex justify-end"><MenuToggle toggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)} /></div>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" initial="closed" animate="open" exit="closed">
            <motion.div key="backdrop" variants={menuBackdropVariants} className="fixed inset-0 bg-neutral-dark/60 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} aria-hidden="true" />
            <motion.div key="menuPanel" variants={menuPanelVariants} className="fixed top-0 right-0 w-4/5 max-w-xs bg-white shadow-xl z-50 rounded-l-2xl h-full flex flex-col">
              <div className="flex justify-between items-center p-3 border-b border-primary-light flex-shrink-0">
                <h2 className="text-lg font-bold font-sans text-primary">เมนู</h2>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-1 text-primary-dark" aria-label="Close menu">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="flex flex-col flex-1">
                {currentUser && <MobileGreeting currentUser={currentUser} />}
                <div className="px-2 py-2 flex-1">
                  {renderLinks(true)}
                </div>
                <div className="p-3 text-center flex-shrink-0 border-t border-primary-light/30">
                  <p className="text-xs text-neutral-gray font-sans">HAJOBJA.COM</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};