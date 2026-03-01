// WorthIt Chrome Extension - Enhanced Content Script
// Features: Dynamic Currency, Loading Animations, High Visibility UI, Feedback Collection

class WorthItCalculator {
  constructor() {
    this.settings = {
      monthlyIncome: 50000,
      isAfterTax: false,
      workHoursPerMonth: 160,
      showInHours: false,
      regretDelayHours: 24,
      currency: "INR",
    }

    // Exchange rate cache
    this.exchangeRates = {
      USD_TO_INR: 83.0,
      INR_TO_USD: 0.012,
      lastUpdated: 0,
      cacheExpiry: 3600000, // 1 hour
    }

    // Loading state management
    this.isLoading = false
    this.loadingTimeout = null
    this.loadingBadge = null

    // Enhanced product types with price-aware mapping
    this.productTypes = {
      // Footwear - price-aware mapping
      "running shoes": { base: 200, priceRanges: { low: 150, mid: 200, high: 300 } },
      "sports shoes": { base: 200, priceRanges: { low: 150, mid: 200, high: 300 } },
      "formal shoes": { base: 50, priceRanges: { low: 30, mid: 50, high: 100 } },
      "casual shoes": { base: 100, priceRanges: { low: 80, mid: 100, high: 150 } },
      sneakers: { base: 150, priceRanges: { low: 100, mid: 150, high: 250 } },
      sandals: { base: 80, priceRanges: { low: 60, mid: 80, high: 120 } },
      slippers: { base: 60, priceRanges: { low: 40, mid: 60, high: 100 } },
      boots: { base: 200, priceRanges: { low: 150, mid: 200, high: 400 } },

      // Clothing - price and quality aware
      "t-shirt": { base: 50, priceRanges: { low: 30, mid: 50, high: 100 } },
      shirt: { base: 60, priceRanges: { low: 40, mid: 60, high: 120 } },
      jeans: { base: 100, priceRanges: { low: 80, mid: 100, high: 200 } },
      trousers: { base: 80, priceRanges: { low: 60, mid: 80, high: 150 } },
      dress: { base: 40, priceRanges: { low: 25, mid: 40, high: 80 } },
      kurta: { base: 60, priceRanges: { low: 40, mid: 60, high: 120 } },
      saree: { base: 30, priceRanges: { low: 20, mid: 30, high: 60 } },
      jacket: { base: 100, priceRanges: { low: 80, mid: 100, high: 200 } },
      hoodie: { base: 80, priceRanges: { low: 60, mid: 80, high: 150 } },
      sweater: { base: 60, priceRanges: { low: 40, mid: 60, high: 120 } },

      // Electronics - longevity based
      smartphone: { base: 730, priceRanges: { low: 365, mid: 730, high: 1095 } },
      phone: { base: 730, priceRanges: { low: 365, mid: 730, high: 1095 } },
      laptop: { base: 1095, priceRanges: { low: 730, mid: 1095, high: 1825 } },
      computer: { base: 1095, priceRanges: { low: 730, mid: 1095, high: 1825 } },
      headphones: { base: 200, priceRanges: { low: 100, mid: 200, high: 500 } },
      earphones: { base: 150, priceRanges: { low: 50, mid: 150, high: 300 } },
      smartwatch: { base: 500, priceRanges: { low: 300, mid: 500, high: 1000 } },
      watch: { base: 1000, priceRanges: { low: 365, mid: 1000, high: 3650 } },
      tablet: { base: 1095, priceRanges: { low: 730, mid: 1095, high: 1825 } },
      camera: { base: 1000, priceRanges: { low: 500, mid: 1000, high: 2000 } },

      // Accessories
      bag: { base: 300, priceRanges: { low: 200, mid: 300, high: 600 } },
      backpack: { base: 500, priceRanges: { low: 300, mid: 500, high: 1000 } },
      handbag: { base: 200, priceRanges: { low: 100, mid: 200, high: 500 } },
      wallet: { base: 1000, priceRanges: { low: 500, mid: 1000, high: 2000 } },
      belt: { base: 500, priceRanges: { low: 300, mid: 500, high: 1000 } },
      sunglasses: { base: 300, priceRanges: { low: 150, mid: 300, high: 600 } },

      // Home & Tools
      "power tool": { base: 500, priceRanges: { low: 300, mid: 500, high: 1000 } },
      "kitchen appliance": { base: 1000, priceRanges: { low: 500, mid: 1000, high: 2000 } },
      furniture: { base: 2000, priceRanges: { low: 1000, mid: 2000, high: 5000 } },

      // Default fallback
      default: { base: 30, priceRanges: { low: 20, mid: 30, high: 50 } },
    }

    this.isDarkMode = this.detectDarkMode()
    this.currentBadgeState = null
    this.animationFrameId = null
    this.isUpdating = false

    this.init()
  }

