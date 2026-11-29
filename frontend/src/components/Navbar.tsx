import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b-2 border-border bg-secondary-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <span className="text-base font-black text-foreground">
            Campus<span className="text-main">Connect</span>
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          {!user && <ThemeToggle />}

          {user ? (
            <Button type="button" variant="neutral" size="sm" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" />
              Peace Out ✌️
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/signin">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/signup">Join</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
