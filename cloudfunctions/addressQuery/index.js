const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action } = event
  
  try {
    const openid = wxContext.OPENID
    
    if (action === 'getList') {
      // 获取地址列表
      const result = await db.collection('addresses')
        .where({ userId: openid })
        .orderBy('isDefault', 'desc')
        .orderBy('createTime', 'desc')
        .get()
      
      return {
        success: true,
        list: result.data
      }
    } else if (action === 'getDetail') {
      // 获取地址详情
      const { addressId } = event
      const result = await db.collection('addresses').doc(addressId).get()
      
      return {
        success: true,
        address: result.data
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
