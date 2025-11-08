import axios from 'axios'

const state = {
    items: [], // 购物车商品列表
    total: 0, // 购物车总金额
    loading: false // 加载状态
}

const getters = {
    // 获取购物车商品列表
    cartItems: state => state.items,

    // 获取购物车总金额
    cartTotal: state => state.total,

    // 获取购物车商品数量
    cartItemCount: state => {
        return state.items.reduce((count, item) => count + item.数量, 0)
    },

    // 获取加载状态
    isLoading: state => state.loading
}

const mutations = {
    // 设置购物车商品列表
    SET_CART_ITEMS(state, items) {
        state.items = items
    },

    // 设置购物车总金额
    SET_CART_TOTAL(state, total) {
        state.total = total
    },

    // 设置加载状态
    SET_LOADING(state, loading) {
        state.loading = loading
    },

    // 添加商品到购物车
    ADD_CART_ITEM(state, item) {
        const existingItem = state.items.find(i => i.商品ID === item.商品ID)
        if (existingItem) {
            existingItem.数量 = item.数量
            existingItem.小计 = item.小计
        } else {
            state.items.push(item)
        }
    },

    // 更新购物车商品
    UPDATE_CART_ITEM(state, { 购物车ID, 数量, 小计 }) {
        const item = state.items.find(i => i.购物车ID === 购物车ID)
        if (item) {
            item.数量 = 数量
            item.小计 = 小计
        }
    },

    // 删除购物车商品
    REMOVE_CART_ITEM(state, 购物车ID) {
        state.items = state.items.filter(item => item.购物车ID !== 购物车ID)
    },

    // 清空购物车
    CLEAR_CART(state) {
        state.items = []
        state.total = 0
    }
}

const actions = {
    // 获取购物车列表
    async fetchCart({ commit }) {
        commit('SET_LOADING', true)
        try {
            // 从localStorage获取用户信息
            const userStr = localStorage.getItem('user')
            if (!userStr) {
                console.warn('未找到用户信息，无法获取购物车')
                commit('SET_CART_ITEMS', [])
                commit('SET_CART_TOTAL', 0)
                return { data: [], 总金额: 0 }
            }

            const user = JSON.parse(userStr)
            const customerId = user.客户ID

            if (!customerId) {
                console.warn('未找到客户ID，无法获取购物车')
                commit('SET_CART_ITEMS', [])
                commit('SET_CART_TOTAL', 0)
                return { data: [], 总金额: 0 }
            }

            const response = await axios.get('http://localhost:3000/api/cart', {
                params: { customerId }
            })
            commit('SET_CART_ITEMS', response.data.data || [])
            commit('SET_CART_TOTAL', response.data.总金额 || 0)
            return response.data
        } catch (error) {
            console.error('获取购物车失败:', error)
            commit('SET_CART_ITEMS', [])
            commit('SET_CART_TOTAL', 0)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    },

    // 添加商品到购物车
    async addToCart({ commit, dispatch }, { productId, quantity = 1 }) {
        commit('SET_LOADING', true)
        try {
            // 从localStorage获取用户信息
            const userStr = localStorage.getItem('user')
            if (!userStr) {
                throw new Error('未找到用户信息，请先登录')
            }

            const user = JSON.parse(userStr)
            const customerId = user.客户ID

            if (!customerId) {
                throw new Error('未找到客户ID，请先登录')
            }

            console.log('添加到购物车:', { customerId, productId, quantity })

            const response = await axios.post('http://localhost:3000/api/cart', {
                customerId,
                productId,
                quantity
            })

            console.log('添加成功:', response.data)

            // 重新获取购物车列表以更新状态
            await dispatch('fetchCart')
            return response.data
        } catch (error) {
            console.error('添加商品到购物车失败:', error)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    },

    // 更新购物车商品数量
    async updateCartItem({ commit, dispatch }, { customerId, productId, quantity }) {
        commit('SET_LOADING', true)
        try {
            // 如果没有传入 customerId，从 localStorage 获取
            if (!customerId) {
                const userStr = localStorage.getItem('user')
                if (!userStr) {
                    throw new Error('未找到用户信息，请先登录')
                }
                const user = JSON.parse(userStr)
                customerId = user.客户ID
            }

            const response = await axios.put('http://localhost:3000/api/cart/item',
                { quantity },
                {
                    params: {
                        customerId,
                        productId
                    }
                }
            )
            // 重新获取购物车列表以更新状态
            await dispatch('fetchCart')
            return response.data
        } catch (error) {
            console.error('更新购物车商品失败:', error)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    },

    // 删除购物车商品
    async removeCartItem({ commit, dispatch }, { customerId, productId }) {
        commit('SET_LOADING', true)
        try {
            // 如果没有传入 customerId，从 localStorage 获取
            if (!customerId) {
                const userStr = localStorage.getItem('user')
                if (!userStr) {
                    throw new Error('未找到用户信息，请先登录')
                }
                const user = JSON.parse(userStr)
                customerId = user.客户ID
            }

            const response = await axios.delete('http://localhost:3000/api/cart/item', {
                params: {
                    customerId,
                    productId
                }
            })
            // 重新获取购物车列表以更新状态
            await dispatch('fetchCart')
            return response.data
        } catch (error) {
            console.error('删除购物车商品失败:', error)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    },

    // 清空购物车
    async clearCart({ commit }) {
        commit('SET_LOADING', true)
        try {
            // 从localStorage获取用户信息
            const userStr = localStorage.getItem('user')
            if (!userStr) {
                throw new Error('未找到用户信息，请先登录')
            }

            const user = JSON.parse(userStr)
            const customerId = user.客户ID

            if (!customerId) {
                throw new Error('未找到客户ID，请先登录')
            }

            const response = await axios.delete('http://localhost:3000/api/cart/clear', {
                params: { customerId }
            })
            commit('CLEAR_CART')
            return response.data
        } catch (error) {
            console.error('清空购物车失败:', error)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    },

    // 购物车结算
    async checkout({ commit }, checkoutData) {
        commit('SET_LOADING', true)
        try {
            // 从localStorage获取用户信息
            const userStr = localStorage.getItem('user')
            if (!userStr) {
                throw new Error('未找到用户信息，请先登录')
            }

            const user = JSON.parse(userStr)
            const customerId = user.客户ID

            if (!customerId) {
                throw new Error('未找到客户ID，请先登录')
            }

            // 合并客户ID到结算数据
            const completeCheckoutData = {
                ...checkoutData,
                customerId
            }

            const response = await axios.post('http://localhost:3000/api/cart/checkout', completeCheckoutData)
            // 结算成功后清空购物车状态
            commit('CLEAR_CART')
            return response.data
        } catch (error) {
            console.error('购物车结算失败:', error)
            throw error
        } finally {
            commit('SET_LOADING', false)
        }
    }
}

export default {
    namespaced: true,
    state,
    getters,
    mutations,
    actions
}
