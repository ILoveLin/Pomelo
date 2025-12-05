const app = getApp()

Page({
  data: {
    order: null,
    isAdmin: false,
    actualWeight: '',
    totalPrice: '',
    shippingFee: '',
    expressNo: '',
    expressCompany: '',
    weightImage: '',
    expressImage: '',
    countdownText: '',
    countdownTimer: null
  },

  onLoad(options) {
    const { id, admin, pay } = options
    this.setData({
      orderId: id,
      isAdmin: admin === 'true',
      shouldPay: pay === 'true'
    })
    this.loadOrderDetail()
  },

  async loadOrderDetail() {
    wx.showLoading({ title: '加载中...' })

    try {
      const result = await wx.cloud.callFunction({
        name: 'orderQuery',
        data: {
          action: 'getOrderDetail',
          orderId: this.data.orderId
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const order = result.result.order
        
        // 添加状态文本
        order.statusText = this.getStatusText(order.status)
        
        this.setData({
          order,
          actualWeight: order.actualWeight || '',
          totalPrice: order.totalPrice || '',
          shippingFee: order.shippingFee || '',
          expressNo: order.expressNo || '',
          expressCompany: order.expressCompany || '',
          weightImage: order.weightImage || '',
          expressImage: order.expressImage || ''
        })
        
        // 如果是待支付状态，启动倒计时
        if (order.status === 'unpaid' && order.payExpireTime) {
          this.startCountdown()
        }
        
        // 如果需要支付且订单状态是未支付，自动弹出支付
        if (this.data.shouldPay && order.status === 'unpaid') {
          this.setData({ shouldPay: false })
          setTimeout(() => {
            this.payOrder()
          }, 500)
        }
      }
    } catch (err) {
      wx.hideLoading()
      console.error('加载订单详情失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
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

  // 启动倒计时
  startCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
    }

    const updateCountdown = () => {
      const { order } = this.data
      if (!order || !order.payExpireTime || order.status !== 'unpaid') {
        this.stopCountdown()
        return
      }

      const now = Date.now()
      const diff = order.payExpireTime - now

      if (diff <= 0) {
        this.setData({ countdownText: '已过期' })
        this.stopCountdown()
        // 刷新订单状态
        setTimeout(() => {
          this.loadOrderDetail()
        }, 1000)
        return
      }

      const minutes = Math.floor(diff / 60000)
      const seconds = Math.floor((diff % 60000) / 1000)
      
      this.setData({
        countdownText: `${minutes}分${seconds}秒`
      })
    }

    // 立即执行一次
    updateCountdown()
    
    // 每秒更新
    const timer = setInterval(updateCountdown, 1000)
    this.setData({ countdownTimer: timer })
  },

  // 停止倒计时
  stopCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
      this.setData({ countdownTimer: null })
    }
  },

  onUnload() {
    this.stopCountdown()
  },

  onHide() {
    this.stopCountdown()
  },

  // 支付订单
  async payOrder() {
    try {
      // 调用支付云函数获取支付参数
      wx.showLoading({ title: '正在调起支付...' })
      
      const result = await wx.cloud.callFunction({
        name: 'orderUpdate',
        data: {
          action: 'createPayment',
          orderId: this.data.orderId
        }
      })

      wx.hideLoading()

      if (!result.result.success) {
        wx.showToast({ 
          title: result.result.message || '支付失败', 
          icon: 'none' 
        })
        return
      }

      // 调起微信支付
      const paymentData = result.result.payment
      
      // 如果是测试环境（金额0.01），直接模拟支付成功
      if (this.data.order.totalPrice <= 0.01) {
        wx.showModal({
          title: '测试支付',
          content: `订单金额：¥${this.data.order.totalPrice}\n\n这是测试订单，点击确认模拟支付成功`,
          confirmText: '确认支付',
          success: async (res) => {
            if (res.confirm) {
              await this.confirmPayment()
            }
          }
        })
      } else {
        // 正式环境调用微信支付
        wx.requestPayment({
          ...paymentData,
          success: async () => {
            await this.confirmPayment()
          },
          fail: (err) => {
            console.error('支付失败', err)
            if (err.errMsg.includes('cancel')) {
              wx.showToast({ title: '已取消支付', icon: 'none' })
            } else {
              wx.showToast({ title: '支付失败', icon: 'none' })
            }
          }
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('调起支付失败', err)
      wx.showToast({ title: '支付失败', icon: 'none' })
    }
  },

  // 确认支付成功
  async confirmPayment() {
    wx.showLoading({ title: '处理中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'orderUpdate',
        data: {
          action: 'pay',
          orderId: this.data.orderId
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        wx.showModal({
          title: '支付成功',
          content: '订单已提交，等待发货',
          showCancel: false,
          success: () => {
            this.stopCountdown()
            this.loadOrderDetail()
          }
        })
      } else {
        wx.showToast({ 
          title: result.result.message || '支付确认失败', 
          icon: 'none' 
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('确认支付失败', err)
      wx.showToast({ title: '支付确认失败', icon: 'none' })
    }
  },

  // 取消订单
  async cancelOrder() {
    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？',
      confirmText: '确认取消',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...' })
          
          try {
            const result = await wx.cloud.callFunction({
              name: 'orderUpdate',
              data: {
                action: 'cancel',
                orderId: this.data.orderId
              }
            })

            wx.hideLoading()

            if (result.result.success) {
              wx.showToast({ title: '已取消订单', icon: 'success' })
              setTimeout(() => {
                wx.navigateBack()
              }, 1500)
            } else {
              wx.showToast({ title: result.result.message || '取消失败', icon: 'none' })
            }
          } catch (err) {
            wx.hideLoading()
            console.error('取消订单失败', err)
            wx.showToast({ title: '取消失败', icon: 'none' })
          }
        }
      }
    })
  },

  onWeightInput(e) {
    this.setData({ actualWeight: e.detail.value })
  },

  onPriceInput(e) {
    this.setData({ totalPrice: e.detail.value })
  },

  onShippingFeeInput(e) {
    this.setData({ shippingFee: e.detail.value })
  },

  onExpressNoInput(e) {
    const expressNo = e.detail.value
    this.setData({ expressNo })
    
    // 当输入快递单号时，自动识别快递公司
    if (expressNo && expressNo.length >= 8) {
      this.detectExpressCompany(expressNo)
    }
  },

  // 根据快递单号识别快递公司
  async detectExpressCompany(expressNo) {
    // 清除之前的定时器
    if (this.detectTimer) {
      clearTimeout(this.detectTimer)
    }

    // 延迟500ms执行，避免频繁调用
    this.detectTimer = setTimeout(async () => {
      try {
        const company = this.getExpressCompanyByNo(expressNo)
        if (company) {
          this.setData({ expressCompany: company })
        }
      } catch (err) {
        console.error('识别快递公司失败', err)
      }
    }, 500)
  },

  // 根据快递单号规则识别快递公司
  getExpressCompanyByNo(expressNo) {
    if (!expressNo) return ''

    // 常见快递公司单号规则
    const rules = [
      { name: '顺丰速运', pattern: /^(SF|S)\d{12}$|^\d{13}$/ },
      { name: '圆通速递', pattern: /^[A-Z0-9]{2}\d{10}$|^YT\d{13}$|^\d{12}$/ },
      { name: '申通快递', pattern: /^(STO|268|888|588)\d{9,12}$|^\d{12}$/ },
      { name: '韵达快递', pattern: /^(YD|10)\d{11,13}$|^\d{13}$/ },
      { name: '中通快递', pattern: /^(ZTO|1\d{11}|2\d{11}|6\d{11}|8\d{11})$|^\d{12}$/ },
      { name: '百世快递', pattern: /^(A|B|D)\d{12}$|^\d{10,13}$/ },
      { name: '邮政快递', pattern: /^[A-Z]{2}\d{9}[A-Z]{2}$|^\d{13}$/ },
      { name: 'EMS', pattern: /^[A-Z]{2}\d{9}[A-Z]{2}$/ },
      { name: '天天快递', pattern: /^(TT|88|66)\d{10,12}$|^\d{12}$/ },
      { name: '德邦快递', pattern: /^\d{8,10}$/ },
      { name: '京东快递', pattern: /^(JD|VA|VC)\d{10,15}$/ },
      { name: '极兔速递', pattern: /^(JT|77)\d{11,13}$/ }
    ]

    // 按顺序匹配规则
    for (const rule of rules) {
      if (rule.pattern.test(expressNo)) {
        return rule.name
      }
    }

    return ''
  },

  onExpressCompanyInput(e) {
    this.setData({ expressCompany: e.detail.value })
  },

  // 扫码获取快递单号
  async scanExpressCode() {
    try {
      const res = await wx.scanCode({
        onlyFromCamera: false,
        scanType: ['barCode', 'qrCode']
      })
      
      if (res.result) {
        this.setData({ expressNo: res.result })
        
        // 自动识别快递公司
        const company = this.getExpressCompanyByNo(res.result)
        if (company) {
          this.setData({ expressCompany: company })
          wx.showToast({ title: `识别成功：${company}`, icon: 'success' })
        } else {
          wx.showToast({ title: '识别成功', icon: 'success' })
        }
      }
    } catch (err) {
      if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
        console.error('扫码失败', err)
        wx.showToast({ title: '扫码失败', icon: 'none' })
      }
    }
  },

  async chooseWeightImage() {
    try {
      const res = await wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      wx.showLoading({ title: '上传中...' })

      const cloudPath = `weight/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath,
        filePath: res.tempFilePaths[0]
      })

      wx.hideLoading()
      this.setData({ weightImage: uploadRes.fileID })
      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('上传失败', err)
    }
  },

  async chooseExpressImage() {
    try {
      const res = await wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      wx.showLoading({ title: '上传中...' })

      const cloudPath = `express/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath,
        filePath: res.tempFilePaths[0]
      })

      wx.hideLoading()
      this.setData({ expressImage: uploadRes.fileID })
      wx.showToast({ title: '上传成功', icon: 'success' })
      
      // TODO: 调用OCR识别快递单号
    } catch (err) {
      wx.hideLoading()
      console.error('上传失败', err)
    }
  },

  async saveWeight() {
    const { actualWeight, totalPrice, shippingFee, weightImage } = this.data

    // 验证所有输入项都不能为空
    if (!actualWeight || !totalPrice || !shippingFee || !weightImage) {
      wx.showToast({ title: '请填写完整称重信息并上传称重图片', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    try {
      const result = await wx.cloud.callFunction({
        name: 'orderUpdate',
        data: {
          action: 'updateWeight',
          orderId: this.data.orderId,
          actualWeight: parseFloat(actualWeight),
          totalPrice: parseFloat(totalPrice),
          shippingFee: parseFloat(shippingFee),
          weightImage
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        this.loadOrderDetail()
      }
    } catch (err) {
      wx.hideLoading()
      console.error('保存失败', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  async submitShipping() {
    const { actualWeight, totalPrice, shippingFee, weightImage, expressNo, expressCompany, expressImage } = this.data

    // 验证称重信息所有输入项都不能为空
    if (!actualWeight || !totalPrice || !shippingFee || !weightImage) {
      wx.showToast({ title: '请先完整填写称重信息并上传称重图片', icon: 'none' })
      return
    }

    // 验证发货信息所有输入项都不能为空
    if (!expressNo || !expressCompany || !expressImage) {
      wx.showToast({ title: '请填写完整发货信息并上传快递单图片', icon: 'none' })
      return
    }

    wx.showLoading({ title: '提交中...' })

    try {
      const result = await wx.cloud.callFunction({
        name: 'orderUpdate',
        data: {
          action: 'ship',
          orderId: this.data.orderId,
          expressNo,
          expressCompany,
          expressImage
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        wx.showToast({ title: '发货成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } catch (err) {
      wx.hideLoading()
      console.error('发货失败', err)
      wx.showToast({ title: '发货失败', icon: 'none' })
    }
  }
})
