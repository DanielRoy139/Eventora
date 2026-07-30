import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

const REVEAL_SELECTOR = [
  'main [data-scroll-reveal]',
  'main article',
  'main form',
  'main table',
  'main .card-velvet',
  'main .glass-panel',
  'main .grid > div[class*="rounded-"]',
  'main .grid > a[class*="rounded-"]',
].join(',')

export default function ScrollReveal() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let itemIndex = 0
    const registeredElements = new Set()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        })
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -7% 0px',
      }
    )

    const register = (root = document) => {
      const elements = []

      if (root instanceof Element && root.matches(REVEAL_SELECTOR)) {
        elements.push(root)
      }
      if (root.querySelectorAll) {
        elements.push(...root.querySelectorAll(REVEAL_SELECTOR))
      }

      elements.forEach((element) => {
        if (element.dataset.scrollRevealBound === 'true') return

        element.dataset.scrollRevealBound = 'true'
        element.classList.add('scroll-reveal')
        element.style.setProperty('--reveal-delay', `${(itemIndex % 4) * 70}ms`)
        registeredElements.add(element)
        itemIndex += 1

        if (reduceMotion) {
          element.classList.add('is-revealed')
        } else {
          observer.observe(element)
        }
      })
    }

    register()

    // API-loaded cards arrive after the first render, so observe new DOM nodes too.
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) register(node)
        })
      })
    })

    mutationObserver.observe(document.body, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      observer.disconnect()
      registeredElements.forEach((element) => {
        delete element.dataset.scrollRevealBound
        element.classList.remove('scroll-reveal', 'is-revealed')
        element.style.removeProperty('--reveal-delay')
      })
    }
  }, [pathname])

  return null
}
