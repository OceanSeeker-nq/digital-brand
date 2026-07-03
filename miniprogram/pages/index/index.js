/**
 * pages/index — C 端唯一入口页面
 *
 * 职责（CLAUDE.md §3）：
 *   1. 解析二维码 scene 参数 → 提取 short_id
 *   2. 调用 public_api.getMerchantByShortId → 获取商户全量数据
 *   3. 注入 cssVariables + components → 交给 factory-renderer 渲染
 *
 * 审核逻辑：
 *   public_api 已在云函数侧处理 is_reviewing 拦截，
 *   本页无需二次判断。
 */

/**
 * 开发环境默认商户 short_id
 *
 * 当没有通过二维码或 query 传入 short_id 时，
 * 自动回退到此值，方便开发者直接预览。
 *
 * ⚠️ 上线前可设为 null 以禁用自动回退。
 */
const DEV_SHORT_ID = 1

/**
 * 云开发不可用时的 Mock 数据
 *
 * 用于游客模式 / 未配置 AppID / 未开通云开发时预览 UI 骨架。
 * 数据协议与 CLAUDE.md §4 JSON Schema 一致。
 *
 * ⚠️ 上线后删除此常量。
 */
const MOCK_DATA = {
  merchant: {
    _id: 'mock_001',
    short_id: 1,
    name: '示例商户 · 专业装修',
    logo: '',
    banner: '',
    intro: '10年装修经验，品质保障',
    phone: '13800138000',
    wechat: 'example_wechat',
    location: { address: '北京市朝阳区' },
    business_hours: '09:00-18:00'
  },
  theme: {
    _id: 'theme_001',
    name: '商务蓝',
    css_variables: {
      '--primary-color': '#1989fa',
      '--btn-radius': '12rpx'
    }
  },
  template: {
    _id: 'tpl_001',
    name: '装修模板 V1'
  },
  components: [
    {
      type: 'Hero01',
      id: 'c_hero01',
      data: {
        title: '专业装修服务',
        subtitle: '10年经验 · 品质保障 · 免费量房',
        bg_image: ''
      }
    },
    {
      type: 'Hero02',
      id: 'c_hero02',
      data: {
        title: '看工地 · 选方案',
        subtitle: '海量真实案例，点击右侧视频了解更多',
        video_cover: '',
        video_url: ''
      }
    },
    {
      type: 'CaseList02',
      id: 'c_cases',
      data: {
        limit: 6,
        style: 'card'
      }
    },
    {
      type: 'Footer01',
      id: 'c_footer',
      data: {}
    }
  ]
}

const app = getApp()

Page({
  data: {
    // 状态机: loading | ready | error | empty
    pageState: 'loading',
    errorMsg: '',

    /** 商户基础信息 */
    merchant: null,
    /** 主题 CSS 变量对象 */
    cssVariables: {},
    /** 后台组件配置数组 */
    components: [],

    /** Footer01 需要的快捷联系 */
    phone: '',
    wechat: ''
  },

  onLoad(options) {
    // 1. 从二维码 scene 或普通 query 中提取 short_id
    const shortId = this._resolveShortId(options)
    if (!shortId) {
      if (DEV_SHORT_ID != null) {
        console.warn('[index] 未传入 short_id，使用 DEV 默认值:', DEV_SHORT_ID)
        this._fetchMerchant(DEV_SHORT_ID)
        return
      }
      this.setData({
        pageState: 'error',
        errorMsg: '缺少商户标识，请扫描正确的二维码'
      })
      return
    }

    this._fetchMerchant(shortId)
  },

  /**
   * 解析 short_id
   *
   * 微信扫码进入：options.scene 包含短 ID
   * 普通跳转进入：options.short_id 直接携带
   */
  _resolveShortId(options) {
    if (options.short_id) return Number(options.short_id)

    // scene 参数需要 decodeURIComponent
    const scene = decodeURIComponent(options.scene || '')
    if (scene) {
      // 支持 scene 格式: "short_id=123" 或直接 "123"
      const match = scene.match(/short_id=(\d+)/)
      if (match) return Number(match[1])
      if (/^\d+$/.test(scene)) return Number(scene)
    }

    return null
  },

  /**
   * 调用云函数获取商户全量数据
   */
  async _fetchMerchant(shortId) {
    // 云开发不可用 → 用 Mock 数据预览 UI 骨架
    if (!app.globalData.cloudReady) {
      console.warn('[index] 云开发未就绪，使用 Mock 数据预览')
      this._applyData(MOCK_DATA)
      return
    }

    try {
      const res = await wx.cloud.callFunction({
        name: 'public_api',
        data: {
          action: 'getMerchantByShortId',
          short_id: shortId
        }
      })

      const { code, message, data } = res.result

      if (code !== 0 || !data) {
        this.setData({
          pageState: 'error',
          errorMsg: message || '商户数据加载失败'
        })
        return
      }

      this._applyData(data)
      app.globalData.merchantData = data
    } catch (err) {
      console.error('[index] 云函数调用失败:', err)
      // 网络错误时也降级到 Mock
      if (MOCK_DATA) {
        console.warn('[index] 降级使用 Mock 数据')
        this._applyData(MOCK_DATA)
      } else {
        this.setData({
          pageState: 'error',
          errorMsg: '网络异常，请下拉刷新重试'
        })
      }
    }
  },

  /**
   * 将云函数返回的数据注入页面
   */
  _applyData(data) {
    this.setData({
      pageState: 'ready',
      merchant: data.merchant || null,
      cssVariables: data.theme ? data.theme.css_variables || {} : {},
      components: data.components || [],
      phone: data.merchant ? data.merchant.phone || '' : '',
      wechat: data.merchant ? data.merchant.wechat || '' : ''
    })

    if (data.merchant && data.merchant.name) {
      wx.setNavigationBarTitle({ title: data.merchant.name })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    const shortId = this._resolveShortId(app.globalData.launchOptions || {})
    if (shortId) {
      this._fetchMerchant(shortId).then(() => wx.stopPullDownRefresh())
    } else {
      wx.stopPullDownRefresh()
    }
  },

  /**
   * 转发分享 — CLAUDE.md 要求拦截分享参数
   */
  onShareAppMessage() {
    const { merchant } = this.data
    return {
      title: merchant ? merchant.name : '商户官网',
      path: `/pages/index/index?short_id=${merchant ? merchant.short_id : ''}`,
      imageUrl: merchant ? merchant.logo || '' : ''
    }
  }
})
