import { createRootRoute, createRouter } from "@tanstack/react-router";

export const router = createRouter({
  routeTree: createRootRoute({ component: () => <h1>EasyBooking</h1> }),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
