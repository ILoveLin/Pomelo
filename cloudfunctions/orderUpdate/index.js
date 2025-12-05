const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, orderId } = event
  
  try {
    if (action === 'updateWeight') {
      // 更新称重信息
      const { actualWeight, totalPrice, shippingFee, weightImage } = event
      
      await db.collection('orders').doc(orderId).update({
        data: {
          actualWeight,
          totalPrice,
          shippingFee,
          weightImage,
          updateTime: Date.now()
        }
      })
      
      return { success: true }
    } else if (action === 'ship') {
      // 发货
      const { expressNo, expressCompany, expressImage } = event
      
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'shipped',
          expressNo,
          expressCompany,
          expressImage,
          shipTime: Date.now(),
          updateTime: Date.now()
        }
      })
      
      return { success: true }
    } else if (action === 'reject') {
      // 打回订单
      const { rejectReason } = event
      
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'rejected',
          rejectReason,
          rejectTime: Date.now(),
          updateTime: Date.now()
        }
      })
      
      return { success: true }
    } else if (action === 'createPayment') {
      // 创建支付订单
      const order = await db.collection('orders').doc(orderId).get()
      
      if (!order.data) {
        return { success: false, message: '订单不存在' }
      }
      
      // 检查订单状态
      if (order.data.status !== 'unpaid') {
        return { success: false, message: '订单状态不正确' }
      }
      
      // 检查是否过期
      if (Date.now() > order.data.payExpireTime) {
        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'cancelled',
            cancelReason: '支付超时自动取消',
            cancelTime: Date.now(),
            updateTime: Date.now()
          }
        })
        return { success: false, message: '订单已超时' }
      }
      
      // 这里应该调用微信支付统一下单接口
      // 暂时返回模拟数据
      return {
        success: true,
        payment: {
          // 微信支付参数（实际应该调用云支付API获取）
          timeStamp: '',
          nonceStr: '',
          package: '',
          signType: 'MD5',
          paySign: ''
        }
      }
    } else if (action === 'pay') {
      // 确认支付成功
      const order = await db.collection('orders').doc(orderId).get()
      
      if (!order.data) {
        return { success: false, message: '订单不存在' }
      }
      
      // 检查订单状态
      if (order.data.status !== 'unpaid') {
        return { success: false, message: '订单状态不正确' }
      }
      
      // 支付成功后直接进入待发货状态
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'pending',
          payStatus: 'paid',
          payTime: Date.now(),
          updateTime: Date.now()
        }
      })
      
      return { success: true }
    } else if (action === 'cancel') {
      // 取消订单
      const wxContext = cloud.getWXContext()
      
      // 获取订单信息
      const order = await db.collection('orders').doc(orderId).get()
      
      if (!order.data) {
        return { success: false, message: '订单不存在' }
      }
      
      // 检查是否是订单所有者
      if (order.data.userId !== wxContext.OPENID) {
        return { success: false, message: '无权操作' }
      }
      
      // 只有未支付状态可以取消
      if (order.data.status !== 'unpaid') {
        return { success: false, message: '当前状态不能取消订单' }
      }
      
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'cancelled',
          cancelReason: '用户取消',
          cancelTime: Date.now(),
          updateTime: Date.now()
        }
      })
      
      return { success: true }
    } else if (action === 'clearAll') {
      // 清空所有订单（测试功能）
      const orders = await db.collection('orders').get()
      
      console.log(`找到 ${orders.data.length} 条订单记录`)
      
      // 批量删除
      const deletePromises = orders.data.map(order => {
        return db.collection('orders').doc(order._id).remove()
      })
      
      await Promise.all(deletePromises)
      
      console.log('所有订单已删除')
      
      return {
        success: true,
        message: `成功删除 ${orders.data.length} 条订单记录`,
        count: orders.data.length
      }
    } else if (action === 'clearShipping') {
      // 清空待发货和已发货订单（测试功能）
      const orders = await db.collection('orders')
        .where({
          status: _.in(['pending', 'shipped'])
        })
        .get()
      
      console.log(`找到 ${orders.data.length} 条待发货/已发货订单`)
      
      // 批量删除
      const deletePromises = orders.data.map(order => {
        return db.collection('orders').doc(order._id).remove()
      })
      
      await Promise.all(deletePromises)
      
      console.log('待发货/已发货订单已删除')
      
      return {
        success: true,
        message: `成功删除 ${orders.data.length} 条待发货/已发货订单`,
        count: orders.data.length
      }
    }
    
    return {
      success: false,
      message: '未知操作'
    }
  } catch (err) {
    console.error('更新失败', err)
    return {
      success: false,
      message: '更新失败'
    }
  }
}
