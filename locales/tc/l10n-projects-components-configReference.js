module.exports = {
  CONFIG_REFERENCE: 'Configuration References',
  CONFIG_REFERENCE_PREVIEW_OK: '✓ Will create {count} environment variable(s)',
  CONFIG_REFERENCE_PREVIEW_SHOW: 'Show',
  CONFIG_REFERENCE_PREVIEW_HIDE: 'Hide',
  CONFIG_REFERENCE_PREVIEW_SKIPPED: '{count} key(s) will be dropped',
  CONFIG_REFERENCE_PREVIEW_SKIPPED_TIP:
    'Not a valid environment variable name. Kubernetes drops it silently and emits no event.',
  CONFIG_REFERENCE_PREVIEW_BINARY: '{count} binaryData key(s) not read',
  CONFIG_REFERENCE_PREVIEW_CONFLICT:
    '{count} collide with environment variables',
  CONFIG_REFERENCE_PREVIEW_BAD_PREFIX:
    'The prefix is not a valid environment variable name (it must not start with a digit), so the cluster rejects the save.',
  CONFIG_REFERENCE_PREVIEW_DUPLICATED:
    '{count} duplicated by another reference',
  CONFIG_REFERENCE_EXPAND_ALL: 'Expand all',
  CONFIG_REFERENCE_COLLAPSE_ALL: 'Collapse all',
  CONFIG_REFERENCE_TOTAL: '{count} environment variables in total',
  CONFIG_REFERENCE_ENV_TOTAL: '{count} environment variables',
  CONFIG_REFERENCE_ENV_SECTION_DESC:
    'Individually configured variables. Variables imported from an entire ConfigMap or Secret are shown separately under Configuration References below.',
  CONFIG_REFERENCE_ENV_EMPTY:
    'No individually configured environment variables.',
  CONFIG_REFERENCE_PREFIX_LABEL: 'Prefix: {prefix}',
  CONFIG_REFERENCE_TOTAL_PARTIAL: '{count} references not read yet',
  CONFIG_REFERENCE_PREVIEW_EMPTY: 'No key will take effect',
}
