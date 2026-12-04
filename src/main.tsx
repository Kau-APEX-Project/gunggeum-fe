import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// 글꼴: 앱이 직접 싣는 Noto Sans (영어·숫자 / 한국어 / 태국어). 화면에 필요한 글자 조각만 내려받음
import '@fontsource-variable/noto-sans'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource-variable/noto-sans-thai'
import './styles/index.css'
import { loadLocale } from './i18n'
import { getLanguage } from './lib/language'

const root = ReactDOM.createRoot(document.getElementById('root')!)
const render = () => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
// 고른 언어의 번역 파일을 받은 뒤에 첫 화면을 그림 (영어가 잠깐 보였다가 바뀌는 것을 막음). 받지 못해도 영어로 그림
loadLocale(getLanguage()).then(render, render)
