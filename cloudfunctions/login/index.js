const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

// 管理员openid列表（需要配置）
const ADMIN_OPENIDS = [
  // 'your-admin-openid-here'
  "oP1RE1-RSel40pVQkQ3mVChc84Wg"
]

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { userInfo } = event
  
  console.log('========== 云函数 login 开始执行 ==========')
  console.log('传入的 userInfo:', userInfo)
  console.log('openid:', wxContext.OPENID)
  
  try {
    const openid = wxContext.OPENID
    const isAdmin = ADMIN_OPENIDS.includes(openid)
    
    console.log('是否管理员:', isAdmin)
    
    // 查询用户信息
    const userCollection = db.collection('users')
    const existUser = await userCollection.where({ openid }).get()
    
    console.log('数据库查询结果:', existUser)
    
    let savedUserInfo = null
    
    if (existUser.data.length > 0) {
      // 用户已存在，获取保存的信息
      savedUserInfo = existUser.data[0]
      
      // 如果传入了新的用户信息，则更新
      if (userInfo) {
        await userCollection.doc(existUser.data[0]._id).update({
          data: {
            nickName: userInfo.nickName,
            avatarUrl: userInfo.avatarUrl,
            lastLoginTime: Date.now()
          }
        })
        savedUserInfo.nickName = userInfo.nickName
        savedUserInfo.avatarUrl = userInfo.avatarUrl
      } else {
        // 只更新登录时间
        await userCollection.doc(existUser.data[0]._id).update({
          data: {
            lastLoginTime: Date.now()
          }
        })
      }
    } else {
      // 新用户，创建记录
      const addResult = await userCollection.add({
        data: {
          openid,
          nickName: userInfo?.nickName || '',
          avatarUrl: userInfo?.avatarUrl || '',
          createTime: Date.now(),
          lastLoginTime: Date.now()
        }
      })
      
      savedUserInfo = {
        _id: addResult._id,
        openid,
        nickName: userInfo?.nickName || '',
        avatarUrl: userInfo?.avatarUrl || '',
        createTime: Date.now(),
        lastLoginTime: Date.now()
      }
    }
    
    // 确保返回完整的用户信息
    const returnUserInfo = {
      nickName: savedUserInfo?.nickName || '',
      avatarUrl: savedUserInfo?.avatarUrl || ''
    }
    
    console.log('返回用户信息：', returnUserInfo)
    
    return {
      success: true,
      isAdmin,
      openid,
      userInfo: returnUserInfo
    }
  } catch (err) {
    console.error('登录失败', err)
    return {
      success: false,
      message: '登录失败'
    }
  }
}
