# 柚子订购小程序 - 项目总览

## 项目信息
- **项目名称**：柚子订购微信小程序
- **技术栈**：微信小程序 + 云开发
- **开发语言**：JavaScript
- **数据库**：云数据库
- **存储**：云存储

## 目录结构
```
wechat-order-miniprogram/
├── miniprogram/                    # 小程序前端代码
│   ├── pages/                     # 页面目录
│   │   ├── order/                # 下单页面
│   │   │   ├── order.js
│   │   │   ├── order.wxml
│   │   │   └── order.wxss
│   │   ├── mine/                 # 我的页面
│   │   │   ├── mine.js
│   │   │   ├── mine.wxml
│   │   │   └── mine.wxss
│   │   ├── orderList/            # 订单列表页面
│   │   │   ├── orderList.js
│   │   │   ├── orderList.wxml
│   │   │   └── orderList.wxss
│   │   ├── orderDetail/          # 订单详情页面
│   │   │   ├── orderDetail.js
│   │   │   ├── orderDetail.wxml
│   │   │   └── orderDetail.wxss
│   │   └── admin/                # 管理员页面
│   │       ├── admin.js
│   │       ├── admin.wxml
│   │       └── admin.wxss
│   ├── images/                    # 图片资源
│   │   ├── order.png
│   │   ├── order-active.png
│   │   ├── mine.png
│   │   ├── mine-active.png
│   │   └── default-avatar.png
│   ├── utils/                     # 工具函数
│   │   └── util.js
│   ├── app.js                     # 小程序入口
│   ├── app.json                   # 小程序配置
│   ├── app.wxss                   # 全局样式
│   └── sitemap.json              # 站点地图
├── cloudfunctions/                # 云函数目录
│   ├── login/                    # 登录云函数
│   │   ├── index.js
│   │   └── package.json
│   ├── orderSubmit/              # 提交订单云函数
│   │   ├── index.js
│   │   └── package.json
│   ├── orderQuery/               # 查询订单云函数
│   │   ├── index.js
│   │   └── package.json
│   └── orderUpdate/              # 更新订单云函数
│       ├── index.js
│       └── package.json
├── project.config.json            # 项目配置
├── README.md                      # 项目说明
├── database-schema.md             # 数据库设计文档
├── deployment-guide.md            # 部署指南
├── 优化建议.md                    # 优化建议
└── .gitignore                     # Git忽略文件
```

## 核心功能模块

### 1. 用户端功能
#### 1.1 下单页面 (pages/order)
- 选择柚子规格（10/12/16/20个装）
- 输入购买数量
- 填写收货信息（地址、收件人、联系方式）
- 选填邮寄人信息
- 实时计算预估重量和价格
- 提交订单

#### 1.2 我的页面 (pages/mine)
- 显示用户头像和昵称
- 微信登录功能
- 订单入口（待发货、已发货、全部订单）
- 管理员入口（仅管理员可见）

#### 1.3 订单列表 (pages/orderList)
- 按状态筛选订单（待发货/已发货）
- 显示订单基本信息
- 点击查看订单详情

#### 1.4 订单详情 (pages/orderDetail)
- 查看订单完整信息
- 查看物流信息（已发货订单）
- 查看实际重量和价格

### 2. 管理员功能
#### 2.1 订单管理 (pages/admin)
- 查看待审核订单
- 查看已审核订单
- 审核订单（通过/拒绝）

#### 2.2 订单处理 (pages/orderDetail - 管理员模式)
- 上传称重图片
- 填写实际重量、总价、快递费
- 上传快递单图片
- 填写快递公司和单号
- 提交发货信息

### 3. 云函数
#### 3.1 login
- 用户登录验证
- 保存/更新用户信息
- 判断是否为管理员

#### 3.2 orderSubmit
- 接收订单数据
- 生成订单号
- 保存到数据库

#### 3.3 orderQuery
- 查询用户订单
- 查询管理员订单
- 获取订单详情
- 统计订单数量

#### 3.4 orderUpdate
- 审核订单
- 更新称重信息
- 更新发货信息

## 数据流转

### 用户下单流程
```
用户填写订单 → orderSubmit云函数 → 保存到orders集合 → 状态：unaudited
```

### 订单审核流程
```
管理员审核 → orderUpdate云函数(action: audit) → 更新订单状态 → 状态：pending
```

### 订单发货流程
```
管理员填写称重信息 → orderUpdate云函数(action: updateWeight) → 更新订单
↓
管理员填写快递信息 → orderUpdate云函数(action: ship) → 状态：shipped
```

## 订单状态说明
- **unaudited**：待审核 - 用户提交订单后的初始状态
- **pending**：待发货 - 管理员审核通过后
- **shipped**：已发货 - 管理员提交快递信息后
- **completed**：已完成 - 用户确认收货后（预留）

## 技术特点

### 1. 云开发优势
- 无需搭建服务器
- 自动扩容
- 按量付费
- 开发效率高

### 2. 数据安全
- 云函数鉴权
- 数据库权限控制
- 管理员白名单机制

### 3. 用户体验
- 简洁的界面设计
- 实时预估价格
- 订单状态实时更新
- 微信登录便捷

## 待实现功能（优化方向）

### 高优先级
1. ✅ 基础下单功能
2. ✅ 订单管理功能
3. ✅ 管理员审核功能
4. ⏳ 地址管理（保存常用地址）
5. ⏳ 消息通知（订单状态变更）
6. ⏳ 图像识别（OCR识别快递单号）

### 中优先级
1. ⏳ 支付功能（微信支付）
2. ⏳ 物流追踪
3. ⏳ 订单评价
4. ⏳ 客服功能

### 低优先级
1. ⏳ 优惠券系统
2. ⏳ 会员系统
3. ⏳ 数据统计
4. ⏳ 多商品支持

## 开发规范

### 1. 命名规范
- 文件名：小写字母，单词间用连字符（kebab-case）
- 变量名：驼峰命名（camelCase）
- 常量名：大写字母，单词间用下划线（UPPER_CASE）

### 2. 代码规范
- 使用 ES6+ 语法
- 统一使用 async/await 处理异步
- 添加必要的注释
- 错误处理要完善

### 3. 样式规范
- 使用 rpx 作为单位
- 颜色使用变量统一管理
- 保持样式一致性

## 性能指标

### 目标指标
- 页面加载时间 < 2秒
- 云函数响应时间 < 500ms
- 图片加载时间 < 1秒

### 优化措施
- 图片压缩
- 懒加载
- 数据缓存
- 分页加载

## 测试清单

### 功能测试
- [ ] 用户登录
- [ ] 提交订单
- [ ] 查看订单列表
- [ ] 查看订单详情
- [ ] 管理员审核
- [ ] 管理员发货
- [ ] 图片上传

### 兼容性测试
- [ ] iOS 系统
- [ ] Android 系统
- [ ] 不同屏幕尺寸

### 性能测试
- [ ] 并发订单提交
- [ ] 大量订单列表加载
- [ ] 图片上传速度

## 联系方式
如有问题，请参考：
- README.md - 项目说明
- deployment-guide.md - 部署指南
- database-schema.md - 数据库设计
- 优化建议.md - 功能优化建议
