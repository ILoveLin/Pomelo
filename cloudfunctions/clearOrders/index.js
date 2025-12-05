const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    // 获取所有订单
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
  } catch (err) {
    console.error('删除订单失败', err)
    return {
      success: false,
      message: '删除失败: ' + err.message
    }
  }
}
