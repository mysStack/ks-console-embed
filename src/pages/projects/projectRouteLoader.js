// Cache only executable route code, never project data or permissions. The
// layout can start its chunk and existing scope reads at the same time.
export function createProjectRouteLoader(importRoutes, renderRoutes) {
  let routeModule
  return () => {
    if (!routeModule) {
      routeModule = importRoutes().then(({ default: routes }) => ({
        default: function ProjectRouteContent() {
          return renderRoutes(routes)
        },
      }))
    }
    return routeModule
  }
}
