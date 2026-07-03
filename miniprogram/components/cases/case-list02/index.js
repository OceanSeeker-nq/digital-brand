/**
 * CaseList02 — 案例列表（卡片风格）
 *
 * 数据协议：
 *   data: { limit, style }
 *
 * 注意：案例数据需在 attached 时通过 merchant_id 从云数据库查询，
 *       此处预留 merchantId 属性入口。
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
    /** 商户 ID，用于查询案例（由页面层传入或通过父子通信获取） */
    merchantId: {
      type: String,
      value: ''
    }
  },

  data: {
    list: [],
    cssVariablesStr: ''
  },

  lifetimes: {
    attached() {
      this._updateCssString(this.properties.cssVariables)
      // TODO: 接入真实案例数据查询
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

    onCaseTap(e) {
      this.triggerEvent('casetap', e.currentTarget.dataset)
    }
  }
})
