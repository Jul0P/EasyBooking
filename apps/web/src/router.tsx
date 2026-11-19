import { useMutation } from "@tanstack/react-query";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { currentUser, logOut } from "./features/auth/api";
import { LoginPage } from "./features/auth/login-page";
import { RegistrationPage } from "./features/auth/registration-page";

const rootRoute = createRootRoute({
  component: () => (
    <>
      <header className="border-b border-slate-200 bg-white px-6 py-5 font-semibold text-slate-900">
        EasyBooking
      </header>
      <Outlet />
    </>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/inscription" });
  },
});

const registrationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/inscription",
  component: RegistrationPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/connexion",
  component: LoginPage,
});

const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "authenticated",
  beforeLoad: async () => {
    const user = await currentUser();
    if (!user) throw redirect({ to: "/connexion", replace: true });
    return { user };
  },
  component: AuthenticatedLayout,
});

const navigationLink =
  "rounded-lg px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 aria-[current=page]:bg-indigo-100 aria-[current=page]:text-indigo-900";

function AuthenticatedLayout() {
  const { user } = authenticatedRoute.useRouteContext();
  const navigate = useNavigate();
  const logout = useMutation({
    mutationFn: logOut,
    onSuccess: async () => {
      await navigate({ to: "/connexion", replace: true });
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <nav
          aria-label="Navigation principale"
          className="flex flex-wrap gap-1"
        >
          <Link to="/chambres" className={navigationLink}>
            Chambres
          </Link>
        </nav>
        <p className="text-sm text-slate-600">
          Connecté en tant que {user.username}
        </p>
        <button
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-60"
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {logout.isPending ? "Déconnexion en cours…" : "Se déconnecter"}
        </button>
      </div>
      {logout.error && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {logout.error.message}
        </p>
      )}
      <Outlet />
    </main>
  );
}

const roomsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: "/chambres",
  component: () => <h1 className="text-3xl font-semibold">Chambres</h1>,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    indexRoute,
    registrationRoute,
    loginRoute,
    authenticatedRoute.addChildren([roomsRoute]),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
