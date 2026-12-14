import { BackHandler } from '@vue-spark/back-handler'
import type { App } from 'vue'

const GUARD_STATE = { __back_guard__: true } as const

let isHandlingPopstate = false
let isProgrammaticBack = false

export function installBackHandler(app: App) {
    app.use(BackHandler, {
        fallback: () => {
            //popstate 已让浏览器退一格，什么都不要做
        },
        bind: (handler) => {
            window.addEventListener('popstate', async (event) => {
                event.stopImmediatePropagation()

                //程序主动 back 引起的 popstate：直接跳过
                if (isProgrammaticBack) {
                    isProgrammaticBack = false
                    return
                }

                //用户返回：正常走 onBackPress
                isHandlingPopstate = true
                try {
                    await handler()  // onBackPress 是 async，这里 await 会等到整个链路完成
                } finally {
                    isHandlingPopstate = false
                }
            })
        },
        onPush: () => history.pushState(GUARD_STATE, '', location.href),
        onRemove: () => {
            //如果 remove 发生在 onBackPress 执行期间 → popstate 已经消费了哨兵，不要 back
            if (isHandlingPopstate) return
            //否则是代码主动 remove（如 v-model 变化、close 按钮）→ 主动消费哨兵
            if (history.state?.__back_guard__) {
                isProgrammaticBack = true
                history.back()
            }
        },
    })
}