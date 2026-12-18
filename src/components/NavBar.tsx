'use client';

import { auth } from '@/firebase/firebaseconfig';
import {
  browserSessionPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { FiLogOut } from 'react-icons/fi';

function NavBar() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAvatarFailed(false);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      await auth.setPersistence(browserSessionPersistence);
      await signInWithPopup(auth, provider);
      router.push('/projects');
    } catch (error) {
      console.error('Error signing in with Google:', error);
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const initials =
    user?.displayName
      ?.split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    'U';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-obsidian/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href={user ? '/projects' : '/'}
            className="flex items-center gap-2.5 rounded text-txt focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded border border-line-strong bg-elevated text-[11px] font-semibold tracking-tight text-txt">
              TeX
            </span>
            <span className="text-[15px] font-semibold tracking-tight">
              TeXpert
            </span>
          </Link>

          {pathname === '/' && !user && (
            <nav className="hidden items-center gap-6 text-[13.5px] font-medium text-txt-muted md:flex">
              <a href="#workbench" className="transition-colors hover:text-txt">
                Workbench
              </a>
              <a href="#templates" className="transition-colors hover:text-txt">
                Templates
              </a>
              <a href="#compiler" className="transition-colors hover:text-txt">
                Compiler
              </a>
              <a href="#faq" className="transition-colors hover:text-txt">
                FAQ
              </a>
            </nav>
          )}

          {user && pathname !== '/projects' && (
            <nav className="hidden items-center gap-6 text-[13.5px] font-medium text-txt-muted sm:flex">
              <Link href="/projects" className="transition-colors hover:text-txt">
                Projects
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {!authReady ? (
            <div className="h-8 w-24 animate-pulse rounded bg-elevated" />
          ) : user ? (
            <div className="flex items-center gap-2.5">
              {pathname === '/' && (
                <Link
                  href="/projects"
                  className="hidden rounded border border-line-strong bg-elevated px-3 py-1.5 text-[13px] font-medium text-txt transition-colors hover:border-txt-subtle sm:inline-flex"
                >
                  Open projects
                </Link>
              )}

              <div className="flex items-center gap-2 rounded border border-line bg-panel px-2.5 py-1">
                {user.photoURL && !avatarFailed ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account avatar'}
                    onError={() => setAvatarFailed(true)}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-white">
                    {initials}
                  </span>
                )}
                <span className="hidden max-w-[190px] truncate text-[12.5px] font-medium text-txt-muted sm:inline">
                  {user.email}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded border border-line bg-panel px-2.5 py-1.5 text-[12.5px] font-medium text-txt-muted transition-colors hover:border-line-strong hover:text-txt"
              >
                <FiLogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={signingIn}
              className="inline-flex items-center gap-2 rounded bg-brand px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              <GoogleMark className="h-3.5 w-3.5 rounded-full bg-white p-0.5" />
              <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function GoogleMark({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.5 7.4l3.2 2.3C7.5 7.8 9.6 6.4 12 6.4c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4c-3.7 0-6.9 2.1-8.5 5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.6c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.8.9-3.3.9-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.6 3.1 4.8 5.2 8.6 5.2z"
      />
      <path
        fill="#4285F4"
        d="M21.2 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 3-4 3-7.4z"
      />
    </svg>
  );
}

export default NavBar;
