import React from 'react';
import RoleNavbar from './RoleNavbar';

const Layout = ({ children, showNavbar = true }) => {
  return (
    <div className="min-h-screen w-full bg-slate-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:text-slate-900 focus:px-4 focus:py-2 focus:rounded-md focus:shadow focus:ring-2 focus:ring-slate-400"
      >
        Skip to content
      </a>
      {showNavbar && <RoleNavbar />}
      <main id="main-content" tabIndex={-1} className={showNavbar ? 'pt-16 outline-none' : 'outline-none'}>
        {children}
      </main>
    </div>
  );
};

export default Layout;

