Page({
  data: {
    status: '',
    orders: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    isAdmin: false,
    pageTitle: '订单列表'
  },

  onLoad(options) {
    // admin参数：true表示查看所有订单（管理员视图），false或不传表示查看自己的订单
    const isAdminView = options.admin === 'true'
    
    // 管理员视图每页20条，用户视图每页10条
    const pageSize = isAdminView ? 20 : 10
    
    // 设置页面标题
    const titleMap = {
      'unpaid': '待付款',
      'pending': '待发货',
      'shipped': '待收货',
      'paid': '已支付订单',
      'cancelled': '已取消订单'
    }
    
    const pageTitle = titleMap[options.status] || '订单列表'
    
    wx.setNavigationBarTitle({
      title: pageTitle
    })
    
    if (options.status) {
      this.setData({ 
        status: options.status,
        isAdmin: isAdminView,
        pageSize: pageSize,
        pageTitle: pageTitle
      })
    }
    this.loadOrders(true)
  },

  async loadOrders(refresh = false) {
    if (this.data.loading) return
    if (!refresh && !this.data.hasMore) return

    this.setData({ loading: true })
    
    if (refresh) {
      wx.showLoading({ title: '加载中...' })
    }

    try {
      const { status, page, pageSize, isAdmin } = this.data
      
      const result = await wx.cloud.callFunction({
        name: 'orderQuery',
        data: {
          action: isAdmin ? 'getAdminOrdersPaged' : 'getUserOrdersPaged',
          status: status,
          page: page,
          pageSize: pageSize
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const newOrders = result.result.orders.map(order => ({
          ...order,
          statusText: this.getStatusText(order.status),
          createTime: this.formatTime(order.createTime)
        }))
        
        const orders = refresh ? newOrders : [...this.data.orders, ...newOrders]
        const hasMore = newOrders.length === pageSize
        
        this.setData({ 
          orders,
          hasMore,
          loading: false,
          page: page + 1
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('加载订单失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
      this.setData({ loading: false })
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ 
      page: 1,
      orders: [],
      hasMore: true
    })
    this.loadOrders(true)
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadOrders(false)
  },

  getStatusText(status) {
    const statusMap = {
      'unpaid': '待支付',
      'unaudited': '待审核',
      'pending': '待发货',
      'shipped': '已发货',
      'completed': '已完成',
      'cancelled': '已取消'
    }
    return statusMap[status] || status
  },

  formatTime(timestamp) {
    const date = new Date(timestamp)
    const Y = date.getFullYear()
    const M = (date.getMonth() + 1).toString().padStart(2, '0')
    const D = date.getDate().toString().padStart(2, '0')
    const h = date.getHours().toString().padStart(2, '0')
    const m = date.getMinutes().toString().padStart(2, '0')
    return `${Y}-${M}-${D} ${h}:${m}`
  },

  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/orderDetail/orderDetail?id=${id}`
    })
  }
})
