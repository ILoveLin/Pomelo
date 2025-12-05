Component({
  properties: {
    show: {
      type: Boolean,
      value: false
    },
    isAdmin: {
      type: Boolean,
      value: false
    }
  },

  data: {
    avatarUrl: '',
    nickName: '',
    showAvatarSheet: false,
    showNicknameInput: false,
    tempNickname: ''
  },

  observers: {
    'show': function(show) {
      if (show) {
        // 弹窗显示时，从本地缓存获取已保存的头像和昵称
        const userInfo = wx.getStorageSync('userInfo') || {}
        this.setData({
          avatarUrl: userInfo.avatarUrl || '',
          nickName: userInfo.nickName || ''
        })
        console.log('弹窗显示，加载缓存的用户信息：', userInfo)
      }
    }
  },

  methods: {
    stopPropagation() {
      // 阻止事件冒泡
    },

    onClose() {
      // 可以直接关闭弹窗
      this.triggerEvent('close')
    },

    // 确认登录
    onConfirmLogin() {
      // 校验头像和昵称
      if (!this.data.avatarUrl) {
        wx.showToast({
          title: '请先设置头像',
          icon: 'none'
        })
        return
      }
      
      if (!this.data.nickName || this.data.nickName === '微信用户') {
        wx.showToast({
          title: '请先设置昵称',
          icon: 'none'
        })
        return
      }
      
      // 触发登录事件
      this.triggerEvent('login')
    },



    // 使用微信头像（从头像item点击）
    onChooseWechatAvatar(e) {
      const { avatarUrl } = e.detail
      console.log('获取到微信头像：', avatarUrl)
      
      if (avatarUrl) {
        this.setData({
          avatarUrl: avatarUrl
        })
        
        this.triggerEvent('avatarchange', { avatarUrl: avatarUrl })
        
        wx.showToast({
          title: '头像已选择',
          icon: 'success'
        })
      } else {
        wx.showToast({ title: '请选择头像', icon: 'none' })
      }
    },

    // 输入昵称
    onInputNickname() {
      this.setData({
        showNicknameInput: true,
        tempNickname: this.data.nickName
      })
    },

    onCloseNicknameInput() {
      this.setData({
        showNicknameInput: false
      })
    },

    onNicknameChange(e) {
      this.setData({
        tempNickname: e.detail.value
      })
    },

    onConfirmNickname() {
      const nickname = this.data.tempNickname.trim()
      if (nickname) {
        this.setData({
          nickName: nickname,
          showNicknameInput: false
        })
        this.triggerEvent('nicknamechange', { nickName: nickname })
        
        wx.showToast({
          title: '昵称已设置',
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: '请输入昵称',
          icon: 'none'
        })
      }
    }
  }
})
