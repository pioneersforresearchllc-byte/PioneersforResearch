/**
 * On phones the dashboards show wide tables as stacked cards (CSS in
 * index.css, table[data-stack]). This labels every body cell with its column
 * heading so each card row can show "heading: value". Display only.
 */
export function watchTables(root: HTMLElement) {
  const label = () => {
    root.querySelectorAll<HTMLTableElement>('table').forEach((table) => {
      const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '')
      if (heads.length < 3) return
      if (!table.dataset.stack) table.dataset.stack = ''
      table.querySelectorAll('tbody tr').forEach((tr) => {
        ;[...tr.children].forEach((td, i) => {
          const h = heads[i] ?? ''
          if (td.getAttribute('data-label') !== h) td.setAttribute('data-label', h)
        })
      })
    })
  }
  let frame = 0
  const mo = new MutationObserver(() => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; label() })
  })
  label()
  mo.observe(root, { childList: true, subtree: true, characterData: true })
  return () => { cancelAnimationFrame(frame); mo.disconnect() }
}
