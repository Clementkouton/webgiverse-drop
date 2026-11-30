"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  IconLayoutDashboard,
  IconDownload,
  IconPhoto,
  IconHistory,
  IconSettings,
  IconSun,
  IconMoon,
  IconLogout,
  IconMenu,
  IconX,
  IconChevronDown,
  IconArrowLeft,
} from "@tabler/icons-react";
import { TablerIcon } from "@/components/ui/icons";
import { IMAGE_TOOLS, TOOL_CATEGORIES, type ToolCategory } from "@/lib/tools";
import { useBatchStore } from "@/lib/batch-store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { SessionPayload } from "@/lib/auth";

const CATEGORY_ICONS: Record<ToolCategory, string> = {
  optimiser: "IconArrowsMinimize",
  creer: "IconPhotoEdit",
  modifier: "IconCrop",
  convertir: "IconFileDescription",
  securite: "IconEraser",
};

function SidebarNavLink({
  href,
  icon,
  label,
  pathname,
  exact,
  badge,
  onNavigate,
}: {
  href: string;
  icon: string;
  label: string;
  pathname: string;
  exact?: boolean;
  badge?: number;
  onNavigate: () => void;
}) {
  const active = exact ? pathname === href : pathname.startsWith(href);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      <TablerIcon name={icon} size={18} />
      <span className="flex-1">{label}</span>
      {badge ? (
        <span className="rounded-full bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-bold text-white">{badge}</span>
      ) : null}
    </Link>
  );
}

export function DashboardShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imagesOpen, setImagesOpen] = useState(
    pathname.startsWith("/dashboard/images")
  );
  const tasks = useBatchStore((s) => s.tasks);
  const activeTasks = tasks.filter((t) => t.status === "processing" || t.status === "pending").length;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Déconnecté. À bientôt !");
    router.push("/");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-sidebar-border px-4">
        <Link href="/" className="flex items-center" aria-label="Webgiverse Drop — Accueil">
          <Image src="/logo.png" alt="Webgiverse Drop" width={180} height={50} className="dark:hidden" style={{ width: 180, height: 50 }} />
          <Image src="/logo-dark.png" alt="Webgiverse Drop" width={180} height={50} className="hidden dark:block" style={{ width: 180, height: 50 }} />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navigation du dashboard">
        <SidebarNavLink href="/dashboard" icon="IconLayoutDashboard" label="Vue d'ensemble" pathname={pathname} exact badge={activeTasks || undefined} onNavigate={() => setMobileOpen(false)} />

        <SidebarNavLink href="/dashboard/video" icon="IconDownload" label="Téléchargeur Vidéo & Audio" pathname={pathname} onNavigate={() => setMobileOpen(false)} />

        {/* Suite Édition d'Images avec sous-catégories */}
        <button
          onClick={() => setImagesOpen((v) => !v)}
          className={cn(
            "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith("/dashboard/images")
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}
          aria-expanded={imagesOpen}
        >
          <TablerIcon name="IconPhoto" size={18} />
          <span className="flex-1 text-left">Suite Édition d&apos;Images</span>
          <IconChevronDown size={14} className={cn("transition-transform", imagesOpen && "rotate-180")} />
        </button>

        {imagesOpen && (
          <div className="ml-3 space-y-0.5 border-l border-sidebar-border pl-3">
            {TOOL_CATEGORIES.map((cat) => (
              <div key={cat.id} className="pt-1.5">
                <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
                  {cat.label}
                </div>
                {IMAGE_TOOLS.filter((t) => t.category === cat.id).map((tool) => {
                  const href = `/dashboard/images/${tool.slug}`;
                  const active = pathname === href;
                  return (
                    <Link
                      key={tool.slug}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
                        active
                          ? "font-semibold text-sidebar-accent-foreground bg-sidebar-accent"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <TablerIcon name={CATEGORY_ICONS[tool.category]} size={14} />
                      {tool.name.replace(" IMAGE", "").replace("l'image", "").replace("photos", "")}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        <SidebarNavLink href="/dashboard/history" icon="IconHistory" label="Historique & Fichiers" pathname={pathname} onNavigate={() => setMobileOpen(false)} />
        <SidebarNavLink href="/dashboard/settings" icon="IconSettings" label="Paramètres & Licence" pathname={pathname} onNavigate={() => setMobileOpen(false)} />

        {session.role === "ADMIN" && (
          <SidebarNavLink href="/dashboard/admin" icon="IconShieldCheck" label="Administration" pathname={pathname} onNavigate={() => setMobileOpen(false)} />
        )}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Plan</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                session.plan === "FREE"
                  ? "bg-secondary text-foreground"
                  : "bg-[#1D4ED8] text-white"
              )}
            >
              {session.plan}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {session.plan === "FREE"
              ? "Passez au Pro pour 100 vidéos/jour, 4K et lots de 30 images."
              : session.plan === "PRO"
                ? "Pro actif : 100 vidéos/jour, 4K, lots de 30 images."
                : "Agence actif : volume industriel, API incluse."}
          </p>
          {session.plan === "FREE" && (
            <Button asChild size="sm" className="mt-3 w-full h-8 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white">
              <Link href="/dashboard/settings">Activer une licence</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-sidebar-border bg-sidebar sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-sidebar border-r border-sidebar-border shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Zone principale */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-40 h-16 border-b border-border bg-background/95 flex items-center gap-3 px-4 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => setMobileOpen(true)}
          >
            <IconMenu size={20} />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Retour au site public" onClick={() => router.push("/")}>
            <IconArrowLeft size={18} />
          </Button>

          <div className="flex-1" />

          <Button
            variant="ghost"
            size="icon"
            aria-label="Basculer le thème"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-1.5 hover:bg-secondary transition-colors">
                <span className="flex size-7 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white">
                  {session.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden sm:block text-sm font-semibold">{session.name}</span>
                <IconChevronDown size={14} className="text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="text-sm font-semibold">{session.name}</div>
                <div className="text-xs font-normal text-muted-foreground">{session.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/history">
                  <IconHistory size={15} /> Historique
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">
                  <IconSettings size={15} /> Paramètres &amp; licence
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} variant="destructive">
                <IconLogout size={15} /> Déconnexion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
