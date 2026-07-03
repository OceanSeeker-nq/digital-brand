/**
 * Hero02 — 左右布局 Hero（文案 + 视频封面）
 *
 * 数据协议（由后台 components 数组的 data 字段下发）：
 * {
 *   "title": "专业装修服务",
 *   "subtitle": "10年经验 · 品质保障",
 *   "video_cover": "https://...",   // 视频封面图
 *   "video_url": "https://..."      // 视频地址（可选，用于点击播放）
 * }
 *
 * 全部使用小程序原生组件，零外部依赖。
 * 主题变量通过 css-variables 属性接收，注入根节点 style。
 */

Component({
  options: {
    styleIsolation: 'apply-shared'
  },

  properties: {
    /** 后台下发的组件配置数据 */
    data: {
      type: Object,
      value: {}
    },
    /** 主题 CSS 变量 */
    cssVariables: {
      type: Object,
      value: {},
      observer: '_updateCssString'
    }
  },

  data: {
    /** CSS 变量字符串 */
    cssVariablesStr: '',
    /** 封面圆角，从 --btn-radius 提取 */
    coverRadius: '12rpx',
    /** 封面图加载失败标记 */
    coverFailed: false
  },

  lifetimes: {
    attached() {
      this._updateCssString(this.properties.cssVariables)
    }
  },

  methods: {
    _updateCssString(vars) {
      const obj = vars || {}
      const str = Object.entries(obj)
        .map(([k, v]) => `${k}:${v}`)
        .join(';')
      this.setData({
        cssVariablesStr: str,
        coverRadius: obj['--btn-radius'] || '12rpx'
      })
    },

    /** 封面图加载失败 → 显示灰色占位 */
    onCoverError() {
      this.setData({ coverFailed: true })
    },

    /** 点击视频封面，触发父组件事件 */
    onVideoTap() {
      const { video_url } = this.properties.data
      if (!video_url) {
        wx.showToast({ title: '暂无视频', icon: 'none' })
        return
      }
      this.triggerEvent('play', { video_url })
    }
  }
})
