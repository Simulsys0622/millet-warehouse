<!-- 登录、注册左侧背景：爱弥斯 · 星辉长航 -->
<template>
  <div class="login-left-view">
    <!-- 星海、极光与流星 -->
    <div class="space-bg" aria-hidden="true">
      <span class="aurora aurora-cyan"></span>
      <span class="aurora aurora-pink"></span>
      <span class="aurora aurora-violet"></span>
      <span class="shooting-star shooting-star-one"></span>
      <span class="shooting-star shooting-star-two"></span>
      <div class="starfield">
        <span v-for="star in stars" :key="star.id" class="star" :style="star.style"></span>
      </div>
    </div>

    <!-- 旋转的星轨光环 -->
    <div class="hero-rings" aria-hidden="true">
      <span class="ring ring-one"></span>
      <span class="ring ring-two"></span>
      <span class="ring ring-three"></span>
    </div>

    <img class="hero-image" src="/media/aemeath.png" alt="爱弥斯" draggable="false" />
    <div class="hero-vignette" aria-hidden="true"></div>

    <!-- 电子幽灵故障光条 -->
    <div class="glitch-bars" aria-hidden="true">
      <span
        v-for="(bar, index) in glitchBars"
        :key="index"
        class="glitch-bar"
        :class="bar.tone"
        :style="bar.style"
      ></span>
    </div>

    <div class="logo">
      <ArtLogo :size="42" />
      <div class="logo-copy">
        <span class="title">{{ AppConfig.systemInfo.name }}</span>
        <span class="logo-sub">STARLIGHT ARCHIVE</span>
      </div>
    </div>

    <div class="hero-copy">
      <p class="eyebrow">
        <span class="signal-dot"></span>
        WUTHERING WAVES · AEMEATH
      </p>
      <h2 class="hero-name">
        <span class="name-cn" data-text="爱弥斯">爱弥斯</span>
        <span class="name-en">AEMEATH</span>
      </h2>
      <p class="hero-tagline">长航的星辉</p>
      <p class="hero-desc">于无尽的夜色中轻歌飞行，点亮黑暗中的群星。</p>
      <div class="hero-tags">
        <span>电子幽灵</span>
        <span>隧者适格者</span>
        <span>飞行雪绒</span>
      </div>
    </div>

    <div class="signal-footer" aria-hidden="true">
      <span class="signal-bars">
        <i
          v-for="(height, index) in signalBars"
          :key="index"
          :style="{ height: `${height}px`, animationDelay: `${index * 0.09}s` }"
        ></i>
      </span>
      <span class="signal-label">STARLIGHT SIGNAL · 03</span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import AppConfig from '@/config'

  defineProps<{
    hideContent?: boolean
  }>()

  const stars = Array.from({ length: 44 }, (_, index) => {
    const left = (index * 37 + 11) % 100
    const top = (index * 53 + 7) % 68
    const size = 1 + ((index * 7) % 3)
    const delay = ((index * 13) % 60) / 10
    const duration = 2.4 + ((index * 17) % 30) / 10
    return {
      id: index,
      style: {
        left: `${left}%`,
        top: `${top}%`,
        width: `${size}px`,
        height: `${size}px`,
        animationDelay: `${delay}s`,
        animationDuration: `${duration}s`
      }
    }
  })

  const glitchBars = [
    { tone: 'is-cyan', style: { top: '58%', left: '34%', width: '26%', animationDelay: '0s' } },
    { tone: 'is-pink', style: { top: '68%', left: '26%', width: '20%', animationDelay: '1.7s' } },
    { tone: 'is-cyan', style: { top: '78%', left: '32%', width: '28%', animationDelay: '3.1s' } },
    { tone: 'is-pink', style: { top: '88%', left: '24%', width: '22%', animationDelay: '4.4s' } }
  ]

  const signalBars = [8, 14, 6, 18, 10, 22, 12, 16, 9, 20, 7, 13, 17, 11, 19, 6, 15, 9]
