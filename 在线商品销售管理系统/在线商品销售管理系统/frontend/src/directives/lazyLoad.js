/**
 * Image Lazy Loading Directive
 * 
 * Usage:
 * <img v-lazy="imageUrl" alt="description" />
 * 
 * Features:
 * - Uses Intersection Observer API for efficient lazy loading
 * - Shows placeholder while loading
 * - Handles loading errors gracefully
 * - Automatically unobserves after loading
 */

const lazyLoad = {
    mounted(el, binding) {
        // Create a function to load the image
        const loadImage = () => {
            const imageUrl = binding.value

            // Set loading class
            el.classList.add('lazy-loading')

            // Create a new image to preload
            const img = new Image()

            img.onload = () => {
                // Image loaded successfully
                el.src = imageUrl
                el.classList.remove('lazy-loading')
                el.classList.add('lazy-loaded')
            }

            img.onerror = () => {
                // Image failed to load
                el.classList.remove('lazy-loading')
                el.classList.add('lazy-error')
                // Set a fallback image or placeholder
                el.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E图片加载失败%3C/text%3E%3C/svg%3E'
            }

            // Start loading the image
            img.src = imageUrl
        }

        // Check if Intersection Observer is supported
        if ('IntersectionObserver' in window) {
            // Create an intersection observer
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        // Element is in viewport, load the image
                        loadImage()
                        // Stop observing this element
                        observer.unobserve(el)
                    }
                })
            }, {
                // Start loading when image is 50px away from viewport
                rootMargin: '50px',
                threshold: 0.01
            })

            // Start observing the element
            observer.observe(el)

            // Store observer reference for cleanup
            el._lazyLoadObserver = observer
        } else {
            // Fallback for browsers that don't support Intersection Observer
            // Load image immediately
            loadImage()
        }
    },

    updated(el, binding) {
        // If the image URL changes, reload the image
        if (binding.value !== binding.oldValue) {
            const loadImage = () => {
                const imageUrl = binding.value
                el.classList.add('lazy-loading')

                const img = new Image()
                img.onload = () => {
                    el.src = imageUrl
                    el.classList.remove('lazy-loading')
                    el.classList.add('lazy-loaded')
                }
                img.onerror = () => {
                    el.classList.remove('lazy-loading')
                    el.classList.add('lazy-error')
                    el.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3E图片加载失败%3C/text%3E%3C/svg%3E'
                }
                img.src = imageUrl
            }

            loadImage()
        }
    },

    unmounted(el) {
        // Cleanup: stop observing when element is unmounted
        if (el._lazyLoadObserver) {
            el._lazyLoadObserver.disconnect()
            delete el._lazyLoadObserver
        }
    }
}

export default lazyLoad
