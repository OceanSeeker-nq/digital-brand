/**
 * Hero01 — 全屏图文 Hero
 *
 * 数据协议：
 *   data: { title, subtitle, bg_image }
 * 主题变量：
 *   通过 css-variables 属性接收，注入根节点 style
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
    /** 主题 CSS 变量 */
    cssVariables: {
      type: Object,
      value: {},
      observer: '_updateCssString'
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
    }
  }
})
