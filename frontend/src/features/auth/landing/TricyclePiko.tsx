import { useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import './landing-art.css'

export type TrikeExpression = 'neutral' | 'laugh' | 'wink' | 'surprise'

/**
 * Interactive SVG tricycle with Piko (from docs/design/landing/rive/scene.rml, zero Rive runtime).
 * - Wheels spin and exhaust puffs quicken while `driving` is true.
 * - Pupils smoothly track the pointer (with idle glances and natural blinks) and stay clipped to the eye whites.
 * - Click/tap expressions cycle through laugh (happy squint), wink (with tongue + paw wave), and surprise ("O" mouth).
 * - Pauses off-screen via IntersectionObserver and stays still under prefers-reduced-motion.
 */
export function TricyclePiko({
  driving,
  hovered,
  expression,
  headlightFlash,
  className,
}: {
  driving: boolean
  hovered: boolean
  expression: TrikeExpression
  headlightFlash: boolean
  className?: string
}) {
  const reduce = useReducedMotion()
  const uid = useId().replace(/[^\w-]/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const leftPupilRef = useRef<SVGGElement>(null)
  const rightPupilRef = useRef<SVGGElement>(null)
  const [inView, setInView] = useState(true)
  const [blinking, setBlinking] = useState(false)

  // Pause off-screen so the landing hero costs zero CPU once scrolled past.
  useEffect(() => {
    const el = svgRef.current
    if (!el || reduce) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '120px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [reduce])

  // Natural blinks on neutral eyes every ~3.8 s.
  useEffect(() => {
    if (reduce || !inView) return
    let closeTimer = 0
    let openTimer = 0
    const schedule = () => {
      closeTimer = window.setTimeout(() => {
        setBlinking(true)
        openTimer = window.setTimeout(() => {
          setBlinking(false)
          schedule()
        }, 120)
      }, 3200 + Math.random() * 1400)
    }
    schedule()
    return () => {
      clearTimeout(closeTimer)
      clearTimeout(openTimer)
    }
  }, [reduce, inView])

  // Live pointer-tracking pupils with soft idle glances when the pointer is resting.
  useEffect(() => {
    if (reduce || !inView) return
    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0
    let lastMove = 0
    let raf = 0

    const onMove = (e: PointerEvent) => {
      const svg = svgRef.current
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      // Approximate head center inside the 356x375 viewBox (~58% across, ~29% down).
      const cx = rect.left + rect.width * 0.58
      const cy = rect.top + rect.height * 0.29
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const dist = Math.hypot(dx, dy) || 1
      const scale = Math.min(1, dist / 240)
      targetX = (dx / dist) * 24 * scale
      targetY = (dy / dist) * 18 * scale
      lastMove = performance.now()
    }

    const tick = (now: number) => {
      // If pointer hasn't moved in 3.5 s, let Piko glance around calmly.
      let gx = targetX
      let gy = targetY
      if (now - lastMove > 3500) {
        const phase = (now % 9000) / 9000
        if (phase < 0.35) { gx = 0; gy = 0 }
        else if (phase < 0.55) { gx = -16; gy = -4 }
        else if (phase < 0.72) { gx = 0; gy = 0 }
        else if (phase < 0.9) { gx = 14; gy = -6 }
        else { gx = 0; gy = 0 }
      }
      curX += (gx - curX) * 0.14
      curY += (gy - curY) * 0.14
      // Base resting pupil offsets match tricycle-piko.svg: left (39, 9) centered around (20, 6) so tracking feels balanced.
      if (leftPupilRef.current) leftPupilRef.current.setAttribute('transform', `translate(${(22 + curX).toFixed(2)} ${(6 + curY).toFixed(2)})`)
      if (rightPupilRef.current) rightPupilRef.current.setAttribute('transform', `translate(${(20 + curX).toFixed(2)} ${(4 + curY).toFixed(2)})`)
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [reduce, inView])

  const excited = hovered || expression !== 'neutral'
  const showLeftArc = expression === 'laugh' || expression === 'wink'
  const showRightArc = expression === 'laugh'
  const showBlink = blinking && expression === 'neutral' && !reduce
  const headPose =
    expression === 'laugh'
      ? 'translate(0 -12) rotate(-4)'
      : expression === 'wink'
        ? 'translate(6 -6) rotate(4)'
        : expression === 'surprise'
          ? 'translate(0 -16) rotate(-2)'
          : hovered && !reduce
            ? 'translate(4 -6) rotate(2)'
            : 'translate(0 0) rotate(0)'

  return (
    <div
      aria-hidden="true"
      data-paused={reduce || !inView ? 'true' : 'false'}
      data-expression={expression}
      className={cn('landing-svg relative size-full', driving && 'trike-driving', excited && 'trike-excited', className)}
    >
      <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 375" className="size-full overflow-visible">
        <defs>
          <clipPath id={`${uid}-eye-l`}>
            <ellipse cx="0" cy="0" rx="72" ry="73" />
          </clipPath>
          <clipPath id={`${uid}-eye-r`}>
            <ellipse cx="0" cy="0" rx="72" ry="77" />
          </clipPath>
        </defs>

        <g id="shadow">
          <ellipse cx="195" cy="338" rx="159" ry="18" fill="#14215b" transform="rotate(8 195 338)" fillOpacity="0.16" />
          <ellipse cx="303" cy="366" rx="48" ry="7" fill="#14215b" fillOpacity="0.15" />
        </g>

        <g id="exhaust-puff-1" transform="translate(32 284)">
          <g className={!reduce ? 'trike-puff-1' : undefined}>
            <circle cx="0" cy="0" r="7" fill="#f3e7d7" />
            <circle cx="-1.05" cy="-1.33" r="5.39" fill="#faf7f0" />
          </g>
        </g>
        <g id="exhaust-puff-2" transform="translate(16 275)">
          <g className={!reduce ? 'trike-puff-2' : undefined}>
            <circle cx="0" cy="0" r="5" fill="#f3e7d7" />
            <circle cx="-0.75" cy="-0.95" r="3.85" fill="#faf7f0" />
          </g>
        </g>
        <g id="exhaust-puff-3" transform="translate(5 261)">
          <g className={!reduce ? 'trike-puff-3' : undefined}>
            <circle cx="0" cy="0" r="3.5" fill="#f3e7d7" />
            <circle cx="-0.525" cy="-0.665" r="2.695" fill="#faf7f0" />
          </g>
        </g>

        <g id="wheel-rear" transform="translate(210 296)">
          <g className={driving && !reduce ? 'trike-wheel-spin' : undefined}>
            <circle cx="0" cy="0" r="34" fill="#101936" />
            <circle cx="0" cy="0" r="26.656" fill="#14215b" />
            <circle cx="0" cy="0" r="19.72" fill="#f1ece0" />
            <circle cx="0" cy="0" r="14.28" fill="#f3e7d7" />
            <circle cx="12.07" cy="0" r="1.768" fill="#cfbda8" />
            <circle cx="0" cy="12.07" r="1.768" fill="#cfbda8" />
            <circle cx="-12.07" cy="0" r="1.768" fill="#cfbda8" />
            <circle cx="0" cy="-12.07" r="1.768" fill="#cfbda8" />
            <circle cx="0" cy="0" r="7.14" fill="#f1b132" />
            <circle cx="-1.36" cy="-1.36" r="3.978" fill="#ffda80" />
          </g>
        </g>

        {/* Chassis, Piko, sidecar and roof share the soft 2-stroke idle vibration. */}
        <g className={!reduce ? (driving ? 'trike-chassis-drive' : 'trike-chassis-idle') : undefined}>
          <g id="tricycle-body">
            <path fill="#1a31a8" d="M65 263L156 226L248 230Q274 232 280 260L247 304Q244 311 229 313L145 301L77 289Z" />
            <path fill="#2340d5" d="M168 252L219 245L234 266L223 294L250 291L243 304Q240 311 224 312L152 303Z" />
            <path fill="#98a9c9" d="M223 296L255 252L266 267L247 308Q242 317 228 318L166 306L167 294Z" />
            <path fill="#1a31a8" d="M171 292L221 302Q233 304 240 293L260 249L271 253L249 301Q245 314 230 315L171 306Z" />
            <rect x="130" y="214" width="110" height="23" rx="11" fill="#14215b" />
            <rect x="136" y="222" width="99" height="14" rx="7" fill="#101936" />
            <rect x="172" y="290" width="71" height="11" rx="5" fill="#14215b" />
            <path fill="#2340d5" d="M226 235C244 226 252 220 267 221Q283 222 287 247L277 271L238 275Q228 264 226 235Z" />
            <path fill="#f1ece0" d="M236 234L219 216Q212 208 197 208H179V219H197Q207 219 211 224L223 240ZM263 231L267 214Q268 207 277 206L296 204V214L280 216Q276 217 276 221L275 232Z" />
            <rect x="276" y="202" width="46" height="15" rx="6" fill="#14215b" transform="rotate(-4 296 209)" />
            <path fill="#f1ece0" d="M247 251L264 245L288 306L274 312Z" />
          </g>

          <g transform="translate(116 155) rotate(-18) scale(-0.30 0.30)" id="piko-tail">
            <g className={!reduce ? 'trike-tail-wag' : undefined}>
              <path transform="translate(-870 -775)" fill="#C9854F" d="M851 744C890 722 910 690 909 655C908 625 885 608 862 608C840 608 829 622 823 632C817 641 806 643 798 639C787 633 783 620 783 606C785 550 835 510 893 510C965 510 1014 570 1014 642C1014 725 960 785 897 798C880 822 840 820 832 795C826 775 835 758 851 744Z" />
            </g>
          </g>

          <g id="piko-body" transform="translate(205 201)">
            <path fill="#C9854F" d="M-32 -8Q-42 -24 -90 -37L-86 -52Q-39 -47 -20 -35Z" />
            <path fill="#C9854F" d="M-41 -37Q-55 -23 -57 4C-60 29 -50 41 -28 45L11 42C43 39 49 13 37 -17L22 -39Z" />
            <path fill="#FBE9D0" d="M-9 -25C9 -40 35 -23 33 -2S22 23 5 23C-22 15 -23 -13 -9 -25Z" />
          </g>

          <g id="piko-leg" transform="translate(207 223)">
            <path fill="#C9854F" d="M-16 -9C-4 -23 32 -14 30 10L22 46C22 53 32 53 32 64Q32 72 24 71Q20 74 16 71Q10 74 2 72C-13 71 -11 49 -12 39L-23 12Q-24 0 -16 -9Z" />
          </g>

          <g id="collar" transform="translate(273.08 206.2) scale(0.258)">
            <path transform="translate(-760 -900)" fill="#14215B" d="M356 692C348 715 349 735 356 747C385 778 440 788 489 789C560 789 650 770 679 712C681 700 679 692 676 683L620 640L410 640Z" />
          </g>

          <g transform="translate(203.162 166.21) scale(0.258)" id="tag">
            <path transform="translate(-489 -745)" fill="#F1B132" d="M476 735L502 735L502 766C526 772 544 793 544 818C544 828 541 838 536 848L501 896C494 906 484 906 477 896L442 848C437 838 434 828 434 818C434 793 452 772 476 766Z" />
            <circle cx="0" cy="72" r="21" fill="#14215B" />
          </g>

          <g id="piko-arm-back" transform="translate(238 182)">
            <path fill="#A9683A" d="M-7 10C9 31 36 40 55 39L59 21C38 20 24 4 12 -5C-2 -14 -14 -3 -7 10Z" />
            <path fill="#C9854F" d="M-2 7C12 23 31 34 53 34L59 21C38 20 24 4 12 -5C-2 -14 -11 -3 -2 7Z" />
            <path fill="#C9854F" d="M40 31Q39 15 56 15C68 15 73 23 72 31Q71 39 64 37Q59 41 55 38Q48 40 47 35Q42 36 40 31Z" />
          </g>

          <g transform="translate(208.58 154.6) scale(0.258)" id="piko-head">
            <g className={!reduce ? 'trike-head-bob' : undefined}>
              <g style={{ transform: headPose, transition: reduce ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                <g transform="translate(-95 -395)" id="ear-left">
                  <g className={!reduce ? 'trike-ear-l' : undefined} style={{ transform: expression === 'surprise' ? 'rotate(-10deg)' : undefined, transition: 'transform 180ms ease-out' }}>
                    <path transform="translate(-415 -305)" fill="#C9854F" d="M300 348C291 310 292 265 306 217C290 220 275 220 267 213C255 203 259 185 267 172C280 150 293 136 318 130C350 121 390 115 425 114C445 114 457 125 466 138C492 175 508 215 517 255C520 330 480 400 420 410C360 410 310 390 300 348Z" />
                    <path transform="translate(-415 -305)" fill="#A9683A" d="M325 325C313 290 312 250 322 213C365 205 395 175 420 157C430 152 438 160 441 167C453 195 460 225 464 256C460 310 430 360 390 365C350 365 333 350 325 325Z" />
                  </g>
                </g>

                <g transform="translate(185 -315)" id="ear-right">
                  <g className={!reduce ? 'trike-ear-r' : undefined} style={{ transform: expression === 'surprise' ? 'rotate(10deg)' : undefined, transition: 'transform 180ms ease-out' }}>
                    <path transform="translate(-695 -385)" fill="#C9854F" d="M642 292C670 258 700 232 735 220C760 213 785 216 800 224L862 262C880 273 887 285 886 305C885 325 880 345 869 356C858 365 843 362 831 354C822 400 795 450 757 484C720 500 640 480 610 420C595 370 610 330 642 292Z" />
                    <path transform="translate(-695 -385)" fill="#A9683A" d="M680 322C700 295 725 272 752 257C760 253 766 258 769 265C780 300 798 325 821 344C810 380 785 415 750 444C710 460 660 430 650 390C645 360 660 340 680 322Z" />
                  </g>
                </g>

                <g id="skull">
                  <ellipse cx="-11" cy="-206" rx="259" ry="243" fill="#C9854F" />
                </g>

                <g id="muzzle">
                  <path transform="translate(-510 -700)" fill="#FBE9D0" d="M300 575C298 545 320 525 350 517C390 507 420 489 460 489C510 489 545 515 565 555C585 595 627 620 627 660C627 700 590 722 555 732C520 739 480 738 440 728C400 717 375 703 350 680C315 645 300 610 300 575Z" />
                </g>

                {/* Mouth swaps cleanly per expression (zero cross-fading). */}
                <g transform="translate(-44 -130)" id="mouth">
                  {expression === 'wink' ? (
                    <>
                      <path fill="#F58A93" d="M-36 16C-36 52 -16 86 8 86C34 86 48 52 44 16Z" />
                      <path fill="none" stroke="#14215B" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" d="M-54 6Q-22 30 6 8Q32 32 62 10" />
                    </>
                  ) : expression === 'surprise' ? (
                    <ellipse cx="4" cy="36" rx="24" ry="34" fill="#14215B" />
                  ) : (
                    <g transform={expression === 'laugh' ? 'translate(0 4) scale(1.12)' : undefined}>
                      <path transform="translate(-466 -570)" fill="#14215B" d="M402 565C405 560 409 563 413 567C430 580 455 580 468 568L473 568C480 590 505 602 527 597C532 596 532 601 530 605C520 640 495 661 460 661C420 659 398 620 402 565Z" />
                      <path transform="translate(-466 -570)" fill="#F58A93" d="M409 627C425 605 445 598 462 599C485 600 505 615 513 632C500 652 482 661 460 661C436 660 420 648 409 627Z" />
                    </g>
                  )}
                </g>

                <g transform="translate(-33 -162)" id="nose">
                  <path transform="translate(-477 -538)" fill="#14215B" d="M437 528C438 512 455 508 470 509C490 511 517 522 517 541C516 558 493 568 472 568C452 568 436 548 437 528Z" />
                </g>

                {/* Left eye: happy/wink arc, crisp blink lid, or live pointer-tracking eye. */}
                <g transform={`translate(-109 -282)${expression === 'surprise' ? ' scale(1.12)' : ''}`} id="eye-left">
                  {showLeftArc ? (
                    <path fill="none" stroke="#14215B" strokeWidth="28" strokeLinecap="round" d="M-54 10Q0 -46 54 12" />
                  ) : showBlink ? (
                    <path fill="none" stroke="#14215B" strokeWidth="22" strokeLinecap="round" d="M-54 8Q0 28 54 8" />
                  ) : (
                    <>
                      <ellipse cx="0" cy="0" rx="72" ry="73" fill="#FFFFFF" />
                      <g clipPath={`url(#${uid}-eye-l)`}>
                        <g ref={leftPupilRef} transform="translate(39 9)" id="pupil-left">
                          <ellipse transform="rotate(10)" cx="0" cy="0" rx="33" ry="50" fill="#14215B" />
                        </g>
                      </g>
                    </>
                  )}
                </g>

                {/* Right eye: happy arc on laugh, crisp blink lid, or live pointer-tracking eye. */}
                <g transform={`translate(115 -206)${expression === 'surprise' ? ' scale(1.12)' : ''}`} id="eye-right">
                  {showRightArc ? (
                    <path fill="none" stroke="#14215B" strokeWidth="28" strokeLinecap="round" d="M-54 12Q0 -44 54 16" />
                  ) : showBlink ? (
                    <path fill="none" stroke="#14215B" strokeWidth="22" strokeLinecap="round" d="M-54 8Q0 28 54 8" />
                  ) : (
                    <>
                      <ellipse cx="0" cy="0" rx="72" ry="77" fill="#FFFFFF" />
                      <g clipPath={`url(#${uid}-eye-r)`}>
                        <g ref={rightPupilRef} transform="translate(37 4)" id="pupil-right">
                          <ellipse transform="rotate(10)" cx="0" cy="0" rx="33" ry="51" fill="#14215B" />
                        </g>
                      </g>
                    </>
                  )}
                </g>
              </g>
            </g>
          </g>
        </g>

        <g id="wheel-front" transform="translate(307 325)">
          <g className={driving && !reduce ? 'trike-wheel-spin' : undefined}>
            <circle cx="0" cy="0" r="43" fill="#101936" />
            <circle cx="0" cy="0" r="33.712" fill="#14215b" />
            <circle cx="0" cy="0" r="24.94" fill="#f1ece0" />
            <circle cx="0" cy="0" r="18.06" fill="#f3e7d7" />
            <circle cx="15.265" cy="0" r="2.236" fill="#cfbda8" />
            <circle cx="0" cy="15.265" r="2.236" fill="#cfbda8" />
            <circle cx="-15.265" cy="0" r="2.236" fill="#cfbda8" />
            <circle cx="0" cy="-15.265" r="2.236" fill="#cfbda8" />
            <circle cx="0" cy="0" r="9.03" fill="#f1b132" />
            <circle cx="-1.72" cy="-1.72" r="5.031" fill="#ffda80" />
          </g>
        </g>

        <g className={!reduce ? (driving ? 'trike-chassis-drive' : 'trike-chassis-idle') : undefined}>
          <g id="front-fork">
            <path fill="#2340d5" d="M254 313C251 287 272 263 303 262Q347 261 353 300Q354 308 346 305C323 294 282 286 261 314Q255 320 254 313Z" />
            <path fill="#1a31a8" d="M254 313C253 296 265 276 282 271L292 292Q273 296 261 314Q255 320 254 313Z" />
            <path fill="#f1ece0" d="M270 255Q267 245 275 242Q281 239 286 247L315 320C319 332 304 339 299 328Z" />
            <circle cx="307" cy="325" r="10" fill="#f1ece0" />
            <circle cx="307" cy="325" r="5" fill="#f1b132" />
          </g>

          <g id="headlight" transform="translate(279 245)">
            <rect x="-41" y="-22" width="42" height="44" rx="12" fill="#1a31a8" />
            <circle cx="0" cy="0" r="27" fill="#2340d5" />
            <circle cx="0" cy="0" r="21" fill="#f1b132" />
            <circle cx="1" cy="-2" r="18" fill={headlightFlash || expression === 'laugh' ? '#ffffff' : '#ffda80'} style={{ transition: 'fill 160ms ease-out' }} />
            <ellipse cx="7" cy="-10" rx="7" ry="4" fill="#fff0b6" transform="rotate(22 7 -10)" />
          </g>

          <g id="roof-posts">
            <rect x="62" y="177" width="9" height="84" rx="4" fill="#FBE9D0" />
            <path fill="#14215b" d="M66 175L116 172L135 230L68 247Z" />
            <path fill="#f1ece0" d="M108 173L126 174L131 217L119 225Z" />
          </g>

          <g id="sidecar">
            <path fill="#f1b132" d="M51 236C60 215 92 219 119 233L166 232L176 257L68 259Z" />
            <path fill="#2340d5" d="M45 292C43 251 51 232 69 229Q103 224 128 242L190 243Q201 263 198 307C177 319 145 316 124 315L75 302Z" />
            <path fill="#1a31a8" d="M45 292Q43 253 53 242C66 230 96 231 114 248L132 287L124 315L75 302Z" />
            <path fill="#FBE9D0" d="M102 186Q145 165 172 181L196 244Q199 253 189 255Q147 261 116 252L99 189Q97 183 102 180Z" />
            <path fill="#70c6f8" d="M116 193Q145 186 162 191Q167 188 170 195L182 235Q184 244 177 245Q154 248 132 243Q127 242 125 236L112 194Q111 189 116 187Z" />
            <path fill="#c0e8fc" d="M126 236L155 190L163 191Q167 192 168 195L137 244Q127 243 126 236ZM144 245L171 199L173 207L150 246Z" />
            <path fill="#f1b132" d="M159 298L195 296L195 302L159 305Z" />
            <path fill="#f1ece0" d="M43 288C46 262 59 240 91 240C128 240 151 265 154 303Q175 305 198 298Q204 310 198 315C182 322 148 322 141 317Q136 315 136 304C135 275 118 255 93 255C73 255 58 270 54 290Q48 299 43 288Z" />
            <rect x="47" y="241" width="9" height="11" rx="4" fill="#e8453c" />
            <path fill="#ffffff" transform="translate(60.145 248)" d="M11.00 0.00H7.96L3.91 -6.11V0.00H0.87V-10.94H3.91L7.96 -4.75V-10.94H11.00Z M12.24 -4.36Q12.24 -5.71 12.84 -6.72Q13.44 -7.73 14.47 -8.27Q15.50 -8.81 16.80 -8.81Q18.11 -8.81 19.14 -8.27Q20.17 -7.73 20.77 -6.72Q21.36 -5.71 21.36 -4.36Q21.36 -3.01 20.77 -1.99Q20.17 -0.98 19.13 -0.43Q18.09 0.11 16.79 0.11Q15.48 0.11 14.45 -0.43Q13.42 -0.98 12.83 -1.99Q12.24 -2.99 12.24 -4.36ZM18.28 -4.36Q18.28 -5.24 17.85 -5.71Q17.42 -6.17 16.80 -6.17Q16.18 -6.17 15.76 -5.71Q15.34 -5.24 15.34 -4.36Q15.34 -3.46 15.75 -2.99Q16.15 -2.53 16.79 -2.53Q17.42 -2.53 17.85 -3.00Q18.28 -3.48 18.28 -4.36Z M22.29 -1.44Q22.29 -2.13 22.78 -2.58Q23.27 -3.03 24.08 -3.03Q24.87 -3.03 25.36 -2.58Q25.85 -2.13 25.85 -1.44Q25.85 -0.78 25.36 -0.33Q24.87 0.12 24.08 0.12Q23.27 0.12 22.78 -0.32Q22.29 -0.76 22.29 -1.44Z  M34.47 -11.57Q36.80 -11.57 37.89 -10.04Q38.99 -8.50 38.99 -5.83Q38.99 -3.13 37.90 -1.60Q36.82 -0.06 34.47 -0.06Q32.13 -0.06 31.05 -1.60Q29.97 -3.13 29.97 -5.83Q29.97 -8.50 31.06 -10.04Q32.15 -11.57 34.47 -11.57ZM34.47 -8.70Q33.56 -8.70 33.26 -7.97Q32.97 -7.23 32.97 -5.83Q32.97 -4.41 33.26 -3.67Q33.54 -2.93 34.47 -2.93Q35.40 -2.93 35.69 -3.67Q35.98 -4.41 35.98 -5.83Q35.98 -7.23 35.68 -7.97Q35.39 -8.70 34.47 -8.70Z M39.84 -8.49V-11.34H44.62V0.00H41.44V-8.49Z M53.43 -9.08 49.71 0.00H46.59L50.35 -8.72H45.92V-11.33H53.43Z" />
          </g>
        </g>

        <g id="wheel-sidecar" transform="translate(94 295)">
          <g className={driving && !reduce ? 'trike-wheel-spin' : undefined}>
            <circle cx="0" cy="0" r="40" fill="#101936" />
            <circle cx="0" cy="0" r="31.36" fill="#14215b" />
            <circle cx="0" cy="0" r="23.2" fill="#f1ece0" />
            <circle cx="0" cy="0" r="16.8" fill="#f3e7d7" />
            <circle cx="14.2" cy="0" r="2.08" fill="#cfbda8" />
            <circle cx="0" cy="14.2" r="2.08" fill="#cfbda8" />
            <circle cx="-14.2" cy="0" r="2.08" fill="#cfbda8" />
            <circle cx="0" cy="-14.2" r="2.08" fill="#cfbda8" />
            <circle cx="0" cy="0" r="8.4" fill="#f1b132" />
            <circle cx="-1.6" cy="-1.6" r="4.68" fill="#ffda80" />
          </g>
        </g>

        <g className={!reduce ? (driving ? 'trike-chassis-drive' : 'trike-chassis-idle') : undefined}>
          <g id="roof" transform="translate(111 171) scale(.84 .96)">
            <path fill="#f1b132" d="M-84 7C-68 -26 18 -44 75 -3Q93 10 79 11C52 8 21 13 0 24Q-8 29 -18 25L-80 15Q-87 14 -84 7Z" />
            <path fill="#ffda80" d="M-16 25Q22 3 80 9C82 9 82 11 79 11C52 11 22 15 0 26Q-8 30 -16 25Z" />
            <path fill="#14215b" transform="translate(-42.875 4)" d="M8.37 -5.71H6.04V0.00H1.34V-16.90H8.37Q10.41 -16.90 11.83 -16.18Q13.26 -15.47 13.98 -14.19Q14.70 -12.92 14.70 -11.27Q14.70 -9.73 13.99 -8.48Q13.28 -7.22 11.86 -6.46Q10.43 -5.71 8.37 -5.71ZM9.90 -11.27Q9.90 -13.12 7.91 -13.12H6.04V-9.45H7.91Q9.90 -9.45 9.90 -11.27Z M27.29 -2.76H21.29L20.38 0.00H15.44L21.60 -16.90H27.02L33.16 0.00H28.20ZM26.11 -6.35 24.29 -11.82 22.49 -6.35Z M34.19 -5.25H39.20Q39.28 -4.36 39.73 -3.96Q40.19 -3.55 40.91 -3.55Q41.55 -3.55 41.97 -3.87Q42.39 -4.20 42.39 -4.77Q42.39 -5.51 41.70 -5.92Q41.00 -6.33 39.44 -6.83Q37.79 -7.39 36.77 -7.90Q35.75 -8.42 35.00 -9.41Q34.24 -10.41 34.24 -12.01Q34.24 -13.64 35.06 -14.81Q35.87 -15.97 37.31 -16.57Q38.75 -17.17 40.57 -17.17Q43.52 -17.17 45.28 -15.79Q47.04 -14.41 47.16 -11.92H42.06Q42.03 -12.68 41.59 -13.07Q41.15 -13.45 40.45 -13.45Q39.92 -13.45 39.59 -13.14Q39.25 -12.83 39.25 -12.25Q39.25 -11.77 39.62 -11.43Q39.99 -11.08 40.55 -10.83Q41.10 -10.57 42.18 -10.19Q43.78 -9.64 44.83 -9.10Q45.87 -8.56 46.62 -7.59Q47.38 -6.62 47.38 -5.13Q47.38 -3.62 46.62 -2.42Q45.87 -1.22 44.44 -0.53Q43.02 0.17 41.07 0.17Q38.12 0.17 36.23 -1.23Q34.34 -2.64 34.19 -5.25Z M54.26 -16.90V0.00H49.56V-16.90Z M67.74 -11.34Q67.33 -12.01 66.62 -12.37Q65.91 -12.73 64.95 -12.73Q63.18 -12.73 62.16 -11.58Q61.14 -10.43 61.14 -8.49Q61.14 -6.31 62.23 -5.17Q63.32 -4.03 65.41 -4.03Q67.88 -4.03 68.94 -6.26H64.21V-9.64H72.99V-5.08Q72.44 -3.74 71.37 -2.57Q70.30 -1.39 68.67 -0.64Q67.04 0.12 64.95 0.12Q62.41 0.12 60.46 -0.97Q58.50 -2.06 57.44 -4.02Q56.37 -5.97 56.37 -8.49Q56.37 -10.98 57.44 -12.94Q58.50 -14.89 60.45 -15.98Q62.39 -17.07 64.93 -17.07Q68.12 -17.07 70.21 -15.54Q72.29 -14.00 72.80 -11.34Z" />
          </g>

          <g id="handlebar">
            <rect x="140" y="211" width="58" height="15" rx="6" fill="#14215b" transform="rotate(4 169 218)" />
          </g>

          <g id="piko-arm-front" transform="translate(174 184)">
            <g className={expression === 'wink' && !reduce ? 'trike-paw-wave' : undefined}>
              <path fill="#C9854F" d="M-8 -8C-17 3 -14 13 -15 19C-27 20 -31 31 -27 40Q-24 46 -19 44Q-15 49 -10 46Q-5 50 0 46C6 45 5 35 7 32C12 23 16 9 14 -1C12 -14 -2 -17 -10 -8Z" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
