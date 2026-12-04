module.exports = {
  CONFIG_REFERENCE: '配置引用',
  CONFIG_REFERENCE_PREVIEW_OK: '✓ 将生成 {count} 个环境变量',
  CONFIG_REFERENCE_PREVIEW_SHOW: '查看',
  CONFIG_REFERENCE_PREVIEW_HIDE: '收起',
  CONFIG_REFERENCE_PREVIEW_SKIPPED: '{count} 个键会被丢弃',
  CONFIG_REFERENCE_PREVIEW_SKIPPED_TIP:
    '名称不是合法的环境变量名，K8s 会静默丢弃，且不会产生任何事件。',
  CONFIG_REFERENCE_PREVIEW_BINARY: '{count} 个 binaryData 不读取',
  CONFIG_REFERENCE_PREVIEW_CONFLICT: '{count} 个与环境变量重名',
  CONFIG_REFERENCE_PREVIEW_BAD_PREFIX:
    '前缀不是合法的环境变量名（不能以数字开头），保存会被集群拒绝。',
  CONFIG_REFERENCE_PREVIEW_DUPLICATED: '{count} 个与其它引用重名',
  CONFIG_REFERENCE_EXPAND_ALL: '全部展开',
  CONFIG_REFERENCE_COLLAPSE_ALL: '全部收起',
  CONFIG_REFERENCE_TOTAL: '共 {count} 个环境变量',
  CONFIG_REFERENCE_ENV_TOTAL: '共 {count} 个环境变量',
  CONFIG_REFERENCE_ENV_SECTION_DESC:
    '逐项设置的环境变量；整份 ConfigMap / Secret 引入的变量在下方“配置引用”中展示。',
  CONFIG_REFERENCE_ENV_EMPTY: '当前没有逐项设置的环境变量。',
  CONFIG_REFERENCE_PREFIX_LABEL: '前缀：{prefix}',
  CONFIG_REFERENCE_TOTAL_PARTIAL: '{count} 条引用的键名尚未读取完成',
  CONFIG_REFERENCE_PREVIEW_EMPTY: '没有可生效的键',
}
