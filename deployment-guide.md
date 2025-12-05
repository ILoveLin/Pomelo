# 部署指南

## 前置准备

### 1. 注册微信小程序
1. 访问 [微信公众平台](https://mp.weixin.qq.com/)
2. 注册小程序账号
3. 完成小程序信息填写和认证（可选）
4. 获取 AppID

### 2. 安装开发工具
1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 安装并登录

## 部署步骤

### 第一步：导入项目
1. 打开微信开发者工具
2. 选择"导入项目"
3. 选择项目目录
4. 填入 AppID
5. 勾选"不使用云服务"（稍后开通）

### 第二步：开通云开发
1. 点击工具栏"云开发"按钮
2. 开通云开发环境
3. 选择环境名称（如：prod-xxx）
4. 等待环境初始化完成
5. 记录环境ID

### 第三步：配置环境ID
修改 `miniprogram/app.js` 文件：
```javascript
wx.cloud.init({
  traceUser: true,
  env: 'your-env-id' // 替换为你的环境ID
})
```

### 第四步：创建数据库集合
1. 打开云开发控制台
2. 进入"数据库"
3. 创建以下集合：
   - `orders`
   - `users`
4. 配置集合权限（参考 database-schema.md）

### 第五步：配置管理员
修改 `cloudfunctions/login/index.js`：
```javascript
const ADMIN_OPENIDS = [
  'your-admin-openid-here' // 替换为管理员的openid
]
```

获取 openid 的方法：
1. 先部署云函数
2. 用管理员账号登录小程序
3. 在云开发控制台的"用户管理"中查看 openid
4. 将 openid 添加到数组中
5. 重新上传 login 云函数

### 第六步：上传云函数
依次右键点击以下云函数文件夹，选择"上传并部署：云端安装依赖"：
1. `cloudfunctions/login`
2. `cloudfunctions/orderSubmit`
3. `cloudfunctions/orderQuery`
4. `cloudfunctions/orderUpdate`

等待所有云函数部署完成。

### 第七步：添加图标
在 `miniprogram/images/` 目录下添加以下图标：
- `order.png` (81x81px)
- `order-active.png` (81x81px)
- `mine.png` (81x81px)
- `mine-active.png` (81x81px)
- `default-avatar.png` (默认头像)

### 第八步：配置服务器域名
1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入"开发" -> "开发管理" -> "开发设置"
3. 配置服务器域名：
   - request 合法域名：添加云开发域名
   - uploadFile 合法域名：添加云开发域名
   - downloadFile 合法域名：添加云开发域名

云开发域名格式：
```
https://{env-id}.tcb.qcloud.la
```

### 第九步：测试功能
1. 点击"编译"按钮
2. 测试以下功能：
   - 用户登录
   - 提交订单
   - 查看订单列表
   - 管理员审核（需要管理员账号）
   - 管理员发货

### 第十步：上传代码
1. 点击工具栏"上传"按钮
2. 填写版本号和项目备注
3. 上传代码

### 第十一步：提交审核
1. 登录微信公众平台
2. 进入"版本管理"
3. 将开发版本提交审核
4. 填写审核信息
5. 等待审核通过

### 第十二步：发布上线
审核通过后，在"版本管理"中点击"发布"按钮。

## 常见问题

### 1. 云函数调用失败
- 检查云函数是否上传成功
- 检查环境ID是否配置正确
- 查看云函数日志排查错误

### 2. 数据库操作失败
- 检查集合是否创建
- 检查权限配置是否正确
- 查看云开发控制台的数据库日志

### 3. 图片上传失败
- 检查云存储是否开通
- 检查文件大小是否超限
- 检查网络连接

### 4. 无法获取用户信息
- 确保使用 `wx.getUserProfile` API
- 检查是否在真机上测试
- 确保小程序已发布或在体验版中测试

### 5. 管理员功能无法使用
- 确认 openid 是否正确添加到白名单
- 重新上传 login 云函数
- 重新登录小程序

## 性能优化建议

### 1. 数据库索引
在云开发控制台为常用查询字段创建索引：
```javascript
// orders 集合
{ userId: 1, createTime: -1 }
{ status: 1, createTime: -1 }
{ orderNo: 1 }
```

### 2. 云存储优化
- 开启 CDN 加速
- 图片压缩后上传
- 设置合理的缓存策略

### 3. 云函数优化
- 合并相似功能的云函数
- 使用云函数定时触发器
- 监控云函数性能

## 监控和维护

### 1. 日常监控
- 查看云函数调用统计
- 监控数据库读写次数
- 检查云存储使用量

### 2. 数据备份
- 定期导出订单数据
- 备份重要配置文件
- 保存云函数代码版本

### 3. 用户反馈
- 收集用户意见
- 及时修复 bug
- 持续优化功能

## 成本估算

### 免费额度（每月）
- 云函数：40万次调用
- 数据库：2GB 存储 + 5万次读 + 3万次写
- 云存储：5GB 存储 + 5GB 下载流量

### 超出免费额度后
根据实际使用量按量计费，具体价格参考[云开发定价](https://cloud.tencent.com/document/product/876/39095)。

## 技术支持
- [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [云开发文档](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/basis/getting-started.html)
- [微信开放社区](https://developers.weixin.qq.com/community/develop/mixflow)
