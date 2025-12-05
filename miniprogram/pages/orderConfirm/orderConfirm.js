const app = getApp()

Page({
  data: {
    orderData: {},
    address: '',
    sender: '',
    senderPhone: '',
    wechatContact: '',
    province: '', // 省份
    shippingFee: 0, // 快递费
    totalPrice: 0 // 总金额
  },

  // 快递费率配置
  shippingRates: {
    // 首重5元，续重1.5元/公斤
    zone1: {
      provinces: ['江西省', '浙江省', '江苏省', '上海市', '安徽省', '广东省', '湖南省', '湖北省', '福建省'],
      firstWeight: 5,
      additionalWeight: 1.5
    },
    // 首重5元，续重2元/公斤
    zone2: {
      provinces: ['山东省', '河南省', '河北省', '北京市', '天津市', '山西省', '广西壮族自治区', '陕西省', '重庆市', '辽宁省'],
      firstWeight: 5,
      additionalWeight: 2
    },
    // 首重5元，续重2.5元/公斤
    zone3: {
      provinces: ['四川省', '云南省', '贵州省', '黑龙江省', '吉林省', '海南省', '青海省', '甘肃省', '宁夏回族自治区'],
      firstWeight: 5,
      additionalWeight: 2.5
    }
  },

  onLoad(options) {
    // 获取上一页传递的订单数据
    const orderData = app.globalData.orderData
    if (orderData) {
      this.setData({ orderData })
    } else {
      wx.showToast({ title: '订单数据异常', icon: 'none' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  onShow() {
    console.log('=== orderConfirm onShow 触发 ===')
    // 从地址列表返回时，获取选中的地址
    const selectedAddress = app.globalData.selectedAddress
    console.log('selectedAddress:', selectedAddress)
    
    if (selectedAddress) {
      console.log('省份:', selectedAddress.province)
      console.log('城市:', selectedAddress.city)
      console.log('区县:', selectedAddress.district)
      
      const fullAddress = `${selectedAddress.province || ''} ${selectedAddress.city || ''} ${selectedAddress.district || ''} ${selectedAddress.detail || ''}`
      this.setData({
        address: fullAddress.trim(),
        province: selectedAddress.province || ''
      }, () => {
        console.log('setData完成，当前province:', this.data.province)
        // 计算快递费
        this.calculateShippingFee()
      })
      // 清除全局变量
      app.globalData.selectedAddress = null
    } else {
      console.log('没有选中的地址')
    }
  },

  // 计算快递费
  calculateShippingFee() {
    const { province, orderData } = this.data
    
    console.log('计算快递费 - 省份:', province)
    console.log('计算快递费 - 柚子金额:', orderData.estimatePrice)
    console.log('计算快递费 - 重量(斤):', orderData.estimateWeight)
    
    if (!province || !orderData.estimateWeight) {
      return
    }

    // 如果是测试订单（0.01元），不计算快递费
    if (parseFloat(orderData.estimatePrice) === 0.01) {
      console.log('测试订单，快递费为0')
      const totalPrice = parseFloat(orderData.estimatePrice)
      this.setData({
        shippingFee: '0.00',
        totalPrice: totalPrice.toFixed(2)
      })
      return
    }

    // 重量转换为公斤（1斤 = 0.5公斤）
    const weightInKg = orderData.estimateWeight * 0.5
    console.log('计算快递费 - 重量(公斤):', weightInKg)
    
    let shippingFee = 0
    let zone = null

    // 标准化省份名称（去除"省"、"市"、"自治区"等后缀）
    const normalizedProvince = province.replace(/(省|市|自治区|特别行政区|壮族|回族|维吾尔|藏族|蒙古)$/g, '')
    console.log('标准化后的省份:', normalizedProvince)

    // 查找省份所属区域
    for (let key in this.shippingRates) {
      const rate = this.shippingRates[key]
      // 检查是否匹配（支持完整名称或简称）
      const matched = rate.provinces.some(p => {
        const normalizedP = p.replace(/(省|市|自治区|特别行政区|壮族|回族|维吾尔|藏族|蒙古)$/g, '')
        return p === province || normalizedP === normalizedProvince || p.includes(normalizedProvince) || normalizedProvince.includes(normalizedP)
      })
      
      if (matched) {
        zone = rate
        console.log('找到区域:', key, '首重:', rate.firstWeight, '续重:', rate.additionalWeight)
        break
      }
    }

    if (zone) {
      // 首重1公斤
      if (weightInKg <= 1) {
        shippingFee = zone.firstWeight
      } else {
        // 首重 + 续重（续重部分向上取整到整数公斤）
        const additionalKg = Math.ceil(weightInKg - 1)
        shippingFee = zone.firstWeight + (additionalKg * zone.additionalWeight)
        console.log('续重公斤数:', additionalKg, '快递费:', shippingFee)
      }
    } else {
      console.log('未找到区域，使用默认费率')
      // 默认使用zone3的费率（最高费率）
      if (weightInKg <= 1) {
        shippingFee = 5
      } else {
        const additionalKg = Math.ceil(weightInKg - 1)
        shippingFee = 5 + (additionalKg * 2.5)
      }
    }

    const totalPrice = parseFloat(orderData.estimatePrice) + shippingFee

    console.log('最终快递费:', shippingFee, '总金额:', totalPrice)

    this.setData({
      shippingFee: shippingFee.toFixed(2),
      totalPrice: totalPrice.toFixed(2)
    })
  },

  onSenderInput(e) {
    this.setData({ sender: e.detail.value })
  },

  onSenderPhoneInput(e) {
    this.setData({ senderPhone: e.detail.value })
  },

  onWechatContactInput(e) {
    this.setData({ wechatContact: e.detail.value })
  },

  selectWechatContact(e) {
    const contact = e.currentTarget.dataset.contact
    this.setData({ wechatContact: contact })
  },

  // 选择收货地址
  selectAddress() {
    wx.navigateTo({
      url: '/pages/addressList/addressList?from=order'
    })
  },

  validateForm() {
    const { address, sender, senderPhone, wechatContact } = this.data
    
    if (!address.trim()) {
      wx.showToast({ title: '请选择收货地址', icon: 'none' })
      return false
    }
    
    if (!sender.trim()) {
      wx.showToast({ title: '请输入邮寄人姓名', icon: 'none' })
      return false
    }
    
    if (!senderPhone.trim()) {
      wx.showToast({ title: '请输入邮寄人电话', icon: 'none' })
      return false
    }
    
    if (!/^1[3-9]\d{9}$/.test(senderPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return false
    }
    
    if (!wechatContact.trim()) {
      wx.showToast({ title: '请输入或选择微信联系人', icon: 'none' })
      return false
    }
    
    return true
  },

  async onSubmit() {
    if (!this.validateForm()) {
      return
    }

    wx.showLoading({ title: '提交中...' })

    try {
      const { orderData, address, sender, senderPhone, wechatContact, shippingFee, totalPrice } = this.data
      
      const result = await wx.cloud.callFunction({
        name: 'orderSubmit',
        data: {
          spec: orderData.spec,
          quantity: orderData.quantity,
          address: address,
          sender: sender,
          senderPhone: senderPhone,
          wechatContact: wechatContact,
          estimateWeight: orderData.estimateWeight,
          estimatePrice: orderData.estimatePrice,
          shippingFee: shippingFee,
          totalPrice: totalPrice
        }
      })

      wx.hideLoading()

      if (result.result.success) {
        const orderId = result.result.orderId
        
        // 跳转到支付页面
        wx.showModal({
          title: '订单创建成功',
          content: '请在10分钟内完成支付',
          confirmText: '去支付',
          cancelText: '稍后支付',
          success: (res) => {
            // 清除全局订单数据
            app.globalData.orderData = null
            
            if (res.confirm) {
              // 跳转到订单详情页进行支付
              wx.redirectTo({
                url: `/pages/orderDetail/orderDetail?id=${orderId}&pay=true`
              })
            } else {
              // 跳转到订单列表
              wx.redirectTo({
                url: '/pages/orderList/orderList?status=unpaid'
              })
            }
          }
        })
      } else {
        wx.showToast({ title: result.result.message || '提交失败', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('提交订单失败', err)
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
    }
  }
})
