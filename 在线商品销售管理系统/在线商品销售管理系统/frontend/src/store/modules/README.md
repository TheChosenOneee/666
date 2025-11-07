# 购物车 Vuex 模块使用说明

## 模块概述

购物车模块 (`cart`) 提供了完整的购物车状态管理功能，包括商品的增删改查操作。

## 状态 (State)

- `items`: 购物车商品列表
- `total`: 购物车总金额
- `loading`: 加载状态

## Getters

- `cartItems`: 获取购物车商品列表
- `cartTotal`: 获取购物车总金额
- `cartItemCount`: 获取购物车商品总数量
- `isLoading`: 获取加载状态

## Actions

### fetchCart()
获取购物车列表

```javascript
this.$store.dispatch('cart/fetchCart')
```

### addToCart({ 商品ID, 数量 })
添加商品到购物车

```javascript
this.$store.dispatch('cart/addToCart', {
  商品ID: 101,
  数量: 1
})
```

### updateCartItem({ 购物车ID, 数量 })
更新购物车商品数量

```javascript
this.$store.dispatch('cart/updateCartItem', {
  购物车ID: 1,
  数量: 3
})
```

### removeCartItem(购物车ID)
删除购物车商品

```javascript
this.$store.dispatch('cart/removeCartItem', 1)
```

### clearCart()
清空购物车

```javascript
this.$store.dispatch('cart/clearCart')
```

## 使用示例

### 在组件中使用 (Composition API)

```vue
<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'

const store = useStore()

// 获取购物车数据
const cartItems = computed(() => store.getters['cart/cartItems'])
const cartTotal = computed(() => store.getters['cart/cartTotal'])
const cartItemCount = computed(() => store.getters['cart/cartItemCount'])
const isLoading = computed(() => store.getters['cart/isLoading'])

// 添加商品到购物车
const addToCart = async (productId) => {
  try {
    await store.dispatch('cart/addToCart', {
      商品ID: productId,
      数量: 1
    })
    // 显示成功提示
  } catch (error) {
    // 显示错误提示
  }
}

// 更新商品数量
const updateQuantity = async (cartId, quantity) => {
  try {
    await store.dispatch('cart/updateCartItem', {
      购物车ID: cartId,
      数量: quantity
    })
  } catch (error) {
    // 显示错误提示
  }
}

// 删除商品
const removeItem = async (cartId) => {
  try {
    await store.dispatch('cart/removeCartItem', cartId)
  } catch (error) {
    // 显示错误提示
  }
}
</script>
```

### 在组件中使用 (Options API)

```vue
<script>
export default {
  computed: {
    cartItems() {
      return this.$store.getters['cart/cartItems']
    },
    cartTotal() {
      return this.$store.getters['cart/cartTotal']
    },
    cartItemCount() {
      return this.$store.getters['cart/cartItemCount']
    }
  },
  methods: {
    async addToCart(productId) {
      try {
        await this.$store.dispatch('cart/addToCart', {
          商品ID: productId,
          数量: 1
        })
      } catch (error) {
        // 处理错误
      }
    }
  }
}
</script>
```

## API 端点

模块使用以下 API 端点：

- `GET /api/cart` - 获取购物车列表
- `POST /api/cart` - 添加商品到购物车
- `PUT /api/cart/:id` - 更新购物车商品数量
- `DELETE /api/cart/:id` - 删除购物车商品
- `DELETE /api/cart/clear` - 清空购物车

## 注意事项

1. 所有 actions 都是异步的，返回 Promise
2. 操作失败时会抛出错误，需要在调用处捕获
3. 添加、更新、删除操作后会自动重新获取购物车列表以保持数据同步
4. 模块使用了命名空间 (`namespaced: true`)，调用时需要加上 `cart/` 前缀
