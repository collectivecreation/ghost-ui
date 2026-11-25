const variantSelect = document.querySelector('[data-variant-select]')
const variantButtons = document.querySelectorAll('[data-preview-button]')

variantSelect?.addEventListener('change', (event) => {
  const variant = event.target.value
  variantButtons.forEach((button) => {
    button.dataset.variant = variant
    button.textContent = button.dataset.label ?? variant[0].toUpperCase() + variant.slice(1).replace('-', ' ')
  })
})

const tabs = [...document.querySelectorAll('[data-tab]')]

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => {
    tabs.forEach((item) => {
      item.dataset.active = 'false'
      item.setAttribute('aria-selected', 'false')
      item.setAttribute('tabindex', '-1')
    })
    tab.dataset.active = 'true'
    tab.setAttribute('aria-selected', 'true')
    tab.setAttribute('tabindex', '0')
    const label = document.querySelector('[data-tab-label]')
    if (label) label.textContent = `${tab.textContent.trim()} is selected`
  })

  tab.addEventListener('keydown', (event) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    tabs[nextIndex].focus()
    tabs[nextIndex].click()
  })
})
