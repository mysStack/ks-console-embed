import React from 'react'
import { Button } from '@kube-design/components'

export default function Unavailable({ retry }) {
  return (
    <div className="ks-panel" role="alert" style={{ padding: 20 }}>
      <p>{t('ALERTING_DATA_UNAVAILABLE')}</p>
      <Button onClick={retry}>{t('REFRESH')}</Button>
    </div>
  )
}
