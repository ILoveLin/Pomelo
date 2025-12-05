const app = getApp()

Page({
  data: {
    activeTab: 'pending',
    orders: []
  },

  onLoad() {
    // 检查管理员权限
    if (!app.globalData.isAdmin) {
      wx.showModal({
        title: '提示',
        content: '无管理员权限',
        showCancel: false,
        success: () => {
          wx.navigateBack()
        }
      })
      return
    }
    
    this.loadOrders()
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab })
    this.loadOrders()
  },

  async loadOrders() {
    wx.showLoading({ title: '加载中...' })

    try {
      const result = await wx.cloud.callFunction({
        name: 'orderQuery',
        data: {
          action: 'getAdminOrders',
          status: this.data.activeTab
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const orders = result.result.orders.map(order => ({
          ...order,
          statusText: this.getStatusText(order.status)
        }))
        this.setData({ orders })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('加载订单失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  getStatusText(status) {
    const statusMap = {
      'unpaid': '待支付',
      'pending': '待发货',
      'shipped': '已发货',
      'completed': '已完成',
      'cancelled': '已取消'
    }
    return statusMap[status] || status
  },

  handleOrder(e) {
    const { id, action } = e.currentTarget.dataset
    
    if (action === 'detail') {
      wx.navigateTo({
        url: `/pages/orderDetail/orderDetail?id=${id}&admin=true`
      })
    }
  }
})
