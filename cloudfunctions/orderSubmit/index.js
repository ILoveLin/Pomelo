const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const { spec, quantity, address, receiver, receiverPhone, sender, senderPhone, wechatContact, estimateWeight, estimatePrice, shippingFee, totalPrice } = event
    
    // 生成订单号
    const orderNo = 'YZ' + Date.now() + Math.floor(Math.random() * 1000)
    
    // 计算支付过期时间（10分钟后）
    const payExpireTime = Date.now() + 10 * 60 * 1000
    
    // 插入订单
    const result = await db.collection('orders').add({
      data: {
        orderNo,
        userId: wxContext.OPENID,
        userName: event.userName || '',
        userAvatar: event.userAvatar || '',
        spec,
        quantity,
        address,
        receiver,
        receiverPhone,
        sender: sender || '',
        senderPhone: senderPhone || '',
        wechatContact: wechatContact || '',
        estimateWeight,
        estimatePrice,
        shippingFee: shippingFee || 0,
        totalPrice: totalPrice || estimatePrice,
        status: 'unpaid', // unpaid, unaudited, pending, shipped, completed, cancelled
        payStatus: 'unpaid', // unpaid, paid
        payExpireTime,
        createTime: Date.now(),
        updateTime: Date.now()
      }
    })
    
    return {
      success: true,
      orderId: result._id,
      orderNo
    }
  } catch (err) {
    console.error('订单提交失败', err)
    return {
      success: false,
      message: '订单提交失败'
    }
  }
}
