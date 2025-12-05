# 数据库设计文档

## 集合列表

### 1. orders（订单表）

#### 字段说明
| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| _id | String | 是 | 订单ID（自动生成） |
| orderNo | String | 是 | 订单号（YZ+时间戳+随机数） |
| userId | String | 是 | 用户openid |
| userName | String | 否 | 用户昵称 |
| userAvatar | String | 否 | 用户头像URL |
| spec | String | 是 | 规格（10/12/16/20） |
| quantity | Number | 是 | 数量（袋） |
| address | String | 是 | 收货地址 |
| receiver | String | 是 | 收件人姓名 |
| receiverPhone | String | 是 | 收件人电话 |
| sender | String | 否 | 邮寄人姓名 |
| senderPhone | String | 否 | 邮寄人电话 |
| estimateWeight | Number | 是 | 预估重量（斤） |
| estimatePrice | Number | 是 | 预估价格（元） |
| actualWeight | Number | 否 | 实际重量（斤） |
| totalPrice | Number | 否 | 总价（元） |
| shippingFee | Number | 否 | 快递费（元） |
| weightImage | String | 否 | 称重图片云存储ID |
| expressNo | String | 否 | 快递单号 |
| expressCompany | String | 否 | 快递公司 |
| expressImage | String | 否 | 快递单图片云存储ID |
| status | String | 是 | 订单状态 |
| createTime | Number | 是 | 创建时间（时间戳） |
| updateTime | Number | 是 | 更新时间（时间戳） |
| auditTime | Number | 否 | 审核时间（时间戳） |
| shipTime | Number | 否 | 发货时间（时间戳） |

#### 订单状态说明
- `unaudited`: 待审核（用户提交订单后）
- `pending`: 待发货（管理员审核通过后）
- `shipped`: 已发货（管理员提交快递信息后）
- `completed`: 已完成（用户确认收货后）

#### 索引建议
```javascript
// 用户查询自己的订单
db.collection('orders').createIndex({
  userId: 1,
  createTime: -1
})

// 管理员按状态查询订单
db.collection('orders').createIndex({
  status: 1,
  createTime: -1
})

// 按订单号查询
db.collection('orders').createIndex({
  orderNo: 1
})
```

### 2. users（用户表）

#### 字段说明
| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| _id | String | 是 | 用户ID（自动生成） |
| openid | String | 是 | 微信openid |
| nickName | String | 是 | 微信昵称 |
| avatarUrl | String | 是 | 微信头像URL |
| createTime | Number | 是 | 注册时间（时间戳） |
| lastLoginTime | Number | 是 | 最后登录时间（时间戳） |

#### 索引建议
```javascript
// 按openid查询用户
db.collection('users').createIndex({
  openid: 1
}, {
  unique: true
})
```

## 数据库权限配置

### orders 集合权限
```json
{
  "read": "doc.userId == auth.openid || auth.openid in ['管理员openid']",
  "write": "doc.userId == auth.openid && doc.status == 'unaudited'"
}
```

### users 集合权限
```json
{
  "read": "doc.openid == auth.openid",
  "write": "doc.openid == auth.openid"
}
```

## 云存储目录结构
```
cloud://
├── weight/          # 称重图片
│   └── {timestamp}-{random}.jpg
├── express/         # 快递单图片
│   └── {timestamp}-{random}.jpg
└── avatar/          # 用户头像（如需自定义）
    └── {openid}.jpg
```

## 数据备份建议
1. 定期导出订单数据（每周）
2. 重要订单状态变更时记录日志
3. 使用云开发的数据库备份功能
4. 关键数据异地备份
