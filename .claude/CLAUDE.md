## 1. 核心铁律 (AI 绝对不可违背)
- **极简原则**：本项目只有一个用户（系统管理员），没有 SaaS 多租户后台，没有注册登录体系，没有任何支付逻辑。
- **动态受限**：微信小程序不支持动态执行代码。必须采用「静态组件全量内置 + 动态 JSON 数据驱动渲染」的模式。
- **合规第一**：必须严格遵循 `is_reviewing` 审核开关逻辑，时刻准备应对微信审核。

---

## 2. 数据库设计 (严格限制为 8 张表，不可擅自增删表)

请在编写云函数和本地请求时，严格基于以下表结构（MongoDB/云开发 NoSQL 格式）：

1. **`merchant` (商户表)**
   - `_id`: String (系统自带 UUID)
   - `short_id`: Number (自增短 ID，专用于生成微信二维码的 scene 参数)
   - `name`: String (企业名称)
   - `logo`: String (图片 URL)
   - `banner`: String (图片 URL)
   - `intro`: String (一句话介绍)
   - `phone`: String (联系电话)
   - `wechat`: String (微信号)
   - `location`: Object (包含 address, latitude, longitude)
   - `business_hours`: String (营业时间)
   - `theme_id`: String (关联的主题 ID)
   - `template_id`: String (关联的模板 ID)
   - `components_config`: Array (覆盖模板的个性化组件 JSON 数组)

2. **`template` (行业模板表)**
   - `_id`: String
   - `name`: String (如：装修模板 V1)
   - `theme_id`: String (默认主题 ID)
   - `components`: Array (核心！预设的组件顺序与默认数据，详见第 4 节)

3. **`theme` (主题表)**
   - `_id`: String
   - `name`: String (如：商务蓝)
   - `css_variables`: Object (如 `{"--primary-color": "#1989fa", "--btn-radius": "8px"}`)

4. **`component` (组件字典表)** - *主要用于后台管理展示*
   - `_id`: String
   - `type`: String (如 "Hero01", "CaseList02")
   - `name`: String (如 "全屏图文 Hero")
   - `config_schema`: Object (后台该组件的可配置项描述)

5. **`merchant_case` (商户案例库)**
   - `_id`: String
   - `merchant_id`: String (强绑定)
   - `title`: String
   - `cover`: String
   - `content`: String
   - `images`: Array<String>
   - `sort`: Number

6. **`merchant_album` (商户图册库)**
   - `_id`: String
   - `merchant_id`: String (强绑定)
   - `album_name`: String
   - `images`: Array<String>
   - `sort`: Number

7. **`system_config` (系统配置表)**
   - `_id`: String (固定为 "global_config")
   - `is_reviewing`: Boolean (提审开关，非常重要)
   - `default_review_merchant`: String (提审时默认加载的合法商户短 ID)

---

## 3. 标准目录结构 (AI 创建文件请遵循此结构)

```text
/
├── miniprogram/                # 小程序前端代码
│   ├── components/             # 业务组件库 (按类别放置)
│   │   ├── hero/               # Hero类组件 (hero01, hero02...)
│   │   ├── cases/              # 案例类组件 (case-list, case-waterfall...)
│   │   ├── footer/             # 底部联系悬浮组件
│   │   └── factory-renderer/   # 核心引擎：负责读取 JSON 并使用 wx:if 渲染对应组件
│   ├── pages/
│   │   └── index/              # C端唯一入口页面 (承担解析二维码参数、请求数据、分发渲染)
│   ├── styles/                 # 全局样式与 CSS 变量处理
│   └── app.js                  # 生命周期，强拦截分享参数与审核模式校验
│
├── cloudfunctions/             # 云函数端
│   ├── admin_api/              # 供管理员后台调用的云函数路由 (增删改查)
│   └── public_api/             # 供小程序端调用的云函数 (获取商户信息，只读)

```

---

## 4. 组件渲染引擎协议 (JSON Schema)

页面渲染必须由云端下发的 `components` 数组驱动，数据结构标准如下：

```json
[
  {
    "type": "Hero01",
    "id": "c_123456",
    "data": {
      "title": "专业装修服务",
      "subtitle": "10年经验",
      "bg_image": "https://..."
    }
  },
  {
    "type": "CaseList02",
    "id": "c_789012",
    "data": {
      "limit": 6,
      "style": "card"
    }
  }
]

```

*前端 `factory-renderer` 组件必须遍历此数组，通过 `type` 映射到具体的本地 WXML 组件。*

---

## 5. 编码规范指令 (Claude Code 执行动作约束)

* **UI 库引入**：默认使用 Vant Weapp，必须在所在目录的 `.json` 中使用 `usingComponents` 按需引入，绝对禁止全量引入。
* **防内存溢出**：涉及到商户图片展示，WXML 中一律使用微信小程序图片裁剪与压缩后缀或懒加载 (`lazy-load="true"`)。
* **云开发查询**：所有针对 `merchant_case` 和 `merchant_album` 的查询，必须无条件携带 `.where({ merchant_id: xxx })`，防止跨商户数据泄露。
* **CSS 变量应用**：在页面的最外层 `<view>` 容器上注入从 `theme` 表获取到的 `style="{{ css_variables }}"`，组件内部样式一律通过 `var(--xxx)` 读取。
* **避免多余代码**：不需要写权限校验，不需要写支付拦截，直接实现业务功能。