<template>
  <div class="products-container">
    <div class="page-header">
      <h2>商品管理</h2>
      <el-button type="primary" @click="handleAdd">添加商品</el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品ID">
          <el-input v-model="searchForm.商品ID" placeholder="请输入商品ID"></el-input>
        </el-form-item>
        <el-form-item label="商品分类">
          <el-select v-model="searchForm.分类" placeholder="请选择商品分类">
            <el-option label="全部" value=""></el-option>
            <el-option label="冬季运动" value="冬季运动"></el-option>
            <el-option label="户外装备" value="户外装备"></el-option>
            <el-option label="穿戴设备" value="穿戴设备"></el-option>
            <el-option label="球类" value="球类"></el-option>
            <el-option label="球拍" value="球拍"></el-option>
            <el-option label="运动服" value="运动服"></el-option>
            <el-option label="运动鞋" value="运动鞋"></el-option>
            <el-option label="配件" value="配件"></el-option>
            <el-option label="健身器材" value="健身器材"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="销售状态">
          <el-select v-model="searchForm.状态" placeholder="请选择销售状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="在售" value="在售"></el-option>
            <el-option label="下架" value="下架"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="库存状态">
          <el-checkbox v-model="searchForm.lowStock">仅显示低库存商品</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 商品列表 -->
    <el-card class="table-card">
      <el-table :data="displayProducts || []" style="width: 100%" v-loading="loading">
        <el-table-column prop="商品ID" label="ID" width="80">
          <template #default="scope">
            {{ scope.row?.商品ID || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="名称" label="商品名称">
          <template #default="scope">
            {{ scope.row?.名称 || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="分类" label="分类">
          <template #default="scope">
            {{ scope.row?.分类 || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="售价" label="单价">
          <template #default="scope">
            ¥{{ scope.row?.售价 || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="库存量" label="库存量">
          <template #default="scope">
            <span :class="{ 'low-stock': isLowStock(scope.row) }">
              {{ scope.row?.库存量 || 0 }}
              <el-icon v-if="isLowStock(scope.row)" color="#f56c6c" style="margin-left: 5px;">
                <Warning />
              </el-icon>
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="状态" label="状态">
          <template #default="scope">
            <el-tag :type="getProductStatusType(scope.row?.状态)" effect="dark">
              {{ scope.row?.状态 || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button size="small" @click="handleView(scope.row)" :disabled="!scope.row">查看</el-button>
            <el-button size="small" type="primary" @click="handleEdit(scope.row)" :disabled="!scope.row">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 添加/编辑商品对话框 -->
    <el-dialog
      :title="dialogTitle"
      v-model="dialogVisible"
      width="500px"
      @close="handleDialogClose"
    >
      <el-form :model="productForm" :rules="rules" ref="productFormRef" label-width="100px">
        <el-form-item label="商品ID" prop="商品ID">
          <el-input v-model="productForm.商品ID" placeholder="请输入商品ID" :disabled="dialogTitle === '编辑商品'"></el-input>
        </el-form-item>
        <el-form-item label="商品名称" prop="名称">
          <el-input v-model="productForm.名称"></el-input>
        </el-form-item>
        <el-form-item label="商品分类" prop="分类">
          <el-select v-model="productForm.分类">
            <el-option label="冬季运动" value="冬季运动"></el-option>
            <el-option label="户外装备" value="户外装备"></el-option>
            <el-option label="穿戴设备" value="穿戴设备"></el-option>
            <el-option label="球类" value="球类"></el-option>
            <el-option label="球拍" value="球拍"></el-option>
            <el-option label="运动服" value="运动服"></el-option>
            <el-option label="运动鞋" value="运动鞋"></el-option>
            <el-option label="配件" value="配件"></el-option>
            <el-option label="健身器材" value="健身器材"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="单价" prop="售价">
          <el-input-number v-model="productForm.售价" :precision="2" :step="0.1" :min="0"></el-input-number>
        </el-form-item>
        <el-form-item label="库存数量" prop="库存量">
          <el-input-number v-model="productForm.库存量" :min="0" :precision="0"></el-input-number>
        </el-form-item>
        <el-form-item label="商品状态" prop="状态">
          <el-select v-model="productForm.状态">
            <el-option label="在售" value="在售"></el-option>
            <el-option label="下架" value="下架"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="商品描述" prop="品牌">
          <el-input type="textarea" v-model="productForm.品牌"></el-input>
        </el-form-item>
        <el-form-item label="条形码" prop="条形码">
          <el-input type="textarea" v-model="productForm.条形码"></el-input>
        </el-form-item>
        <el-form-item label="上市日期" prop="上市日期">
          <el-date-picker
            v-model="productForm.上市日期"
            type="date"
            placeholder="选择日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="商品图片">
          <el-upload
            ref="uploadRef"
            class="product-image-uploader"
            :auto-upload="false"
            :show-file-list="true"
            :limit="1"
            accept="image/png"
            :on-change="handleImageChange"
            :on-remove="handleImageRemove"
            action="#"
          >
            <img v-if="imageUrl" :src="imageUrl" class="preview-image" />
            <el-icon v-else class="upload-icon"><Plus /></el-icon>
            <div class="upload-tip">
              <span>点击上传商品图片(PNG格式)</span>
            </div>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看商品详情对话框 -->
    <el-dialog
      title="商品详情"
      v-model="viewDialogVisible"
      width="500px"
    >
      <div class="product-detail-container">
        <div class="product-image-container">
          <el-image
            :src="getProductImageUrl(viewProduct.商品ID)"
            fit="contain"
            class="product-detail-image"
            @error="handleImageError"
          >
            <template #error>
              <div class="image-placeholder">
                <el-icon><Picture /></el-icon>
                <span>暂无图片</span>
              </div>
            </template>
          </el-image>
        </div>
        
        <el-descriptions :column="1" border>
          <el-descriptions-item label="商品ID">{{ viewProduct.商品ID || '-' }}</el-descriptions-item>
          <el-descriptions-item label="商品名称">{{ viewProduct.名称 || '-' }}</el-descriptions-item>
          <el-descriptions-item label="商品分类">{{ viewProduct.分类 || '-' }}</el-descriptions-item>
          <el-descriptions-item label="单价">¥{{ viewProduct.售价 || 0 }}</el-descriptions-item>
          <el-descriptions-item label="库存量">{{ viewProduct.库存量 || 0 }}</el-descriptions-item>
          <el-descriptions-item label="商品状态">
            <el-tag :type="getProductStatusType(viewProduct.状态)" effect="dark">
              {{ viewProduct.状态 || '未知' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="品牌">{{ viewProduct.品牌 || '-' }}</el-descriptions-item>
          <el-descriptions-item label="条形码">{{ viewProduct.条形码 || '-' }}</el-descriptions-item>
          <el-descriptions-item label="上市日期">{{ viewProduct.上市日期 || '-' }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="viewDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'ProductManagement'
}
</script>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Picture, Warning } from '@element-plus/icons-vue'
import axios from 'axios'

// 数据列表
const products = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 计算属性：根据筛选条件显示商品
const displayProducts = computed(() => {
  if (!searchForm.lowStock) {
    return products.value
  }
  return products.value.filter(product => {
    if (!product) return false
    const threshold = product.库存预警阈值 || 10
    return product.库存量 <= threshold
  })
})

// 搜索表单
const searchForm = reactive({
  商品ID: '',
  分类: '',
  状态: '',
  lowStock: false
})

// 对话框相关
const dialogVisible = ref(false)
const dialogTitle = ref('添加商品')
const productFormRef = ref(null)
const productForm = reactive({
  商品ID: '',
  名称: '',
  分类: '',
  售价: 0,
  库存量: 0,
  状态: '在售',
  品牌: '',
  条形码: '',
  上市日期: '',
  imageFile: null // 添加图片文件字段
})

// 查看对话框相关
const viewDialogVisible = ref(false)
const viewProduct = reactive({
  商品ID: '',
  名称: '',
  分类: '',
  售价: 0,
  库存量: 0,
  状态: '',
  品牌: '',
  条形码: '',
  上市日期: ''
})

// 图片相关
const imageUrl = ref('')
const uploadRef = ref(null)

// 检查商品ID是否存在
const checkProductIdExists = async (商品ID) => {
  try {
    const response = await axios.get(`http://localhost:3000/api/products/check-id/${商品ID}`)
    return response.data.exists
  } catch (error) {
    console.error('检查商品ID失败:', error)
    return false
  }
}

// 表单验证规则
const rules = {
  商品ID: [
    { required: true, message: '请输入商品ID', trigger: 'blur' },
    { 
      validator: async (rule, value, callback) => {
        if (!value) {
          callback()
          return
        }
        if (!/^\d+$/.test(value)) {
          callback(new Error('商品ID必须为数字'))
          return
        }
        if (dialogTitle.value === '添加商品') {
          const exists = await checkProductIdExists(value)
          if (exists) {
            callback(new Error('商品ID已存在，请重新输入'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  名称: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  分类: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  售价: [{ required: true, message: '请输入单价', trigger: 'blur' }],
  库存量: [{ required: true, message: '请输入库存数量', trigger: 'blur' }],
  状态: [{ required: true, message: '请选择商品状态', trigger: 'change' }],
  上市日期: [
    { required: true, message: '请选择上市日期', trigger: 'change' },
    { 
      validator: (rule, value, callback) => {
        if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          callback(new Error('上市日期格式错误，请重新输入'));
        } else {
          callback();
        }
      },
      trigger: 'change'
    }
  ]
}

// 获取商品列表
const fetchProducts = async () => {
  loading.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/products', {
      params: {
        page: currentPage.value,
        limit: pageSize.value,
        productId: searchForm.商品ID,
        category: searchForm.分类,
        status: searchForm.状态,
        lowStock: searchForm.lowStock || undefined
      }
    })
    // 确保数据不为null，并过滤掉无效数据
    products.value = (response.data.data || []).filter(product => 
      product && product.商品ID && typeof product.商品ID === 'number'
    )
    total.value = response.data.pagination?.total || 0
  } catch (error) {
    console.error('获取商品列表失败:', error)
    products.value = [] // 确保失败时设置为空数组
    total.value = 0
    ElMessage.error('获取商品列表失败')
  }
  loading.value = false
}

// 获取商品状态对应的标签类型
const getProductStatusType = (status) => {
  if (!status) return 'info' // 添加空值检查
  const statusMap = {
    '在售': 'success',
    '下架': 'info'
  }
  return statusMap[status] || 'info'
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchProducts()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = ''
  })
  handleSearch()
}

// 添加商品
const handleAdd = () => {
  dialogTitle.value = '添加商品'
  // 重置表单数据
  Object.keys(productForm).forEach(key => {
    productForm[key] = key === '状态' ? '在售' : (key === '售价' || key === '库存量' ? 0 : '')
  })
  // 清理图片相关
  productForm.imageFile = null
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }
  dialogVisible.value = true
}

// 编辑商品
const handleEdit = (row) => {
  if (!row || !row.商品ID) {
    ElMessage.error('商品数据无效')
    return
  }
  dialogTitle.value = '编辑商品'
  // 重置表单数据 - 为数字字段使用 null 而不是空字符串
  Object.keys(productForm).forEach(key => {
    if (key === '库存量' || key === '库存预警阈值' || key === '售价' || key === '成本价') {
      // 数字字段：使用原值或 null
      productForm[key] = row[key] !== undefined && row[key] !== null ? row[key] : null
    } else {
      // 字符串字段：使用原值或空字符串
      productForm[key] = row[key] || ''
    }
  })
  // 清理图片相关
  productForm.imageFile = null
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }
  dialogVisible.value = true
}

// 提交表单
const submitForm = async () => {
  if (!productFormRef.value) return
  
  await productFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (dialogTitle.value === '添加商品') {
          // 添加商品
          await axios.post('http://localhost:3000/api/products', productForm)
          
          // 添加库存日志 - 记录初始库存
          if (productForm.库存量 > 0) {
            await axios.post('http://localhost:3000/api/stock-logs', {
              商品ID: productForm.商品ID,
              变更数量: productForm.库存量,
              变更类型: '采购入库',
              备注: `初始库存设置`,
              操作人: '系统'
            })
          }
          
          // 上传商品图片
          if (productForm.imageFile) {
            await uploadProductImage(productForm.商品ID, productForm.imageFile)
          }
          
          ElMessage.success('商品添加成功')
        } else {
          // 获取原始商品数据以计算库存变化
          const response = await axios.get(`http://localhost:3000/api/products/${productForm.商品ID}`)
          const originalProduct = response.data.data
          const stockChange = productForm.库存量 - originalProduct.库存量
          
          // 如果库存降为0，自动将状态调整为下架
          if (productForm.库存量 === 0 && originalProduct.库存量 > 0) {
            productForm.状态 = '下架'
          }
          
          // 更新商品
          await axios.put(`http://localhost:3000/api/products/${productForm.商品ID}`, productForm)
          
          // 如果库存有变化，添加库存日志
          if (stockChange !== 0) {
            await axios.post('http://localhost:3000/api/stock-logs', {
              商品ID: productForm.商品ID,
              变更数量: stockChange,
              变更类型: stockChange > 0 ? '采购入库' : '库存调整',
              备注: `商品管理中手动${stockChange > 0 ? '增加' : '减少'}库存${productForm.库存量 === 0 ? '，库存为0自动下架' : ''}`,
              操作人: '系统',
              updateStock: false  // 避免重复更新库存
            })
          }
          
          // 上传商品图片
          if (productForm.imageFile) {
            await uploadProductImage(productForm.商品ID, productForm.imageFile)
          }
          
          ElMessage.success('商品更新成功')
        }
        dialogVisible.value = false
        fetchProducts()
      } catch (error) {
        console.error('提交商品数据失败:', error)
        ElMessage.error(error.response?.data?.error || '操作失败')
      }
    } else {
      console.log('表单验证失败')
      return false
    }
  })
}

// 上传商品图片
const uploadProductImage = async (productId, file) => {
  try {
    // 创建FormData对象
    const formData = new FormData()
    formData.append('image', file.raw)
    formData.append('productId', productId)
    
    // 发送上传请求
    await axios.post('http://localhost:3000/api/products/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    console.log('图片上传成功')
  } catch (error) {
    console.error('图片上传失败:', error)
    ElMessage.warning('商品信息已保存，但图片上传失败')
  }
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchProducts()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchProducts()
}

// 查看商品
const handleView = (row) => {
  if (!row || !row.商品ID) {
    ElMessage.error('商品数据无效')
    return
  }
  Object.keys(viewProduct).forEach(key => {
    viewProduct[key] = row[key] || ''
  })
  viewDialogVisible.value = true
}

// 处理图片上传
const handleImageChange = (file) => {
  if (!file || !file.raw) {
    ElMessage.error('文件无效')
    return false
  }
  
  if (file.raw.type !== 'image/png') {
    ElMessage.error('只能上传PNG格式的图片!')
    return false
  }
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过2MB!')
    return false
  }
  
  // 清理之前的URL
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
  }
  
  productForm.imageFile = file
  imageUrl.value = URL.createObjectURL(file.raw)
}

// 处理图片移除
const handleImageRemove = () => {
  productForm.imageFile = null
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }
}

// 获取商品图片URL
const getProductImageUrl = (productId) => {
  if (!productId) {
    return 'https://via.placeholder.com/200x200'
  }
  const baseUrl = 'http://localhost:3000/images/products/'
  const url = `${baseUrl}${productId}.png`
  return url
}

// 处理图片加载错误
const handleImageError = () => {
  console.log('图片加载失败，使用默认图片')
}

// 处理对话框关闭
const handleDialogClose = () => {
  // 清理表单引用
  if (productFormRef.value) {
    productFormRef.value.resetFields()
  }
  
  // 清理图片相关
  productForm.imageFile = null
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }
}

// 判断是否低库存
const isLowStock = (product) => {
  if (!product) return false
  const threshold = product.库存预警阈值 || 10
  return product.库存量 <= threshold
}

// 初始化
onMounted(() => {
  fetchProducts()
})

onUnmounted(() => {
  // 清理数据
  products.value = []
  loading.value = false
  
  // 清理对话框状态
  dialogVisible.value = false
  viewDialogVisible.value = false
  
  // 清理表单引用
  productFormRef.value = null
  uploadRef.value = null
  
  // 清理图片URL
  if (imageUrl.value) {
    URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }
})
</script>

<style scoped>
.products-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.search-card {
  margin-bottom: 20px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.table-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.product-detail-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.product-image-container {
  margin-bottom: 20px;
  width: 100%;
  display: flex;
  justify-content: center;
}

.product-detail-image {
  max-width: 100%;
  max-height: 300px;
  object-fit: contain;
}

.image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  width: 100%;
}

.upload-icon {
  font-size: 40px;
}

.upload-tip {
  margin-top: 10px;
  text-align: center;
}

.preview-image {
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
  display: block;
  margin: 0 auto;
}

.order-total {
  font-size: 18px;
  font-weight: bold;
  color: #f56c6c;
}

.low-stock {
  color: #f56c6c;
  font-weight: 600;
}
</style> 