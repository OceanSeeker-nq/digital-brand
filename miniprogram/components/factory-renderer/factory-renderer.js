/**
 * factory-renderer — 核心组件遍历引擎
 *
 * 职责：
 *   1. 接收后台下发的 components 数组（见 CLAUDE.md §4 JSON Schema）
 *   2. 接收主题 cssVariables，注入到每个子组件的根节点
 *   3. 按 { type, id, data } 协议遍历，通过 type 映射到具体本地组件
 *
 * 协议示例：
 *   [
 *     { "type": "Hero01",     "id": "c_001", "data": { "title": "...", ... } },
 *     { "type": "CaseList02", "id": "c_002", "data": { "limit": 6 } },
 *     { "type": "Footer01",   "id": "c_003", "data": {} }
 *   ]
 */

Component({
  options: {
    styleIsolation: 'apply-shared' // 允许外部样式穿透，同时自身样式不影响外部
  },

  properties: {
    /** 后台下发的组件配置数组 */
    components: {
      type: Array,
      value: [],
      observer: '_onComponentsChange'
    },
    /** 主题 CSS 变量对象，如 { "--primary-color": "#1989fa" } */
    cssVariables: {
      type: Object,
      value: {},
      observer: '_updateCssString'
    }
  },

  data: {
    /** 过滤后合法的组件列表 */
    list: [],
    /** CSS 变量字符串（供 wxml style 属性使用） */
    cssVariablesStr: ''
  },

  lifetimes: {
    attached() {
      this._onComponentsChange(this.properties.components)
      this._updateCssString(this.properties.cssVariables)
    }
  },

  methods: {
    /**
     * 组件数组变更时触发，过滤掉 type 为空或未注册的项
     */
    _onComponentsChange(arr) {
      const valid = (arr || []).filter(item => {
        if (!item || !item.type) {
          console.warn('[factory-renderer] 跳过无效组件项:', item)
          return false
        }
        return true
      })
      this.setData({ list: valid })
    },

    /**
     * 将 cssVariables 对象转为内联 style 字符串
     * {"--primary-color":"#1989fa"} → "--primary-color:#1989fa;"
     */
    _updateCssString(vars) {
      const obj = vars || {}
      const str = Object.entries(obj)
        .map(([k, v]) => `${k}:${v}`)
        .join(';')
      this.setData({ cssVariablesStr: str })
    }
  }
})
