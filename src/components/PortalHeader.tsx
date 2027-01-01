import { Link, useLocation } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PLATFORM_NAME, PLATFORM_NAME_HI } from '../config/platform';
import { useAuth } from '../context/AuthContext';

interface PortalHeaderProps {
  onReplayIntro?: () => void;
}

export function PortalHeader({ onReplayIntro }: PortalHeaderProps) {
  const location = useLocation();
  const { user, isSuperAdmin, signOutUser } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="no-print sticky top-0 z-40 backdrop-blur-md bg-[#FFFDF9]/85 border-b border-[#EADFCF]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
        >
          <BrandLogo size="sm" />
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[19px] font-bold tracking-tight text-[#0C4A6E] group-hover:text-[#075985] transition-colors">
              {PLATFORM_NAME}
            </span>
            <span className="hidden sm:inline text-[#EADFCF] font-normal">|</span>
            <span className="hidden sm:inline text-sm font-devanagari font-semibold text-[#EA580C]">
              {PLATFORM_NAME_HI}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#334155]"
        >
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/')
                ? 'border-[#EA580C] text-[#0C4A6E] font-semibold'
                : 'border-transparent hover:text-[#0C4A6E]'
            }`}
          >
            Verify Registry
          </Link>
          <Link
            to="/admin"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/admin')
                ? 'border-[#EA580C] text-[#0C4A6E] font-semibold'
                : 'border-transparent hover:text-[#0C4A6E]'
            }`}
          >
            Pharmacy Admin
          </Link>
          <Link
            to="/super-admin"
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive('/super-admin')
                ? 'border-[#EA580C] text-[#0C4A6E] font-semibold'
                : 'border-transparent hover:text-[#0C4A6E]'
            }`}
          >
            Super-Admin
          </Link>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              title="Replay Portal Intro"
              aria-label="Replay Portal Intro"
              className="hidden sm:inline-flex items-center justify-center p-2 text-[#64748B] hover:text-[#EA580C] hover:bg-[#FFF7ED] rounded-md border border-transparent hover:border-[#FED7AA] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
          {user ? (
            <>
              <span className="hidden lg:inline text-xs font-mono text-[#64748B] max-w-[175px] truncate">
                {user.email}
                {isSuperAdmin ? ' (SA)' : ''}
              </span>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#0C4A6E] bg-[#FFFDF9] border border-[#EADFCF] rounded-md hover:border-[#0284C7] hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/admin"
              className="px-4 py-2 text-xs font-semibold bg-[#EA580C] text-white rounded-md shadow-xs hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0"
            >
              Owner Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
