import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToSection = (sectionId) => {
    const scroll = () => {
      const element = document.getElementById(sectionId);
      if (!element) return;
      const headerOffset = 96;
      const top = element.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };

    if (location.pathname === "/") {
      scroll();
    } else {
      navigate("/");
      setTimeout(scroll, 120);
    }
  };

  return (
    <footer id="footer" className="bg-slate-900 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-white text-slate-900 flex items-center justify-center font-bold">
                E
              </div>
              <span className="text-lg font-semibold text-white">EduHub</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-400 max-w-md">
              A professional learning management platform for students, teachers, and administrators.
              Manage courses, assignments, communication, and progress in one place.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Platform</h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li><button onClick={() => scrollToSection("features")} className="hover:text-white transition-colors">Features</button></li>
              <li><button onClick={() => scrollToSection("pricing")} className="hover:text-white transition-colors">Pricing</button></li>
              <li><button onClick={() => scrollToSection("faq")} className="hover:text-white transition-colors">FAQ</button></li>
              <li><Link to="/courses" className="hover:text-white transition-colors">Courses</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wide">Account</h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li><Link to="/sign-in" className="hover:text-white transition-colors">Sign in</Link></li>
              <li><Link to="/sign-up" className="hover:text-white transition-colors">Create account</Link></li>
              <li><a href="mailto:support@eduhub.com" className="hover:text-white transition-colors">support@eduhub.com</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-400">
          <p>© {new Date().getFullYear()} EduHub. All rights reserved.</p>
          <p>Built for clear, reliable learning operations.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
