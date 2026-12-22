// 한 번에 한 장씩 밀고 다 넘긴 그림을 맨 뒤로 옮긴다.
(() => {
  const strip = document.querySelector('.playbook-scenes')
  if (!strip || !strip.animate || !window.IntersectionObserver) return
  const frame = strip.parentElement
  const toggle = frame.querySelector('.scene-toggle')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const hold = 1450, swipe = 340
  let visible = false, started = false, ready = false, playing = true
  let timer, motion

  function schedule() {
    clearTimeout(timer)
    toggle.hidden = !ready || reduced.matches
    if (toggle.hidden || !visible || document.hidden || !playing) {
      // 화면 중간에 두 장이 걸린 채로 멈추지 않게 한다.
      if (motion) motion.finish()
      return
    }
    if (!motion) timer = setTimeout(advance, hold)
  }

  function advance() {
    motion = strip.animate(
      [{transform: 'translateX(0)'}, {transform: 'translateX(-100%)'}],
      {duration: swipe, easing: 'cubic-bezier(.42,0,.18,1)', fill: 'forwards'}
    )
    motion.onfinish = () => {
      strip.firstElementChild.setAttribute('aria-hidden', 'true')
      strip.append(strip.firstElementChild)
      strip.firstElementChild.removeAttribute('aria-hidden')
      motion.cancel()
      motion = null
      schedule()
    }
  }

  async function prepare() {
    const slides = Array.from(strip.children)
    await Promise.all(slides.map(async slide => {
      const image = slide.querySelector('img') || slide
      image.loading = 'eager'
      // 지연 로딩이 풀릴 때 decode()가 먼저 취소될 수 있어 실제 로드 결과를 기다린다.
      if (!image.complete) await new Promise(resolve => {
        image.addEventListener('load', resolve, {once: true})
        image.addEventListener('error', resolve, {once: true})
      })
      if (!image.naturalWidth) slide.remove()
    }))
    if (strip.firstElementChild) strip.firstElementChild.removeAttribute('aria-hidden')
    ready = strip.childElementCount > 1
    schedule()
  }

  function update() {
    if (!started && visible && !reduced.matches) {
      started = true
      prepare()
    }
    schedule()
  }
  toggle.addEventListener('click', () => {
    playing = !playing
    toggle.setAttribute('aria-pressed', String(playing))
    schedule()
  })
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', update)
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.35
    update()
  }, {threshold: 0.35}).observe(frame)
})()
