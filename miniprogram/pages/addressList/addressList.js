const app = getApp()

Page({
  data: {
    addressList: [],
    startX: 0,
    startY: 0,
    loading: true,
    fromOrder: false
  },

  onLoad(options) {
    // 判断是否从下单页面跳转过来
    this.setData({
      fromOrder: options.from === 'order'
    })
    this.loadAddressList()
  },

  onShow() {
    // 每次显示页面时重新加载地址列表
    this.loadAddressList()
  },

  // 标签转换为CSS类名
  getTagClass(tag) {
    const tagMap = {
      '家': 'home',
      '公司': 'company',
      '客户': 'customer',
      '朋友': 'friend'
    }
    return tagMap[tag] || ''
  },

  // 加载地址列表
  async loadAddressList() {
    try {
      this.setData({ loading: true })
      
      const result = await wx.cloud.callFunction({
        name: 'addressQuery',
        data: {
          action: 'getList'
        }
      })

      if (result.result && result.result.success) {
        const list = result.result.list || []
        // 为每个地址添加tagClass
        list.forEach(item => {
          if (item.tag) {
            item.tagClass = this.getTagClass(item.tag)
          }
        })
        
        this.setData({
          addressList: list,
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (err) {
      console.error('加载地址列表失败', err)
      this.setData({ loading: false })
    }
  },

  // 新增地址
  addAddress() {
    wx.navigateTo({
      url: '/pages/addressEdit/addressEdit'
    })
  },

  // 触摸开始
  touchStart(e) {
    this.setData({
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY
    })
  },

  // 触摸移动
  touchMove(e) {
    const { index } = e.currentTarget.dataset
    const moveX = e.touches[0].clientX - this.data.startX
    const moveY = e.touches[0].clientY - this.data.startY
    
    // 判断是否为横向滑动
    if (Math.abs(moveX) > Math.abs(moveY) && Math.abs(moveX) > 20) {
      const addressList = this.data.addressList
      
      // 关闭其他项
      addressList.forEach((item, i) => {
        if (i !== index) {
          item.slideLeft = false
        }
      })
      
      // 左滑显示按钮
      if (moveX < -20) {
        addressList[index].slideLeft = true
      } else if (moveX > 20) {
        addressList[index].slideLeft = false
      }
      
      this.setData({
        addressList: addressList
      })
    }
  },

  // 触摸结束
  touchEnd(e) {
    // 重置起始位置
    this.setData({
      startX: 0,
      startY: 0
    })
  },

  // 选择地址（从下单页面跳转过来时）
  selectAddress(e) {
    console.log('=== selectAddress 被调用 ===')
    console.log('fromOrder:', this.data.fromOrder)
    
    if (!this.data.fromOrder) {
      console.log('不是从订单页面来的，不执行选择')
      return
    }
    
    const { index } = e.currentTarget.dataset
    console.log('点击的index:', index)
    
    const address = this.data.addressList[index]
    console.log('选中的地址:', address)
    
    // 保存选中的地址到全局变量
    app.globalData.selectedAddress = address
    console.log('已保存到全局变量')
    
    // 返回下单页面
    wx.navigateBack()
  },

  // 编辑地址
  editAddress(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/addressEdit/addressEdit?id=${id}`
    })
  },

  // 删除地址
  deleteAddress(e) {
    const { id } = e.currentTarget.dataset
    
    wx.showModal({
      title: '提示',
      content: '确定要删除这个地址吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' })
            
            const result = await wx.cloud.callFunction({
              name: 'addressUpdate',
              data: {
                action: 'delete',
                addressId: id
              }
            })

            wx.hideLoading()

            if (result.result && result.result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' })
              this.loadAddressList()
            } else {
              wx.showToast({ title: '删除失败', icon: 'none' })
            }
          } catch (err) {
            wx.hideLoading()
            console.error('删除地址失败', err)
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 设置默认地址
  async setDefault(e) {
    const { id } = e.currentTarget.dataset
    
    try {
      wx.showLoading({ title: '设置中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'addressUpdate',
        data: {
          action: 'setDefault',
          addressId: id
        }
      })

      wx.hideLoading()

      if (result.result && result.result.success) {
        wx.showToast({ title: '设置成功', icon: 'success' })
        this.loadAddressList()
      } else {
        wx.showToast({ title: '设置失败', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('设置默认地址失败', err)
      wx.showToast({ title: '设置失败', icon: 'none' })
    }
  }
})