  // Detect if the site is using dark mode
  detectDarkMode() {
    const body = document.body
    const html = document.documentElement

    const darkModeIndicators = [
      "dark-mode",
      "dark",
      "theme-dark",
      "night-mode",
      '[data-theme="dark"]',
      '[data-color-scheme="dark"]',
    ]

    for (const indicator of darkModeIndicators) {
      if (
        body.classList.contains(indicator) ||
        html.classList.contains(indicator) ||
        body.matches(indicator) ||
        html.matches(indicator)
      ) {
        return true
      }
    }

    const bodyBg = window.getComputedStyle(body).backgroundColor
    const htmlBg = window.getComputedStyle(html).backgroundColor

    if (this.isColorDark(bodyBg) || this.isColorDark(htmlBg)) {
      return true
    }

    return false
  }

  isColorDark(color) {
    if (!color || color === "transparent" || color === "rgba(0, 0, 0, 0)") return false

    const rgb = color.match(/\d+/g)
    if (!rgb || rgb.length < 3) return false

    const brightness =
      (Number.parseInt(rgb[0]) * 299 + Number.parseInt(rgb[1]) * 587 + Number.parseInt(rgb[2]) * 114) / 1000
    return brightness < 128
  }

  async init() {
    await this.loadSettings()
    await this.updateExchangeRates()

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.detectAndInject())
    } else {
      this.detectAndInject()
    }

    this.observePageChanges()
    this.setupClickInterception()
  }

  async loadSettings() {
    try {
      const result = await window.chrome.storage.sync.get([
        "monthlyIncome",
        "isAfterTax",
        "workHoursPerMonth",
        "showInHours",
        "regretDelayHours",
        "currency",
      ])

      const currency = result.currency || "INR"
      const defaultIncome = currency === "USD" ? 5000 : 50000

      this.settings = {
        monthlyIncome: result.monthlyIncome || defaultIncome,
        isAfterTax: result.isAfterTax || false,
        workHoursPerMonth: result.workHoursPerMonth || 160,
        showInHours: result.showInHours || false,
        regretDelayHours: result.regretDelayHours || 24,
        currency: currency,
      }
    } catch (error) {
      console.log("WorthIt: Using default settings")
    }
  }

  // NEW: Dynamic currency exchange rate fetching
  async updateExchangeRates() {
    const now = Date.now()
    const cachedRates = await this.getCachedExchangeRates()

    if (cachedRates && now - cachedRates.lastUpdated < this.exchangeRates.cacheExpiry) {
      this.exchangeRates = cachedRates
      return
    }

    try {
      const response = await fetch("https://api.exchangerate-api.com/v4/latest/USD")
      const data = await response.json()

      if (data.rates && data.rates.INR) {
        this.exchangeRates = {
          USD_TO_INR: data.rates.INR,
          INR_TO_USD: 1 / data.rates.INR,
          lastUpdated: now,
          cacheExpiry: this.exchangeRates.cacheExpiry,
        }

        // Cache the rates
        await this.cacheExchangeRates(this.exchangeRates)
      }
    } catch (error) {
      console.log("WorthIt: Using cached exchange rates")
    }
  }

  async getCachedExchangeRates() {
    try {
      const result = await window.chrome.storage.local.get(["exchangeRates"])
      return result.exchangeRates
    } catch (error) {
      return null
    }
  }

  async cacheExchangeRates(rates) {
    try {
      await window.chrome.storage.local.set({ exchangeRates: rates })
    } catch (error) {
      console.log("WorthIt: Failed to cache exchange rates")
    }
  }

  // NEW: Smart currency detection and conversion
  detectProductCurrency(price, hostname) {
    // Detect based on domain
    if (hostname.includes(".in") || hostname.includes("myntra") || hostname.includes("flipkart")) {
      return "INR"
    }

    if (hostname.includes(".com") && !hostname.includes("amazon.in")) {
      return "USD"
    }

    // Fallback: detect based on price magnitude
    // Typically, USD prices are much lower than INR for same products
    if (price < 1000) {
      return "USD" // Likely USD if under $1000
    } else {
      return "INR" // Likely INR if over ₹1000
    }
  }

  convertCurrency(amount, fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) {
      return { amount, converted: false, rate: 1 }
    }

    let convertedAmount = amount
    let rate = 1

    if (fromCurrency === "USD" && toCurrency === "INR") {
      convertedAmount = amount * this.exchangeRates.USD_TO_INR
      rate = this.exchangeRates.USD_TO_INR
    } else if (fromCurrency === "INR" && toCurrency === "USD") {
      convertedAmount = amount * this.exchangeRates.INR_TO_USD
      rate = this.exchangeRates.INR_TO_USD
    }

    return {
      amount: Math.round(convertedAmount * 100) / 100,
      converted: true,
      rate,
      originalAmount: amount,
      originalCurrency: fromCurrency,
    }
  }

  // NEW: Show loading animation
  showLoadingBadge(container) {
    if (this.isLoading) return

    this.isLoading = true
    this.hideExistingBadges()

    this.loadingBadge = document.createElement("div")
    this.loadingBadge.className = `worthit-loading-badge ${this.isDarkMode ? "worthit-dark" : ""}`

    this.loadingBadge.innerHTML = `
      <div class="worthit-loading-content">
        <div class="worthit-loading-spinner"></div>
        <div class="worthit-loading-text">Analyzing product...</div>
      </div>
    `

    this.insertBadgeWithStablePositioning(container, this.loadingBadge)

    // Set timeout to prevent infinite loading
    this.loadingTimeout = setTimeout(() => {
      this.hideLoadingBadge()
    }, 10000)
  }

  hideLoadingBadge() {
    if (this.loadingBadge) {
      this.loadingBadge.remove()
      this.loadingBadge = null
    }
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout)
      this.loadingTimeout = null
    }
    this.isLoading = false
  }

  hideExistingBadges() {
    const existingBadges = document.querySelectorAll(".worthit-badge, .worthit-loading-badge")
    existingBadges.forEach((badge) => badge.remove())
  }

  async detectAndInject() {
    const hostname = window.location.hostname

    if (hostname.includes("amazon")) {
      await this.handleAmazon()
    } else if (hostname.includes("myntra")) {
      await this.handleMyntra()
    } else if (hostname.includes("flipkart")) {
      await this.handleFlipkart()
    } else if (hostname.includes("target")) {
      await this.handleTarget()
    } else if (hostname.includes("walmart")) {
      await this.handleWalmart()
    } else if (hostname.includes("bestbuy")) {
      await this.handleBestBuy()
    }
  }

  async handleAmazon() {
    const priceSelectors = [
      ".a-price-whole",
      ".a-price .a-offscreen",
      "#priceblock_dealprice",
      "#priceblock_ourprice",
      ".a-price-range .a-offscreen",
      ".a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen",
      ".a-price.apexPriceToPay .a-offscreen",
      "#sns-base-price .a-offscreen",
      ".a-price.a-text-price.header-price .a-offscreen",
      ".a-price-symbol + .a-price-whole",
      '[data-a-color="price"] .a-offscreen',
      "#price_inside_buybox",
      ".a-price-current .a-offscreen",
    ]

    const titleSelectors = [
      "#productTitle",
      ".product-title",
      "h1.a-size-large",
      "h1[data-automation-id='product-title']",
      ".a-size-large.product-title-word-break",
    ]

    const containerSelectors = [
      "#apex_desktop_newAccordionRow",
      "#apex_desktop",
      ".a-price-range",
      ".a-price",
      "#price_inside_buybox",
      "#corePrice_feature_div",
      "#corePrice_desktop",
      "#priceblock_dealprice_row",
      "#priceblock_ourprice_row",
    ]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  async handleMyntra() {
    const priceSelectors = [".pdp-price strong", ".product-discountedPrice", ".pdp-price .pdp-discountedPrice"]
    const titleSelectors = [".pdp-product-name", ".pdp-name", "h1.pdp-name"]
    const containerSelectors = [".pdp-price", ".product-price"]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  async handleFlipkart() {
    const priceSelectors = [
      "._30jeq3._16Jk6d", // Main price selector
      "._30jeq3", // Alternative price selector
      "._1_WHN1", // Deal price
      ".CEmiEU .Nx9bqj", // Special price format
      "._25b18c .Nx9bqj", // Another price format
      "._16Jk6d", // Generic price class
      ".CEmiEU", // Price container
      "._25b18c", // Price text
      "._3I9_wc ._27UcVY", // Mobile app price
      "._1vC4OE ._3qQ9m1", // Product page price
    ]

    const titleSelectors = [
      ".B_NuCI", // Main product title
      "._35KyD6", // Alternative title
      ".x-product-title-label", // Mobile title
      "._3eAQiD", // Product name
      ".fnfonz", // New title format
      "span.B_NuCI", // Specific span title
      ".KzDlHZ", // Another title format
    ]

    const containerSelectors = [
      "._25b18c", // Price container
      ".CEmiEU", // Main price section
      "._30jeq3", // Price wrapper
      "._1vC4OE", // Product price area
      "._3I9_wc", // Mobile price container
      ".dyC4hf", // Price section
      "._16Jk6d", // Generic price container
    ]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  async handleTarget() {
    const priceSelectors = [
      '[data-test="product-price"]',
      ".Price-characteristic",
      '.sr-only:contains("current price")',
      ".h-text-red",
      ".h-text-bs",
    ]
    const titleSelectors = [
      '[data-test="product-title"]',
      'h1[data-test="product-title"]',
      ".ProductTitle",
      ".pdp-product-name",
    ]
    const containerSelectors = ['[data-test="product-price"]', ".Price-characteristic"]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  async handleWalmart() {
    const priceSelectors = [
      '[data-automation-id="product-price"]',
      ".price-current",
      ".price-group .price-current",
      ".price .price-current",
      ".price-display",
    ]
    const titleSelectors = [
      '[data-automation-id="product-title"]',
      'h1[data-automation-id="product-title"]',
      ".prod-ProductTitle",
      ".product-title",
    ]
    const containerSelectors = ['[data-automation-id="product-price"]', ".price-current"]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  async handleBestBuy() {
    const priceSelectors = [
      ".pricing-price__range",
      '.sr-only:contains("current price")',
      ".pricing-current-price",
      ".pricing-price__range .sr-only",
    ]
    const titleSelectors = [".sku-title h1", ".product-title", ".sku-title"]
    const containerSelectors = [".pricing-price__range", ".pricing-current-price"]

    await this.processProduct(priceSelectors, titleSelectors, containerSelectors)
  }

  // NEW: Unified product processing with loading animation
  async processProduct(priceSelectors, titleSelectors, containerSelectors) {
    let priceContainer = null
    for (const selector of containerSelectors) {
      priceContainer = document.querySelector(selector)
      if (priceContainer) break
    }

    if (!priceContainer) return

    // Show loading animation immediately
    this.showLoadingBadge(priceContainer)

    // Add small delay to show loading animation
    await new Promise((resolve) => setTimeout(resolve, 800))

    const price = this.extractPrice(priceSelectors)
    const title = this.extractTitle(titleSelectors)

    if (price && title) {
      // Detect and convert currency
      const detectedCurrency = this.detectProductCurrency(price, window.location.hostname)
      const currencyConversion = this.convertCurrency(price, detectedCurrency, this.settings.currency)

      const productType = this.detectProductType(title, currencyConversion.amount)
      const expectedUses = this.getExpectedUses(productType, currencyConversion.amount)

      // Hide loading and show actual badge
      this.hideLoadingBadge()
      this.injectBadge(priceContainer, currencyConversion, expectedUses, productType)
    } else {
      this.hideLoadingBadge()
    }
  }

  extractPrice(selectors) {
    for (const selector of selectors) {
      const element = document.querySelector(selector)
      if (element) {
        const text = element.textContent || element.innerText
        const priceMatch = text.match(/[\d,]+\.?\d*/)
        if (priceMatch) {
          return Number.parseFloat(priceMatch[0].replace(/,/g, ""))
        }
      }
    }
    return null
  }

  extractTitle(selectors) {
    for (const selector of selectors) {
      const element = document.querySelector(selector)
      if (element) {
        return element.textContent.trim()
      }
    }
    return null
  }

  detectProductType(title, price = 0) {
    const titleLower = title.toLowerCase()
    const productMatches = []

    for (const [type, config] of Object.entries(this.productTypes)) {
      if (type === "default") continue

      const keywords = type.split(" ")
      let matchScore = 0

      for (const keyword of keywords) {
        if (titleLower.includes(keyword)) {
          matchScore += keyword.length
        }
      }

      if (matchScore > 0) {
        productMatches.push({ type, score: matchScore, config })
      }
    }

    if (productMatches.length > 0) {
      productMatches.sort((a, b) => b.score - a.score)
      return productMatches[0].type
    }

    const categoryMappings = {
      shoe: "casual shoes",
      footwear: "casual shoes",
      jean: "jeans",
      denim: "jeans",
      mobile: "smartphone",
      laptop: "laptop",
      computer: "laptop",
      headphone: "headphones",
      earphone: "earphones",
      bag: "bag",
      purse: "handbag",
      wallet: "wallet",
      watch: "watch",
      shirt: "shirt",
      dress: "dress",
      jacket: "jacket",
      tool: "power tool",
    }

    for (const [keyword, mappedType] of Object.entries(categoryMappings)) {
      if (titleLower.includes(keyword)) {
        return mappedType
      }
    }

    return "default"
  }

  getExpectedUses(productType, price = 0) {
    const config = this.productTypes[productType] || this.productTypes.default

    if (!price || price <= 0) {
      return config.base
    }

    let priceCategory = "mid"
    const currency = this.settings.currency

    if (productType.includes("shoe") || productType.includes("clothing")) {
      const lowThreshold = currency === "USD" ? 20 : 1000
      const highThreshold = currency === "USD" ? 100 : 5000
      if (price < lowThreshold) priceCategory = "low"
      else if (price > highThreshold) priceCategory = "high"
    } else if (productType.includes("phone") || productType.includes("laptop")) {
      const lowThreshold = currency === "USD" ? 300 : 15000
      const highThreshold = currency === "USD" ? 1000 : 50000
      if (price < lowThreshold) priceCategory = "low"
      else if (price > highThreshold) priceCategory = "high"
    } else if (productType.includes("headphone") || productType.includes("watch")) {
      const lowThreshold = currency === "USD" ? 50 : 2000
      const highThreshold = currency === "USD" ? 200 : 10000
      if (price < lowThreshold) priceCategory = "low"
      else if (price > highThreshold) priceCategory = "high"
    } else {
      const lowThreshold = currency === "USD" ? 10 : 500
      const highThreshold = currency === "USD" ? 60 : 3000
      if (price < lowThreshold) priceCategory = "low"
      else if (price > highThreshold) priceCategory = "high"
    }

    return config.priceRanges[priceCategory] || config.base
  }

  calculateMetrics(currencyConversion, expectedUses) {
    const price = currencyConversion.amount
    const precisePrice = Math.round(price * 100) / 100
    const costPerUse = precisePrice / expectedUses

    const monthlyIncome = this.settings.monthlyIncome
    const currency = this.settings.currency

    const taxRate = currency === "USD" ? 0.75 : 0.68
    const effectiveIncome = this.settings.isAfterTax ? monthlyIncome : Math.round(monthlyIncome * taxRate * 100) / 100

    let timeToAfford, timeUnit

    if (this.settings.showInHours) {
      const hourlyIncome = effectiveIncome / this.settings.workHoursPerMonth
      timeToAfford = Math.ceil((precisePrice / hourlyIncome) * 100) / 100
      timeUnit = timeToAfford === 1 ? "hour" : "hours"
    } else {
      const dailyIncome = effectiveIncome / 30
      timeToAfford = Math.ceil((precisePrice / dailyIncome) * 100) / 100
      timeUnit = timeToAfford === 1 ? "day" : "days"
    }

    const impulseScore = this.calculateImpulseScore(costPerUse, timeToAfford, this.settings.showInHours, currency)

    return {
      costPerUse: (Math.round(costPerUse * 100) / 100).toFixed(2),
      timeToAfford: Math.round(timeToAfford),
      timeUnit,
      impulseScore,
      isGoodValue: impulseScore <= 40,
      currencyConversion,
    }
  }

  calculateImpulseScore(costPerUse, timeToAfford, isHours, currency = "INR") {
    const costPerUseWeight = 0.6
    const timeToAffordWeight = 0.4

    const maxCostPerUse = currency === "USD" ? 10 : 50
    const costScore = Math.min((costPerUse / maxCostPerUse) * 100, 100)

    const maxTime = isHours ? 40 : 7
    const timeScore = Math.min((timeToAfford / maxTime) * 100, 100)

    const finalScore = costScore * costPerUseWeight + timeScore * timeToAffordWeight

    return Math.round(Math.min(finalScore, 100))
  }

  // NEW: Enhanced badge injection with currency conversion info
  injectBadge(container, currencyConversion, expectedUses, productType) {
    const metrics = this.calculateMetrics(currencyConversion, expectedUses)

    const newState = {
      price: currencyConversion.amount,
      expectedUses,
      productType,
      impulseScore: metrics.impulseScore,
      costPerUse: metrics.costPerUse,
      timeToAfford: metrics.timeToAfford,
      timeUnit: metrics.timeUnit,
      currencyConversion,
    }

    if (this.currentBadgeState && this.stateEquals(this.currentBadgeState, newState)) {
      return
    }

    this.currentBadgeState = newState

    let badge = document.querySelector(".worthit-badge")

    if (!badge) {
      badge = this.createBadge(container, metrics, expectedUses, productType)
    } else {
      this.updateBadgeContent(badge, metrics, expectedUses, productType)
    }
  }

  stateEquals(state1, state2) {
    return JSON.stringify(state1) === JSON.stringify(state2)
  }

  createBadge(container, metrics, expectedUses, productType) {
    const badge = document.createElement("div")
    const isHighRisk = metrics.impulseScore > 70
    badge.className = `worthit-badge ${this.isDarkMode ? "worthit-dark" : "worthit-light"} ${isHighRisk ? "worthit-high-risk" : ""
      }`

    const currencySymbol = this.settings.currency === "USD" ? "$" : "₹"
    const currencyConversion = metrics.currencyConversion

    // Enhanced currency conversion info with prominent converted price display
    let currencyInfo = ""
    if (currencyConversion.converted) {
      const originalSymbol = currencyConversion.originalCurrency === "USD" ? "$" : "₹"
      const convertedSymbol = this.settings.currency === "USD" ? "$" : "₹"

      currencyInfo = `
        <div class="worthit-currency-conversion">
          <div class="worthit-converted-price">
            <span class="worthit-converted-label">Converted Price:</span>
            <span class="worthit-converted-amount">${convertedSymbol}${currencyConversion.amount.toLocaleString()}</span>
          </div>
          <div class="worthit-conversion-details">
            <span class="worthit-original-price">Original: ${originalSymbol}${currencyConversion.originalAmount.toLocaleString()}</span>
            <span class="worthit-exchange-rate">Rate: ${currencyConversion.rate.toFixed(2)}</span>
          </div>
        </div>
      `
    }

    badge.innerHTML = `
      <div class="worthit-header">
        <div class="worthit-logo">
          <div class="worthit-icon">${currencySymbol}</div>
          <span class="worthit-title">WorthIt Analysis</span>
        </div>
        <div class="worthit-header-actions">
          <a href="https://docs.google.com/forms/d/e/1FAIpQLSdTlykK8bWHFSKUI7Jk-_y5xLW5S7gYI69SgsQNczVrIVLoTw/viewform?usp=sharing&ouid=113991419266563621469" target="_blank" class="worthit-feedback-btn" title="Share Feedback" aria-label="Share Feedback">💬</a>
          <button class="worthit-toggle" title="Minimize/Expand" aria-label="Toggle WorthIt Analysis">−</button>
        </div>
      </div>
      
      <div class="worthit-content">
        ${currencyInfo}
        
        <div class="worthit-main-display">
          <div class="worthit-score-section">
            <div class="worthit-progress-ring">
              <svg class="worthit-ring-svg" width="80" height="80" viewBox="0 0 80 80">
                <defs>
                  <linearGradient id="worthit-ring-gradient-${Date.now()}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#10b981"/>
                    <stop offset="50%" style="stop-color:#f59e0b"/>
                    <stop offset="100%" style="stop-color:#ef4444"/>
                  </linearGradient>
                  <filter id="worthit-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>
                
                <circle cx="40" cy="40" r="28" 
                        fill="none" 
                        stroke="${this.isDarkMode ? "#374151" : "#e5e7eb"}" 
                        stroke-width="5"
                        opacity="0.3"/>
                
                <circle class="worthit-progress-circle" 
                        cx="40" cy="40" r="28" 
                        fill="none" 
                        stroke="url(#worthit-ring-gradient-${Date.now()})" 
                        stroke-width="5"
                        stroke-linecap="round"
                        stroke-dasharray="176"
                        stroke-dashoffset="176"
                        transform="rotate(-90 40 40)"
                        filter="url(#worthit-glow)"/>
              </svg>
              
              <div class="worthit-score-overlay">
                <div class="worthit-score-number">${metrics.impulseScore}</div>
                <div class="worthit-score-label">Risk</div>
              </div>
            </div>
          </div>
          
          <div class="worthit-metrics-horizontal">
            <div class="worthit-metric-compact">
              <span class="worthit-label-compact">Cost/use</span>
              <span class="worthit-value-compact worthit-cost-value">${currencySymbol}${metrics.costPerUse}</span>
            </div>
            <div class="worthit-metric-compact">
              <span class="worthit-label-compact">Time</span>
              <span class="worthit-value-compact worthit-time-value">${metrics.timeToAfford} ${metrics.timeUnit}</span>
            </div>
            <div class="worthit-metric-compact worthit-editable" data-product-type="${productType}">
              <span class="worthit-label-compact">Uses</span>
              <div class="worthit-value-container-compact">
                <span class="worthit-value-compact worthit-uses-value" contenteditable="true" title="Click to edit">${expectedUses}</span>
                <span class="worthit-edit-hint-compact">✏️</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="worthit-status-compact">
          <div class="worthit-indicator-compact ${metrics.impulseScore <= 40 ? "active" : ""}" data-status="good">
            <span class="worthit-indicator-icon-compact">✓</span>
            <span class="worthit-indicator-text-compact">Smart Buy</span>
          </div>
          <div class="worthit-indicator-compact ${metrics.impulseScore > 40 && metrics.impulseScore <= 70 ? "active" : ""
      }" data-status="okay">
            <span class="worthit-indicator-icon-compact">⚠</span>
            <span class="worthit-indicator-text-compact">Consider</span>
          </div>
          <div class="worthit-indicator-compact ${metrics.impulseScore > 70 ? "active" : ""}" data-status="bad">
            <span class="worthit-indicator-icon-compact">⚡</span>
            <span class="worthit-indicator-text-compact">High Risk</span>
          </div>
        </div>
      </div>
    `

    this.setupBadgeInteractivity(badge, container, this.currentBadgeState.price, productType)
    this.animateProgressRing(badge, metrics.impulseScore)
    this.insertBadgeWithStablePositioning(container, badge)
    return badge
  }

  updateBadgeContent(badge, metrics, expectedUses, productType) {
    if (this.isUpdating) return
    this.isUpdating = true

    const currency = this.settings.currency
    const currencySymbol = currency === "USD" ? "$" : "₹"

    const costValue = badge.querySelector(".worthit-cost-value")
    const costText = `${currencySymbol}${metrics.costPerUse}`
    if (costValue && costValue.textContent !== costText) {
      costValue.textContent = costText
    }

    const timeValue = badge.querySelector(".worthit-time-value")
    const timeText = `${metrics.timeToAfford} ${metrics.timeUnit}`
    if (timeValue && timeValue.textContent !== timeText) {
      timeValue.textContent = timeText
    }

    const usesValue = badge.querySelector(".worthit-uses-value")
    if (usesValue && Number.parseInt(usesValue.textContent) !== expectedUses) {
      usesValue.textContent = expectedUses
    }

    const scoreNumber = badge.querySelector(".worthit-score-number")
    if (scoreNumber && scoreNumber.textContent !== metrics.impulseScore.toString()) {
      scoreNumber.textContent = metrics.impulseScore
      this.animateProgressRing(badge, metrics.impulseScore)
    }

    // Update converted price if it exists
    const convertedAmount = badge.querySelector(".worthit-converted-amount")
    if (convertedAmount && metrics.currencyConversion.converted) {
      const convertedSymbol = currency === "USD" ? "$" : "₹"
      convertedAmount.textContent = `${convertedSymbol}${metrics.currencyConversion.amount.toLocaleString()}`
    }

    const indicators = badge.querySelectorAll(".worthit-indicator-compact")
    indicators.forEach((indicator) => indicator.classList.remove("active"))

    if (metrics.impulseScore <= 40) {
      badge.querySelector('[data-status="good"]').classList.add("active")
    } else if (metrics.impulseScore <= 70) {
      badge.querySelector('[data-status="okay"]').classList.add("active")
    } else {
      badge.querySelector('[data-status="bad"]').classList.add("active")
    }

    // Update high-risk styling
    const isHighRisk = metrics.impulseScore > 70
    if (isHighRisk && !badge.classList.contains("worthit-high-risk")) {
      badge.classList.add("worthit-high-risk")
    } else if (!isHighRisk && badge.classList.contains("worthit-high-risk")) {
      badge.classList.remove("worthit-high-risk")
    }

    this.isUpdating = false
  }

  animateProgressRing(badge, score) {
    const progressCircle = badge.querySelector(".worthit-progress-circle")
    if (!progressCircle) return

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
    }

    const circumference = 2 * Math.PI * 28
    const targetOffset = circumference - (score / 100) * circumference

    const duration = 1200
    const startTime = performance.now()
    const startOffset = Number.parseFloat(progressCircle.style.strokeDashoffset) || circumference

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)

      const easeOutCubic = 1 - Math.pow(1 - progress, 3)
      const currentOffset = startOffset + (targetOffset - startOffset) * easeOutCubic

      progressCircle.style.strokeDashoffset = currentOffset

      if (progress < 1) {
        this.animationFrameId = requestAnimationFrame(animate)
      }
    }

    this.animationFrameId = requestAnimationFrame(animate)
  }

  setupBadgeInteractivity(badge, container, price, productType) {
    const toggle = badge.querySelector(".worthit-toggle")
    const content = badge.querySelector(".worthit-content")

    toggle.addEventListener("click", () => {
      const isMinimized = content.style.display === "none"
      content.style.display = isMinimized ? "block" : "none"
      toggle.textContent = isMinimized ? "−" : "+"
      toggle.title = isMinimized ? "Minimize" : "Expand"
    })

    const usesValue = badge.querySelector(".worthit-uses-value")
    const editableMetric = badge.querySelector(".worthit-editable")

    usesValue.addEventListener("blur", () => {
      const newUses = Number.parseInt(usesValue.textContent) || this.getExpectedUses(productType)
      if (newUses !== this.getExpectedUses(productType)) {
        this.updateBadgeCalculations(badge, price, newUses)
      }
    })

    usesValue.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault()
        usesValue.blur()
      }
    })

    editableMetric.addEventListener("mouseenter", () => {
      editableMetric.style.backgroundColor = this.isDarkMode ? "#374151" : "#f3f4f6"
    })

    editableMetric.addEventListener("mouseleave", () => {
      editableMetric.style.backgroundColor = "transparent"
    })
  }

  updateBadgeCalculations(badge, price, newExpectedUses) {
    const currencyConversion = { amount: price, converted: false }
    const metrics = this.calculateMetrics(currencyConversion, newExpectedUses)
    this.updateBadgeContent(
      badge,
      metrics,
      newExpectedUses,
      badge.querySelector(".worthit-editable").dataset.productType,
    )
  }

  setupClickInterception() {
    const amazonSelectors = [
      "#add-to-cart-button",
      "#buy-now-button",
      '[name="submit.add-to-cart"]',
      '[name="submit.buy-now"]',
    ]

    const targetSelectors = ['[data-test="shipItButton"]', '[data-test="addToCartButton"]', ".Button--addToCart"]
    const walmartSelectors = ['[data-automation-id="add-to-cart-button"]', ".prod-ProductCTA button"]
    const bestbuySelectors = [".add-to-cart-button", ".fulfillment-add-to-cart-button"]
    const myntraSelectors = [".pdp-add-to-bag", ".pdp-wishlist-icon", '[data-testid="pdp-add-to-bag"]']

    // NEW: Flipkart selectors
    const flipkartSelectors = [
      "._2KpZ6l._2U9uOA._3v1-ww", // Add to Cart button
      "._2KpZ6l._2U9uOA.ihZ75k._3AWRsL", // Buy Now button
      "button._2KpZ6l._2U9uOA._3v1-ww", // Generic cart button
      "button._2KpZ6l._2U9uOA.ihZ75k", // Generic buy button
      "._2KpZ6l._2U9uOA", // General button class
      ".col-12-12 ._2KpZ6l", // Button in container
      "._3NFO0d ._2KpZ6l", // Button in product section
    ]

    const allSelectors = [
      ...amazonSelectors,
      ...targetSelectors,
      ...walmartSelectors,
      ...bestbuySelectors,
      ...myntraSelectors,
      ...flipkartSelectors,
    ]

    allSelectors.forEach((selector) => {
      const buttons = document.querySelectorAll(selector)
      buttons.forEach((button) => {
        if (!button.dataset.worthitIntercepted) {
          button.dataset.worthitIntercepted = "true"
          button.addEventListener("click", (e) => this.handlePurchaseClick(e, button))
        }
      })
    })
  }

  handlePurchaseClick(event, button) {
    const badge = document.querySelector(".worthit-badge")
    if (!badge) return

    const scoreNumber = badge.querySelector(".worthit-score-number")
    if (!scoreNumber) return

    const score = Number.parseInt(scoreNumber.textContent)

    if (score <= 70) return

    event.preventDefault()
    event.stopPropagation()

    this.showRegretDelayPopup(button)
  }

  showRegretDelayPopup(originalButton) {
    const existingPopup = document.querySelector(".worthit-regret-popup")
    if (existingPopup) existingPopup.remove()

    const popup = document.createElement("div")
    popup.className = `worthit-regret-popup ${this.isDarkMode ? "worthit-dark" : "worthit-light"}`

    popup.innerHTML = `
      <div class="worthit-popup-overlay"></div>
      <div class="worthit-popup-content">
        <div class="worthit-popup-header">
          <h3>Take a moment to think</h3>
          <button class="worthit-popup-close">×</button>
        </div>
        
        <p>This seems like a high-cost purchase. Consider:</p>
        
        <div class="worthit-popup-actions">
          <button class="worthit-btn worthit-btn-wishlist">
            Add to Wishlist Instead
          </button>
          <button class="worthit-btn worthit-btn-delay">
            Delay ${this.settings.regretDelayHours}h
          </button>
          <button class="worthit-btn worthit-btn-proceed">
            Buy Now Anyway
          </button>
        </div>
      </div>
    `

    document.body.appendChild(popup)
    this.setupRegretPopupListeners(popup, originalButton)
  }

  setupRegretPopupListeners(popup, originalButton) {
    const close = popup.querySelector(".worthit-popup-close")
    const overlay = popup.querySelector(".worthit-popup-overlay")
    const wishlist = popup.querySelector(".worthit-btn-wishlist")
    const delay = popup.querySelector(".worthit-btn-delay")
    const proceed = popup.querySelector(".worthit-btn-proceed")

    const closePopup = () => popup.remove()

    close.addEventListener("click", closePopup)
    overlay.addEventListener("click", closePopup)

    wishlist.addEventListener("click", () => {
      // Try to find and click wishlist button for different sites
      const wishlistSelectors = [
        '[data-action="a-popover"]', // Amazon
        ".a-button-wishlist", // Amazon alternative
        ".pdp-wishlist-icon", // Myntra
        "._2aK_gu", // Flipkart wishlist
        "._1XmrCc", // Flipkart wishlist alternative
        'button[title*="Wishlist"]', // Generic wishlist
        'button[aria-label*="wishlist"]', // Accessible wishlist
      ]

      let wishlistBtn = null
      for (const selector of wishlistSelectors) {
        wishlistBtn = document.querySelector(selector)
        if (wishlistBtn) break
      }

      if (wishlistBtn) wishlistBtn.click()
      closePopup()
    })

    delay.addEventListener("click", () => {
      const delayUntil = Date.now() + this.settings.regretDelayHours * 60 * 60 * 1000
      localStorage.setItem("worthit-purchase-delay", delayUntil)
      localStorage.setItem("worthit-delayed-url", window.location.href)

      alert(`Purchase delayed for ${this.settings.regretDelayHours} hours. We'll remind you!`)
      closePopup()
    })

    proceed.addEventListener("click", () => {
      closePopup()
      originalButton.click()
    })
  }

  observePageChanges() {
    let debounceTimer = null
    const debounceDelay = 500

    const debouncedDetectAndInject = () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => {
        this.detectAndInject()
        this.setupClickInterception()
      }, debounceDelay)
    }

    const observer = new MutationObserver((mutations) => {
      let priceChanged = false
      let titleChanged = false

      mutations.forEach((mutation) => {
        if (mutation.type === "childList") {
          const priceSelectors = [
            ".a-price",
            "#priceblock_dealprice",
            "#priceblock_ourprice",
            "#corePrice_feature_div",
            ".apexPriceToPay",
          ]

          const titleSelectors = ["#productTitle", ".product-title"]

          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              for (const selector of priceSelectors) {
                if ((node.matches && node.matches(selector)) || (node.querySelector && node.querySelector(selector))) {
                  priceChanged = true
                  break
                }
              }

              for (const selector of titleSelectors) {
                if ((node.matches && node.matches(selector)) || (node.querySelector && node.querySelector(selector))) {
                  titleChanged = true
                  break
                }
              }
            }
          })
        }

        if (mutation.type === "attributes" && mutation.target) {
          const target = mutation.target
          if (
            target.classList.contains("a-price") ||
            target.id.includes("price") ||
            target.classList.contains("apexPriceToPay")
          ) {
            priceChanged = true
          }
        }
      })

      if (priceChanged || titleChanged) {
        debouncedDetectAndInject()
      }
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "data-a-color", "data-automation-id"],
    })

    const specificContainers = [
      "#apex_desktop",
      "#corePrice_feature_div",
      "#priceblock_dealprice_row",
      "#priceblock_ourprice_row",
    ]

    specificContainers.forEach((selector) => {
      const container = document.querySelector(selector)
      if (container) {
        observer.observe(container, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["class", "data-a-color"],
        })
      }
    })
  }

  // NEW: Enhanced positioning for better visibility
  insertBadgeWithStablePositioning(container, badge) {
    this.hideExistingBadges()

    // Original positioning logic - insert after price container
    let insertionPoint = container.nextSibling

    // For Amazon, try to insert after price but before other elements
    const amazonInsertionSelectors = [
      "#apex_desktop_newAccordionRow",
      "#corePrice_feature_div",
      "#priceblock_dealprice_row",
      "#priceblock_ourprice_row",
    ]

    for (const selector of amazonInsertionSelectors) {
      const element = document.querySelector(selector)
      if (element && element.contains(container)) {
        insertionPoint = element.nextSibling
        break
      }
    }

    if (insertionPoint && insertionPoint.parentNode) {
      insertionPoint.parentNode.insertBefore(badge, insertionPoint)
    } else {
      container.parentNode.insertBefore(badge, container.nextSibling)
    }
  }
}

// Initialize the enhanced extension
new WorthItCalculator()
