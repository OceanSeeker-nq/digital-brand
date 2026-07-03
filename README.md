# digital-brand · 商户官网小程序工厂

基于微信小程序 + 云开发的商户官网快速搭建系统。

## 核心设计

- **极简原则**：无多租户、无注册登录、无支付逻辑
- **动态受限**：静态组件全量内置 + 动态 JSON 数据驱动渲染
- **8 张核心表**：merchant、template、theme、component、merchant_case、merchant_album、system_config

## 技术栈

- 微信小程序原生框架
- 微信云开发 (CloudBase)
- 纯原生组件（零外部 UI 库依赖）
