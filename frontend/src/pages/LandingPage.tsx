import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  EyeOff,
  Heart,
  Lock,
  MessageCircle,
  Search,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api, type RegistrationStatusResponse } from '../lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const SAMPLE_POSTS = [
  {
    tag: 'Crush',
    tagColor: 'bg-rose-300 text-black dark:bg-rose-500/25 dark:text-rose-300',
    alias: 'Anon · Bhimtal',
    time: '9m',
    text: "i have a crush on someone from btech, don't know her name yet but i really liked her hair and vibe near the library today 👀",
    likes: 84,
    comments: 21,
  },
  {
    tag: 'Hackathon',
    tagColor: 'bg-sky-300 text-black dark:bg-sky-500/25 dark:text-sky-300',
    alias: 'Anon · Dehradun',
    time: '24m',
    text: 'need 1 backend + 1 UI person for this weekend’s hackathon, we already have the idea & deck ready—dm if free',
    likes: 31,
    comments: 11,
  },
  {
    tag: 'Class & Prof',
    tagColor: 'bg-amber-300 text-black dark:bg-amber-500/25 dark:text-amber-300',
    alias: 'Anon · Haldwani',
    time: '52m',
    text: 'bro how strict is OS lab viva actually?? someone tell me before tomorrow morning pls 😭',
    likes: 47,
    comments: 19,
  },
  {
    tag: 'Hangout',
    tagColor: 'bg-emerald-300 text-black dark:bg-emerald-500/25 dark:text-emerald-300',
    alias: 'Anon · Bhimtal',
    time: '1h',
    text: 'anyone down for chai + badminton at the court around 5:30? bored in hostel rn',
    likes: 18,
    comments: 7,
  },
];

const HOW_IT_WORKS = [
  {
    icon: ShieldCheck,
    accent: 'bg-emerald-300 text-black',
    title: 'College-verified only',
    desc: 'Every account is verified with a real campus email—no outsiders, no bots.',
  },
  {
    icon: EyeOff,
    accent: 'bg-[#ffdc58] text-black',
    title: 'Post without a name',
    desc: 'Share confessions, faculty takes, or event hype while your identity stays hidden.',
  },
  {
    icon: UserPlus,
    accent: 'bg-sky-300 text-black',
    title: 'Anon DM until friends',
    desc: 'Chat privately with anyone anonymously; reveal handles only when both sides agree.',
  },
];

export function LandingPage() {
  const { user, isLoading } = useAuth();
  const [regStatus, setRegStatus] = useState<RegistrationStatusResponse | null>(null);

  useEffect(() => {
    api.getRegistrationStatus().then(setRegStatus).catch(() => { });
  }, []);

  if (!isLoading && user) {
    return <Navigate to={user.is_onboarded ? '/home' : '/onboarding'} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-12 sm:px-6 lg:pt-18">
        {/* Hero */}
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-base border-2 border-border bg-secondary-background px-3 py-1.5 text-xs font-bold shadow-shadow-sm">
              <span>Daily New User Limit:</span>
              {regStatus && (
                <span className="rounded-base border-2 border-border bg-emerald-300 px-2 py-0.5 text-[11px] font-black text-black">
                  {regStatus.remaining_spots} spots left
                </span>
              )}
            </div>

            <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
              Speak freely.{' '}
              <span className="mt-1 inline-block rounded-base border-2 border-border bg-main px-2.5 py-0.5 text-main-foreground shadow-shadow">
                Stay anonymous.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base font-medium leading-relaxed text-muted-foreground sm:text-lg">
              Your unfiltered campus space—post crushes, honest class takes, hackathon squads, and anonymous DMs without risking your name.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild size="lg">
                <Link to="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="neutral" size="lg">
                <Link to="/signin">Sign in</Link>
              </Button>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-5 border-t-2 border-border/20 pt-5 text-xs font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-main" />
                Anon Posts &amp; Comments
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-main" />
                Anon DMs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-main" />
                Search by ID or Handle
              </span>
            </div>
          </motion.div>

          {/* Sample Posts */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            {SAMPLE_POSTS.map((post, idx) => (
              <motion.div
                key={post.tag}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 + idx * 0.07 }}
                whileHover={{ x: -2, y: -2, transition: { duration: 0.15 } }}
              >
                <Card className="flex h-full flex-col justify-between p-4">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-base border-2 border-border px-2.5 py-0.5 text-[11px] font-bold',
                          post.tagColor
                        )}
                      >
                        {post.tag}
                      </span>
                      <span className="text-[11px] font-bold text-muted-foreground">{post.time}</span>
                    </div>
                    <p className="text-sm font-medium leading-snug text-foreground">{post.text}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t-2 border-border/15 pt-2.5 text-xs font-bold text-muted-foreground">
                    <span>{post.alias}</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" />
                        {post.likes}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" />
                        {post.comments}
                      </span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* How Anonymity Works */}
        <section className="mt-20">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-black tracking-tight">
              How it stays uncompromised
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {HOW_IT_WORKS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: idx * 0.07 }}
                >
                  <Card className="h-full p-5">
                    <div
                      className={cn(
                        'mb-3 inline-flex h-10 w-10 items-center justify-center rounded-base border-2 border-border shadow-shadow-sm',
                        item.accent
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-extrabold">{item.title}</h3>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-border bg-secondary-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs font-bold text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-foreground">
            <span>CampusConnect</span>
            <span className="text-muted-foreground">·</span>
            <span className="font-medium text-muted-foreground">The Unfiltered Side of Campus.</span>
          </div>

          <div className="flex items-center gap-5">
            <Link to="/signin" className="transition hover:text-foreground">
              Sign in
            </Link>
            <Link to="/signup" className="transition hover:text-foreground">
              Join
            </Link>
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
