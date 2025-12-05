const app = getApp()

Page({
  data: {
    specs: [
      { label: '测试规格 (1个柚子)', value: '1', price: 0.01, weight: 1, hot: false },
      { label: '30-30.5斤 (10个精品中果)', value: '10', price: 180, weight: 30, hot: false },
      { label: '36-36.5斤 (12个精品中果)', value: '12', price: 216, weight: 36, hot: true },
      { label: '50-50.5斤 (23-25个精品中果)', value: '25', price: 300, weight: 50, hot: false }
    ],
    selectedSpec: '1',
    selectedSpecLabel: '测试规格 (1个柚子)',
    quantity: 1,
    estimateWeight: 0,
    estimatePrice: 0
  },

  onLoad(options) {
    this.calculateEstimate()
  },

  onShow() {
    // 从确认页返回时的处理
  },

  // 选择规格
  onSpecSelect(e) {
    const value = e.currentTarget.dataset.value
    const spec = this.data.specs.find(s => s.value === value)
    this.setData({
      selectedSpec: value,
      selectedSpecLabel: spec ? spec.label : ''
    })
    this.calculateEstimate()
  },

  onQuantityChange(e) {
    const type = e.currentTarget.dataset.type
    let quantity = this.data.quantity
    
    if (type === 'plus') {
      quantity++
    } else if (type === 'minus' && quantity > 1) {
      quantity--
    }
    
    this.setData({ quantity })
    this.calculateEstimate()
  },

  onQuantityInput(e) {
    let quantity = parseInt(e.detail.value) || 1
    
    // 限制最小值为1
    if (quantity < 1) {
      quantity = 1
    }
    
    // 限制最大值为999
    if (quantity > 999) {
      quantity = 999
    }
    
    this.setData({ quantity })
    this.calculateEstimate()
  },

  onQuantityBlur(e) {
    let quantity = parseInt(e.detail.value) || 1
    
    // 确保失焦时数量至少为1
    if (quantity < 1) {
      quantity = 1
      this.setData({ quantity })
      this.calculateEstimate()
    }
  },

  calculateEstimate() {
    const { selectedSpec, quantity, specs } = this.data
    const spec = specs.find(s => s.value === selectedSpec)
    
    if (spec) {
      const totalPrice = spec.price * quantity
      const totalWeight = spec.weight * quantity
      
      this.setData({
        estimateWeight: totalWeight,
        estimatePrice: totalPrice.toFixed(2)
      })
    }
  },

  // 跳转到确认订单页面
  goToConfirm() {
    // 检查登录状态
    if (!app.globalData.userInfo) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        success: (res) => {
          if (res.confirm) {
            wx.switchTab({ url: '/pages/mine/mine' })
          }
        }
      })
      return
    }

    // 将选择的规格信息存到全局
    app.globalData.orderData = {
      spec: this.data.selectedSpec,
      specLabel: this.data.selectedSpecLabel,
      quantity: this.data.quantity,
      estimateWeight: this.data.estimateWeight,
      estimatePrice: this.data.estimatePrice
    }

    wx.navigateTo({
      url: '/pages/orderConfirm/orderConfirm'
    })
  }
})
