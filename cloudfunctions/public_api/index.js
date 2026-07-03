const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

/**
 * public_api — 小程序端公开只读云函数
 *
 * 支持 action:
 *   - getMerchantByShortId  根据 short_id 获取商户全量数据
 *
 * 审核拦截逻辑:
 *   system_config.is_reviewing === true 时，
 *   强制使用 default_review_merchant 替代传入的 short_id，
 *   确保微信审核期间只展示合规商户数据。
 */

// ─── 入口 ────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action } = event

  try {
    switch (action) {
      case 'getMerchantByShortId':
        return await getMerchantByShortId(event)
      default:
        return rsp(1, `未知 action: ${action}`)
    }
  } catch (err) {
    console.error('[public_api]', action, err)
    return rsp(1, err.message || '服务异常')
  }
}

// ─── Action: 根据 short_id 获取商户全量数据 ─────────────
async function getMerchantByShortId(event) {
  let { short_id } = event

  // 1. 参数校验
  if (short_id == null) {
    return rsp(1, '缺少参数 short_id')
  }

  // 2. 读取全局配置，处理审核拦截
  const configRes = await db.collection('system_config')
    .doc('global_config')
    .get()

  const config = configRes.data
  if (!config) {
    return rsp(1, '系统配置未初始化')
  }

  // 审核模式开启 → 强制替换为审核专用商户
  if (config.is_reviewing === true) {
    if (!config.default_review_merchant) {
      return rsp(1, '审核模式已开启但未配置 default_review_merchant')
    }
    short_id = config.default_review_merchant
    console.log('[public_api] 审核模式开启，已替换 short_id 为:', short_id)
  }

  // 3. 查询商户
  const merchantRes = await db.collection('merchant')
    .where({ short_id })
    .limit(1)
    .get()

  if (merchantRes.data.length === 0) {
    return rsp(1, `商户不存在: short_id=${short_id}`)
  }

  const merchant = merchantRes.data[0]

  // 4. 并发查询关联数据
  const [theme, template] = await Promise.all([
    merchant.theme_id
      ? db.collection('theme').doc(merchant.theme_id).get().then(r => r.data).catch(() => null)
      : Promise.resolve(null),
    merchant.template_id
      ? db.collection('template').doc(merchant.template_id).get().then(r => r.data).catch(() => null)
      : Promise.resolve(null)
  ])

  // 5. 组装组件列表：模板默认组件 + 商户个性化覆盖
  const components = mergeComponents(
    template ? template.components || [] : [],
    merchant.components_config || []
  )

  // 6. 返回全量数据
  return rsp(0, 'ok', {
    merchant: {
      _id:         merchant._id,
      short_id:    merchant.short_id,
      name:        merchant.name,
      logo:        merchant.logo,
      banner:      merchant.banner,
      intro:       merchant.intro,
      phone:       merchant.phone,
      wechat:      merchant.wechat,
      location:    merchant.location,
      business_hours: merchant.business_hours
    },
    theme: theme ? {
      _id:          theme._id,
      name:         theme.name,
      css_variables: theme.css_variables
    } : null,
    template: template ? {
      _id:   template._id,
      name:  template.name
    } : null,
    components
  })
}

// ─── 工具函数 ───────────────────────────────────────────

/**
 * 合并组件配置
 *
 * 以 template.components 为基底，
 * merchant.components_config 中相同 id 的项做深度覆盖，
 * components_config 中新增的项直接追加。
 */
function mergeComponents(templateComponents, merchantOverrides) {
  if (!Array.isArray(templateComponents)) templateComponents = []
  if (!Array.isArray(merchantOverrides)) merchantOverrides = []

  const overrideMap = {}
  merchantOverrides.forEach(item => {
    if (item && item.id) {
      overrideMap[item.id] = item
    }
  })

  // 基底组件 + 覆盖
  const merged = templateComponents.map(tc => {
    if (tc && tc.id && overrideMap[tc.id]) {
      return deepMerge(tc, overrideMap[tc.id])
    }
    return tc
  })

  // 追加基底中不存在的新组件
  merchantOverrides.forEach(item => {
    if (!item || !item.id) return
    const exists = templateComponents.some(tc => tc && tc.id === item.id)
    if (!exists) {
      merged.push(item)
    }
  })

  return merged
}

/**
 * 浅深合并：右侧覆盖左侧
 */
function deepMerge(base, override) {
  const result = Object.assign({}, base)
  for (const key of Object.keys(override)) {
    if (
      typeof override[key] === 'object' &&
      override[key] !== null &&
      !Array.isArray(override[key]) &&
      typeof result[key] === 'object' &&
      result[key] !== null &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key], override[key])
    } else {
      result[key] = override[key]
    }
  }
  return result
}

/**
 * 统一响应格式
 */
function rsp(code, message, data = null) {
  return { code, message, data }
}
