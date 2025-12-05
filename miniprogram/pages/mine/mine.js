const app = getApp()

Page({
  data: {
    userInfo: null,
    isAdmin: false,
    // 用户订单数量
    unpaidCount: 0,
    pendingCount: 0,
    shippedCount: 0,
    // 管理员数据
    totalRevenue: '0.00',
    paidCount: 0,
    adminUnpaidCount: 0,
    cancelledCount: 0,
    tempNickname: '',
    showProfileSetup: false
  },

  onShow() {
    // 从缓存或全局数据中恢复用户信息
    const cachedUserInfo = wx.getStorageSync('userInfo')
    const cachedIsAdmin = wx.getStorageSync('isAdmin')
    
    if (cachedUserInfo) {
      app.globalData.userInfo = cachedUserInfo
      app.globalData.isAdmin = cachedIsAdmin || false
    }
    
    this.setData({
      userInfo: app.globalData.userInfo,
      isAdmin: app.globalData.isAdmin
    })
    
    console.log('onShow - 当前用户信息：', this.data.userInfo)
    console.log('onShow - 是否管理员：', this.data.isAdmin)
    
    if (this.data.userInfo) {
      this.loadOrderCount()
    }
  },

  async onLogin() {
    try {
      console.log('开始登录流程...')
      
      // 先调用云函数登录，不传用户信息，只获取 openid 和已保存的信息
      console.log('调用 login 云函数...')
      const loginResult = await wx.cloud.callFunction({
        name: 'login',
        data: {}
      })

      console.log('云函数返回结果：', loginResult)

      if (loginResult.result && loginResult.result.success) {
        const savedUserInfo = loginResult.result.userInfo || { nickName: '', avatarUrl: '' }
        const isAdmin = loginResult.result.isAdmin || false
        const openid = loginResult.result.openid
        
        // 打印 openid 到控制台
        console.log('========================================')
        console.log('云函数调用成功！')
        console.log('用户 OpenID：', openid)
        console.log('是否管理员：', isAdmin ? '是' : '否')
        console.log('数据库中的用户信息：', savedUserInfo)
        console.log('数据库中的昵称：', savedUserInfo.nickName)
        console.log('数据库中的头像：', savedUserInfo.avatarUrl)
        console.log('========================================')
        
        // 检查是否已经设置过头像昵称
        const hasProfile = savedUserInfo && 
                          savedUserInfo.nickName && 
                          savedUserInfo.nickName !== '微信用户' && 
                          savedUserInfo.nickName !== ''
        
        if (hasProfile) {
          // 已经设置过，直接使用数据库中的信息登录
          console.log('用户已设置过头像昵称，直接登录')
          
          app.globalData.userInfo = savedUserInfo
          app.globalData.isAdmin = isAdmin
          
          wx.setStorageSync('userInfo', savedUserInfo)
          wx.setStorageSync('isAdmin', isAdmin)
          
          this.setData({
            userInfo: savedUserInfo,
            isAdmin: isAdmin
          })
          
          wx.showToast({ 
            title: isAdmin ? '欢迎回来，管理员！' : '欢迎回来！', 
            icon: 'success' 
          })
          
          this.loadOrderCount()
        } else {
          // 首次登录或未设置，弹出设置弹窗，但不立即设置为登录状态
          console.log('首次登录或未完成设置，弹出设置弹窗')
          
          // 暂存 openid 和 isAdmin，但不设置 userInfo（保持未登录状态）
          app.globalData.openid = openid
          app.globalData.tempIsAdmin = isAdmin
          
          // 显示资料设置弹窗
          this.setData({
            showProfileSetup: true
          })
        }
      } else {
        console.error('登录失败，云函数返回 success=false')
        const errorMsg = loginResult.result?.message || '登录失败，请重试'
        wx.showModal({
          title: '登录失败',
          content: errorMsg,
          showCancel: false
        })
      }
    } catch (err) {
      console.error('========================================')
      console.error('登录异常详情：')
      console.error('错误对象：', err)
      console.error('错误信息：', err.errMsg || err.message)
      console.error('错误堆栈：', err.stack)
      console.error('========================================')
      
      if (err.errMsg && err.errMsg.includes('getUserProfile:fail auth deny')) {
        wx.showToast({ title: '取消登录', icon: 'none' })
      } else if (err.errMsg && err.errMsg.includes('cloud.callFunction')) {
        wx.showModal({
          title: '登录失败',
          content: '云函数调用失败，请检查：\n1. 云开发环境是否开通\n2. login云函数是否已部署\n3. 网络连接是否正常',
          showCancel: false
        })
      } else {
        wx.showModal({
          title: '登录失败',
          content: err.errMsg || err.message || '未知错误，请查看控制台',
          showCancel: false
        })
      }
    }
  },

  async loadOrderCount() {
    try {
      // 加载用户订单数据
      const userResult = await wx.cloud.callFunction({
        name: 'orderQuery',
        data: {
          action: 'getUserCount'
        }
      })

      if (userResult.result.success) {
        this.setData({
          unpaidCount: userResult.result.unpaidCount || 0,
          pendingCount: userResult.result.pendingCount || 0,
          shippedCount: userResult.result.shippedCount || 0
        })
      }

      // 如果是管理员，额外加载管理员数据
      if (this.data.isAdmin) {
        const adminResult = await wx.cloud.callFunction({
          name: 'orderQuery',
          data: {
            action: 'getAdminCount'
          }
        })

        if (adminResult.result.success) {
          this.setData({
            totalRevenue: adminResult.result.totalRevenue || '0.00',
            paidCount: adminResult.result.paidCount || 0,
            adminUnpaidCount: adminResult.result.unpaidCount || 0,
            cancelledCount: adminResult.result.cancelledCount || 0
          })
        }
      }
    } catch (err) {
      console.error('获取订单数量失败', err)
    }
  },

  goToOrderList(e) {
    if (!this.data.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    
    const { status, role } = e.currentTarget.dataset
    // role: user 表示查看自己的订单，admin 表示查看所有订单
    const isAdminView = role === 'admin'
    
    wx.navigateTo({
      url: `/pages/orderList/orderList?status=${status}&admin=${isAdminView}`
    })
  },

  goToAdmin() {
    wx.navigateTo({
      url: '/pages/admin/admin'
    })
  },

  goToAddressList() {
    if (!this.data.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    
    wx.navigateTo({
      url: '/pages/addressList/addressList'
    })
  },

  // 关闭资料设置弹窗
  onCloseProfileSetup() {
    // 关闭弹窗，清除临时数据
    app.globalData.openid = null
    app.globalData.tempIsAdmin = false
    
    this.setData({
      showProfileSetup: false
    })
  },

  // 确认登录
  async onConfirmLogin() {
    // 从本地缓存获取用户信息（因为头像和昵称已经保存到缓存）
    const userInfo = wx.getStorageSync('userInfo') || {}
    
    // 校验头像和昵称
    if (!userInfo.avatarUrl) {
      wx.showToast({
        title: '请先设置头像',
        icon: 'none'
      })
      return
    }
    
    if (!userInfo.nickName || userInfo.nickName === '微信用户') {
      wx.showToast({
        title: '请先设置昵称',
        icon: 'none'
      })
      return
    }
    
    // 更新到数据库
    try {
      wx.showLoading({ title: '登录中...' })
      
      // 调用云函数保存用户信息
      await wx.cloud.callFunction({
        name: 'login',
        data: {
          userInfo: userInfo
        }
      })
      
      wx.hideLoading()
      
      // 获取 isAdmin 状态
      const isAdmin = app.globalData.tempIsAdmin || false
      
      // 设置为登录状态
      app.globalData.userInfo = userInfo
      app.globalData.isAdmin = isAdmin
      
      wx.setStorageSync('userInfo', userInfo)
      wx.setStorageSync('isAdmin', isAdmin)
      
      this.setData({
        userInfo: userInfo,
        isAdmin: isAdmin
      })
      
      // 清除临时数据
      app.globalData.openid = null
      app.globalData.tempIsAdmin = false
      
      // 关闭弹窗
      this.setData({
        showProfileSetup: false
      })
      
      wx.showToast({
        title: isAdmin ? '欢迎，管理员！' : '登录成功！',
        icon: 'success'
      })
      
      // 加载订单数量
      this.loadOrderCount()
    } catch (err) {
      wx.hideLoading()
      console.error('登录失败', err)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    }
  },

  // 头像变更
  async onProfileAvatarChange(e) {
    const { avatarUrl } = e.detail
    console.log('头像变更：', avatarUrl)
    
    try {
      wx.showLoading({ title: '处理中...' })
      
      let finalAvatarUrl = avatarUrl
      
      // 如果是网络图片（微信头像），尝试下载并上传到云存储
      if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
        console.log('检测到网络图片，尝试下载到本地')
        
        try {
          const downloadRes = await wx.downloadFile({
            url: avatarUrl
          })
          console.log('下载结果：', downloadRes)
          
          // 检查下载是否成功
          if (downloadRes.statusCode === 200 && downloadRes.tempFilePath) {
            console.log('下载成功，临时路径：', downloadRes.tempFilePath)
            
            // 上传到云存储
            const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
            console.log('开始上传到云存储，路径：', cloudPath)
            
            const uploadResult = await wx.cloud.uploadFile({
              cloudPath,
              filePath: downloadRes.tempFilePath
            })
            
            console.log('上传成功，云存储ID：', uploadResult.fileID)
            finalAvatarUrl = uploadResult.fileID
          } else {
            console.warn('下载失败，直接使用网络URL')
            finalAvatarUrl = avatarUrl
          }
        } catch (downloadErr) {
          console.warn('下载或上传失败，直接使用网络URL', downloadErr)
          finalAvatarUrl = avatarUrl
        }
      } else {
        // 本地图片，直接上传到云存储
        console.log('本地图片，直接上传到云存储')
        const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
        
        const uploadResult = await wx.cloud.uploadFile({
          cloudPath,
          filePath: avatarUrl
        })
        
        console.log('上传成功，云存储ID：', uploadResult.fileID)
        finalAvatarUrl = uploadResult.fileID
      }
      
      wx.hideLoading()
      
      // 更新到本地缓存（不更新 this.data.userInfo，保持未登录状态）
      const userInfo = wx.getStorageSync('userInfo') || {}
      userInfo.avatarUrl = finalAvatarUrl
      wx.setStorageSync('userInfo', userInfo)
      
      console.log('头像已更新到本地缓存，URL：', finalAvatarUrl)
    } catch (err) {
      wx.hideLoading()
      console.error('保存头像失败', err)
      wx.showToast({ title: '保存失败：' + (err.message || err.errMsg || '未知错误'), icon: 'none', duration: 3000 })
    }
  },

  // 昵称变更
  async onProfileNicknameChange(e) {
    const { nickName } = e.detail
    console.log('昵称变更：', nickName)
    
    // 更新到本地缓存（不更新 this.data.userInfo，保持未登录状态）
    const userInfo = wx.getStorageSync('userInfo') || {}
    userInfo.nickName = nickName
    wx.setStorageSync('userInfo', userInfo)
    
    console.log('昵称已更新到本地缓存')
  },

  // 自动设置头像昵称流程（保留旧方法以防需要）
  async autoSetupProfile(isAdmin) {
    try {
      // 1. 先选择头像
      const avatarResult = await this.chooseAvatarWithPrompt(isAdmin)
      if (!avatarResult) {
        console.log('用户取消选择头像')
        return
      }
      
      // 2. 再输入昵称
      const nicknameResult = await this.inputNicknameWithPrompt()
      if (!nicknameResult) {
        console.log('用户取消输入昵称')
        return
      }
      
      // 3. 显示完成提示
      wx.showModal({
        title: '设置完成',
        content: '您的头像和昵称已保存\n下次登录将自动加载',
        confirmText: '好的',
        showCancel: false,
        success: () => {
          this.loadOrderCount()
        }
      })
    } catch (err) {
      console.error('设置头像昵称失败', err)
    }
  },

  // 弹出头像选择
  chooseAvatarWithPrompt(isAdmin) {
    return new Promise((resolve) => {
      wx.showModal({
        title: isAdmin ? '欢迎，管理员！' : '欢迎使用',
        content: '请选择您的头像',
        confirmText: '选择头像',
        cancelText: '跳过',
        success: async (res) => {
          if (res.confirm) {
            try {
              // 选择图片
              const chooseResult = await wx.chooseImage({
                count: 1,
                sizeType: ['compressed'],
                sourceType: ['album', 'camera']
              })
              
              const tempFilePath = chooseResult.tempFilePaths[0]
              console.log('选择的头像：', tempFilePath)
              
              wx.showLoading({ title: '上传中...' })
              
              // 上传到云存储
              const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
              const uploadResult = await wx.cloud.uploadFile({
                cloudPath,
                filePath: tempFilePath
              })
              
              wx.hideLoading()
              
              // 更新用户信息
              const userInfo = this.data.userInfo || {}
              userInfo.avatarUrl = uploadResult.fileID
              
              this.setData({ userInfo })
              app.globalData.userInfo = userInfo
              wx.setStorageSync('userInfo', userInfo)
              
              // 更新到数据库
              await this.updateUserProfile()
              
              console.log('头像已上传并保存到数据库')
              wx.showToast({ title: '头像已保存', icon: 'success' })
              
              resolve(true)
            } catch (err) {
              wx.hideLoading()
              console.error('上传头像失败', err)
              wx.showToast({ title: '上传失败', icon: 'none' })
              resolve(false)
            }
          } else {
            resolve(false)
          }
        }
      })
    })
  },

  // 弹出昵称输入
  inputNicknameWithPrompt() {
    return new Promise((resolve) => {
      wx.showModal({
        title: '设置昵称',
        content: '请输入您的昵称',
        editable: true,
        placeholderText: '请输入昵称',
        confirmText: '确定',
        cancelText: '跳过',
        success: async (res) => {
          if (res.confirm && res.content && res.content.trim()) {
            const nickname = res.content.trim()
            
            // 更新用户信息
            const userInfo = this.data.userInfo || {}
            userInfo.nickName = nickname
            
            this.setData({ userInfo })
            app.globalData.userInfo = userInfo
            wx.setStorageSync('userInfo', userInfo)
            
            // 更新到数据库
            await this.updateUserProfile()
            
            console.log('昵称已保存到数据库')
            wx.showToast({ title: '昵称已保存', icon: 'success' })
            
            resolve(true)
          } else {
            resolve(false)
          }
        }
      })
    })
  },

  // 选择头像（页面上的按钮触发）
  async onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    console.log('========================================')
    console.log('用户选择头像')
    console.log('临时文件路径：', avatarUrl)
    console.log('========================================')
    
    if (!avatarUrl) {
      console.error('头像路径为空')
      wx.showToast({ title: '请选择头像', icon: 'none' })
      return
    }
    
    try {
      wx.showLoading({ title: '上传中...' })
      
      // 上传到云存储
      const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
      console.log('开始上传到云存储，路径：', cloudPath)
      
      const uploadResult = await wx.cloud.uploadFile({
        cloudPath,
        filePath: avatarUrl
      })
      
      console.log('上传成功，云存储ID：', uploadResult.fileID)
      wx.hideLoading()
      
      // 更新用户信息
      const userInfo = this.data.userInfo || {}
      userInfo.avatarUrl = uploadResult.fileID
      
      console.log('更新后的用户信息：', userInfo)
      
      this.setData({ userInfo })
      app.globalData.userInfo = userInfo
      wx.setStorageSync('userInfo', userInfo)
      
      // 更新到数据库
      console.log('开始更新到数据库...')
      await this.updateUserProfile()
      
      console.log('头像已上传并保存到数据库')
      wx.showToast({ title: '头像已保存', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('========================================')
      console.error('上传头像失败')
      console.error('错误信息：', err)
      console.error('错误详情：', err.errMsg || err.message)
      console.error('========================================')
      wx.showToast({ title: '上传失败：' + (err.errMsg || '未知错误'), icon: 'none', duration: 3000 })
    }
  },

  // 输入昵称
  onNicknameInput(e) {
    this.setData({
      tempNickname: e.detail.value
    })
  },

  // 昵称输入完成
  async onNicknameBlur() {
    const nickname = this.data.tempNickname
    if (nickname && nickname.trim()) {
      const userInfo = this.data.userInfo || {}
      userInfo.nickName = nickname.trim()
      
      this.setData({ 
        userInfo,
        tempNickname: '' 
      })
      app.globalData.userInfo = userInfo
      wx.setStorageSync('userInfo', userInfo)
      
      // 更新到数据库
      await this.updateUserProfile()
      
      console.log('昵称已保存到数据库')
      
      // 检查是否头像和昵称都已设置
      if (userInfo.avatarUrl && userInfo.nickName) {
        wx.showModal({
          title: '设置完成',
          content: '您的头像和昵称已保存\n下次登录将自动加载',
          confirmText: '好的',
          showCancel: false
        })
        
        // 加载订单数量
        this.loadOrderCount()
      } else {
        wx.showToast({ title: '昵称已保存', icon: 'success' })
      }
    }
  },

  // 更新用户资料到数据库
  async updateUserProfile() {
    try {
      await wx.cloud.callFunction({
        name: 'login',
        data: {
          userInfo: this.data.userInfo
        }
      })
      console.log('用户资料已更新到数据库')
    } catch (err) {
      console.error('更新用户资料失败', err)
    }
  },

  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除全局数据
          app.globalData.userInfo = null
          app.globalData.isAdmin = false
          
          // 清除本地缓存
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('isAdmin')
          
          // 更新页面
          this.setData({
            userInfo: null,
            isAdmin: false,
            pendingCount: 0,
            unauditedCount: 0,
            tempNickname: ''
          })
          
          wx.showToast({ title: '已退出登录', icon: 'success' })
        }
      }
    })
  },

  // 清空所有订单（测试功能）
  async clearAllOrders() {
    wx.showModal({
      title: '⚠️ 危险操作',
      content: '确定要删除所有订单吗？此操作不可恢复！',
      confirmText: '确认删除',
      confirmColor: '#ff4444',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          
          try {
            const result = await wx.cloud.callFunction({
              name: 'orderUpdate',
              data: {
                action: 'clearAll'
              }
            })

            wx.hideLoading()

            if (result.result.success) {
              wx.showModal({
                title: '删除成功',
                content: result.result.message,
                showCancel: false,
                success: () => {
                  // 刷新订单数量
                  this.loadOrderCount()
                }
              })
            } else {
              wx.showToast({ 
                title: result.result.message || '删除失败', 
                icon: 'none' 
              })
            }
          } catch (err) {
            wx.hideLoading()
            console.error('删除订单失败', err)
            wx.showToast({ 
              title: '删除失败: ' + (err.errMsg || '未知错误'), 
              icon: 'none',
              duration: 3000
            })
          }
        }
      }
    })
  },

  // 清空待发货和已发货订单（测试功能）
  async clearShippingOrders() {
    wx.showModal({
      title: '⚠️ 确认操作',
      content: '确定要删除所有待发货和已发货的订单吗？',
      confirmText: '确认删除',
      confirmColor: '#ff9800',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          
          try {
            const result = await wx.cloud.callFunction({
              name: 'orderUpdate',
              data: {
                action: 'clearShipping'
              }
            })

            wx.hideLoading()

            if (result.result.success) {
              wx.showModal({
                title: '删除成功',
                content: result.result.message,
                showCancel: false,
                success: () => {
                  // 刷新订单数量
                  this.loadOrderCount()
                }
              })
            } else {
              wx.showToast({ 
                title: result.result.message || '删除失败', 
                icon: 'none' 
              })
            }
          } catch (err) {
            wx.hideLoading()
            console.error('删除订单失败', err)
            wx.showToast({ 
              title: '删除失败: ' + (err.errMsg || '未知错误'), 
              icon: 'none',
              duration: 3000
            })
          }
        }
      }
    })
  }
})
