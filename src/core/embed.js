/**
 * Wujie exposes this flag inside the child window. Keeping the check in one
 * place lets the legacy console keep its standalone layout while rendering
 * only page content when it is mounted by the current Console shell.
 */
export const isWujieEmbedded = () =>
  typeof window !== 'undefined' && window.__POWERED_BY_WUJIE__ === true

// These list routes get their banner and tabs from the host. Other embeds,
// including project lists and resource details, keep the child banner.
export function hostOwnsListBanner(pathname) {
  const path = pathname.replace(/^\/consolev3(?=\/)/, '').replace(/\/$/, '')
  return (
    /^\/clusters\/[^/]+\/(deployments|statefulsets|daemonsets|configmaps|secrets|storageclasses)$/i.test(
      path
    ) ||
    /^\/clusters\/[^/]+\/(volumes|gateways)\/(volumes|persistentvolumeclaims|persistentvolumes|cluster|project|workspace)$/i.test(
      path
    ) ||
    /^\/workspaces\/[^/]+\/quota$/.test(path)
  )
}
