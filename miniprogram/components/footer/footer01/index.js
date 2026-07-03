/**
 * Footer01 — 底部联系悬浮组件
 *
 * 数据协议：
 *   data: {}（实际联系方式从父级 merchant 数据中读取）
 *
 * 主题变量：
 *   var(--primary-color) 控制按钮主色
 */

Component({
  options: {
    styleIsolation: 'apply-shared'
  },

  properties: {
    data: {
      type: Object,
      value: {}
    },
    cssVariables: {
      type: Object,
      value: {},
      observer: '_updateCssString'
    },
    phone: {
      type: String,
      value: ''
    },
    wechat: {
      type: String,
      value: ''
    }
  },

  data: {
    cssVariablesStr: ''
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
      this.setData({ cssVariablesStr: str })
    },

    onCall() {
      if (this.properties.phone) {
        wx.makePhoneCall({ phoneNumber: this.properties.phone })
      }
    },

    onCopyWechat() {
      const { wechat } = this.properties
      if (!wechat) return
      wx.setClipboardData({
        data: wechat,
        success() {
          wx.showToast({ title: '微信号已复制', icon: 'success' })
        }
      })
    }
  }
})
