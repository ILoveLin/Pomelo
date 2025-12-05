const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action } = event
  
  try {
    const openid = wxContext.OPENID
    
    if (action === 'add') {
      // 新增地址
      const { address } = event
      
      // 检查是否是第一个地址，如果是则设为默认
      const count = await db.collection('addresses')
        .where({ userId: openid })
        .count()
      
      const isDefault = count.total === 0
      
      const result = await db.collection('addresses').add({
        data: {
          userId: openid,
          name: address.name,
          phone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          detail: address.detail,
          tag: address.tag || '',
          isDefault: isDefault,
          createTime: Date.now(),
          updateTime: Date.now()
        }
      })
      
      return {
        success: true,
        addressId: result._id
      }
    } else if (action === 'update') {
      // 更新地址
      const { addressId, address } = event
      
      await db.collection('addresses').doc(addressId).update({
        data: {
          name: address.name,
          phone: address.phone,
          province: address.province,
          city: address.city,
          district: address.district,
          detail: address.detail,
          tag: address.tag || '',
          updateTime: Date.now()
        }
      })
      
      return {
        success: true
      }
    } else if (action === 'delete') {
      // 删除地址
      const { addressId } = event
      
      await db.collection('addresses').doc(addressId).remove()
      
      return {
        success: true
      }
    } else if (action === 'setDefault') {
      // 设置默认地址
      const { addressId } = event
      
      // 先取消所有默认地址
      await db.collection('addresses')
        .where({ userId: openid })
        .update({
          data: {
            isDefault: false
          }
        })
      
      // 设置新的默认地址
      await db.collection('addresses').doc(addressId).update({
        data: {
          isDefault: true
        }
      })
      
      return {
        success: true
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
