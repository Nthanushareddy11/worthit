// WorthIt Chrome Extension - Popup Script
// Handles user settings and preferences

class WorthItPopup {
  constructor() {
    this.form = document.getElementById("settingsForm")
    this.status = document.getElementById("status")
    this.init()
  }

  async init() {
    // Load current settings
    await this.loadSettings()

    // Set up form submission
    this.form.addEventListener("submit", (e) => this.handleSubmit(e))

    // Set up real-time validation
    this.setupValidation()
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

      // Populate form with saved settings or defaults
      document.getElementById("monthlyIncome").value = result.monthlyIncome || 50000
      document.getElementById("isAfterTax").checked = result.isAfterTax || false
      document.getElementById("workHoursPerMonth").value = result.workHoursPerMonth || 160
      document.getElementById("showInHours").checked = result.showInHours || false
      document.getElementById("regretDelayHours").value = result.regretDelayHours || 24
      document.getElementById("currency").value = result.currency || "INR"

      // Update currency symbol and defaults
      this.updateCurrencyDisplay(result.currency || "INR")
    } catch (error) {
      console.error("Error loading settings:", error)
      this.showStatus("Error loading settings", "error")
    }
  }

  updateCurrencyDisplay(currency) {
    const currencySymbol = document.getElementById("currencySymbol")
    const monthlyIncomeInput = document.getElementById("monthlyIncome")

    if (currency === "USD") {
      currencySymbol.textContent = "$"
      if (!monthlyIncomeInput.value || monthlyIncomeInput.value == 50000) {
        monthlyIncomeInput.value = 5000 // Default $5000 for US
      }
      monthlyIncomeInput.placeholder = "5000"
    } else {
      currencySymbol.textContent = "₹"
      if (!monthlyIncomeInput.value || monthlyIncomeInput.value == 5000) {
        monthlyIncomeInput.value = 50000 // Default ₹50000 for India
      }
      monthlyIncomeInput.placeholder = "50000"
    }
  }

  async handleSubmit(e) {
    e.preventDefault()

    const settings = {
      monthlyIncome:
        Number.parseFloat(document.getElementById("monthlyIncome").value) ||
        (document.getElementById("currency").value === "USD" ? 5000 : 50000),
      isAfterTax: document.getElementById("isAfterTax").checked,
      workHoursPerMonth: Number.parseInt(document.getElementById("workHoursPerMonth").value) || 160,
      showInHours: document.getElementById("showInHours").checked,
      regretDelayHours: Number.parseInt(document.getElementById("regretDelayHours").value) || 24,
      currency: document.getElementById("currency").value,
    }

    // Validate settings
    if (!this.validateSettings(settings)) {
      return
    }

    try {
      // Save settings to Chrome storage
      await window.chrome.storage.sync.set(settings)

      this.showStatus("Settings saved successfully!", "success")

      // Refresh any open product pages to apply new settings
      this.refreshProductPages()
    } catch (error) {
      console.error("Error saving settings:", error)
      this.showStatus("Error saving settings", "error")
    }
  }

  validateSettings(settings) {
    if (settings.monthlyIncome <= 0) {
      this.showStatus("Monthly income must be greater than 0", "error")
      return false
    }

    if (settings.workHoursPerMonth <= 0 || settings.workHoursPerMonth > 300) {
      this.showStatus("Work hours must be between 1 and 300", "error")
      return false
    }

    if (settings.regretDelayHours <= 0 || settings.regretDelayHours > 168) {
      this.showStatus("Delay hours must be between 1 and 168 (1 week)", "error")
      return false
    }

    return true
  }

  setupValidation() {
    const incomeInput = document.getElementById("monthlyIncome")
    const hoursInput = document.getElementById("workHoursPerMonth")
    const currencySelect = document.getElementById("currency")

    // Currency change handler
    currencySelect.addEventListener("change", (e) => {
      this.updateCurrencyDisplay(e.target.value)
    })

    incomeInput.addEventListener("input", () => {
      if (incomeInput.value && Number.parseFloat(incomeInput.value) <= 0) {
        incomeInput.style.borderColor = "#ef4444"
      } else {
        incomeInput.style.borderColor = "#d1d5db"
      }
    })

    hoursInput.addEventListener("input", () => {
      const value = Number.parseInt(hoursInput.value)
      if (hoursInput.value && (value <= 0 || value > 300)) {
        hoursInput.style.borderColor = "#ef4444"
      } else {
        hoursInput.style.borderColor = "#d1d5db"
      }
    })
  }

  showStatus(message, type) {
    this.status.textContent = message
    this.status.className = `status ${type}`
    this.status.style.display = "block"

    // Hide status after 3 seconds
    setTimeout(() => {
      this.status.style.display = "none"
    }, 3000)
  }

  async refreshProductPages() {
    try {
      // Get all tabs with Amazon or Myntra URLs
      const tabs = await window.chrome.tabs.query({
        url: ["*://*.amazon.com/*", "*://*.amazon.in/*", "*://*.myntra.com/*"],
      })

      // Reload content script on each matching tab
      for (const tab of tabs) {
        try {
          await window.chrome.tabs.reload(tab.id)
        } catch (error) {
          // Tab might be closed or inaccessible, ignore
          console.log("Could not refresh tab:", tab.id)
        }
      }
    } catch (error) {
      console.log("Could not refresh product pages:", error)
    }
  }
}

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new WorthItPopup()
})
