App({
  onLaunch() {
    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true,
        env: 'cloud1-2g57rf7vbc3e91ee' // 替换为你的云开发环境ID
      })
    }

    // 获取用户信息
    this.getUserInfo()
  },

  getUserInfo() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo
    }
  },

  globalData: {
    userInfo: null,
    isAdmin: false // 管理员标识，可通过云函数验证
  }
})
