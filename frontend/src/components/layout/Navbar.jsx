import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Pill,
  Search,
  ShoppingCart,
  LogIn,
  LogOut,
  LayoutDashboard,
  Home,
  HeartPulse,
  Info,
  LayoutGrid,
  Menu,
  Store,
  Sun,
  Moon,
  UserRound,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { AuthModal } from "./AuthModal";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const NAV_LINKS = [
  { to: "/shop", label: "Shop", mobileLabel: "Tienda", icon: Store },
  { to: "/categories", label: "Categories", mobileLabel: "Categorías", icon: LayoutGrid },
  { to: "/wellness", label: "Wellness hub", mobileLabel: "Bienestar", icon: HeartPulse },
  { to: "/about", label: "About us", mobileLabel: "Sobre nosotros", icon: Info },
];

// Roles del backend que pueden entrar al panel
const STAFF_ROLES = ["admin", "empleado"];
const THEME_KEY = "theme";

const getInitials = (user) =>
  (user?.nombre || user?.correo || "?")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const getInitialDark = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved === "dark";
  } catch {
    // localStorage no disponible
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const linkClass = ({ isActive }) =>
  cn(
    "text-[15px] font-semibold transition-colors",
    isActive
      ? "text-brand-primary"
      : "text-brand-muted-foreground hover:text-brand-foreground",
  );

const outlineBtn = cn(
  "flex items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors",
  "border-brand-border bg-brand-card text-brand-muted-foreground",
  "hover:bg-brand-muted hover:text-brand-foreground",
);

const mobileItem = ({ isActive = false } = {}) =>
  cn(
    "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-ring",
    isActive
      ? "bg-brand-accent text-brand-accent-foreground"
      : "text-brand-foreground hover:bg-brand-muted",
  );

// Menú de usuario estilo Microsoft: avatar que abre una tarjeta
function UserMenu({ user, isStaff, onLogout }) {
  const [openPath, setOpenPath] = useState(null);
  const ref = useRef(null);
  const { pathname } = useLocation();

  const open = openPath === pathname;
  const setOpen = (value) => {
    const next = typeof value === "function" ? value(open) : value;
    setOpenPath(next ? pathname : null);
  };

  // Cerrar con clic fuera o con Escape
  useEffect(() => {
    if (!open) return;

    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpenPath(null);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpenPath(null);
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menú de usuario"
        title={user.nombre || user.correo}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-accent text-sm font-bold text-brand-accent-foreground transition-colors hover:border-brand-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-primary"
      >
        {getInitials(user)}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-1/2 top-full z-50 mt-3 w-[400px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md border border-brand-border bg-brand-card p-5 shadow-xl"
        >
          {/* Fila superior: marca a la izquierda, cerrar sesión a la derecha */}
          <div className="mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-brand-foreground">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-brand-primary text-brand-primary-foreground">
                <Pill className="h-3 w-3 -rotate-45" />
              </span>
              PharmaSphere
            </span>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="text-sm text-brand-foreground transition-colors hover:text-brand-primary hover:underline"
            >
              Cerrar sesión
            </button>
          </div>

          <div className="flex items-center gap-5">
            <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-brand-muted text-brand-muted-foreground">
              <UserRound className="h-11 w-11" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-bold text-brand-foreground">
                {user.nombre || "Mi cuenta"}
              </p>
              <p className="mt-1 truncate text-sm text-brand-foreground">
                {user.correo}
              </p>

              <Link
                to={isStaff ? "/admin" : "/mi-perfil"}
                role="menuitem"
                className="mt-1 inline-block text-sm text-brand-primary underline underline-offset-2 hover:opacity-80"
              >
                {isStaff ? "Panel de administración" : "Ver cuenta"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { count: cartCount } = useCart();
  const navigate = useNavigate();
  const { key: locationKey } = useLocation();

  const [showModal, setShowModal] = useState(false);
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(getInitialDark);
  const [mobilePanel, setMobilePanel] = useState(null);
  const mobileTriggerRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const searchTriggerRef = useRef(null);
  const searchPanelRef = useRef(null);
  const searchInputRef = useRef(null);

  const isStaff = STAFF_ROLES.includes(user?.rol);
  const activePanel = mobilePanel?.key === locationKey ? mobilePanel.name : null;
  const mobileOpen = activePanel === "navigation";
  const mobileSearchOpen = activePanel === "search";
  const closeMobilePanel = () => setMobilePanel(null);
  const toggleMobilePanel = (name) =>
    setMobilePanel(activePanel === name ? null : { name, key: locationKey });

  useEffect(() => {
    if (!activePanel) return;

    const isSearch = activePanel === "search";
    const trigger = isSearch ? searchTriggerRef.current : mobileTriggerRef.current;
    const panel = isSearch ? searchPanelRef.current : mobileMenuRef.current;

    const handlePointerDown = ({ target }) => {
      if (!trigger?.contains(target) && !panel?.contains(target)) setMobilePanel(null);
    };
    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      setMobilePanel(null);
      trigger?.focus();
    };

    const desktop = window.matchMedia("(min-width: 80rem)");
    const handleBreakpoint = ({ matches }) => {
      if (matches) setMobilePanel(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    desktop.addEventListener("change", handleBreakpoint);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
      desktop.removeEventListener("change", handleBreakpoint);
    };
  }, [activePanel]);

  // El modo oscuro vive solo mientras en este componente
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {
      // localStorage no disponible: el tema solo vive en esta sesión
    }
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (mobileSearchOpen) searchTriggerRef.current?.focus();
    closeMobilePanel();
    navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  // Siempre se entra como cliente. Admin y empleado pasan directo al panel.
  const handleAuthSuccess = (loggedUser) => {
    if (STAFF_ROLES.includes(loggedUser?.rol)) navigate("/admin");
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const searchForm = (mobile = false) => (
    <form onSubmit={handleSearch} role="search" className="flex w-full gap-2">
      <div className="relative min-w-0 flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-muted-foreground" />
        <input
          ref={mobile ? searchInputRef : undefined}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mobile ? "Buscar productos" : "Search medicines, vitamins, wellness..."}
          aria-label="Buscar productos"
          className={cn(
            "w-full min-w-0 rounded-lg border border-brand-border bg-brand-card pl-10 pr-3",
            "text-brand-foreground placeholder:text-brand-muted-foreground",
            "transition-colors hover:border-brand-primary focus:border-brand-primary focus:outline-none",
            mobile ? "h-11 text-base" : "h-10 text-sm",
          )}
        />
      </div>
      {mobile && (
        <button type="submit" className="h-11 shrink-0 rounded-lg bg-brand-accent px-3 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-primary/15 focus-visible:outline-2 focus-visible:outline-brand-ring">
          Buscar
        </button>
      )}
    </form>
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-brand-border bg-brand-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-2 px-4 max-[359px]:px-3 sm:gap-6 sm:px-6 lg:px-10 xl:h-[88px] 2xl:px-16">
          {/* Logo */}
          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-3 xl:shrink-0">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-brand-primary-foreground max-[359px]:size-9 xl:size-11">
              <Pill className="h-5 w-5 -rotate-45" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base font-bold text-brand-foreground max-[359px]:text-sm">
                Pharma<span className="text-brand-primary">Sphere</span>
              </span>
              <span className="hidden text-[10px] font-semibold tracking-[0.2em] text-brand-muted-foreground sm:block">
                PHARMACY INTELLIGENCE
              </span>
            </span>
          </Link>

          <nav
            className="hidden items-center gap-7 xl:flex"
            aria-label="Principal"
          >
            {NAV_LINKS.map(({ to, label }) => (
              <NavLink key={to} to={to} className={linkClass}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto hidden max-w-[480px] flex-1 xl:block">
            {searchForm()}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2 max-[359px]:gap-1 sm:gap-2.5 xl:ml-0">
            <div className="hidden items-center gap-2.5 xl:flex">
              {loading ? (
                <div className="h-10 w-10 animate-pulse rounded-full bg-brand-muted" />
              ) : user ? (
                <UserMenu
                  user={user}
                  isStaff={isStaff}
                  onLogout={handleLogout}
                />
              ) : (
                <button
                  onClick={() => setShowModal(true)}
                  className={cn(outlineBtn, "h-10 px-4")}
                >
                  <LogIn className="h-4 w-4" />
                  Iniciar sesión
                </button>
              )}
            </div>

            <button
              ref={searchTriggerRef}
              type="button"
              aria-label={mobileSearchOpen ? "Cerrar buscador" : "Abrir buscador"}
              aria-expanded={mobileSearchOpen}
              aria-controls="mobile-search"
              onClick={() => {
                if (mobileSearchOpen) {
                  closeMobilePanel();
                  return;
                }
                flushSync(() => toggleMobilePanel("search"));
                searchInputRef.current?.focus();
              }}
              className={cn(
                outlineBtn,
                "h-11 w-11 shrink-0 focus-visible:outline-2 focus-visible:outline-brand-ring max-[359px]:w-9 xl:hidden",
                mobileSearchOpen && "border-brand-primary bg-brand-accent text-brand-accent-foreground",
              )}
            >
              {mobileSearchOpen ? <X aria-hidden="true" className="size-5" /> : <Search aria-hidden="true" className="size-5" />}
            </button>

            <button
              onClick={() => setDark((d) => !d)}
              title={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-label={
                dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
              }
              className={cn(outlineBtn, "h-11 w-11 shrink-0 max-[359px]:w-9 xl:h-10 xl:w-10")}
            >
              {dark ? (
                <Sun className="h-[18px] w-[18px]" />
              ) : (
                <Moon className="h-[18px] w-[18px]" />
              )}
            </button>

            <Link
              to="/cart"
              aria-label={`Carrito, ${cartCount} productos`}
              className="relative hidden rounded-lg p-2 text-brand-foreground transition-colors hover:text-brand-primary xl:block"
            >
              <ShoppingCart className="h-6 w-6" />
              <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-brand-primary-foreground">
                {cartCount}
              </span>
            </Link>

            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => toggleMobilePanel("navigation")}
              aria-label={mobileOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              className={cn(outlineBtn, "h-11 w-11 shrink-0 focus-visible:outline-2 focus-visible:outline-brand-ring max-[359px]:w-9 xl:hidden")}
            >
              {mobileOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <nav
          ref={mobileMenuRef}
          id="mobile-navigation"
          aria-label="Navegación móvil"
          hidden={!mobileOpen}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-brand-border bg-brand-card px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg sm:right-6 sm:left-auto sm:w-80 sm:rounded-b-xl sm:border-x xl:hidden"
        >
          <NavLink to="/" end onClick={closeMobilePanel} className={mobileItem}>
            <Home aria-hidden="true" className="h-[18px] w-[18px]" />
            Inicio
          </NavLink>

          {NAV_LINKS.map(({ to, mobileLabel, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={closeMobilePanel} className={mobileItem}>
              <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              {mobileLabel}
            </NavLink>
          ))}

          <div className="mt-2 border-t border-brand-border pt-2">
            <NavLink to="/cart" onClick={closeMobilePanel} className={mobileItem}>
              <ShoppingCart aria-hidden="true" className="h-[18px] w-[18px]" />
              Carrito
              {cartCount > 0 && (
                <span className="ml-auto rounded-full bg-brand-primary px-2 py-0.5 text-xs text-brand-primary-foreground">
                  {cartCount}
                </span>
              )}
            </NavLink>

            {user?.rol === "cliente" && (
              <NavLink to="/mi-perfil" onClick={closeMobilePanel} className={mobileItem}>
                <UserRound aria-hidden="true" className="h-[18px] w-[18px]" />
                Mi perfil
              </NavLink>
            )}

            {isStaff && (
              <NavLink to="/admin" onClick={closeMobilePanel} className={mobileItem}>
                <LayoutDashboard aria-hidden="true" className="h-[18px] w-[18px]" />
                Panel de administración
              </NavLink>
            )}

            {!loading && (
              <button
                type="button"
                onClick={() => {
                  closeMobilePanel();
                  if (user) handleLogout();
                  else setShowModal(true);
                }}
                className={mobileItem()}
              >
                {user ? <LogOut aria-hidden="true" className="h-[18px] w-[18px]" /> : <LogIn aria-hidden="true" className="h-[18px] w-[18px]" />}
                {user ? "Cerrar sesión" : "Iniciar sesión"}
              </button>
            )}
          </div>
        </nav>

        <div
          ref={searchPanelRef}
          id="mobile-search"
          hidden={!mobileSearchOpen}
          className="px-4 pb-3 sm:px-6 lg:px-10 xl:hidden"
        >
          {searchForm(true)}
        </div>
      </header>

      {showModal && (
        <AuthModal
          onClose={() => setShowModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  );
}
