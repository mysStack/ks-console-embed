import { isWujieEmbedded } from 'core/embed'

// The 4.1 extension is served through a registered reverse proxy.
export function extensionReadUrl({ cluster, namespace }, resource) {
  if (!isWujieEmbedded() || !cluster) return undefined
  const scope = namespace ? '/namespaces/' + encodeURIComponent(namespace) : ''
  return (
    '/proxy-api/proxy/alerting.kubesphere.io/v2beta1/clusters/' +
    encodeURIComponent(cluster) +
    scope +
    '/' +
    resource
  )
}

// List failures are shown in the page, including its retry action.
export const readAlertList = (url, params) =>
  request.get(url, params, {}, error => Promise.reject(error))
