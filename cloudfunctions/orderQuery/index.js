const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action } = event
  
  try {
    if (action === 'getUserOrdersPaged') {
      // 获取用户订单（分页）
      const { status, page = 1, pageSize = 10 } = event
      let query = { userId: wxContext.OPENID }
      
      if (status === 'unpaid') {
        query.status = 'unpaid'
      } else if (status === 'pending') {
        query.status = 'pending'
      } else if (status === 'shipped') {
        query.status = 'shipped'
      }
      
      const skip = (page - 1) * pageSize
      
      const result = await db.collection('orders')
        .where(query)
        .orderBy('createTime', 'desc')
        .skip(skip)
        .limit(pageSize)
        .get()
      
      return {
        success: true,
        orders: result.data
      }
    } else if (action === 'getUserCount') {
      // 获取用户订单数量
      const unpaidCount = await db.collection('orders')
        .where({
          userId: wxContext.OPENID,
          status: 'unpaid'
        })
        .count()
      
      const pendingCount = await db.collection('orders')
        .where({
          userId: wxContext.OPENID,
          status: 'pending'
        })
        .count()
      
      const shippedCount = await db.collection('orders')
        .where({
          userId: wxContext.OPENID,
          status: 'shipped'
        })
        .count()
      
      return {
        success: true,
        unpaidCount: unpaidCount.total,
        pendingCount: pendingCount.total,
        shippedCount: shippedCount.total
      }
    } else if (action === 'getAdminCount') {
      // 获取管理员统计数据
      const paidOrders = await db.collection('orders')
        .where({
          payStatus: 'paid'
        })
        .get()
      
      // 计算总收款金额
      let totalRevenue = 0
      paidOrders.data.forEach(order => {
        totalRevenue += parseFloat(order.totalPrice || 0)
      })
      
      const unpaidCount = await db.collection('orders')
        .where({
          status: 'unpaid'
        })
        .count()
      
      const cancelledCount = await db.collection('orders')
        .where({
          status: 'cancelled'
        })
        .count()
      
      return {
        success: true,
        totalRevenue: totalRevenue.toFixed(2),
        paidCount: paidOrders.data.length,
        unpaidCount: unpaidCount.total,
        cancelledCount: cancelledCount.total
      }
    } else if (action === 'getAdminOrdersPaged') {
      // 管理员获取订单（分页）
      const { status, page = 1, pageSize = 20 } = event
      let query = {}
      
      if (status === 'paid') {
        // 已支付订单（排除未支付和已取消）
        query.payStatus = 'paid'
      } else if (status === 'unpaid') {
        query.status = 'unpaid'
      } else if (status === 'cancelled') {
        query.status = 'cancelled'
      }
      
      const skip = (page - 1) * pageSize
      
      const result = await db.collection('orders')
        .where(query)
        .orderBy('createTime', 'desc')
        .skip(skip)
        .limit(pageSize)
        .get()
      
      return {
        success: true,
        orders: result.data
      }
    } else if (action === 'getOrderDetail') {
      // 获取订单详情
      const { orderId } = event
      const result = await db.collection('orders').doc(orderId).get()
      const order = result.data
      
      // 如果订单有地址信息，尝试从地址库中获取收件人信息
      if (order.address && order.userId) {
        try {
          // 查询用户的地址列表，匹配地址
          const addressResult = await db.collection('addresses')
            .where({
              userId: order.userId
            })
            .get()
          
          // 尝试匹配地址
          const matchedAddress = addressResult.data.find(addr => {
            const fullAddress = `${addr.province || ''} ${addr.city || ''} ${addr.district || ''} ${addr.detail || ''}`.trim()
            return order.address.includes(addr.detail) || fullAddress === order.address
          })
          
          if (matchedAddress) {
            order.receiverName = matchedAddress.name
            order.receiverPhone = matchedAddress.phone
          }
        } catch (err) {
          console.log('获取地址信息失败', err)
        }
      }
      
      return {
        success: true,
        order: order
      }
    }
    
    return {
      success: false,
      message: '未知操作'
    }
  } catch (err) {
    console.error('查询失败', err)
    return {
      success: false,
      message: '查询失败'
    }
  }
}
