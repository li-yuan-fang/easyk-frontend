import '@vant/touch-emulator'

import './style.css'

import { createApp } from 'vue'
import App from './App.vue'

import { installBackHandler } from '@/common/back_handlers/index.ts'
import { installVantBackHandler } from './common/back_handlers/popup.ts'
installVantBackHandler()

let app = createApp(App)

// import { initLogger } from '@/common/logger'
// initLogger('/api/debug')

installBackHandler(app)

app.mount('#app')
