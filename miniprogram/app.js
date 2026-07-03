/**
 * 小程序入口 app.js
 *
 * 职责：
 *   1. 云开发初始化
 *   2. 拦截分享参数（scene / short_id）
 *   3. 审核模式校验（is_reviewing）
 *
 * 遵循 CLAUDE.md §1 核心铁律：
 *   - 无多租户、无注册登录、无支付逻辑
 *   - 时刻准备应对微信审核
 */

App({
  onLaunch(options) {
    // 1. 云开发初始化（优雅降级：游客模式下也能预览 UI）
    this._initCloud()

    // 2. 缓存启动参数，供首页解析
    this.globalData.launchOptions = options
    console.log('[app] onLaunch', options)
  },

  onShow(options) {
    this.globalData.launchOptions = options
  },

  /**
   * 初始化云开发，失败不阻塞启动
   */
  _initCloud() {
    if (!wx.cloud) {
      console.warn('[app] 基础库版本过低，云开发不可用')
      this.globalData.cloudReady = false
      return
    }

    try {
      wx.cloud.init({
        // 游客模式下留空会报错，用 try-catch 兜底
        env: wx.cloud.DYNAMIC_CURRENT_ENV,
        traceUser: false
      })
      this.globalData.cloudReady = true
      console.log('[app] 云开发初始化成功')
    } catch (e) {
      console.warn('[app] 云开发初始化失败（可能是游客模式或未配置 AppID）:', e.message)
      this.globalData.cloudReady = false
    }
  },

  /** 全局共享数据 */
  globalData: {
    launchOptions: null,
    /** 当前商户全量数据缓存 */
    merchantData: null,
    /** 云开发是否就绪 */
    cloudReady: false
  }
})
