import { createStore } from 'vuex'
import cart from './modules/cart'

export default createStore({
  state: {
    // 全局状态
  },
  getters: {
    // 全局计算属性
  },
  mutations: {
    // 状态修改方法
  },
  actions: {
    // 异步操作
  },
  modules: {
    // 模块化状态管理
    cart
  }
}) 