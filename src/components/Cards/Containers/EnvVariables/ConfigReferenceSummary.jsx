import React, { useEffect, useMemo, useState } from 'react'

import { getReferences, previewReferences } from './envFromPreview'
import english from '../../../../../locales/en/l10n-projects-components-configReference'

import styles from './index.scss'

function translate(key, params = {}) {
  const fallback = english[key].replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined ? match : params[name]
  )
  return t(key, { ...params, defaultValue: fallback })
}

export function EnvironmentHeading({ count }) {
  return (
    <section
      data-test="environment-variable-section-heading"
      className={styles.envHeading}
    >
      <h3 className={styles.sectionTitle}>
        <span>{t('ENVIRONMENT_VARIABLE_PL')}</span>
        <span className={styles.envDescription}>
          {translate('CONFIG_REFERENCE_ENV_TOTAL', { count })}
        </span>
      </h3>
      <p className={styles.envDescription}>
        {translate('CONFIG_REFERENCE_ENV_SECTION_DESC')}
      </p>
      {count === 0 && (
        <p className={styles.emptyEnv}>
          {translate('CONFIG_REFERENCE_ENV_EMPTY')}
        </p>
      )}
    </section>
  )
}

function ReferencePreview({ preview, expanded, onToggle }) {
  if (!preview.resolved) return null
  if (preview.invalidPrefix) {
    return (
      <p className={styles.warning}>
        {translate('CONFIG_REFERENCE_PREVIEW_BAD_PREFIX')}
      </p>
    )
  }
  const warnings = [
    ['CONFIG_REFERENCE_PREVIEW_SKIPPED', preview.skipped.length],
    ['CONFIG_REFERENCE_PREVIEW_BINARY', preview.ignoredBinary.length],
    ['CONFIG_REFERENCE_PREVIEW_CONFLICT', preview.shadowedByEnv.length],
    [
      'CONFIG_REFERENCE_PREVIEW_DUPLICATED',
      preview.duplicated.filter(name => !preview.shadowedByEnv.includes(name))
        .length,
    ],
  ].filter(([, count]) => count)

  return (
    <div className={styles.preview}>
      <div className={styles.previewSummary}>
        <span
          className={preview.names.length ? styles.success : styles.warning}
        >
          {preview.names.length
            ? translate('CONFIG_REFERENCE_PREVIEW_OK', {
                count: preview.names.length,
              })
            : translate('CONFIG_REFERENCE_PREVIEW_EMPTY')}
        </span>
        {warnings.map(([key, count]) => (
          <span className={styles.warning} key={key}>
            {' · '}
            {translate(key, { count })}
          </span>
        ))}
        {preview.entries.length > 0 && (
          <button
            type="button"
            className={styles.referenceToggle}
            aria-expanded={expanded}
            onClick={onToggle}
          >
            {translate(
              expanded
                ? 'CONFIG_REFERENCE_PREVIEW_HIDE'
                : 'CONFIG_REFERENCE_PREVIEW_SHOW'
            )}
          </button>
        )}
      </div>
      {expanded && (
        <div className={styles.previewValues}>
          {preview.entries.map(entry => (
            <div
              className={styles.previewValueRow}
              data-test="config-reference-preview-value"
              key={entry.key}
            >
              <span>{entry.name}</span>
              <span
                className={
                  entry.status === 'skipped' ? styles.warning : undefined
                }
              >
                {entry.status === 'skipped'
                  ? translate('CONFIG_REFERENCE_PREVIEW_SKIPPED_TIP')
                  : entry.value === undefined
                  ? '******'
                  : entry.value || '—'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ConfigReferenceSummary({ detail, loadReference }) {
  const { cluster, namespace, env = [], envFrom } = detail
  const references = useMemo(() => getReferences(envFrom), [envFrom])
  const signature = JSON.stringify([cluster, namespace, references])
  const [result, setResult] = useState({ signature: '', keys: [] })
  const [expanded, setExpanded] = useState({})
  useEffect(() => {
    let active = true
    setExpanded({})
    Promise.all(
      references.map(reference =>
        loadReference(reference, { cluster, namespace })
      )
    ).then(keys => {
      if (active) setResult({ signature, keys })
    })
    return () => {
      active = false
    }
  }, [references, signature, loadReference, cluster, namespace])

  if (!references.length) return null
  const keys = result.signature === signature ? result.keys : []
  const previews = previewReferences(
    references,
    keys,
    (env || []).map(item => item.name)
  )
  const total = previews.reduce((sum, preview) => sum + preview.names.length, 0)
  const unresolved = previews.filter(preview => !preview.resolved).length
  const allExpanded = references.every((_, index) => expanded[index])

  return (
    <section
      data-test="config-reference-summary"
      className={styles.referenceSummary}
    >
      <h3 className={styles.sectionTitle}>
        <span>{translate('CONFIG_REFERENCE')}</span>
        <span className={styles.success}>
          {total > 0 && translate('CONFIG_REFERENCE_TOTAL', { count: total })}
          {unresolved > 0 &&
            ` · ${translate('CONFIG_REFERENCE_TOTAL_PARTIAL', {
              count: unresolved,
            })}`}
        </span>
        <button
          type="button"
          className={styles.referenceToggleAll}
          aria-expanded={allExpanded}
          onClick={() =>
            setExpanded(
              allExpanded
                ? {}
                : Object.fromEntries(
                    references.map((_, index) => [index, true])
                  )
            )
          }
        >
          {translate(
            allExpanded
              ? 'CONFIG_REFERENCE_COLLAPSE_ALL'
              : 'CONFIG_REFERENCE_EXPAND_ALL'
          )}
        </button>
      </h3>
      {references.map((reference, index) => (
        <div
          key={`${reference.kind}:${reference.name}:${index}`}
          data-test="config-reference-resource"
        >
          <div className={styles.referenceRow}>
            <span>
              {t(
                reference.kind === 'secret' ? 'FROM_SECRET' : 'FROM_CONFIGMAP'
              )}
            </span>
            <span>
              {reference.name}
              {reference.prefix && (
                <span className={styles.prefix}>
                  {translate('CONFIG_REFERENCE_PREFIX_LABEL', {
                    prefix: reference.prefix,
                  })}
                </span>
              )}
            </span>
          </div>
          <ReferencePreview
            preview={previews[index]}
            expanded={Boolean(expanded[index])}
            onToggle={() =>
              setExpanded(current => ({ ...current, [index]: !current[index] }))
            }
          />
        </div>
      ))}
    </section>
  )
}
