Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
      observer: function(newVal) {
        if (newVal) {
          // 当显示时，触发picker打开
          this.triggerPicker()
        }
      }
    },
    defaultValue: {
      type: Array,
      value: []
    }
  },

  data: {
    regionValue: [],
    customItem: '全部'
  },

  lifetimes: {
    attached() {
      if (this.data.defaultValue && this.data.defaultValue.length > 0) {
        this.setData({
          regionValue: this.data.defaultValue
        })
      }
    }
  },

  methods: {
    // 触发picker打开
    triggerPicker() {
      // 使用延迟确保picker能正确打开
      setTimeout(() => {
        const query = this.createSelectorQuery()
        query.select('.picker-trigger').boundingClientRect()
        query.exec((res) => {
          if (res && res[0]) {
            // 模拟点击触发picker
            this.selectComponent('.picker-trigger')
          }
        })
      }, 100)
    },

    // 地区选择改变
    onRegionChange(e) {
      const region = e.detail.value
      
      this.triggerEvent('confirm', {
        province: region[0],
        city: region[1],
        district: region[2]
      })

      // 关闭选择器
      this.setData({
        regionValue: region
      })
    },

    // 取消选择
    onRegionCancel() {
      this.triggerEvent('cancel')
    }
  }
})