</script>

<style lang="scss" scoped>
  .login-left-view {
    position: relative;
    box-sizing: border-box;
    width: 65vw;
    height: 100%;
    overflow: hidden;
    color: #fff;
    background:
      radial-gradient(circle at 20% 18%, rgb(86 122 255 / 26%), transparent 46%),
      radial-gradient(circle at 72% 78%, rgb(255 105 190 / 18%), transparent 52%),
      linear-gradient(160deg, #050716 0%, #0a102c 45%, #101238 72%, #071026 100%);
    isolation: isolate;
  }

  .space-bg {
    position: absolute;
    inset: 0;
    z-index: 1;
    overflow: hidden;
    pointer-events: none;
  }

  .aurora {
    position: absolute;
    filter: blur(78px);
    border-radius: 50%;
    mix-blend-mode: screen;
    opacity: 0.55;
    will-change: transform;
  }

  .aurora-cyan {
    top: -16%;
    right: 6%;
    width: 44vw;
    max-width: 620px;
    aspect-ratio: 1;
    background: radial-gradient(circle, rgb(72 214 255 / 28%), transparent 66%);
    animation: auroraDrift 18s ease-in-out infinite alternate;
  }

  .aurora-pink {
    top: 30%;
    left: 14%;
    width: 32vw;
    max-width: 460px;
    aspect-ratio: 1;
    background: radial-gradient(circle, rgb(255 105 189 / 28%), transparent 66%);
    animation: auroraDrift 14s ease-in-out -5s infinite alternate-reverse;
  }

  .aurora-violet {
    bottom: -20%;
    left: -8%;
    width: 44vw;
    max-width: 600px;
    aspect-ratio: 1;
    background: radial-gradient(circle, rgb(114 84 255 / 26%), transparent 68%);
    animation: auroraDrift 20s ease-in-out -9s infinite alternate;
  }

  .starfield {
    position: absolute;
    inset: 0;
  }

  .star {
    position: absolute;
    background: #eaf8ff;
    border-radius: 50%;
    box-shadow: 0 0 6px rgb(150 231 255 / 80%);
    opacity: 0.2;
    animation: twinkle 3s ease-in-out infinite;
  }

  .shooting-star {
    position: absolute;
    width: 150px;
    height: 2px;
    background: linear-gradient(90deg, transparent, rgb(255 255 255 / 85%), rgb(132 237 255 / 0%));
    border-radius: 999px;
    opacity: 0;
    transform: rotate(-32deg);
    animation: shootStar 9s ease-in infinite;
  }

  .shooting-star-one {
    top: 16%;
    left: 68%;
  }

  .shooting-star-two {
    top: 34%;
    left: 46%;
    width: 110px;
    animation-duration: 12s;
    animation-delay: 4.8s;
  }

  .hero-rings {
    position: absolute;
    top: 48%;
    left: 50%;
    z-index: 1;
    width: min(58vw, 88vh);
    aspect-ratio: 1;
    pointer-events: none;
    transform: translate(-50%, -50%);
  }

  .ring {
    position: absolute;
    border-radius: 50%;
  }

  .ring-one {
    inset: 0;
    background: conic-gradient(
      from 0deg,
      transparent 0 10%,
      rgb(126 234 255 / 55%) 14%,
      transparent 20% 54%,
      rgb(255 137 210 / 50%) 60%,
      transparent 68%
    );
    opacity: 0.5;
    mask: radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.4px));
    animation: spin 26s linear infinite;
  }

  .ring-two {
    inset: 10%;
    border: 1px dashed rgb(147 227 255 / 22%);
    animation: spinReverse 34s linear infinite;
  }

  .ring-three {
    inset: 24%;
    border: 1px solid rgb(255 154 217 / 18%);
    box-shadow: 0 0 26px rgb(97 219 255 / 10%) inset;
    animation: orbitBreath 6s ease-in-out infinite;
  }

  .hero-image {
    position: absolute;
    bottom: -1.5%;
    left: 50%;
    z-index: 2;
    display: block;
    width: auto;
    max-width: none;
    height: 101%;
    pointer-events: none;
    user-select: none;
    object-fit: contain;
    filter: drop-shadow(0 0 24px rgb(255 125 200 / 24%)) drop-shadow(0 0 46px rgb(90 220 255 / 18%));
    transform: translateX(-50%);
    transform-origin: 50% 100%;
    animation:
      aemeathBreath 7s ease-in-out infinite,
      aemeathGlitch 9s steps(1) infinite;
  }

  .hero-vignette {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    background:
      linear-gradient(
        90deg,
        rgb(5 7 22 / 84%) 0%,
        rgb(5 7 22 / 42%) 22%,
        rgb(5 7 22 / 2%) 45%,
        transparent 68%,
        rgb(5 7 22 / 30%) 100%
      ),
      linear-gradient(180deg, rgb(5 7 22 / 42%) 0%, transparent 16%),
      linear-gradient(
        0deg,
        rgb(5 7 22 / 90%) 0%,
        rgb(5 7 22 / 48%) 17%,
        transparent 40%,
        rgb(5 7 22 / 12%) 100%
      );
  }

  .glitch-bars {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
  }

  .glitch-bar {
    position: absolute;
    height: 3px;
    border-radius: 999px;
    mix-blend-mode: screen;
    opacity: 0;
    animation: glitchSweep 6.4s steps(1) infinite;
  }

  .glitch-bar.is-cyan {
    background: linear-gradient(
      90deg,
      transparent,
      #7cedff 20%,
      #fff 50%,
      #7cedff 78%,
      transparent
    );
    box-shadow: 0 0 14px rgb(124 237 255 / 70%);
  }

  .glitch-bar.is-pink {
    background: linear-gradient(
      90deg,
      transparent,
      #ff8fd3 22%,
      #fff 52%,
      #ff8fd3 80%,
      transparent
    );
    box-shadow: 0 0 14px rgb(255 143 211 / 70%);
  }

  .logo {
    position: absolute;
    top: 26px;
    left: 34px;
    z-index: 6;
    display: flex;
    gap: 12px;
    align-items: center;

    :deep(img) {
      filter: drop-shadow(0 0 16px rgb(108 214 255 / 45%));
    }

    .logo-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .title {
      margin: 0;
      font-size: 21px;
      font-weight: 600;
      line-height: 1.15;
      color: #fff;
      text-shadow: 0 2px 20px rgb(99 183 255 / 45%);
      letter-spacing: 0.08em;
    }

    .logo-sub {
      font-size: 8.5px;
      font-weight: 500;
      color: rgb(160 228 255 / 72%);
      letter-spacing: 0.32em;
    }
  }

  .hero-copy {
    position: absolute;
    bottom: 64px;
    left: 56px;
    z-index: 5;
    max-width: 440px;
    animation: copyReveal 0.9s cubic-bezier(0.22, 0.68, 0.32, 1) both;
  }

  .eyebrow {
    display: inline-flex;
    gap: 9px;
    align-items: center;
    margin: 0;
    font-size: 10.5px;
    font-weight: 500;
    color: #9fe9ff;
    letter-spacing: 0.3em;
  }

  .signal-dot {
    position: relative;
    width: 6px;
    height: 6px;
    background: #7cecff;
    border-radius: 50%;
    box-shadow: 0 0 10px #7cecff;

    &::after {
      position: absolute;
      inset: -4px;
      content: '';
      border: 1px solid rgb(124 236 255 / 65%);
      border-radius: 50%;
      animation: signalPing 2s ease-out infinite;
    }
  }

  .hero-name {
    display: flex;
    gap: 16px;
    align-items: baseline;
    margin: 14px 0 0;
    line-height: 1;
  }

  .name-cn {
    position: relative;
    display: inline-block;
    font-size: clamp(48px, 4.7vw, 82px);
    font-weight: 700;
    color: transparent;
    letter-spacing: 0.06em;
    background: linear-gradient(105deg, #fff 10%, #ffd8ef 48%, #a8edff 88%);
    filter: drop-shadow(0 0 26px rgb(255 143 210 / 30%));
    background-clip: text;
    -webkit-text-fill-color: transparent;

    &::before,
    &::after {
      position: absolute;
      inset: 0;
      pointer-events: none;
      content: attr(data-text);
      background: none;
      opacity: 0;
      -webkit-text-fill-color: currentcolor;
    }

    &::before {
      color: #7cecff;
      animation: textGlitchCyan 7.5s steps(1) infinite;
    }

    &::after {
      color: #ff86cb;
      animation: textGlitchPink 7.5s steps(1) -0.12s infinite;
    }
  }

  .name-en {
    font-size: 12px;
    font-weight: 600;
    color: rgb(165 234 255 / 76%);
    letter-spacing: 0.44em;
  }

  .hero-tagline {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 20px 0 0;
    font-size: 19px;
    font-weight: 500;
    color: #fff;
    letter-spacing: 0.2em;

    &::before {
      width: 24px;
      height: 1px;
      content: '';
      background: linear-gradient(90deg, #7cecff, #ff8fd1);
      box-shadow: 0 0 8px rgb(124 236 255 / 60%);
    }
  }

  .hero-desc {
    max-width: 390px;
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 1.8;
    color: rgb(220 233 255 / 72%);
    letter-spacing: 0.04em;
  }

  .hero-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 18px;

    span {
      display: inline-flex;
      align-items: center;
      height: 26px;
      padding: 0 12px;
      font-size: 11px;
      color: #d7edff;
      letter-spacing: 0.1em;
      background: rgb(18 28 62 / 46%);
      backdrop-filter: blur(8px);
      border: 1px solid rgb(148 223 255 / 22%);
      border-radius: 999px;
    }
  }

  .signal-footer {
    position: absolute;
    right: 30px;
    bottom: 26px;
    z-index: 5;
    display: flex;
    gap: 10px;
    align-items: center;
    color: rgb(170 227 255 / 46%);
    letter-spacing: 0.26em;
  }

  .signal-bars {
    display: inline-flex;
    gap: 2px;
    align-items: flex-end;
    height: 24px;

    i {
      display: block;
      width: 2px;
      background: linear-gradient(to top, #7cecff, #ff8fd1);
      border-radius: 1px;
      opacity: 0.65;
      animation: signalBounce 1.4s ease-in-out infinite alternate;
    }
  }

  .signal-label {
    font-size: 9px;
    white-space: nowrap;
  }

  @keyframes twinkle {
    0%,
    100% {
      opacity: 0.14;
      transform: scale(0.8);
    }

    50% {
      opacity: 0.9;
      transform: scale(1.25);
    }
  }

  @keyframes auroraDrift {
    0% {
      transform: translate3d(0, 0, 0) scale(1);
    }

    100% {
      transform: translate3d(4%, 6%, 0) scale(1.12);
    }
  }

  @keyframes shootStar {
    0%,
    86% {
      opacity: 0;
      transform: translate3d(0, 0, 0) rotate(-32deg);
    }

    88% {
      opacity: 0.9;
    }

    96% {
      opacity: 0;
      transform: translate3d(-340px, 210px, 0) rotate(-32deg);
    }

    100% {
      opacity: 0;
      transform: translate3d(-340px, 210px, 0) rotate(-32deg);
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes spinReverse {
    to {
      transform: rotate(-360deg);
    }
  }

  @keyframes orbitBreath {
    0%,
    100% {
      opacity: 0.45;
      transform: scale(0.98);
    }

    50% {
      opacity: 0.85;
      transform: scale(1.02);
    }
  }

  @keyframes aemeathBreath {
    0%,
    100% {
      transform: translateX(-50%) translateY(0) scale(1);
    }

    50% {
      transform: translateX(-50%) translateY(-10px) scale(1.015);
    }
  }

  @keyframes aemeathGlitch {
    0%,
    83%,
    100% {
      filter: drop-shadow(0 0 24px rgb(255 125 200 / 24%))
        drop-shadow(0 0 46px rgb(90 220 255 / 18%));
    }

    84% {
      filter: drop-shadow(-5px 0 0 rgb(86 232 255 / 62%))
        drop-shadow(5px 0 0 rgb(255 111 198 / 58%));
    }

    86% {
      filter: drop-shadow(5px 0 0 rgb(86 232 255 / 55%))
        drop-shadow(-5px 0 0 rgb(255 111 198 / 55%));
    }

    88% {
      filter: drop-shadow(-2px 0 0 rgb(86 232 255 / 40%))
        drop-shadow(2px 0 0 rgb(255 111 198 / 36%));
    }

    90% {
      filter: drop-shadow(0 0 24px rgb(255 125 200 / 24%))
        drop-shadow(0 0 46px rgb(90 220 255 / 18%));
    }
  }

  @keyframes glitchSweep {
    0%,
    72%,
    100% {
      clip-path: inset(0 100% 0 0);
      opacity: 0;
      transform: translateX(-12px);
    }

    75% {
      clip-path: inset(0 0 0 0);
      opacity: 0.9;
      transform: translateX(0);
    }

    79% {
      clip-path: inset(0 28% 0 12%);
      opacity: 0.5;
      transform: translateX(8px);
    }

    83% {
      clip-path: inset(0 100% 0 0);
      opacity: 0;
      transform: translateX(14px);
    }
  }

  @keyframes signalPing {
    0% {
      opacity: 0.8;
      transform: scale(0.6);
    }

    100% {
      opacity: 0;
      transform: scale(1.8);
    }
  }

  @keyframes copyReveal {
    from {
      opacity: 0;
      transform: translateY(20px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes textGlitchCyan {
    0%,
    84%,
    100% {
      clip-path: inset(0 0 100% 0);
      opacity: 0;
      transform: translate(0, 0);
    }

    85% {
      clip-path: inset(12% 0 62% 0);
      opacity: 0.8;
      transform: translate(-5px, -1px);
    }

    87% {
      clip-path: inset(56% 0 22% 0);
      opacity: 0.55;
      transform: translate(4px, 1px);
    }

    89% {
      clip-path: inset(0 0 100% 0);
      opacity: 0;
      transform: translate(0, 0);
    }
  }

  @keyframes textGlitchPink {
    0%,
    84%,
    100% {
      clip-path: inset(100% 0 0 0);
      opacity: 0;
      transform: translate(0, 0);
    }

    85% {
      clip-path: inset(42% 0 34% 0);
      opacity: 0.75;
      transform: translate(5px, 1px);
    }

    87% {
      clip-path: inset(18% 0 66% 0);
      opacity: 0.5;
      transform: translate(-4px, -1px);
    }

    89% {
      clip-path: inset(100% 0 0 0);
      opacity: 0;
      transform: translate(0, 0);
    }
  }

  @keyframes signalBounce {
    0% {
      opacity: 0.35;
      transform: scaleY(0.45);
    }

    100% {
      opacity: 0.85;
      transform: scaleY(1);
    }
  }

  @media only screen and (width <= 1600px) {
    .login-left-view {
      width: 60vw;
    }

    .hero-image {
      height: 99%;
    }

    .hero-copy {
      bottom: 44px;
      left: 38px;
      max-width: 390px;
    }

    .logo {
      top: 22px;
      left: 28px;
    }

    .name-cn {
      font-size: clamp(44px, 4.4vw, 68px);
    }
  }

  @media only screen and (width <= 1180px) {
    .login-left-view {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
    }
  }
</style>
