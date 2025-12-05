# 柚子订购微信小程序

## 项目简介
这是一个基于微信小程序云开发的柚子订购系统，支持用户下单、管理员审核、订单管理等功能。

## 功能特性

### 用户端
- **下单页面**：选择规格、数量，填写收货信息
- **我的页面**：查看个人信息和订单
- **订单列表**：区分待发货、已发货状态
- **微信登录**：获取微信昵称和头像

### 管理员端
- **订单审核**：查看和审核待审核订单
- **订单管理**：查看所有订单
- **称重上传**：上传称重图片、填写总价和快递费
- **发货管理**：上传快递单图片、填写快递信息

## 技术栈
- 微信小程序
- 微信云开发（云函数 + 云数据库）

## 快速开始

### 1. 配置云开发环境
1. 在微信开发者工具中创建小程序项目
2. 开通云开发，获取环境ID
3. 修改 `miniprogram/app.js` 中的 `env` 为你的环境ID

### 2. 创建数据库集合
在云开发控制台创建以下集合：
- `orders`：订单表
- `users`：用户表

### 3. 配置管理员
修改 `cloudfunctions/login/index.js` 中的 `ADMIN_OPENIDS` 数组，添加管理员的 openid

### 4. 上传云函数
右键点击每个云函数文件夹，选择"上传并部署：云端安装依赖"：
- orderSubmit
- orderQuery
- orderUpdate
- login

### 5. 配置 AppID
修改 `project.config.json` 中的 `appid` 为你的小程序 AppID

### 6. 添加 tabBar 图标
在 `miniprogram/images/` 目录下添加以下图标：
- order.png
- order-active.png
- mine.png
- mine-active.png

## 数据库结构

### orders 集合
```javascript
{
  _id: String,
  orderNo: String,           // 订单号
  userId: String,            // 用户openid
  userName: String,          // 用户昵称
  userAvatar: String,        // 用户头像
  spec: String,              // 规格（10/12/16/20）
  quantity: Number,          // 数量
  address: String,           // 收货地址
  receiver: String,          // 收件人
  receiverPhone: String,     // 收件人电话
  sender: String,            // 邮寄人（选填）
  senderPhone: String,       // 邮寄人电话（选填）
  estimateWeight: Number,    // 预估重量
  estimatePrice: Number,     // 预估价格
  actualWeight: Number,      // 实际重量
  totalPrice: Number,        // 总价
  shippingFee: Number,       // 快递费
  weightImage: String,       // 称重图片
  expressNo: String,         // 快递单号
  expressCompany: String,    // 快递公司
  expressImage: String,      // 快递单图片
  status: String,            // 状态：unaudited/pending/shipped/completed
  createTime: Number,        // 创建时间
  updateTime: Number,        // 更新时间
  auditTime: Number,         // 审核时间
  shipTime: Number           // 发货时间
}
```

### users 集合
```javascript
{
  _id: String,
  openid: String,
  nickName: String,
  avatarUrl: String,
  createTime: Number,
  lastLoginTime: Number
}
```

## 订单状态流转
1. `unaudited`（待审核）- 用户提交订单后的初始状态
2. `pending`（待发货）- 管理员审核通过后
3. `shipped`（已发货）- 管理员提交快递单号后
4. `completed`（已完成）- 用户确认收货后

## 注意事项
1. 需要在微信公众平台配置服务器域名
2. 图片上传功能需要配置云存储
3. 管理员权限通过 openid 白名单控制
4. 建议添加图像识别功能识别快递单号（可使用第三方 OCR 服务）

## 优化建议
详见下方"优化建议"部分
