Page({
  data: {
    addressId: '', // 编辑时的地址ID
    addressText: '', // 待识别的地址文本
    addresses: [
      {
        name: '',
        phone: '',
        province: '',
        city: '',
        district: '',
        region: '',
        regionArray: [],
        detail: '',
        tag: ''
      }
    ]
  },

  onLoad(options) {
    if (options.id) {
      // 编辑模式
      this.setData({ addressId: options.id })
      this.loadAddressDetail(options.id)
    }
  },

  // 加载地址详情
  async loadAddressDetail(id) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'addressQuery',
        data: {
          action: 'getDetail',
          addressId: id
        }
      })

      if (result.result && result.result.success) {
        const address = result.result.address
        this.setData({
          addresses: [{
            name: address.name,
            phone: address.phone,
            province: address.province,
            city: address.city,
            district: address.district,
            region: `${address.province} ${address.city} ${address.district}`,
            regionArray: [address.province, address.city, address.district],
            detail: address.detail,
            tag: address.tag || ''
          }]
        })
      }
    } catch (err) {
      console.error('加载地址详情失败', err)
    }
  },

  // 输入姓名
  onNameInput(e) {
    const { index } = e.currentTarget.dataset
    const { value } = e.detail
    this.setData({
      [`addresses[${index}].name`]: value
    })
  },

  // 输入电话
  onPhoneInput(e) {
    const { index } = e.currentTarget.dataset
    const { value } = e.detail
    this.setData({
      [`addresses[${index}].phone`]: value
    })
  },

  // 输入详细地址
  onDetailInput(e) {
    const { index } = e.currentTarget.dataset
    const { value } = e.detail
    this.setData({
      [`addresses[${index}].detail`]: value
    })
  },

  // 输入地址标签
  onTagInput(e) {
    const { index } = e.currentTarget.dataset
    const { value } = e.detail
    this.setData({
      [`addresses[${index}].tag`]: value
    })
  },

  // 选择地址标签
  selectTag(e) {
    const { index, tag } = e.currentTarget.dataset
    this.setData({
      [`addresses[${index}].tag`]: tag
    })
  },

  // 省市区选择改变
  onRegionChange(e) {
    const { index } = e.currentTarget.dataset
    const region = e.detail.value
    
    this.setData({
      [`addresses[${index}].province`]: region[0],
      [`addresses[${index}].city`]: region[1],
      [`addresses[${index}].district`]: region[2],
      [`addresses[${index}].region`]: `${region[0]} ${region[1]} ${region[2]}`,
      [`addresses[${index}].regionArray`]: region
    })
  },

  // 选择位置
  async chooseLocation(e) {
    const { index } = e.currentTarget.dataset
    
    try {
      const res = await wx.chooseLocation()
      
      // 更新详细地址
      this.setData({
        [`addresses[${index}].detail`]: res.address + res.name
      })
    } catch (err) {
      if (err.errMsg && !err.errMsg.includes('cancel')) {
        console.error('选择位置失败', err)
      }
    }
  },

  // 添加地址表单
  addAddressForm() {
    const addresses = this.data.addresses
    addresses.push({
      name: '',
      phone: '',
      province: '',
      city: '',
      district: '',
      region: '',
      regionArray: [],
      detail: '',
      tag: ''
    })
    this.setData({ addresses })
  },

  // 删除地址表单
  deleteForm(e) {
    const { index } = e.currentTarget.dataset
    const addresses = this.data.addresses
    addresses.splice(index, 1)
    this.setData({ addresses })
  },

  // 输入地址文本
  onAddressTextInput(e) {
    this.setData({
      addressText: e.detail.value
    })
  },

  // 清空地址文本
  clearAddressText() {
    this.setData({
      addressText: ''
    })
  },

  // 识别地址
  recognizeAddress() {
    const text = this.data.addressText.trim()
    
    if (!text) {
      wx.showToast({
        title: '请先输入地址信息',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '识别中...' })

    try {
      // 按空行分割多个地址
      const addressBlocks = text.split(/\n\s*\n/).filter(block => block.trim())
      
      const recognizedAddresses = []
      
      for (const block of addressBlocks) {
        const parsed = this.parseAddress(block)
        if (parsed) {
          recognizedAddresses.push(parsed)
        }
      }

      wx.hideLoading()

      if (recognizedAddresses.length === 0) {
        wx.showToast({
          title: '未识别到有效地址',
          icon: 'none'
        })
        return
      }

      // 更新地址列表（保留输入框文本）
      this.setData({
        addresses: recognizedAddresses
      })

      wx.showToast({
        title: `成功识别${recognizedAddresses.length}个地址`,
        icon: 'success'
      })
    } catch (err) {
      wx.hideLoading()
      console.error('识别地址失败', err)
      wx.showToast({
        title: '识别失败，请检查格式',
        icon: 'none'
      })
    }
  },

  // 解析单个地址
  parseAddress(text) {
    // 去除多余空格和换行
    text = text.replace(/\s+/g, ' ').trim()

    // 提取手机号
    const phoneRegex = /1[3-9]\d{9}/
    const phoneMatch = text.match(phoneRegex)
    const phone = phoneMatch ? phoneMatch[0] : ''

    // 提取姓名（手机号前面的2-4个字符）
    let name = ''
    if (phoneMatch) {
      const beforePhone = text.substring(0, phoneMatch.index).trim()
      const nameMatch = beforePhone.match(/([^\s]{2,4})$/)
      if (nameMatch) {
        // 移除姓名开头和结尾的标点符号
        name = nameMatch[1].replace(/^[，,；;。.、！!？?：:""''「」『』（）()【】\[\]《》<>]+|[，,；;。.、！!？?：:""''「」『』（）()【】\[\]《》<>]+$/g, '')
      }
    }

    // 提取省市区
    const provinceRegex = /(北京市|天津市|上海市|重庆市|河北省|山西省|辽宁省|吉林省|黑龙江省|江苏省|浙江省|安徽省|福建省|江西省|山东省|河南省|湖北省|湖南省|广东省|海南省|四川省|贵州省|云南省|陕西省|甘肃省|青海省|台湾省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/
    const cityRegex = /([^\s]{2,10}?[市州盟])/
    const districtRegex = /([^\s]{2,10}?[区县旗])/

    const provinceMatch = text.match(provinceRegex)
    let province = provinceMatch ? provinceMatch[1] : ''

    let city = ''
    let district = ''
    let detail = ''
    let fullAddress = '' // 完整地址用于智能提取

    if (province) {
      // 从省份后面开始查找市
      const afterProvince = text.substring(text.indexOf(province) + province.length)
      const cityMatch = afterProvince.match(cityRegex)
      city = cityMatch ? cityMatch[1] : ''

      if (city) {
        // 从市后面开始查找区
        const afterCity = afterProvince.substring(afterProvince.indexOf(city) + city.length)
        const districtMatch = afterCity.match(districtRegex)
        district = districtMatch ? districtMatch[1] : ''

        if (district) {
          // 区后面的就是详细地址
          detail = afterCity.substring(afterCity.indexOf(district) + district.length).trim()
        } else {
          detail = afterCity.trim()
        }
      } else {
        detail = afterProvince.trim()
      }
    }

    // 如果没有识别到省市区，尝试从整个文本中提取详细地址
    if (!province && phoneMatch) {
      const afterPhone = text.substring(phoneMatch.index + phone.length).trim()
      detail = afterPhone
      fullAddress = afterPhone
    } else {
      fullAddress = detail
    }

    // 如果没有识别到省市区，尝试从详细地址中智能提取
    if (!province && fullAddress) {
      const extracted = this.extractRegionFromDetail(fullAddress)
      if (extracted.province) {
        province = extracted.province
        city = extracted.city
        district = extracted.district
        detail = extracted.detail
      }
    }

    // 返回解析结果
    return {
      name: name,
      phone: phone,
      province: province,
      city: city,
      district: district,
      region: province && city && district ? `${province} ${city} ${district}` : '',
      regionArray: province && city && district ? [province, city, district] : [],
      detail: detail,
      tag: ''
    }
  },

  // 从详细地址中智能提取省市区
  extractRegionFromDetail(detail) {
    const provinceRegex = /(北京市|天津市|上海市|重庆市|河北省|山西省|辽宁省|吉林省|黑龙江省|江苏省|浙江省|安徽省|福建省|江西省|山东省|河南省|湖北省|湖南省|广东省|海南省|四川省|贵州省|云南省|陕西省|甘肃省|青海省|台湾省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/
    const cityRegex = /([^\s]{2,10}?[市州盟])/
    const districtRegex = /([^\s]{2,10}?[区县旗])/

    const provinceMatch = detail.match(provinceRegex)
    if (!provinceMatch) {
      return { province: '', city: '', district: '', detail: detail }
    }

    const province = provinceMatch[1]
    const afterProvince = detail.substring(detail.indexOf(province) + province.length)
    
    const cityMatch = afterProvince.match(cityRegex)
    const city = cityMatch ? cityMatch[1] : ''
    
    let district = ''
    let remainDetail = afterProvince

    if (city) {
      const afterCity = afterProvince.substring(afterProvince.indexOf(city) + city.length)
      const districtMatch = afterCity.match(districtRegex)
      district = districtMatch ? districtMatch[1] : ''
      
      if (district) {
        remainDetail = afterCity.substring(afterCity.indexOf(district) + district.length).trim()
      } else {
        remainDetail = afterCity.trim()
      }
    }

    return {
      province: province,
      city: city,
      district: district,
      detail: remainDetail
    }
  },

  // 验证单个地址
  validateAddress(address, index) {
    if (!address.name || !address.name.trim()) {
      wx.showToast({ title: `地址${index + 1}：请输入收件姓名`, icon: 'none' })
      return false
    }
    
    if (!address.phone || !address.phone.trim()) {
      wx.showToast({ title: `地址${index + 1}：请输入收件电话`, icon: 'none' })
      return false
    }
    
    if (!/^1[3-9]\d{9}$/.test(address.phone)) {
      wx.showToast({ title: `地址${index + 1}：请输入正确的手机号`, icon: 'none' })
      return false
    }
    
    if (!address.province || !address.city || !address.district) {
      wx.showToast({ title: `地址${index + 1}：请选择省市区`, icon: 'none' })
      return false
    }
    
    if (!address.detail || !address.detail.trim()) {
      wx.showToast({ title: `地址${index + 1}：请输入详细地址`, icon: 'none' })
      return false
    }

    return true
  },

  // 保存地址
  async saveAddress() {
    const addresses = this.data.addresses

    // 如果是编辑模式，只保存第一个地址
    if (this.data.addressId) {
      const address = addresses[0]
      
      if (!this.validateAddress(address, 0)) {
        return
      }

      try {
        wx.showLoading({ title: '保存中...' })

        const result = await wx.cloud.callFunction({
          name: 'addressUpdate',
          data: {
            action: 'update',
            addressId: this.data.addressId,
            address: {
              name: address.name.trim(),
              phone: address.phone.trim(),
              province: address.province,
              city: address.city,
              district: address.district,
              detail: address.detail.trim(),
              tag: address.tag || ''
            }
          }
        })

        wx.hideLoading()

        if (result.result && result.result.success) {
          wx.showToast({
            title: '保存成功',
            icon: 'success',
            success: () => {
              setTimeout(() => {
                wx.navigateBack()
              }, 1500)
            }
          })
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' })
        }
      } catch (err) {
        wx.hideLoading()
        console.error('保存地址失败', err)
        wx.showToast({ title: '保存失败', icon: 'none' })
      }
      return
    }

    // 新增模式：保存所有地址
    // 验证所有地址
    for (let i = 0; i < addresses.length; i++) {
      if (!this.validateAddress(addresses[i], i)) {
        return
      }
    }

    try {
      wx.showLoading({ title: `保存中(0/${addresses.length})...` })

      let successCount = 0
      let failCount = 0

      // 逐个保存地址
      for (let i = 0; i < addresses.length; i++) {
        const address = addresses[i]
        
        wx.showLoading({ title: `保存中(${i + 1}/${addresses.length})...` })

        try {
          const result = await wx.cloud.callFunction({
            name: 'addressUpdate',
            data: {
              action: 'add',
              address: {
                name: address.name.trim(),
                phone: address.phone.trim(),
                province: address.province,
                city: address.city,
                district: address.district,
                detail: address.detail.trim(),
                tag: address.tag || ''
              }
            }
          })

          if (result.result && result.result.success) {
            successCount++
          } else {
            failCount++
          }
        } catch (err) {
          console.error(`保存地址${i + 1}失败`, err)
          failCount++
        }
      }

      wx.hideLoading()

      if (successCount === addresses.length) {
        wx.showToast({
          title: `成功保存${successCount}个地址`,
          icon: 'success',
          success: () => {
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          }
        })
      } else if (successCount > 0) {
        wx.showModal({
          title: '部分保存成功',
          content: `成功保存${successCount}个地址，失败${failCount}个`,
          showCancel: false,
          success: () => {
            wx.navigateBack()
          }
        })
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('保存地址失败', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  }
})
